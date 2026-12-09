import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const openMode = process.argv.includes('--open');

const API_URL = process.env.E2E_API_URL || 'http://localhost:4000/api';
const APP_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const EXPECTED_SERVICE = 'dyvylo-lab9-api';

const children = [];
let shuttingDown = false;

function start(command, args, label) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    detached: process.platform !== 'win32',
    env: process.env,
  });

  child.label = label;
  children.push(child);

  child.on('exit', (code) => {
    if (!shuttingDown && code) {
      console.error(`[e2e] ${label} завершився з кодом ${code}`);
    }
  });

  return child;
}

function stop(child) {
  if (child.exitCode !== null || child.killed) return;

  try {
    if (process.platform === 'win32') child.kill('SIGTERM');
    else process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // The process may have already finished.
    }
  }
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  children.forEach(stop);

  setTimeout(() => process.exit(code), 500);
}

async function fetchService(url) {
  try {
    const response = await fetch(url);

    if (!response.ok) return null;

    return await response.json();
  } catch {
    return null;
  }
}

async function waitFor(check, description, timeoutMs = 60_000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (await check()) return;

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Не дочекалися: ${description}`);
}

async function main() {
  const apiHealth = await fetchService(`${API_URL}/health`);

  if (apiHealth && apiHealth.service !== EXPECTED_SERVICE) {
    throw new Error(
      `Порт 4000 зайнятий іншим сервісом (${apiHealth.service}). ` +
        'Зупиніть його перед запуском e2e-тестів.',
    );
  }

  if (!apiHealth) {
    console.log('[e2e] запускаю API-сервер...');
    start(npm, ['run', 'start', '--workspace', 'server'], 'server');
  } else {
    console.log(`[e2e] API вже працює: ${apiHealth.service}`);
  }

  const proxiedHealth = await fetchService(`${APP_URL}/api/health`);

  if (proxiedHealth && proxiedHealth.service !== EXPECTED_SERVICE) {
    throw new Error(
      `Порт 5173 зайнятий іншим застосунком (${proxiedHealth.service}). ` +
        'Зупиніть його перед запуском e2e-тестів.',
    );
  }

  if (!proxiedHealth) {
    console.log('[e2e] запускаю Vite dev-сервер...');
    start(npm, ['run', 'dev', '--workspace', 'client'], 'client');
  } else {
    console.log(`[e2e] клієнт вже працює: ${APP_URL}`);
  }

  await waitFor(
    async () => {
      const health = await fetchService(`${APP_URL}/api/health`);
      return health?.service === EXPECTED_SERVICE;
    },
    `API через проксі ${APP_URL}/api`,
  );

  console.log(`[e2e] застосунок готовий: ${APP_URL}`);

  const script = openMode ? 'test:e2e:open' : 'test:e2e';
  const cypress = start(
    npm,
    ['run', script, '--workspace', 'client'],
    'cypress',
  );

  cypress.on('exit', (code) => shutdown(code || 0));
}

process.on('SIGINT', () => shutdown(130));
process.on('SIGTERM', () => shutdown(143));

main().catch((error) => {
  console.error(`[e2e] ${error.message}`);
  shutdown(1);
});
