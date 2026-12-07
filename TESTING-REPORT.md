# Testing Report — Azure CI/CD Pipeline

## Test Environment
- **OS**: Windows 11 (amd64)
- **Node.js**: v24.21.0
- **Test Runner**: Built-in `node:test` (`tests/app.test.js`) + `scripts/validate-app.js`
- **External Tools Unavailable in Sandbox**: Docker Engine, Azure CLI (`az`), Azure DevOps subscription

## Executed Checks & Actual Results
1. **Configuration & Pipeline Validation (`node scripts/validate-app.js`)**
   - Status: **PASSED** (Exit Code `0`)
   - Verified presence of all 11 required files and all 7 required Azure Pipeline stages/tasks (`BuildAndTest`, `ContainerBuildAndPush`, `DeployStaging`, `DeployProduction`, `Docker@2`, `AzureWebAppContainer@1`, `PublishTestResults@2`).
2. **Unit & Integration Tests (`node --test tests/*.test.js`)**
   - Status: **PASSED** (`6/6` tests passed, `0` failed, `0` skipped)
   - Covered cases:
     - `GET /health` HTTP 200 status, JSON payload, and security headers (`X-Content-Type-Options`, `X-Frame-Options`)
     - `GET /api/info` pipeline stage metadata
     - `GET /` HTML dashboard and `GET /styles.css` static asset serving
     - `POST /api/tasks` item creation (`201`) and `PATCH /api/tasks/:id` state update (`200`)
     - Input validation rejections (`400` on empty title, invalid status, malformed JSON)
     - Unknown route `404` and path-traversal `403` protection
3. **JUnit XML Report Generation (`node --test --test-reporter=junit`)**
   - Status: **PASSED** (`test-results/junit.xml` generated cleanly)

## Not Executed (External Infrastructure Required)
- `docker build` / `docker run`: Blocked locally because Docker Engine is not installed in this environment.
- Azure DevOps Pipeline execution, ACR image push, and Azure App Service deployment: Blocked because no live Azure subscription or Azure DevOps organization is connected.

## Recorded Evidence
- `../Evidence/01-DevOps_AzureCICD/test-and-validation-output.txt`
- `../Evidence/01-DevOps_AzureCICD/junit.xml`
