#!/usr/bin/env sh
set -eu

TARGET_URL="${1:-http://127.0.0.1:3000}"
MAX_RETRIES="${MAX_RETRIES:-12}"
SLEEP_SECONDS="${SLEEP_SECONDS:-5}"

echo "[Verify] Checking deployment health at ${TARGET_URL}/health"

attempt=1
while [ "$attempt" -le "$MAX_RETRIES" ]; do
  if body="$(curl -fsS --max-time 10 "${TARGET_URL}/health" 2>/dev/null)"; then
    if echo "$body" | grep -q '"status":"healthy"'; then
      echo "[PASS] Health endpoint verified on attempt ${attempt}: ${body}"
      curl -fsS --max-time 10 "${TARGET_URL}/api/info"
      echo ""
      exit 0
    fi
  fi
  echo "[WAIT] Attempt ${attempt}/${MAX_RETRIES} did not return healthy yet. Retrying in ${SLEEP_SECONDS}s..."
  attempt=$((attempt + 1))
  sleep "$SLEEP_SECONDS"
done

echo "[FAIL] Deployment health check failed after ${MAX_RETRIES} attempts."
exit 1
