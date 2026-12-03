"""
ChartPro Agent — runs on the Windows computer/VPS where MetaTrader 5 is open and logged in.

It reads chart data (symbols, candles, prices) from the running MT5 terminal and sends it to
the ChartPro relay, so every ChartPro app can show the broker's charts. It never sends the
login, never trades, and needs no open ports (it only makes outgoing connections).

First run asks for the relay address and key and saves them in agent.json next to this program.
"""
import json
try:
    import numpy  # noqa: F401  (MetaTrader5 needs it; imported here so PyInstaller bundles it)
except Exception:
    pass
import os
import sys
import threading
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

try:
    import MetaTrader5 as mt5
except ImportError:  # pragma: no cover
    print("MetaTrader5 package missing (pip install MetaTrader5)")
    sys.exit(1)

VERSION = "1.0"
HERE = os.path.dirname(sys.executable if getattr(sys, "frozen", False) else os.path.abspath(__file__))
CFG_FILE = os.path.join(HERE, "agent.json")
LOCK = threading.Lock()

TF = {
    "1m": mt5.TIMEFRAME_M1, "3m": mt5.TIMEFRAME_M3, "5m": mt5.TIMEFRAME_M5, "15m": mt5.TIMEFRAME_M15,
    "30m": mt5.TIMEFRAME_M30, "1h": mt5.TIMEFRAME_H1, "2h": mt5.TIMEFRAME_H2, "4h": mt5.TIMEFRAME_H4,
    "1d": mt5.TIMEFRAME_D1, "1w": mt5.TIMEFRAME_W1,
}


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ------------------------------------------------------------------ config
def load_cfg():
    cfg = {}
    if os.path.exists(CFG_FILE):
        try:
            cfg = json.load(open(CFG_FILE, encoding="utf-8"))
        except Exception:
            cfg = {}
    changed = False
    if not cfg.get("relay"):
        cfg["relay"] = input("Relay address (e.g. https://xxxx.bot-keep.xyz): ").strip().rstrip("/")
        changed = True
    if not cfg.get("key"):
        cfg["key"] = input("Agent key (the AGENT_KEY you set on the relay): ").strip()
        changed = True
    if changed:
        json.dump(cfg, open(CFG_FILE, "w", encoding="utf-8"), indent=2)
        log("Saved settings to", CFG_FILE)
    return cfg


# ------------------------------------------------------------------ MetaTrader 5
_last_init = 0.0


def ensure():
    """Attach to the MT5 terminal that is already open and logged in on this computer."""
    global _last_init
    if mt5.terminal_info() is not None and mt5.account_info() is not None:
        return True
    if time.time() - _last_init < 10:
        return False
    _last_init = time.time()
    mt5.shutdown()
    ok = mt5.initialize()
    if not ok:
        log("MT5 not ready:", mt5.last_error(), "- open MetaTrader 5 and log in")
        return False
    return mt5.account_info() is not None


def server_offset():
    """Broker server time minus UTC, in seconds (MT5 candle times are in server time)."""
    best = None
    for s in ("EURUSD", "GOLD", "XAUUSD", "GBPUSD", "USDJPY"):
        t = mt5.symbol_info_tick(s)
        if t and t.time:
            d = t.time - time.time()
            if abs(d - round(d / 3600) * 3600) < 300 and time.time() - (t.time - round(d / 3600) * 3600) < 600:
                best = int(round(d / 3600) * 3600)
                break
    if best is not None:
        return best
    # market closed: most MT5 brokers (XM too) use GMT+2, GMT+3 during European summer time
    now = datetime.now(timezone.utc)

    def last_sunday(month):
        d = datetime(now.year, month, 31 if month in (3, 10) else 30, 1, tzinfo=timezone.utc)
        while d.weekday() != 6:
            d = d.replace(day=d.day - 1)
        return d
    return 3 * 3600 if last_sunday(3) <= now < last_sunday(10) else 2 * 3600


_off = {"v": None, "t": 0}


def offset():
    if _off["v"] is None or time.time() - _off["t"] > 600:
        _off["v"], _off["t"] = server_offset(), time.time()
    return _off["v"]


def h_status(q):
    ok = ensure()
    if not ok:
        return {"connected": False}
    a = mt5.account_info()
    return {"connected": True, "server": a.server, "company": a.company, "agent": VERSION}


def h_symbols(q):
    syms = mt5.symbols_get() or []
    return {"symbols": [{"name": s.name, "digits": s.digits, "desc": s.description, "path": s.path} for s in syms]}


