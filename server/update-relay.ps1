# Gurleen Trader — update the relay on the VPS and switch on the signal scanner.
# Run once on the VPS, in PowerShell as Administrator:
#   irm https://raw.githubusercontent.com/kashif55505/chartpro/main/server/update-relay.ps1 | iex
# It downloads the newest relay (server.js + scanner.js), asks once for the Telegram bot token,
# and restarts the relay. Signals then run 24/7 on the VPS, even when no app is open.
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
$dir = 'C:\GurleenTrader\relay'
if (-not (Test-Path $dir)) { throw "Relay folder $dir not found - run vps-setup.ps1 first" }
$branch = if ($env:GT_BRANCH) { $env:GT_BRANCH } else { 'main' }   # e.g. $env:GT_BRANCH='signals-scanner' to install before the merge
$raw = "https://raw.githubusercontent.com/kashif55505/chartpro/$branch/relay"
foreach ($f in 'server.js', 'scanner.js') { Invoke-WebRequest "$raw/$f" -OutFile "$dir\$f" -UseBasicParsing; "Downloaded $f" }

$cfg = "$dir\scanner.json"
$hasToken = $false
if (Test-Path $cfg) { try { $hasToken = [bool]((Get-Content $cfg -Raw | ConvertFrom-Json).telegram.token) } catch {} }
if (-not $hasToken) {
  $tok = Read-Host 'Telegram bot token (BotFather se). Abhi nahi hai to Enter dabayen'
  $code = Read-Host 'Private code (doosre log /start CODE se hi judenge). Khali chhorein to sirf pehla /start wala judega'
  @{ telegram = @{ token = $tok.Trim(); code = $code.Trim(); chats = @() } } | ConvertTo-Json -Depth 5 | Set-Content $cfg -Encoding ASCII
  "Saved $cfg"
}

# restart the relay: start-relay.cmd runs it again after 5 seconds
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Sleep 10
try { $s = Invoke-WebRequest 'http://127.0.0.1:80/api/signals' -UseBasicParsing -TimeoutSec 10; "SCANNER OK: $($s.Content.Substring(0, [Math]::Min(160, $s.Content.Length)))" }
catch { "SCANNER NOT RESPONDING YET: $($_.Exception.Message)" }
"Ab Telegram mein apne bot ko /start bhejein."
