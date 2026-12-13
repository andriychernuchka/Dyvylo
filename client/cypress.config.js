import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { defineConfig } from 'cypress';
import mysql from 'mysql2/promise';

const require = createRequire(import.meta.url);
const registerCodeCoverageTasks = require('@cypress/code-coverage/task');

const configDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * The server keeps its MySQL credentials in server/.env. Cypress runs from
 * client/, so the file is loaded manually to let cleanup tasks reach the DB.
 */
function loadServerEnv() {
  const envPath = path.resolve(configDir, '..', 'server', '.env');
  const env = {};

  if (!fs.existsSync(envPath)) return env;

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);

    if (!match || line.trim().startsWith('#')) continue;

    env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }

  return env;
}

const serverEnv = loadServerEnv();

const dbConfig = {
  host: process.env.MYSQL_HOST || serverEnv.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || serverEnv.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || serverEnv.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD ?? serverEnv.MYSQL_PASSWORD ?? '',
  database: process.env.MYSQL_DATABASE || serverEnv.MYSQL_DATABASE || 'dyvylo',
};

/** Test accounts live on a dedicated domain so cleanup can never touch real users. */
const E2E_EMAIL_DOMAIN = '@e2e.dyvylo.test';

async function deleteE2eUser(email) {
  if (typeof email !== 'string' || !email.endsWith(E2E_EMAIL_DOMAIN)) {
    throw new Error(`Refusing to delete non-e2e account: ${email}`);
  }

  const connection = await mysql.createConnection(dbConfig);

  try {
    const [result] = await connection.query(
      'DELETE FROM `users` WHERE `email` = ?',
      [email],
    );

    return result.affectedRows;
  } finally {
    await connection.end();
  }
}

export default defineConfig({
  // Keep Cypress off port 5173, which belongs to the Vite dev server that
  // e2e tests visit. Otherwise an open Cypress window can occupy the app URL
  // and e2e runs end up on a blank "Default blank page".
  port: 5176,
  component: {
    devServer: {
      framework: 'react',
      bundler: 'vite',
    },
    specPattern: 'src/**/*.cy.{js,jsx}',
    supportFile: 'cypress/support/component.js',
    indexHtmlFile: 'cypress/support/component-index.html',
    video: false,
    screenshotOnRunFailure: false,
    setupNodeEvents(on, config) {
      registerCodeCoverageTasks(on, config);
      return config;
    },
  },
  e2e: {
    baseUrl: process.env.E2E_BASE_URL || 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx}',
    supportFile: 'cypress/support/e2e.js',
    fixturesFolder: 'cypress/fixtures',
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 10_000,
    requestTimeout: 10_000,
    responseTimeout: 30_000,
    pageLoadTimeout: 60_000,
    watchForFileChanges: false,
    retries: {
      runMode: 1,
      openMode: 0,
    },
    env: {
      apiUrl: '/api',
    },
    setupNodeEvents(on) {
      on('task', {
        deleteE2eUser,
      });
    },
  },
});
