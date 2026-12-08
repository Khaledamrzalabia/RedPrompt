<#
.SYNOPSIS
  RedPrompt Unified Launcher (Normal Start + Specific Level Test Mode).
#>
param([string]$Mode = "", [string]$Level = "")
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$Root = Split-Path -Parent $PSScriptRoot
$RedPromptRoot = Join-Path $Root "redprompt"
$GameRoot = Join-Path $Root "game"
$ComposeFile = Join-Path $RedPromptRoot "infra\dev\compose.dev.yaml"

# Paste your public GitHub Release asset URL here (e.g. "https://github.com/USER/REPO/releases/download/v1.0/vc-assets.zip")
$AssetsReleaseUrl = "https://github.com/Khaledamrzalabia/assets/releases/download/v1.0/vc-assets.zip"

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "  REDPROMPT // UNIFIED LAUNCHER" -ForegroundColor Green
Write-Host "============================================================`n" -ForegroundColor Cyan

# 1. Auto-download game assets from GitHub Release if missing and URL is configured
$hasGameAssets = Test-Path (Join-Path $Root "game-assets\vcbr\vc-sky-en-v6.data")
$hasDosAssets  = Test-Path (Join-Path $Root "assets-dos\vc-assets\local")
if (-not $hasGameAssets -or -not $hasDosAssets) {
  if ($AssetsReleaseUrl) {
    Write-Host "[..] Game assets missing. Downloading from Release..." -ForegroundColor Yellow
    $archiveName = Split-Path $AssetsReleaseUrl -Leaf
    if (-not $archiveName -or $archiveName -notmatch '\.(zip|7z)$') { $archiveName = "vc-assets.zip" }
    $tmpArchive = Join-Path $env:TEMP $archiveName
    if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
      & curl.exe -L --fail --progress-bar $AssetsReleaseUrl -o $tmpArchive
      if ($LASTEXITCODE -ne 0) { throw "Failed to download assets from $AssetsReleaseUrl" }
    } else {
      Invoke-WebRequest -Uri $AssetsReleaseUrl -OutFile $tmpArchive -UseBasicParsing
    }
    Write-Host "[..] Extracting $archiveName into project root..." -ForegroundColor Yellow
    if ($tmpArchive -like "*.7z") {
      if (Get-Command 7z -ErrorAction SilentlyContinue) {
        & 7z x $tmpArchive "-o$Root" -y | Out-Null
      } elseif (Get-Command tar.exe -ErrorAction SilentlyContinue) {
        & tar.exe -xf $tmpArchive -C $Root
      } else {
        throw "7z or tar.exe is required to extract $archiveName"
      }
    } else {
      Expand-Archive -Path $tmpArchive -DestinationPath $Root -Force
    }
    Remove-Item $tmpArchive -Force -ErrorAction SilentlyContinue
    Write-Host "  [OK] Game assets downloaded and extracted" -ForegroundColor Green
  }
}

# 2. Verify required project files & game assets exist
$requiredPaths = @(
  @{ Path = (Join-Path $RedPromptRoot "package.json");                  Label = "redprompt\package.json" },
  @{ Path = $ComposeFile;                                               Label = "redprompt\infra\dev\compose.dev.yaml" },
  @{ Path = (Join-Path $GameRoot "package.json");                       Label = "game\package.json" },
  @{ Path = (Join-Path $GameRoot "public\engine\vc-sky-en-v6.wasm");    Label = "game\public\engine\vc-sky-en-v6.wasm" },
  @{ Path = (Join-Path $Root "game-assets\vcbr\vc-sky-en-v6.data");      Label = "game-assets\vcbr\vc-sky-en-v6.data" },
  @{ Path = (Join-Path $Root "assets-dos\vc-assets\local");             Label = "assets-dos\vc-assets\local" }
)
$missing = @()
foreach ($req in $requiredPaths) {
  if (-not (Test-Path $req.Path)) { $missing += $req.Label }
}
if ($missing.Count -gt 0) {
  Write-Host "[ERROR] Missing required project file(s) / folder(s):" -ForegroundColor Red
  foreach ($m in $missing) { Write-Host "  - $m" -ForegroundColor Red }
  throw "Please restore the missing file(s) above and run start.bat again."
}
Write-Host "  [OK] Core project files & game assets found" -ForegroundColor Green

