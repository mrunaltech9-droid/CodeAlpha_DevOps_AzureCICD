# Troubleshooting & Monitoring Guide — Azure CI/CD Pipeline

## Monitoring Setup Recommendations
- **Azure App Service Health Check**: Configure App Service **Health check** path to `/health` in Azure Portal so unhealthy instances are automatically replaced.
- **Container Logs**: Stream live container stdout/stderr using:
  ```bash
  az webapp log tail --name <app-name> --resource-group rg-cloudpulse-devops
  ```
- **ACR Image Digests**: Verify pushed tags with `az acr repository show-tags --name <acr-name> --repository cloudpulse-ops-portal`.

## Common Issues & Resolutions

| Issue | Probable Cause | Resolution |
| :--- | :--- | :--- |
| `PublishTestResults@2` finds no files | `test-results/junit.xml` not generated or wrong working directory | Ensure `mkdir -p test-results` runs before `npm run test:junit`. |
| `Docker@2` fails authentication | Invalid or expired ACR service connection | Recreate Docker Registry service connection with valid ACR credentials or Managed Identity. |
| App Service returns `502 Bad Gateway` | Container listens on wrong port or fails `/health` | Verify `PORT=3000` and App Service `WEBSITES_PORT=3000` app setting match `EXPOSE 3000`. |
| `verify-deployment.sh` times out | Cold container startup exceeds retry window | Increase `MAX_RETRIES` or inspect `az webapp log tail` for startup exceptions. |
| `POST /api/tasks` returns `400` | Missing `title` or invalid `status` | Pass non-empty `title` (<= 120 chars) and status in `pending`, `in-progress`, `completed`. |
