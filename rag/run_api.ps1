# Starts the Abkhas assistant with Qwen 27B through OpenRouter, in the browser.
# Run from this folder:  powershell -ExecutionPolicy Bypass -File .\run_api.ps1
# The key is read from your Windows user settings, so it never sits in a project file.
# Save it once, in your own terminal:
#   [Environment]::SetEnvironmentVariable('OPENROUTER_API_KEY', 'your key', 'User')

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not $env:OPENROUTER_API_KEY) { $env:OPENROUTER_API_KEY = [Environment]::GetEnvironmentVariable('OPENROUTER_API_KEY', 'User') }
if (-not $env:OPENROUTER_API_KEY) { throw "No API key. Save it once with: [Environment]::SetEnvironmentVariable('OPENROUTER_API_KEY', 'your key', 'User')" }
if (-not (Test-Path '.\.venv\Scripts\python.exe')) { throw 'No .venv here. Do step 4 in START_HERE.md first.' }
& .\.venv\Scripts\python.exe run_assistant.py --api-base https://openrouter.ai/api/v1 --api-model qwen/qwen3.6-27b --browser --port 8770 @args
