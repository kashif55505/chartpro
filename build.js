// Builds app/ChartPro.html (one self-contained page) from src/
const fs = require('fs');
const path = require('path');
const R = __dirname;
const read = f => fs.readFileSync(path.join(R, f), 'utf8');

const lib = read('node_modules/lightweight-charts/dist/lightweight-charts.standalone.production.js');
const css = read('src/style.css');
const js = ['1_core.js', '1b_feeds.js', '1c_ind.js','1d_sessions.js', '2_draw.js', '2b_tools.js', '2c_icons.js', '3_ui.js', '4_pen.js', '5_update.js', '6_signals.js'].map(f => read('src/' + f)).join('\n');
const version = JSON.parse(read('package.json')).version;
// URL of the ChartPro data backend (not a secret — the MetaApi token lives only on the backend)
const backend = process.env.DATA_BACKEND || 'http://52.162.34.255';   // Gurleen Trader VPS (relay on port 80)
if (backend) console.log('Data backend: ' + backend);

let out = read('src/template.html')
  .replace('/*CSS*/', () => css)
  .replace('<script>/*LIB*/</script>', () => '<script>' + lib.replace(/<\/script/g, '<\\/script') + '</script>')
  .replace('<script>/*APP*/</script>', () => `<script>const APP_VERSION = ${JSON.stringify(version)};\nconst DATA_BACKEND = ${JSON.stringify(backend)};\n${js}</script>`);

fs.mkdirSync(path.join(R, 'app'), { recursive: true });
fs.writeFileSync(path.join(R, 'app/ChartPro.html'), out);
fs.copyFileSync(path.join(R, 'src/icon.png'), path.join(R, 'app/icon.png'));
console.log(`built app/ChartPro.html v${version} (${(out.length / 1024).toFixed(0)} KB)`);