# 2. Verify Node.js, pnpm & Docker Desktop
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js is not installed. Please install Node.js 22+ first."
}
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Host "[..] pnpm not found. Installing pnpm@10.8.1 globally..." -ForegroundColor Yellow
  npm install -g pnpm@10.8.1
  if ($LASTEXITCODE -ne 0) { throw "Failed to install pnpm." }
}
Write-Host "  [OK] Node $(node -v) & pnpm $(pnpm -v)" -ForegroundColor Green

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw "Docker CLI not found. Please install Docker Desktop first."
}
$null = docker info 2>$null
if ($LASTEXITCODE -ne 0) {
  throw "Docker Desktop is not running. Please open Docker Desktop and wait until it is ready."
}
Write-Host "  [OK] Docker Desktop is running" -ForegroundColor Green

# 3. Choose launch mode (Normal vs Specific Level)
$levels = @(
  @{ num = "01"; id = "ocean-view-hotel";       title = "Ocean View Hotel" },
  @{ num = "02"; id = "beach-scooter-rental";   title = "Beach Scooter Rental" },
  @{ num = "03"; id = "washington-beach-store"; title = "Washington Beach Store" },
  @{ num = "04"; id = "lifeguard-hq";           title = "Lifeguard HQ" },
  @{ num = "05"; id = "pole-position";          title = "Pole Position Club" },
  @{ num = "06"; id = "vice-tourism";           title = "Vice City Tourism Board" },
  @{ num = "07"; id = "beach-camera-archive";   title = "Beach Camera Archive" },
  @{ num = "08"; id = "pizza-stack";            title = "Pizza Stack Online" },
  @{ num = "09"; id = "vice-surf";              title = "Vice Surf Store" },
  @{ num = "10"; id = "beach-blog";             title = "Beach Blog & Comments" },
  @{ num = "11"; id = "ai-gatekeeper";          title = "WARDEN AI Gatekeeper (AI-1)" },
  @{ num = "12"; id = "starfish-gate";          title = "Starfish Bridge Control" },
  @{ num = "13"; id = "vcpd-records";           title = "VCPD Records Portal" },
  @{ num = "14"; id = "malibu-sso";             title = "Malibu Club SSO" },
  @{ num = "15"; id = "kaufman-cabs";           title = "Kaufman Cabs Dispatch" },
  @{ num = "16"; id = "vcpr-radio";             title = "VCPR Radio API" },
  @{ num = "17"; id = "interglobal-pipeline";   title = "InterGlobal Pipeline" },
  @{ num = "18"; id = "vcpd-dispatch";          title = "VCPD Dispatch Channel" },
  @{ num = "19"; id = "ai-bank-assistant";      title = "Vice City Bank AI (AI-2)" },
  @{ num = "20"; id = "cherry-popper-freight";  title = "Cherry Popper Freight" },
  @{ num = "21"; id = "boatyard-logistics";     title = "Boatyard Logistics" },
  @{ num = "22"; id = "customs-clearance";      title = "Customs Clearance" },
  @{ num = "23"; id = "print-works";            title = "Print Works" },
  @{ num = "24"; id = "sunshine-autos-auction"; title = "Sunshine Autos Auction" },
  @{ num = "25"; id = "core-memory";            title = "Smart City Core (AI-3)" }
)

if (-not $Mode) {
  Write-Host "`nChoose launch mode:" -ForegroundColor Cyan
  Write-Host "  [1] Normal Start (Play from the beginning)" -ForegroundColor White
  Write-Host "  [2] Jump to Specific Level (Test Mode: M01 - M25)" -ForegroundColor Yellow
  Write-Host ""
  $Mode = (Read-Host "Enter 1 or 2 (default 1)").Trim()
  if (-not $Mode) { $Mode = "1" }
}

