# Demonstration Script — Azure CI/CD Pipeline

Use this step-by-step script when recording your internship walkthrough video or live review.

## 1. Introduce the Architecture (1 minute)
- Explain the goal: automate build, testing, Docker packaging, ACR push, and Azure App Service deployment using `azure-pipelines.yml`.
- Show the project folder structure (`src/`, `public/`, `tests/`, `Dockerfile`, `azure-pipelines.yml`, `scripts/`).

## 2. Demonstrate Local Validation & Automated Tests (1 minute)
```bash
node scripts/validate-app.js
node --test tests/*.test.js
```
Point out all 6 automated tests passing and JUnit XML reporting support.

## 3. Demonstrate the Web Application & Dockerfile (1 minute)
- Walk through `Dockerfile`: explain multi-stage `test` + `production` stages, non-root `appuser`, and `HEALTHCHECK`.
- Run locally (`node src/server.js` or `docker run`) and open `http://127.0.0.1:3000` to show live health status and adding a release gate item.

## 4. Walk Through `azure-pipelines.yml` (1.5 minutes)
- Highlight Stage 1 (`BuildAndTest`), Stage 2 (`ContainerBuildAndPush`), Stage 3 (`DeployStaging`), and Stage 4 (`DeployProduction`).
- Highlight secure placeholders (`$(ACR_SERVICE_CONNECTION)`, `$(AZURE_RM_SERVICE_CONNECTION)`) with zero hardcoded secrets.
- Show `scripts/verify-deployment.sh` as the post-deploy health gate.
