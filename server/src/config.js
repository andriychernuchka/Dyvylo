const isProduction = process.env.NODE_ENV === "production";
const jwtSecret = process.env.JWT_SECRET || "local-development-secret-change-before-deploy";

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be set in production");
}

const missingDatabaseSettings = [
  "MYSQL_HOST",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
  "MYSQL_DATABASE",
].filter((name) => !process.env[name]);

if (isProduction && missingDatabaseSettings.length > 0) {
  throw new Error(
    `Missing production database settings: ${missingDatabaseSettings.join(", ")}`,
  );
}

export const config = {
  isProduction,
  port: Number(process.env.PORT) || 4000,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  mysql: {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "dyvylo",
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT) || 10,
    ...(process.env.MYSQL_SSL === "true" ||
    (process.env.MYSQL_HOST || "").includes("tidbcloud.com")
      ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }
      : {}),
  },
};