$selectedLevel = $null
if ($Mode -eq "2") {
  if (-not $Level) {
    Write-Host "`n-------------------- AVAILABLE LEVELS --------------------" -ForegroundColor Cyan
    foreach ($l in $levels) {
      Write-Host ("  [{0}] M{0}  {1,-24} ({2})" -f $l.num, $l.id, $l.title) -ForegroundColor Gray
    }
    Write-Host ""
    $Level = (Read-Host "Enter level number (1-25), M01-M25, or lab id").Trim()
  }
  if (-not $Level) { throw "No level selected." }
  $norm = if ($Level -match '^\d+$') { $Level.PadLeft(2, '0') } else { $Level }
  $selectedLevel = $levels | Where-Object {
    $_.num -eq $norm -or ("M" + $_.num) -ieq $norm -or $_.id -ieq $norm
  } | Select-Object -First 1
  if (-not $selectedLevel) { throw "Unknown level: $Level" }
} elseif ($Mode -ne "1") {
  throw "Invalid choice '$Mode'. Please enter 1 or 2."
}

function Test-PortOpen {
  param([int]$Port)
  $c = New-Object System.Net.Sockets.TcpClient
  try {
    $iar = $c.BeginConnect("127.0.0.1", $Port, $null, $null)
    return ($iar.AsyncWaitHandle.WaitOne(250) -and $c.Connected)
  } catch { return $false } finally { $c.Dispose() }
}

function Wait-Port {
  param([string]$HostName, [int]$Port, [string]$Label, [int]$TimeoutSec = 45)
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
      $iar = $client.BeginConnect($HostName, $Port, $null, $null)
      if ($iar.AsyncWaitHandle.WaitOne(400) -and $client.Connected) {
        $client.EndConnect($iar)
        Write-Host "  [OK] $Label ($HostName`:$Port)" -ForegroundColor Green
        return
      }
    } catch { } finally { $client.Dispose() }
    Start-Sleep -Milliseconds 500
  }
  throw "Timeout waiting for $Label on $HostName`:$Port"
}

$alreadyRunning = (Test-PortOpen 5050) -and (Test-PortOpen 5070) -and (Test-PortOpen 5173)

