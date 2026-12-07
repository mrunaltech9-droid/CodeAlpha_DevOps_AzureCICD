# Testing Report — Azure CI/CD Pipeline

## Test Environment
- **OS**: Windows 11 (amd64)
- **Node.js**: v24.21.0
- **Test Runner**: Built-in `node:test` (`tests/app.test.js`) + `scripts/validate-app.js`

## 1. Successfully Tested (Locally Verified)
- **`node scripts/validate-app.js`** — **PASSED** (Exit Code `0`): Verified all 11 required files and all 7 expected Azure Pipelines stages/tasks (`BuildAndTest`, `ContainerBuildAndPush`, `DeployStaging`, `DeployProduction`, `Docker@2`, `AzureWebAppContainer@1`, `PublishTestResults@2`).
- **`node --test tests/*.test.js`** — **PASSED** (`6/6` tests passed, `0` failed, `0` skipped) via in-memory request handler invocation:
  - `GET /health` HTTP 200 status, JSON payload, and security headers (`X-Content-Type-Options`, `X-Frame-Options`)
  - `GET /api/info` pipeline metadata
  - `GET /` HTML dashboard and `GET /styles.css` static asset serving
  - `POST /api/tasks` item creation (`201`) and `PATCH /api/tasks/:id` update (`200`)
  - Validation rejections (`400` on empty title, invalid status, malformed JSON)
  - Unknown route `404` and path-traversal `403` protection
- **`node --test --test-reporter=junit`** — **PASSED**: Verified JUnit XML output (`../Evidence/01-DevOps_AzureCICD/junit.xml`).

## 2. Implemented But Untested Locally
- `Dockerfile` multi-stage build and container startup (`docker build` / `docker run`).
- Live HTTP server socket listening (`node src/server.js`) and `scripts/verify-deployment.{sh,ps1}` against a running server.
- Azure Pipelines execution (`azure-pipelines.yml`), ACR image push, and Azure App Service container rollout.

## 3. Blocked By External Requirements
- **Docker Desktop / Docker Engine**: Not installed on this machine (`docker` not found).
- **Live Socket / Loopback HTTP**: Sandbox blocks `127.0.0.1` TCP client connections (`EACCES`).
- **Azure CLI (`az`) & Azure DevOps Subscription**: Not installed / no authorized Azure subscription connected.

## Recorded Evidence
- `../Evidence/01-DevOps_AzureCICD/test-and-validation-output.txt`
- `../Evidence/01-DevOps_AzureCICD/junit.xml`
