# Execution Guide — Azure CI/CD Pipeline

## 1. Validate Configuration & Run Tests Locally
```bash
node scripts/validate-app.js
node --test tests/*.test.js
```
Generate JUnit XML report (matching Stage 1 of `azure-pipelines.yml`):
```bash
mkdir -p test-results
node --test --test-reporter=junit --test-reporter-destination=test-results/junit.xml tests/*.test.js
```

## 2. Run the Web Application Locally
```bash
node src/server.js
```
Open `http://127.0.0.1:3000` in a browser, or verify endpoints via script:
```powershell
.\scripts\verify-deployment.ps1 -TargetUrl "http://127.0.0.1:3000" -MaxRetries 3 -SleepSeconds 2
```

## 3. Build and Run Locally with Docker
```bash
docker build -t cloudpulse-ops-portal:local .
docker run -d --name cloudpulse -p 3000:3000 -e APP_ENV=local -e BUILD_ID=local-1 cloudpulse-ops-portal:local
docker ps
./scripts/verify-deployment.sh http://127.0.0.1:3000
docker logs cloudpulse
docker rm -f cloudpulse
```

## 4. Execute the Azure DevOps Pipeline
1. Push the repository to Azure Repos or GitHub connected to Azure Pipelines.
2. Create a new pipeline pointing to `/azure-pipelines.yml`.
3. Configure the required pipeline variables (`ACR_SERVICE_CONNECTION`, `AZURE_RM_SERVICE_CONNECTION`, `ACR_LOGIN_SERVER`, `STAGING_APP_SERVICE_NAME`, `PROD_APP_SERVICE_NAME`).
4. Run the pipeline on `main` and approve any environment checks if configured.

## Expected Output
- `validate-app.js` prints `[PASS] Application and Azure pipeline configuration validated.`
- `node --test` prints `tests 6`, `pass 6`, `fail 0`.
- `GET /health` returns HTTP `200` JSON with `"status":"healthy"`.
