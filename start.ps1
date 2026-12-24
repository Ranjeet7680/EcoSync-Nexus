$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

$PyExe = if (Test-Path "$Root\backend\.venv\Scripts\python.exe") {
    "$Root\backend\.venv\Scripts\python.exe"
} else {
    "python"
}

Write-Host "Starting EcoSync Nexus Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$BackendProc = Start-Process -FilePath $PyExe `
    -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" `
    -WorkingDirectory "$Root\backend" `
    -PassThru

Write-Host "Starting EcoSync Nexus Frontend on http://127.0.0.1:5173 ..." -ForegroundColor Cyan
$FrontendProc = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run dev -- --host 127.0.0.1 --port 5173" `
    -WorkingDirectory "$Root\frontend" `
    -PassThru

Write-Host ""
Write-Host "EcoSync Nexus is running:" -ForegroundColor Green
Write-Host "  Frontend: http://127.0.0.1:5173/overview"
Write-Host "  Backend:  http://127.0.0.1:8000/api/health"
Write-Host "  API Docs: http://127.0.0.1:8000/docs"
Write-Host "  PIDs -> Backend: $($BackendProc.Id), Frontend: $($FrontendProc.Id)"
