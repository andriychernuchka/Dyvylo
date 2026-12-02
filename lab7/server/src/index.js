import { createApp } from "./app.js";
import { config } from "./config.js";
import { initDatabase, pool } from "./db/index.js";

async function start() {
  await initDatabase();

  const app = createApp();

  const server = app.listen(config.port, () => {
    console.log(`DYVYLO API запущено: http://localhost:${config.port}/api`);
    console.log(
      `MySQL: ${config.mysql.user}@${config.mysql.host}:${config.mysql.port}/${config.mysql.database}`,
    );
  });

  async function shutdown() {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((error) => {
  console.error("[startup]", error);
  process.exit(1);
});
