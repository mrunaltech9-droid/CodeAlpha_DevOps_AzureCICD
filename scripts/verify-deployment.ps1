param(
  [string]$TargetUrl = "http://127.0.0.1:3000",
  [int]$MaxRetries = 12,
  [int]$SleepSeconds = 5
)

Write-Host "[Verify] Checking deployment health at $TargetUrl/health"

for ($i = 1; $i -le $MaxRetries; $i++) {
  try {
    $health = Invoke-RestMethod -Uri "$TargetUrl/health" -TimeoutSec 10 -ErrorAction Stop
    if ($health.status -eq "healthy") {
      Write-Host "[PASS] Health endpoint verified on attempt $i"
      $health | ConvertTo-Json -Compress
      $info = Invoke-RestMethod -Uri "$TargetUrl/api/info" -TimeoutSec 10 -ErrorAction Stop
      $info | ConvertTo-Json -Compress
      exit 0
    }
  } catch {
    Write-Host "[WAIT] Attempt $i/$MaxRetries failed: $($_.Exception.Message)"
  }
  Start-Sleep -Seconds $SleepSeconds
}

Write-Error "[FAIL] Deployment health check failed after $MaxRetries attempts."
exit 1
