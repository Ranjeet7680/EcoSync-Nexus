$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "=== EcoSync Nexus Setup ===" -ForegroundColor Cyan

# 1. Backend setup (safe for repeated runs and existing data)
Push-Location "$Root\backend"
if (-not (Test-Path ".venv")) {
    Write-Host "Creating Python virtual environment in backend\.venv..."
    python -m venv .venv
}
& ".\.venv\Scripts\python.exe" -m pip install --upgrade pip --quiet
& ".\.venv\Scripts\pip.exe" install -r requirements.txt --quiet

Write-Host "Running Alembic database migrations..."
& ".\.venv\Scripts\alembic.exe" upgrade head
Pop-Location

# 2. Frontend setup
Push-Location "$Root\frontend"
Write-Host "Installing frontend dependencies..."
npm install
Pop-Location

Write-Host "Setup complete! Run .\start.ps1 to launch EcoSync Nexus." -ForegroundColor Green
