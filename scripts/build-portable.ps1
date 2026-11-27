param(
  [string]$OutDir = "..\Paper2Hero-Portable",
  [string]$ZipPath = "..\Paper2Hero-Portable-win64.zip"
)

$ErrorActionPreference = "Stop"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $projectRoot

if (-not (Test-Path ".next\standalone\server.js")) {
  throw "Standalone build not found. Run 'npm run build' first."
}

$resolvedOut = [System.IO.Path]::GetFullPath((Join-Path $projectRoot $OutDir))
$resolvedZip = [System.IO.Path]::GetFullPath((Join-Path $projectRoot $ZipPath))

Write-Host "Packaging Paper2Hero Portable into: $resolvedOut"

if (Test-Path $resolvedOut) {
  Remove-Item -Path $resolvedOut -Recurse -Force
}
if (Test-Path $resolvedZip) {
  Remove-Item -Path $resolvedZip -Force
}

$appDir = Join-Path $resolvedOut "app"
$runtimeDir = Join-Path $resolvedOut "runtime"
New-Item -ItemType Directory -Path $appDir -Force | Out-Null
New-Item -ItemType Directory -Path $runtimeDir -Force | Out-Null

# 1. Copy standalone server + traced node_modules
Copy-Item -Path ".next\standalone\*" -Destination $appDir -Recurse -Force

# 2. Copy static assets & public folder required by Next.js standalone
$staticDest = Join-Path $appDir ".next\static"
New-Item -ItemType Directory -Path $staticDest -Force | Out-Null
Copy-Item -Path ".next\static\*" -Destination $staticDest -Recurse -Force

$publicDest = Join-Path $appDir "public"
New-Item -ItemType Directory -Path $publicDest -Force | Out-Null
Copy-Item -Path "public\*" -Destination $publicDest -Recurse -Force

# Ensure unpdf is present for server-side PDF extraction
if (-not (Test-Path (Join-Path $appDir "node_modules\unpdf"))) {
  Write-Host "Copying unpdf runtime package..."
  Copy-Item -Path "node_modules\unpdf" -Destination (Join-Path $appDir "node_modules\unpdf") -Recurse -Force
}

# 3. Copy standalone node.exe so target Windows PC needs zero Node.js installation
$nodeExe = (Get-Command node).Source
Copy-Item -Path $nodeExe -Destination (Join-Path $runtimeDir "node.exe") -Force

# 4. Write Start-Paper2Hero.bat launcher
$batContent = @'
@echo off
setlocal enabledelayedexpansion
title Paper2Hero - Guided AI Research Paper Assistant
cd /d "%~dp0"

set "NODE_BIN=%~dp0runtime\node.exe"
if not exist "%NODE_BIN%" set "NODE_BIN=node"

echo ============================================================
echo   Paper2Hero Portable - Guided AI Research Paper Assistant
echo   Bangla + Academic English ^| Local AI & Cloud BYOK
echo ============================================================
echo.

:: Find free port starting at 3000
for /f %%p in ('"%NODE_BIN%" -e "const net=require('net');(async()=>{for(let p=3000;p<=3020;p++){const ok=await new Promise(r=>{const s=net.createServer();s.once('error',()=>r(false));s.once('listening',()=>s.close(()=>r(true)));s.listen(p,'127.0.0.1');});if(ok){console.log(p);return;}}console.log(3000);})()"') do set "PORT=%%p"
set "HOSTNAME=127.0.0.1"

:: Optional: check if Ollama or LM Studio CLI is installed on this PC
where ollama >nul 2>nul
if %errorlevel%==0 (
  echo [OK] Ollama detected on this PC.
) else (
  where lms >nul 2>nul
  if %errorlevel%==0 (
    echo [OK] LM Studio CLI detected on this PC.
  ) else (
    echo [INFO] No local LLM CLI found on PATH.
    echo        You can still use Demo Mode or add a Gemini/Groq API key in AI Settings!
  )
)

echo.
echo Starting Paper2Hero on http://localhost:%PORT% ...
echo Keep this window open while using Paper2Hero. Press Ctrl+C to stop.
echo.

:: Open browser cleanly after 2 seconds in background
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:%PORT%"

cd /d "%~dp0app"
"%NODE_BIN%" server.js
pause
'@
Set-Content -Path (Join-Path $resolvedOut "Start-Paper2Hero.bat") -Value $batContent -Encoding ASCII

# 5. Write portable README
$readmeContent = @'
Paper2Hero Portable (Windows x64)
=================================

How to Run on ANY Windows 10/11 PC (No Node.js Installation Required):
1. Extract the folder (if zipped) anywhere on your PC or USB drive.
2. Double-click "Start-Paper2Hero.bat".
3. Your browser will open http://localhost:3000 automatically.

AI Options Inside Paper2Hero:
- Instant Demo: Click "Try Demo Paper" (works 100% offline with zero setup).
- Local AI (Free):
  * Ollama: Install Ollama and run "ollama pull qwen3:8b"
  * LM Studio: Start LM Studio Local Server on port 1234 and load a model (e.g. gemma-4-e4b).
- Cloud API (BYOK):
  * Click "AI Settings" -> choose Google Gemini (gemini-2.5-flash) or Groq/OpenAI.

Bangla Quick Guide:
১. ফোল্ডারটি আনজিপ করে "Start-Paper2Hero.bat" ডাবল-ক্লিক করুন।
২. ব্রাউজারে http://localhost:3000 খুলবে। কালো টার্মিনাল উইন্ডোটি খোলা রাখুন।
৩. নতুন পিসিতে Node.js না থাকলেও সরাসরি চলবে!
'@
Set-Content -Path (Join-Path $resolvedOut "README-PORTABLE.txt") -Value $readmeContent -Encoding UTF8

# 6. Create portable .zip archive
Write-Host "Creating zip archive: $resolvedZip"
Compress-Archive -Path "$resolvedOut\*" -DestinationPath $resolvedZip -CompressionLevel Optimal -Force

$zipSizeMb = [Math]::Round((Get-Item $resolvedZip).Length / 1MB, 2)
Write-Host "Portable bundle ready! Folder: $resolvedOut | Zip: $resolvedZip ($zipSizeMb MB)"