def h_candles(q):
    sym = q["symbol"]
    tf = TF.get(q.get("tf", "1h"), mt5.TIMEFRAME_H1)
    n = max(1, min(int(q.get("count", "1000")), 5000))
    mt5.symbol_select(sym, True)
    off = offset()
    if q.get("end"):
        end = datetime.fromtimestamp(int(q["end"]) + off - 1, tz=timezone.utc)
        rates = mt5.copy_rates_from(sym, tf, end, n)
    else:
        rates = mt5.copy_rates_from_pos(sym, tf, 0, n)
    if rates is None:
        raise RuntimeError("No data for %s %s" % (sym, mt5.last_error()))
    out = {"candles": [{"time": int(r["time"]) - off, "open": float(r["open"]), "high": float(r["high"]), "low": float(r["low"]),
                        "close": float(r["close"]), "volume": float(r["tick_volume"])} for r in rates]}
    if n <= 3:
        t = mt5.symbol_info_tick(sym)
        if t:
            out["tick"] = {"bid": t.bid, "ask": t.ask}
    return out


def h_ticks(q):
    out = {}
    for sym in [s for s in q.get("symbols", "").split(",") if s][:60]:
        mt5.symbol_select(sym, True)
        t = mt5.symbol_info_tick(sym)
        if not t:
            continue
        d = mt5.copy_rates_from_pos(sym, mt5.TIMEFRAME_D1, 0, 2)
        row = {"bid": t.bid, "ask": t.ask}
        if d is not None and len(d):
            row["prev"] = float(d[-2]["close"]) if len(d) > 1 else float(d[-1]["open"])
            row["hi"] = max(float(d[-1]["high"]), t.bid)
            row["lo"] = min(float(d[-1]["low"]), t.bid)
        out[sym] = row
    return {"ticks": out}


ROUTES = {"/api/status": h_status, "/api/symbols": h_symbols, "/api/candles": h_candles, "/api/ticks": h_ticks}


def handle(job):
    u = urllib.parse.urlparse(job["path"])
    q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
    fn = ROUTES.get(u.path)
    if not fn:
        return {"id": job["id"], "status": 404, "body": json.dumps({"error": "not found"})}
    try:
        with LOCK:
            if u.path != "/api/status" and not ensure():
                return {"id": job["id"], "status": 503, "body": json.dumps({"error": "MetaTrader 5 is not open or not logged in on the agent computer"})}
            return {"id": job["id"], "status": 200, "body": json.dumps(fn(q))}
    except Exception as e:  # noqa: BLE001
        return {"id": job["id"], "status": 400, "body": json.dumps({"error": str(e)})}


# ------------------------------------------------------------------ relay connection
def http(method, url, data=None, timeout=40):
    req = urllib.request.Request(url, data=json.dumps(data).encode() if data is not None else None, method=method,
                                 headers={"Content-Type": "application/json", "User-Agent": "ChartPro-Agent/" + VERSION})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read() or b"null")


def main():
    print("ChartPro Agent", VERSION, "- keep this window open (you can minimise it).")
    cfg = load_cfg()
    base, key = cfg["relay"].rstrip("/"), urllib.parse.quote(cfg["key"])
    if ensure():
        a = mt5.account_info()
        log("MT5 connected:", a.server, "| server time offset", offset() // 3600, "h")
    last_hello, fails = 0, 0
    while True:
        try:
            if time.time() - last_hello > 60:
                with LOCK:
                    st = h_status({})
                http("POST", f"{base}/agent/hello?key={key}", st, timeout=15)
                if not last_hello:
                    log("Connected to relay", base)
                last_hello = time.time()
            jobs = http("GET", f"{base}/agent/poll?key={key}") or []
            if jobs:
                replies = [handle(j) for j in jobs]
                http("POST", f"{base}/agent/reply?key={key}", replies, timeout=30)
            fails = 0
        except urllib.error.HTTPError as e:
            fails += 1
            if e.code == 401:
                log("Relay refused the key. Fix 'key' in", CFG_FILE, "and restart.")
                time.sleep(30)
            else:
                log("Relay error", e.code)
                time.sleep(min(30, 2 * fails))
        except Exception as e:  # noqa: BLE001
            fails += 1
            log("Connection problem:", e)
            time.sleep(min(30, 2 * fails))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except Exception:
        traceback.print_exc()
        input("Press Enter to close")
