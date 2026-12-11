# Gurleen Trader (pehle ChartPro)

Ye TradingView jaisa analysis software hai, Windows ke liye. Koi account jorna nahi padta.
- **Charts:** Gold, Silver, Oil, Gas, Copper, Corn waghera ke futures (GC1!, SI1!, CL1!…), forex, indices aur saare crypto coins.
- **Tools:** TradingView jaise drawing tools, indicators aur alerts.

## Download
**Releases** section se `ChartPro-Setup-x.y.z.exe` download kar ke install karein. Ye sirf ek dafa karna hai.

Is ke baad jab bhi naya version aayega, app ke upar hara **"⬆ Update"** button aayega:
1. Us par click karein. Update download hoga.
2. **"Restart to update"** dabayen.

Dobara download ya install nahi karna padta.

## Update kaise bhejein (developer ke liye)
1. `src/` mein jo badalna hai badlen:
   - `1_core.js` chart
   - `1b_feeds.js` data sources
   - `1c_ind.js` indicators
   - `2_draw.js` drawing tools
   - `3_ui.js` screen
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
| `.github/workflows/release.yml` | Installer bana kar release karta hai |
| `relay/server.js` | Relay (Botkeep par) jo XM ka chart data apps tak pohnchata hai |
| `server/chartpro_agent.py` | ChartPro Agent: MT5 wale computer par chalta hai (Releases mein `.exe`) |
| `relay/scanner.js` | Signal scanner: VPS par 24/7 Ma'am ki strategy se Gold/BTC scan karta hai, Telegram par signal bhejta hai, app ke **Signals** panel mein dikhata hai |
| `server/update-relay.ps1` | VPS par relay update + scanner on (Telegram token ek dafa) |
| `GUIDE.md` | Istemal ka tareeqa (tools aur shortcuts) |

## Signals (scanner)
VPS par relay ke andar `relay/scanner.js` chalta hai. Har 5 second live price check karta hai (TP/SL hit, price setup zone mein), aur har 3m aur 5m candle band hote hi XM ke GOLD candles par rules lagata hai (SL = structure ka last swing high/low, 140 pips se door ho to trade skip) (BTC band hai; chahiye to scanner.json mein "symbols" mein BTCUSD daal dein). MT5 se sirf parhna hai: koi trade nahi, login kahin nahi jata, aur ye reads VPS ke apne MT5 terminal se hoti hain, XM ke server par koi extra bojh nahi:
breakdown/breakout ya fakeout → pullback → confirmation candle → signal (Entry, SL last swing, TP1 1:1, TP2 agle swing se 30 pips pehle).
SL 140 pips (Gold) se bara ho, ya PDH/PDL/session high-low beech mein ho, to signal nahi deta. Sydney ke ghante skip.

**Chalu karna (VPS par, ek dafa):**
1. Telegram mein @BotFather ko `/newbot` bhejein, bot ka token copy karein.
2. VPS par PowerShell (Administrator) mein: `irm https://raw.githubusercontent.com/kashif55505/chartpro/main/server/update-relay.ps1 | iex`
3. Token paste karein. Phir Telegram mein apne bot ko `/start` bhejein. `/stats` = win ratio.

App mein: **⚡ Signals** panel (Gold/BTC win ratio alag), aur XM chart (GOLD/BTCUSD) par har signal ki trade TradingView jaisi position ban kar dikhti hai: Entry, SL (laal), TP1 aur TP2 (hara), chalti trade right side tak, band trade ka nateeja (TP1/TP2/SL).

Settings `C:\GurleenTrader\relay\scanner.json` mein (timeframe, max SL, symbols waghera — default `relay/scanner.js` ke upar likhe hain).
