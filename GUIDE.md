# ChartPro: istemal ka tareeqa

Sirf analysis ka software hai. Koi account jorna nahi padta.

## Markets
- **Spot (XM demo, live):** XAUUSD Gold, XAGUSD Silver, USOIL, UKOIL, NATGAS, forex, indices (US30, US500…), stocks. Users ko kuch install ya login nahi karna.
- **Futures (bina account, ~10 min delayed, TradingView ki tarah):**
  - Metals: Gold GC1!, Silver SI1!, Copper HG1!, Platinum PL1!, Palladium PA1!
  - Energy: Crude Oil CL1!, Brent BZ1!, Natural Gas NG1!, Gasoline, Heating Oil
  - Agriculture: Corn, Wheat, Soybean, Coffee, Sugar, Cocoa, Cotton
- **Forex aur Indices:** EURUSD, GBPUSD, USDJPY, DXY, S&P 500, Nasdaq…
- **Crypto (live):** Binance, Bybit, OKX, Coinbase. Har coin chal jata hai.

Chart par koi bhi letter type karein (jaise `gold`, `gc`, `oil`, `btc`) to symbol search khul jata hai.

## Drawing tools
- **Left toolbar:** har button ke saath chhota teer (▸) hai. Us par click karne se us group ke saare tools khulte hain.
  - Groups: lines, fib, patterns, long/short, shapes, text aur emoji.
  - ☆ par click karne se tool **favorites bar** mein aa jata hai (chart ke neeche).
- **Line select karein:** upar floating toolbar aata hai, jis mein ye sab hai:
  - ✏️ rang
  - motaai (1–4px)
  - line ka pattern (solid / dashed / dotted)
  - ⚙ settings
  - 🔒 lock
  - 🗑 delete
  - ⋯ (clone, copy, hide, aage/peeche)
- **Right-click:** drawing ka menu khulta hai.
- **Double-click:** settings window khulti hai, jis mein Style, Text aur Coordinates ke tabs hain.
- **Object Tree** (right side, teesra icon): saari drawings aur indicators ki list, aur un ka hide/lock/delete.

## Shortcuts
- **Drawing tools:**
  - Alt+T trend line
  - Alt+H horizontal line
  - Alt+J horizontal ray
  - Alt+V vertical line
  - Alt+C cross line
  - Alt+F fib
  - Alt+Shift+R rectangle
- **Drawing ke saath kaam:**
  - Del: delete
  - Ctrl+Z / Ctrl+Y: undo / redo
  - Ctrl+C / Ctrl+V: copy / paste
  - Ctrl + drag: clone
  - Shift + click: measure
- **Chart:**
  - Alt+A: alert
  - Alt+R: chart reset
  - Shift+F: fullscreen
  - Koi number type karein (jaise `15`, `1D`) phir Enter: timeframe badal jata hai.

## Updates
Naya version aane par upar hara **Update** button aata hai. Click karein, phir **Restart to update** dabayen.

## XM spot charts ka setup (sirf owner, ek dafa)
ChartPro ka token app ke andar nahi hota. Wo ek chhote free backend (Cloudflare Worker) par rehta hai, aur app sirf us ka link jaanti hai.

**1. MetaApi**
- https://app.metaapi.cloud par account banayen.
- Accounts mein **Add account** karein aur XM demo daalein (MT5 ya MT4). Investor (read-only) password behtar hai.
- Status **Connected** hone ka intezaar karein.
- Account card se ye do cheezein note karein:
  - **Account access token**
  - **Account ID**
  - **Region** (jaise `london`)

**2. Cloudflare Worker (free)**
- https://dash.cloudflare.com par account banayen.
- **Workers & Pages** → **Create** → **Create Worker** dabayen. Naam `chartpro-data` rakhen aur **Deploy** dabayen.
- **Edit code** dabayen. Wahan ka saara code mita kar is repository ki `worker/worker.js` ka code paste karein, phir **Deploy** dabayen.
- Worker → **Settings** → **Variables and Secrets** mein ye teen add karein, phir **Deploy** dabayen:
  - `METAAPI_TOKEN` (Secret): token
  - `METAAPI_ACCOUNT_ID` (Secret): account ID
  - `METAAPI_REGION` (Text): region
- Browser mein `https://chartpro-data.<aapka-naam>.workers.dev/status` kholen. Wahan `"configured":true` aana chahiye.

**3. GitHub**
- Repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab → **New repository variable**
  - Name: `DATA_BACKEND`
  - Value: worker ka link (jaise `https://chartpro-data.xyz.workers.dev`)
- Agla version release hote hi har install mein XM charts khud aa jayenge.
- Jab tak naya version na aaye: Chart settings → **Data** mein link paste kar ke **Connect** dabayen.

**Note:** worker ka link jis ke paas bhi ho, wo us se sirf chart ka data le sakta hai. Orders, trading aur account ki maloomat worker rok deta hai.
