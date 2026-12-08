<#
.SYNOPSIS
  Unified RedPrompt Demo Launcher (Docker Traefik + Postgres, Runtime :5070, Core :5050, Game Vite :5173).
#>
$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..")
$RedPromptRoot = Join-Path $RepoRoot "redprompt"
$GameRoot = Join-Path $RepoRoot "game"
$ComposeFile = Join-Path $PSScriptRoot "compose.dev.yaml"

Write-Host "`n[RedPrompt Demo] Starting infrastructure..." -ForegroundColor Cyan
docker compose -f $ComposeFile up -d
if ($LASTEXITCODE -ne 0) { throw "Docker compose failed. Ensure Docker Desktop is running." }

# Ensure ollama-net exists for AI labs (M11, M19, M25)
$null = docker network inspect ollama-net 2>$null
if ($LASTEXITCODE -ne 0) {
  docker network create ollama-net | Out-Null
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

Wait-Port -HostName "127.0.0.1" -Port 5433 -Label "Postgres"

Write-Host "[RedPrompt Demo] Launching Runtime (:5070), Core (:5050), and Game (:5173)..." -ForegroundColor Cyan

$runtimeCmd = "Set-Location '$RedPromptRoot\apps\runtime'; `$env:RP_EDGE_URL='http://127.0.0.1'; node dist/server.js"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $runtimeCmd -WindowStyle Minimized

$coreCmd = "Set-Location '$RedPromptRoot\apps\core'; `$env:DATABASE_URL='postgres://redprompt:redprompt_dev@127.0.0.1:5433/redprompt'; `$env:LAB_HOST_SUFFIX='localhost'; `$env:RUNTIME_URL='http://127.0.0.1:5070'; `$env:CORE_EVENTS_URL='http://host.docker.internal:5050/internal/lab-events'; node dist/server.js"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $coreCmd -WindowStyle Minimized

$gameCmd = "Set-Location '$GameRoot'; pnpm dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $gameCmd -WindowStyle Minimized

Wait-Port -HostName "127.0.0.1" -Port 5070 -Label "Runtime"
Wait-Port -HostName "127.0.0.1" -Port 5050 -Label "Core"
Wait-Port -HostName "127.0.0.1" -Port 5173 -Label "Game (Vite)"

$url = "http://localhost:5173/gta-vice-city-wasm/"
Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "  REDPROMPT DEMO READY" -ForegroundColor Green
Write-Host "  Open in Chrome/Edge: $url" -ForegroundColor Yellow
Write-Host "  Quick console helpers:" -ForegroundColor Gray
Write-Host "    window.RedPrompt.listLabs()" -ForegroundColor Gray
Write-Host "    window.RedPrompt.tpToLab('M01')   // or any M01..M25 / lab id" -ForegroundColor Gray
Write-Host "    window.RedPrompt.loadWorld('world_unlocked')" -ForegroundColor Gray
Write-Host "============================================================`n" -ForegroundColor Cyan
