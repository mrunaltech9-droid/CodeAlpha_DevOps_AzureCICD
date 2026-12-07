'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const requiredFiles = [
  'package.json',
  'Dockerfile',
  'azure-pipelines.yml',
  'src/app.js',
  'src/server.js',
  'public/index.html',
  'public/styles.css',
  'public/app.js',
  'tests/app.test.js',
  'scripts/verify-deployment.sh',
  'scripts/verify-deployment.ps1'
];

let failed = false;
for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    console.error(`[FAIL] Missing required file: ${rel}`);
    failed = true;
  } else {
    console.log(`[OK]   Found ${rel}`);
  }
}

const pipeline = fs.readFileSync(path.join(root, 'azure-pipelines.yml'), 'utf8');
const requiredTokens = [
  'BuildAndTest',
  'ContainerBuildAndPush',
  'DeployStaging',
  'DeployProduction',
  'Docker@2',
  'AzureWebAppContainer@1',
  'PublishTestResults@2'
];

for (const token of requiredTokens) {
  if (!pipeline.includes(token)) {
    console.error(`[FAIL] azure-pipelines.yml missing expected token: ${token}`);
    failed = true;
  } else {
    console.log(`[OK]   Pipeline contains ${token}`);
  }
}

if (failed) {
  process.exit(1);
}
console.log('[PASS] Application and Azure pipeline configuration validated.');
