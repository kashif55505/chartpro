"""
ChartPro local server
  * serves ChartPro.html at http://127.0.0.1:8765
  * passes public market data from exchanges that block browsers (Bybit, OKX,
    Coinbase, Binance) through to the page
  * optional: connects to MetaTrader 5 (XM MT5 or any MT5 broker) for symbols,
    charts and trading

Run (any OS, Python 3.9+):
  python chartpro_server.py
For XM / MT5 (Windows only):
  pip install MetaTrader5
  open MetaTrader 5, log in to your XM **MT5** account, and enable
  Tools > Options > Expert Advisors > "Allow algorithmic trading".

The bridge only listens on 127.0.0.1, so nothing outside your own PC can
reach it. Your MT5 password never passes through it - you log in inside MT5.
"""
import json
import os
import ssl
import urllib.request
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

try:
    import MetaTrader5 as mt5
except ImportError:
    mt5 = None

# public market-data hosts the page may fetch through /proxy (nothing else)
PROXY_HOSTS = {"api.binance.com", "data-api.binance.vision", "api1.binance.com", "api3.binance.com",
               "api.bybit.com", "www.okx.com", "api.exchange.coinbase.com"}

HOST, PORT = "127.0.0.1", int(os.environ.get("BRIDGE_PORT", "8765"))
HERE = os.path.dirname(os.path.abspath(__file__))
LOCK = threading.Lock()
MAGIC = 260101

TF = {} if mt5 is None else {
    "1m": mt5.TIMEFRAME_M1, "3m": mt5.TIMEFRAME_M3, "5m": mt5.TIMEFRAME_M5,
    "15m": mt5.TIMEFRAME_M15, "30m": mt5.TIMEFRAME_M30, "1h": mt5.TIMEFRAME_H1,
    "2h": mt5.TIMEFRAME_H2, "4h": mt5.TIMEFRAME_H4, "1d": mt5.TIMEFRAME_D1,
    "1w": mt5.TIMEFRAME_W1,
}


def ensure():
    """Attach to the running MT5 terminal (re-attach if it was restarted)."""
    if mt5 is None:
        return False
    if mt5.terminal_info() is None:
        mt5.initialize()
    return mt5.account_info() is not None


def err(msg):
    code, text = mt5.last_error()
    return f"{msg} ({code}: {text})"


def filling(info):
    fm = info.filling_mode
    if fm & 1:
        return mt5.ORDER_FILLING_FOK
    if fm & 2:
        return mt5.ORDER_FILLING_IOC
    return mt5.ORDER_FILLING_RETURN


def side_of(t):
    return "buy" if t in (mt5.ORDER_TYPE_BUY, mt5.ORDER_TYPE_BUY_LIMIT, mt5.ORDER_TYPE_BUY_STOP) else "sell"


ORDER_KIND = {} if mt5 is None else {
    mt5.ORDER_TYPE_BUY_LIMIT: "limit", mt5.ORDER_TYPE_SELL_LIMIT: "limit",
    mt5.ORDER_TYPE_BUY_STOP: "stop", mt5.ORDER_TYPE_SELL_STOP: "stop",
}


def send(req):
    r = mt5.order_send(req)
    if r is None:
        raise RuntimeError(err("order_send failed"))
    if r.retcode not in (mt5.TRADE_RETCODE_DONE, mt5.TRADE_RETCODE_PLACED, mt5.TRADE_RETCODE_DONE_PARTIAL):
        raise RuntimeError(f"{r.comment} (retcode {r.retcode})")
    return {"ok": True, "order": r.order, "deal": r.deal, "price": r.price, "comment": r.comment}


# ---------------------------------------------------------------- handlers
def h_status(q, b):
    if mt5 is None:
        return {"server": True, "connected": False, "error": "MetaTrader5 Python package not installed (pip install MetaTrader5, Windows only)"}
    if not ensure():
        return {"server": True, "connected": False, "error": "MT5 terminal not running or not logged in"}
    a = mt5.account_info()
    return {"server": True, "connected": True, "login": a.login, "server": a.server, "name": a.name, "currency": a.currency}


def h_symbols(q, b):
    syms = mt5.symbols_get() or []
    out = [{"name": s.name, "digits": s.digits, "desc": s.description, "path": s.path,
            "contract": s.trade_contract_size, "vmin": s.volume_min, "vstep": s.volume_step}
           for s in syms if s.visible or len(syms) < 2000]
    return {"symbols": out}


