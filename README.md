# CloudPulse Ops Portal — Automated Azure CI/CD Pipeline

A containerized Node.js 20 web application and REST API integrated with an automated multi-stage **Azure DevOps CI/CD pipeline** (`azure-pipelines.yml`) for building, testing, publishing Docker images to **Azure Container Registry (ACR)**, and deploying to **Azure App Service for Containers** with automated health verification.

## Features
- **Zero-dependency Node.js 20 HTTP & REST API Server** (`src/app.js`, `src/server.js`)
- **Responsive Ops Dashboard UI** (`public/index.html`, `public/styles.css`, `public/app.js`)
- **Health & Metadata Endpoints** (`/health`, `/api/info`) and Release Readiness Checklist API (`/api/tasks`)
- **Security Hardening**: Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), 16 KB body size limit, path-traversal blocking, non-root Alpine container user
- **Multi-Stage Azure Pipeline** (`azure-pipelines.yml`):
  1. `BuildAndTest` — validates configuration, executes `node --test`, publishes JUnit XML results
  2. `ContainerBuildAndPush` — builds and pushes versioned Docker images to ACR
  3. `DeployStaging` — deploys to Staging App Service and runs `/health` verification
  4. `DeployProduction` — promotes verified builds on `main` to Production App Service

## Folder Structure
```text
01-DevOps_AzureCICD/
├── azure-pipelines.yml         # Multi-stage Azure DevOps CI/CD definition
├── Dockerfile                  # Multi-stage Node 20 Alpine build & non-root runtime
├── .dockerignore
├── .env.example                # Safe environment variable template
├── .gitignore
├── package.json
├── public/                     # Responsive frontend assets
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── scripts/
│   ├── validate-app.js         # Local application & pipeline structure validator
│   ├── verify-deployment.sh    # Linux/CI health-gate verification script
│   └── verify-deployment.ps1   # PowerShell health-gate verification script
├── src/
│   ├── app.js                  # Pure request handler & API logic
│   └── server.js               # HTTP server entrypoint with graceful shutdown
├── tests/
│   └── app.test.js             # Automated unit & integration test suite
└── *.md                        # Complete project documentation
```

## Quick Start
```bash
npm run validate
npm test
npm start
```

## Documentation Index
- [PROJECT-OVERVIEW.md](./PROJECT-OVERVIEW.md)
- [INSTALLATION-GUIDE.md](./INSTALLATION-GUIDE.md)
- [EXECUTION-GUIDE.md](./EXECUTION-GUIDE.md)
- [TESTING-REPORT.md](./TESTING-REPORT.md)
- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
- [DEMONSTRATION-SCRIPT.md](./DEMONSTRATION-SCRIPT.md)
