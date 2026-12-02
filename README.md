# ChartPro

Ye TradingView jaisa desktop software hai, Windows ke liye.
- **Charts:** live crypto charts (Binance, Bybit, OKX, Coinbase) aur OANDA ki commodities (Gold, Silver, Oil, Gas, Copper, Corn, Wheat…).
- **Tools:** drawing tools, indicators aur alerts.
- **Trading:** paper trading, OANDA account aur XM/MT5 account.

## Download
**Releases** section se `ChartPro-Setup-x.y.z.exe` download kar ke install karein. Ye sirf ek dafa karna hai.

Is ke baad jab bhi naya version aayega, app ke upar hara **"⬆ Update"** button aayega:
1. Us par click karein. Update download hoga.
2. **"Restart to update"** dabayen.

Dobara download ya install nahi karna padta.

## Update kaise bhejein (developer ke liye)
1. `src/` mein jo badalna hai badlen:
   - `1_core.js` chart aur data
   - `1b_feeds.js` exchanges aur OANDA
   - `2_draw.js` drawing tools
   - `3_app.js` screen
   - `4_trade.js` trading
   - `5_update.js` updates
2. `package.json` mein `"version"` barhayen, jaise `1.0.0` → `1.0.1`.
3. Commit kar ke `main` par push karein.

GitHub Actions khud Windows installer banata hai aur Release publish kar deta hai (5–10 minute).
- Sab users ke app mein update button aa jata hai.
- Agar version nahi barhaya to koi release nahi banegi.

GitHub par baith kar bhi file edit kar sakte hain: file kholen, ✏️ dabayen, badlen, aur "Commit changes" karein.

## Khud chalana (developer)
```
npm install
npm start          # app chalayen
npm run dist       # installer dist/ mein banayen (Windows par)
```

## Files
| File / folder | Kaam |
|---|---|
| `src/` | App ka asal code (HTML, CSS, JavaScript) |
| `build.js` | `src/` se `app/ChartPro.html` banata hai |
| `main.js`, `preload.js` | Desktop window aur khud-update |
| `server/chartpro_server.py` | XM / MetaTrader 5 ke liye (optional) |
| `.github/workflows/release.yml` | Installer bana kar release karta hai |
| `GUIDE.md` | Istemal ka tareeqa (OANDA token, XM, tools) |