def h_candles(q, b):
    sym = q["symbol"][0]
    tf = TF.get(q.get("tf", ["1h"])[0], mt5.TIMEFRAME_H1)
    n = min(int(q.get("count", ["1000"])[0]), 5000)
    mt5.symbol_select(sym, True)
    if "end" in q:
        end = datetime.fromtimestamp(int(q["end"][0]) - 1, tz=timezone.utc)
        rates = mt5.copy_rates_from(sym, tf, end, n)
    else:
        rates = mt5.copy_rates_from_pos(sym, tf, 0, n)
    if rates is None:
        raise RuntimeError(err(f"No data for {sym}"))
    return {"candles": [{"time": int(r["time"]), "open": float(r["open"]), "high": float(r["high"]),
                         "low": float(r["low"]), "close": float(r["close"]),
                         "volume": float(r["tick_volume"])} for r in rates]}


def h_tick(q, b):
    t = mt5.symbol_info_tick(q["symbol"][0])
    if t is None:
        raise RuntimeError(err("No tick"))
    return {"bid": t.bid, "ask": t.ask, "last": t.last, "time": t.time}


def h_account(q, b):
    a = mt5.account_info()
    if a is None:
        raise RuntimeError(err("Not logged in"))
    return {"login": a.login, "server": a.server, "name": a.name, "currency": a.currency,
            "balance": a.balance, "equity": a.equity, "margin": a.margin,
            "margin_free": a.margin_free, "leverage": a.leverage}


def h_positions(q, b):
    pos = [{"id": p.ticket, "symbol": p.symbol, "side": "buy" if p.type == mt5.POSITION_TYPE_BUY else "sell",
            "qty": p.volume, "entry": p.price_open, "price_current": p.price_current,
            "sl": p.sl or None, "tp": p.tp or None, "profit": p.profit + p.swap, "time": p.time * 1000}
           for p in (mt5.positions_get() or [])]
    ords = [{"id": o.ticket, "symbol": o.symbol, "side": side_of(o.type), "type": ORDER_KIND.get(o.type, "pending"),
             "qty": o.volume_current, "price": o.price_open, "sl": o.sl or None, "tp": o.tp or None}
            for o in (mt5.orders_get() or [])]
    return {"positions": pos, "orders": ords}


def h_history(q, b):
    days = int(q.get("days", ["30"])[0])
    deals = mt5.history_deals_get(datetime.now() - timedelta(days=days), datetime.now() + timedelta(days=1)) or []
    out = []
    for d in deals:
        if d.entry != mt5.DEAL_ENTRY_OUT or not d.symbol:
            continue
        out.append({"id": d.ticket, "symbol": d.symbol, "side": "sell" if d.type == mt5.DEAL_TYPE_BUY else "buy",
                    "qty": d.volume, "entry": None, "exit": d.price, "pnl": d.profit + d.swap + d.commission,
                    "closed": d.time * 1000, "reason": d.comment})
    out.sort(key=lambda x: -x["closed"])
    return {"deals": out[:300]}


def h_order(q, b):
    sym = b["symbol"]
    info = mt5.symbol_info(sym)
    if info is None:
        raise RuntimeError(f"Unknown symbol {sym}")
    mt5.symbol_select(sym, True)
    tk = mt5.symbol_info_tick(sym)
    buy = b["side"] == "buy"
    kind = b.get("type", "market")
    req = {"symbol": sym, "volume": float(b["volume"]), "deviation": 20, "magic": MAGIC,
           "comment": "ChartPro", "type_time": mt5.ORDER_TIME_GTC, "type_filling": filling(info)}
    if b.get("sl"):
        req["sl"] = float(b["sl"])
    if b.get("tp"):
        req["tp"] = float(b["tp"])
    if kind == "market":
        req.update(action=mt5.TRADE_ACTION_DEAL, type=mt5.ORDER_TYPE_BUY if buy else mt5.ORDER_TYPE_SELL,
                   price=tk.ask if buy else tk.bid)
    else:
        t = {("limit", True): mt5.ORDER_TYPE_BUY_LIMIT, ("limit", False): mt5.ORDER_TYPE_SELL_LIMIT,
             ("stop", True): mt5.ORDER_TYPE_BUY_STOP, ("stop", False): mt5.ORDER_TYPE_SELL_STOP}[(kind, buy)]
        req.update(action=mt5.TRADE_ACTION_PENDING, type=t, price=float(b["price"]),
                   type_filling=mt5.ORDER_FILLING_RETURN)
    return send(req)


