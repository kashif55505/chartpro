# Gurleen Trader — one-time setup of the Windows VPS that runs MetaTrader 5 (XM) for all apps.
# Installs: Node.js + relay (port 80, starts with Windows), ChartPro Agent (starts when the admin user logs in),
# and downloads the MT5 installer to the desktop. The agent key is generated here and never leaves this machine.
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
$base = 'C:\GurleenTrader'; $user = if ($env:GT_USER) { $env:GT_USER } else { 'gurleen' }
New-Item -ItemType Directory -Force -Path $base, "$base\relay", "$base\agent" | Out-Null

# 1) Node.js (portable)
$nodeVer = 'v22.12.0'
if (-not (Test-Path "$base\node\node.exe")) {
  Invoke-WebRequest "https://nodejs.org/dist/$nodeVer/node-$nodeVer-win-x64.zip" -OutFile "$base\node.zip" -UseBasicParsing
  Expand-Archive "$base\node.zip" -DestinationPath $base -Force
  Rename-Item "$base\node-$nodeVer-win-x64" "$base\node"; Remove-Item "$base\node.zip"
}

# 2) relay
Invoke-WebRequest 'https://raw.githubusercontent.com/kashif55505/chartpro/main/relay/server.js' -OutFile "$base\relay\server.js" -UseBasicParsing
Invoke-WebRequest 'https://raw.githubusercontent.com/kashif55505/chartpro/main/relay/scanner.js' -OutFile "$base\relay\scanner.js" -UseBasicParsing
$keyFile = "$base\agent.key"
if (-not (Test-Path $keyFile)) { ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')) | Set-Content $keyFile -NoNewline }
$key = (Get-Content $keyFile -Raw).Trim()
@"
@echo off
set PORT=80
set AGENT_KEY=$key
cd /d $base\relay
:loop
"$base\node\node.exe" server.js >> "$base\relay\relay.log" 2>&1
timeout /t 5 /nobreak >nul
goto loop
"@ | Set-Content "$base\relay\start-relay.cmd" -Encoding ASCII
$a = New-ScheduledTaskAction -Execute 'cmd.exe' -Argument "/c `"$base\relay\start-relay.cmd`""
$t = New-ScheduledTaskTrigger -AtStartup
$s = New-ScheduledTaskSettingsSet -ExecutionTimeLimit 0 -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries
Register-ScheduledTask -TaskName 'GurleenTrader Relay' -Action $a -Trigger $t -Settings $s -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
Start-ScheduledTask -TaskName 'GurleenTrader Relay'
if (-not (Get-NetFirewallRule -DisplayName 'GurleenTrader Relay 80' -ErrorAction SilentlyContinue)) {
  New-NetFirewallRule -DisplayName 'GurleenTrader Relay 80' -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow | Out-Null
}

# 3) agent (needs the user's desktop session, where MetaTrader 5 runs)
Invoke-WebRequest 'https://github.com/kashif55505/chartpro/releases/latest/download/ChartPro-Agent.exe' -OutFile "$base\agent\ChartPro-Agent.exe" -UseBasicParsing
@{ relay = 'http://127.0.0.1:80'; key = $key } | ConvertTo-Json | Set-Content "$base\agent\agent.json" -Encoding ASCII
$a2 = New-ScheduledTaskAction -Execute "$base\agent\ChartPro-Agent.exe" -WorkingDirectory "$base\agent"
$t2 = New-ScheduledTaskTrigger -AtLogOn -User $user
$s2 = New-ScheduledTaskSettingsSet -ExecutionTimeLimit 0 -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries
$p2 = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'GurleenTrader Agent' -Action $a2 -Trigger $t2 -Settings $s2 -Principal $p2 -Force | Out-Null

# 4) MT5 installer on the admin's desktop (XM build, generic MetaTrader 5 as a fallback)
$desk = "C:\Users\Public\Desktop"
try { Invoke-WebRequest 'https://download.mql5.com/cdn/web/xm.global.ltd/mt5/xmglobal5setup.exe' -OutFile "$desk\XM-MT5-Setup.exe" -UseBasicParsing }
catch { Invoke-WebRequest 'https://download.mql5.com/cdn/web/metaquotes.software.corp/mt5/mt5setup.exe' -OutFile "$desk\MT5-Setup.exe" -UseBasicParsing }

Start-Sleep 3
try { $h = Invoke-WebRequest 'http://127.0.0.1:80/health' -UseBasicParsing -TimeoutSec 10; "RELAY OK: $($h.Content)" } catch { "RELAY NOT RESPONDING YET: $($_.Exception.Message)" }
"SETUP DONE"
