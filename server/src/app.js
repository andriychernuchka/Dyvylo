import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { apiRoutes } from "./routes/index.js";

const allowedOrigins = new Set([
  ...config.corsOrigins,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const clientDistPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../client/dist",
);
const clientIndexPath = resolve(clientDistPath, "index.html");

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    cors({
      origin(origin, callback) {
        callback(null, !origin || allowedOrigins.has(origin));
      },
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", apiRoutes);

  if (existsSync(clientIndexPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^(?!\/api(?:\/|$)).*/, (req, res, next) => {
      if (!req.accepts("html")) return next();
      res.sendFile(clientIndexPath);
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
