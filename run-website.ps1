$ErrorActionPreference = "Stop"

$workspace = $PSScriptRoot
$url = "http://localhost:8080/"
$listener = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue

if (-not $listener) {
  Start-Process -FilePath "firebase.cmd" `
    -ArgumentList "serve", "--only", "hosting", "--port", "8080" `
    -WorkingDirectory $workspace
}

$ready = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2
    if ($response.StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {
    Start-Sleep -Seconds 1
  }
}

if (-not $ready) {
  throw "Firebase Hosting did not become available at $url."
}

Start-Process "C:\Program Files\Google\Chrome\Application\chrome.exe" $url
Write-Output "Website is running at $url"
