# ChartPro: istemal ka tareeqa

Sirf analysis ka software hai. Koi account jorna nahi padta.

## Markets
- **XM (live):** XAUUSD Gold, XAGUSD Silver, USOIL, UKOIL, NATGAS, forex, indices, stocks. Ye ek hamesha-on computer/VPS ke MT5 se aate hain. Users ko kuch install ya login nahi karna.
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

## XM charts ka setup (sirf owner, ek dafa)
```
[Windows VPS: MT5 (XM login) + ChartPro-Agent.exe] ──► [Botkeep: relay] ──► [har ChartPro]
```
Aap ka XM login sirf VPS ke MT5 mein rehta hai. App, Botkeep ya GitHub par kahin nahi.

**1. Botkeep par relay**
- botkeep.cloud par **New server** banayen.
  - **Runtime:** Node.js 22
  - **Source:** GitHub, repository `kashif55505/chartpro`, branch `main`
  - **Start command:** `node relay/server.js`
- **Environment Variables** mein ek variable banayen:
  - Name: `AGENT_KEY`
  - Value: koi lamba random code, jaise `k8Q2-…`, kam az kam 20 akshar. Ise kisi ko na batayen.
- Deploy karein. Phir server ka web address (jaise `https://xxxx.bot-keep.xyz`) browser mein kholen. Wahan `{"ok":true,"agent":false}` aana chahiye.

**2. Windows VPS (jaise Azure ka free B1s)**
- **MT5:** XM ki website se MT5 install karein, demo mein login karein aur khula chhor dein.
- **Agent:** GitHub Releases se `ChartPro-Agent.exe` download kar ke chalayen.
  - Pehli dafa ye do cheezen poochega: relay ka address, aur wohi `AGENT_KEY`.
  - Window khuli rehne dein, minimize kar sakte hain.
- Relay ka address dobara kholen. Ab `"agent":true,"mt5":true` aana chahiye.
- **RDP window band karne ka sahi tareeqa:** sirf ✕ se band karein. Ye Windows ko sign out nahi karta, is liye MT5 aur Agent chalte rehte hain. **Sign out mat karein.**

**3. GitHub**
- Repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** → **New repository variable**
  - Name: `DATA_BACKEND`
  - Value: relay ka address
- Agle release se har ChartPro mein ye address khud aa jayega.
- Tab tak kisi bhi laptop par: Chart settings → **Data** → relay address → **Connect**.

Agar VPS ya MT5 band ho jaye to sirf XM ke charts rukte hain. Crypto aur futures chalte rehte hain.