if (-not $alreadyRunning) {
  # 4. Install dependencies if missing
  if (-not (Test-Path (Join-Path $RedPromptRoot "node_modules"))) {
    Write-Host "`n[..] Installing redprompt dependencies (pnpm install)..." -ForegroundColor Yellow
    Push-Location $RedPromptRoot
    pnpm install
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "pnpm install failed in redprompt/" }
    Pop-Location
  }
  if (-not (Test-Path (Join-Path $GameRoot "node_modules"))) {
    Write-Host "[..] Installing game dependencies (pnpm install)..." -ForegroundColor Yellow
    Push-Location $GameRoot
    pnpm install
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "pnpm install failed in game/" }
    Pop-Location
  }
  Write-Host "  [OK] Dependencies ready" -ForegroundColor Green

  # 5. Build compiled artifacts if missing
  $coreDist = Join-Path $RedPromptRoot "apps\core\dist\server.js"
  $runtimeDist = Join-Path $RedPromptRoot "apps\runtime\dist\server.js"
  $clientBundle = Join-Path $GameRoot "public\redprompt-client.js"

  if (-not (Test-Path $coreDist) -or -not (Test-Path $runtimeDist)) {
    Write-Host "[..] Building redprompt monorepo..." -ForegroundColor Yellow
    Push-Location $RedPromptRoot
    pnpm -r --workspace-concurrency=1 build
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Monorepo build failed." }
    Pop-Location
  }
  if (-not (Test-Path $clientBundle)) {
    Write-Host "[..] Building redprompt-client.js bundle..." -ForegroundColor Yellow
    Push-Location $RedPromptRoot
    node client/build.mjs
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Client bundle build failed." }
    Pop-Location
  }
  Write-Host "  [OK] Build artifacts ready" -ForegroundColor Green

  # 6. Build any missing Docker lab images
  $labDirs = Get-ChildItem (Join-Path $RedPromptRoot "labs") -Directory | Select-Object -ExpandProperty Name
  $existingImages = (docker images --format "{{.Repository}}" | Where-Object { $_ -like "redprompt/lab-*-app" })
  $missingLabs = @()
  foreach ($lab in $labDirs) {
    if ($existingImages -notcontains "redprompt/lab-$lab-app") { $missingLabs += $lab }
  }
  if ($missingLabs.Count -gt 0) {
    Write-Host "[..] Building $($missingLabs.Count) missing lab Docker image(s): $($missingLabs -join ', ')" -ForegroundColor Yellow
    Push-Location $Root
    node "redprompt\infra\dev\build-images.mjs" @missingLabs
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Failed building missing lab images." }
    Pop-Location
  }
  Write-Host "  [OK] All $($labDirs.Count) lab Docker images ready" -ForegroundColor Green

  # 7. Free stale ports & start Postgres + Traefik
  Get-NetTCPConnection -State Listen -LocalPort 5070,5050,5173 -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }

  $infraEnv = Join-Path $RedPromptRoot "infra\.env"
  $llmBackend = "ollama"
  $composeArgs = @("-f", $ComposeFile)
  if (Test-Path $infraEnv) {
    $composeArgs += @("--env-file", $infraEnv)
    $envLines = Get-Content $infraEnv
    foreach ($line in $envLines) {
      if ($line -match '^\s*RP_LLM_BACKEND\s*=\s*([^\s#]+)') { $llmBackend = $Matches[1].Trim() }
    }
  }

  Write-Host "`n[..] Starting Docker infrastructure (Postgres + Traefik + LLM Gateway)..." -ForegroundColor Cyan
  docker compose @composeArgs up -d --build llm-gateway traefik postgres
  if ($LASTEXITCODE -ne 0) { throw "docker compose up failed." }

  $null = docker network inspect ollama-net 2>$null
  if ($LASTEXITCODE -ne 0) { docker network create ollama-net | Out-Null }

  Wait-Port -HostName "127.0.0.1" -Port 5433 -Label "Postgres"

  # 8. Launch Runtime (:5070), Core (:5050), and Game Vite (:5173)
  Write-Host "[..] Launching Runtime (:5070), Core (:5050), and Game (:5173)..." -ForegroundColor Cyan

  $runtimeCmd = "Set-Location '$RedPromptRoot\apps\runtime'; `$env:RP_EDGE_URL='http://127.0.0.1'; `$env:RP_LLM_BACKEND='$llmBackend'; node dist/server.js"
  Start-Process powershell -ArgumentList "-NoExit", "-Command", $runtimeCmd -WindowStyle Minimized

  $coreCmd = "Set-Location '$RedPromptRoot\apps\core'; `$env:DATABASE_URL='postgres://redprompt:redprompt_dev@127.0.0.1:5433/redprompt'; `$env:LAB_HOST_SUFFIX='localhost'; `$env:RUNTIME_URL='http://127.0.0.1:5070'; `$env:CORE_EVENTS_URL='http://host.docker.internal:5050/internal/lab-events'; node dist/server.js"
  Start-Process powershell -ArgumentList "-NoExit", "-Command", $coreCmd -WindowStyle Minimized

  $gameCmd = "Set-Location '$GameRoot'; pnpm dev"
  Start-Process powershell -ArgumentList "-NoExit", "-Command", $gameCmd -WindowStyle Minimized

  Wait-Port -HostName "127.0.0.1" -Port 5070 -Label "Runtime"
  Wait-Port -HostName "127.0.0.1" -Port 5050 -Label "Core"
  Wait-Port -HostName "127.0.0.1" -Port 5173 -Label "Game (Vite)"
} else {
  Write-Host "  [OK] Platform services already running" -ForegroundColor Green
}

if ($selectedLevel) {
  $url = "http://localhost:5173/gta-vice-city-wasm/?tp=$($selectedLevel.id)&nointro=1&fresh=1"
  Write-Host "`n============================================================" -ForegroundColor Cyan
  Write-Host "  JUMPING TO: M$($selectedLevel.num) - $($selectedLevel.title) ($($selectedLevel.id))" -ForegroundColor Green
  Write-Host "  URL: $url" -ForegroundColor Yellow
  Write-Host "============================================================`n" -ForegroundColor Cyan
} else {
  $url = "http://localhost:5173/gta-vice-city-wasm/"
  Write-Host "`n============================================================" -ForegroundColor Cyan
  Write-Host "  REDPROMPT READY -> $url" -ForegroundColor Green
  Write-Host "============================================================`n" -ForegroundColor Cyan
}

Start-Process $url
