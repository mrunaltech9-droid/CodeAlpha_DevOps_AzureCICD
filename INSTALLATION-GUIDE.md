# Installation Guide — Azure CI/CD Pipeline

## Prerequisites
- **Local Development & Testing**:
  - Node.js `>= 20.0.0`
  - Git `>= 2.30`
- **Containerization & Cloud Deployment (External)**:
  - Docker Desktop / Docker Engine `>= 24.0`
  - Azure CLI (`az`) `>= 2.50`
  - Active Azure subscription with an Azure Container Registry (ACR) and Azure App Service (Linux Container)
  - Azure DevOps organization and project

## Step 1: Local Setup
```bash
git clone <your-repository-url>
cd 01-DevOps_AzureCICD
cp .env.example .env
```
Verify Node.js version:
```bash
node --version
```

## Step 2: Provision Azure Resources (Cloud Admin)
Replace placeholder names with globally unique resource names:
```bash
az group create --name rg-cloudpulse-devops --location eastus
az acr create --resource-group rg-cloudpulse-devops --name cloudpulseacr01 --sku Basic
az appservice plan create --name asp-cloudpulse --resource-group rg-cloudpulse-devops --is-linux --sku B1
az webapp create --resource-group rg-cloudpulse-devops --plan asp-cloudpulse --name cloudpulse-staging-app --deployment-container-image-name node:20-alpine
az webapp create --resource-group rg-cloudpulse-devops --plan asp-cloudpulse --name cloudpulse-prod-app --deployment-container-image-name node:20-alpine
```

## Step 3: Configure Azure DevOps Service Connections & Variables
In **Azure DevOps > Project Settings > Service connections**:
1. Create a **Docker Registry** service connection (Azure Container Registry type) and note its name.
2. Create an **Azure Resource Manager** service connection scoped to `rg-cloudpulse-devops`.

In **Azure DevOps > Pipelines > Library** (or Pipeline Variables), define:
- `ACR_SERVICE_CONNECTION`: `<your-acr-service-connection-name>`
- `AZURE_RM_SERVICE_CONNECTION`: `<your-azure-rm-service-connection-name>`
- `ACR_LOGIN_SERVER`: `<youracrname>.azurecr.io`
- `STAGING_APP_SERVICE_NAME`: `cloudpulse-staging-app`
- `PROD_APP_SERVICE_NAME`: `cloudpulse-prod-app`
