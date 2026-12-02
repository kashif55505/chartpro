# ChartPro: istemal ka tareeqa

ChartPro wahi data sources istemal karta hai jo TradingView karta hai:

| Market | Source | Kya chahiye |
|---|---|---|
| Crypto spot | Binance, Bybit, OKX, Coinbase | Kuch nahi, free |
| Crypto perpetual (BTCUSDT.P) | Bybit, OKX | Kuch nahi, free |
| Forex, Gold (XAUUSD), Silver (XAGUSD), Oil, Indices | OANDA | Free OANDA demo account ka API token |
| XM ke saare symbols | XM MT5 | Windows PC, MetaTrader 5 aur `chartpro_server.py` |

## 1) Shuru karna
1. `ChartPro.html` par double-click karein. Chrome ya Edge mein khulegi.
2. Binance ka BTCUSDT chart foran chalega.
3. Chart par koi bhi naam type karein (jaise `btc`, `eurusd`, `xau`).
   - Search mein **source** chun sakte hain: Binance, Bybit, OKX, Coinbase, OANDA ya MT5.
   - **Category** bhi chun sakte hain: Crypto, ya Forex · Metals · Oil.

**Agar koi exchange ka chart na khule:** kuch exchanges browser ko seedha data nahi dete. Is ka hal:
1. `chartpro_server.py` chalayen (neeche step 3).
2. ⚙ Settings mein "Local server" par **Connect** dabayen.
3. Ya seedha **http://127.0.0.1:8765** kholen.

Phir sab exchanges ka data server ke zariye aayega.

## 2) OANDA: Forex, Gold, Silver, Oil (free)
1. oanda.com par **demo (practice) account** banayen.
2. OANDA ke account portal mein **Manage API Access** kholen aur **token generate** karein.
3. ChartPro mein ⚙ Settings → OANDA kholen.
   - "Practice / demo" chunen aur token paste karein.
   - **Connect OANDA** dabayen.
4. Watchlist mein ye sab pehle se group bana kar rakhe hain. Connect hote hi in ki live prices aur din ka % change aa jata hai:
   - **Metals:** Gold (XAUUSD), Silver (XAGUSD), Platinum (XPTUSD), Palladium (XPDUSD), Copper (XCUUSD)
   - **Energy:** WTI Oil (WTICOUSD), Brent Oil (BCOUSD), Natural Gas (NATGASUSD)
   - **Agriculture:** Corn, Wheat, Soybeans, Sugar
   - **Crypto:** BTC, ETH, SOL, BNB, XRP, DOGE, ADA, PEPE, LINK, SUI

   Aur symbols ke liye search mein Metals / Energy / Agriculture / Crypto chunen. Watchlist ke ＋ se add karein.
   OANDA par kaunsi commodities milti hain, ye aapke OANDA region par depend karta hai.
5. Neeche account "OANDA account" chunen. Ab Buy/Sell, SL/TP, close aur pending orders OANDA account mein jayenge.
   - Qty **units** mein hai: EURUSD ke 1000 units = 0.01 lot, Gold ke 1 unit = 1 ounce.
   - Chart par SL/TP lines kheench kar badli ja sakti hain.

Note: OANDA har mulk mein account nahi kholta. Agar aapke mulk mein na khule to XM/MT5 wala tareeqa istemal karein.

## 3) Local server aur XM / MT5
`chartpro_server.py` do kaam karta hai:
- Block exchanges ka data browser tak pohnchata hai.
- XM MT5 se jorta hai.

**Sirf server (koi bhi computer):**
1. Python install karein (python.org). Install karte waqt "Add Python to PATH" par tick lagayen.
2. `ChartPro.html` aur `chartpro_server.py` ko **ek hi folder** mein rakhen.
3. Us folder mein Command Prompt kholen aur ye chalayen: `python chartpro_server.py`
4. Chrome mein **http://127.0.0.1:8765** kholen.

**XM ke saath (sirf Windows):**
1. XM ka **MT5** account chahiye. MT4 nahi chalega.
2. Command Prompt mein ye chalayen: `pip install MetaTrader5`
3. MetaTrader 5 kholen aur XM MT5 account mein login karein.
   - Tools → Options → Expert Advisors → **Allow algorithmic trading** on karein.
4. `python chartpro_server.py` chalayen. Wo khud XM se jur jayega.
5. Search mein MT5 chunen (GOLD, EURUSD, OIL…) aur neeche account "XM / MT5 account" rakhen.

**Hifazat:**
- Server sirf aapke PC (127.0.0.1) par chalta hai.
- XM ka password server ke paas nahi jata.
- OANDA token sirf aapke browser mein save hota hai.
- **Pehle demo account par test karein.**

## 4) Charts aur tools
- **Timeframes:** 1m se W tak. Chart left scroll karne par purani history khud load hoti hai.
- **Chart types:** Candles, Hollow, Heikin Ashi, Bars, Line, Area.
- **Indicators (ƒx):** MA, EMA, WMA, Bollinger, VWAP, Supertrend, RSI, MACD, Stochastic, ATR, Volume.
  - Legend mein ⚙ se setting aur rang badlen, ✕ se hata dein.
- **Drawing tools:** Trend line, Ray, Extended, Horizontal, Vertical, Arrow, Channel, Rectangle, Fib, Long/Short position, Price range, Text, Brush aur 🧲 Magnet.
  - Har symbol ki drawings alag save hoti hain.
- **Shortcuts:**
  - Alt+T trend line, Alt+H horizontal line, Alt+V vertical line, Alt+F fib, Alt+R rectangle, Alt+A alert
  - Del delete, Ctrl+Z undo, Ctrl+Y redo, Esc cancel
- **Alerts:** ⏰ dabayen, phir narangi (orange) line ko apni price par kheench kar le jayen.
- **Paper trading:** $10,000 demo, har source ke symbols par.
  - Risk % aur SL likhen to qty khud nikal aati hai.

## 5) Forex ki prices thodi alag kyun?
Forex ki koi ek central market nahi hoti. Is liye OANDA, XM aur doosre brokers ki prices mein thora farq hota hai. TradingView par bhi `OANDA:XAUUSD` aur `FXCM:XAUUSD` alag hote hain. Crypto mein bhi Binance aur Bybit ki price thodi alag hoti hai.

## 6) Agar ye platform doosre logon ke liye kholna ho
Apne istemal ke liye sab theek hai. Lekin website bana kar doosron ko data dikhane ke liye har source ki terms dekhni hongi.
- Crypto exchanges ka public data aam taur par khula hai.
- OANDA aur brokers se data partnership karni hogi, jaise TradingView ki hai.
