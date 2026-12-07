# Project Overview — Azure CI/CD Pipeline

## Objective
Design, implement, test, and document an end-to-end automated CI/CD workflow using Azure DevOps Pipelines, Docker, Azure Container Registry (ACR), and Azure App Service for Containers.

## Problem Being Solved
Manual application builds, inconsistent local-vs-server runtimes, and unverified deployments introduce human error and downtime. This project eliminates manual release steps by codifying build, automated testing, container image packaging, registry publishing, and post-deployment health checks in `azure-pipelines.yml`.

## Technology Stack
| Layer | Technology |
| :--- | :--- |
| Application Runtime | Node.js 20+ (`node:http`, `node:test`) |
| Frontend | HTML5, CSS3 Grid/Flexbox, Vanilla JavaScript |
| Containerization | Docker (`node:20-alpine` multi-stage build, non-root user) |
| CI/CD Orchestration | Azure DevOps Pipelines (`azure-pipelines.yml`) |
| Container Registry | Azure Container Registry (ACR) |
| Cloud Hosting | Azure App Service for Containers |
| Verification | Shell (`verify-deployment.sh`) & PowerShell (`verify-deployment.ps1`) |

## Architecture
1. Developer pushes code to `develop` or `main` (or opens a Pull Request against `main`).
2. **Stage 1 (`BuildAndTest`)** runs `npm run validate` and `npm run test:junit`, publishing `test-results/junit.xml` to Azure Pipelines.
3. **Stage 2 (`ContainerBuildAndPush`)** uses `Docker@2` with `$(acrServiceConnection)` to build the multi-stage `Dockerfile` (which executes tests in the `test` stage) and push `$(Build.BuildId)` + `latest` tags to ACR.
4. **Stage 3 (`DeployStaging`)** deploys the immutable image tag to Staging App Service via `AzureWebAppContainer@1` and verifies `/health` and `/api/info`.
5. **Stage 4 (`DeployProduction`)** promotes `main` branch builds to Production App Service with identical health verification.

## Security Controls
- Zero hardcoded secrets or ACR tokens in source control.
- Service connections (`ACR_SERVICE_CONNECTION`, `AZURE_RM_SERVICE_CONNECTION`) and environment names configured via Azure DevOps Library / Variable Groups.
- Non-root `appuser` execution inside the container image.
- Security response headers and strict input validation on `/api/tasks`.

## Future Improvements
- Add container vulnerability scanning (`Trivy` or Microsoft Defender for Containers) before `DeployStaging`.
- Configure Azure App Service deployment slots (blue/green swap) for zero-downtime production cutover.
- Integrate Azure Monitor / Application Insights telemetry SDK.