def h_close(q, b):
    tid = int(b["ticket"])
    ps = mt5.positions_get(ticket=tid)
    if not ps:
        raise RuntimeError("Position not found")
    p = ps[0]
    info = mt5.symbol_info(p.symbol)
    tk = mt5.symbol_info_tick(p.symbol)
    buy = p.type == mt5.POSITION_TYPE_BUY
    return send({"action": mt5.TRADE_ACTION_DEAL, "symbol": p.symbol, "volume": p.volume, "position": tid,
                 "type": mt5.ORDER_TYPE_SELL if buy else mt5.ORDER_TYPE_BUY, "price": tk.bid if buy else tk.ask,
                 "deviation": 20, "magic": MAGIC, "comment": "ChartPro close",
                 "type_time": mt5.ORDER_TIME_GTC, "type_filling": filling(info)})


def h_modify(q, b):
    tid = int(b["ticket"])
    ps = mt5.positions_get(ticket=tid)
    if ps:
        p = ps[0]
        return send({"action": mt5.TRADE_ACTION_SLTP, "symbol": p.symbol, "position": tid,
                     "sl": float(b.get("sl") or 0), "tp": float(b.get("tp") or 0)})
    os_ = mt5.orders_get(ticket=tid)
    if os_:
        o = os_[0]
        return send({"action": mt5.TRADE_ACTION_MODIFY, "order": tid, "symbol": o.symbol,
                     "price": float(b.get("price") or o.price_open), "sl": float(b.get("sl") or 0),
                     "tp": float(b.get("tp") or 0), "type_time": mt5.ORDER_TIME_GTC})
    raise RuntimeError("Ticket not found")


def h_cancel(q, b):
    return send({"action": mt5.TRADE_ACTION_REMOVE, "order": int(b["ticket"])})


ROUTES = {"/status": h_status, "/symbols": h_symbols, "/candles": h_candles, "/tick": h_tick,
          "/account": h_account, "/positions": h_positions, "/history": h_history,
          "/order": h_order, "/close": h_close, "/modify": h_modify, "/cancel": h_cancel}


class H(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def reply(self, code, obj, ctype="application/json"):
        data = obj if isinstance(obj, bytes) else json.dumps(obj).encode()
        self.send_response(code)
        self.cors()
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def handle_any(self, body):
        u = urlparse(self.path)
        if u.path in ("/", "/index.html", "/ChartPro.html"):
            f = os.path.join(HERE, "ChartPro.html")
            if os.path.exists(f):
                return self.reply(200, open(f, "rb").read(), "text/html; charset=utf-8")
            return self.reply(404, {"error": "Put ChartPro.html next to mt5_bridge.py"})
        if u.path == "/proxy":
            return self.proxy(parse_qs(u.query).get("url", [""])[0])
        fn = ROUTES.get(u.path)
        if not fn:
            return self.reply(404, {"error": "not found"})
        try:
            with LOCK:
                if u.path != "/status" and not ensure():
                    return self.reply(503, {"error": "MT5 terminal not running or not logged in"})
                return self.reply(200, fn(parse_qs(u.query), body))
        except Exception as e:  # noqa: BLE001
            return self.reply(400, {"error": str(e)})

    def proxy(self, url):
        t = urlparse(url)
        if t.scheme != "https" or t.hostname not in PROXY_HOSTS:
            return self.reply(403, {"error": "host not allowed"})
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "ChartPro/1.0", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=15, context=ssl.create_default_context()) as r:
                return self.reply(r.status, r.read())
        except urllib.error.HTTPError as e:
            return self.reply(e.code, e.read() or b"{}")
        except Exception as e:  # noqa: BLE001
            return self.reply(502, {"error": str(e)})

    def do_GET(self):
        self.handle_any({})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            return self.reply(400, {"error": "bad json"})
        self.handle_any(body)

    def log_message(self, fmt, *args):
        if "/proxy" in self.path or "/candles" in self.path or "/positions" in self.path or "/account" in self.path or "/tick" in self.path:
            return
        sys.stderr.write("%s  %s\n" % (time.strftime("%H:%M:%S"), fmt % args))


if __name__ == "__main__":
    if mt5 is None:
        print("MetaTrader5 package not installed - running without XM/MT5 (charts + exchange data only).")
    elif ensure():
        a = mt5.account_info()
        print(f"Connected to MT5: {a.login} @ {a.server}  ({a.name})")
    else:
        print("WARNING: MetaTrader 5 is not open / not logged in yet. Open it and log in; the bridge will attach automatically.")
    print(f"ChartPro server running on http://{HOST}:{PORT}   (Ctrl+C to stop)")
    ThreadingHTTPServer((HOST, PORT), H).serve_forever()
