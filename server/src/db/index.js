import mysql from "mysql2/promise";
import { config } from "../config.js";
import { createSchema } from "./schema.js";
import { seedDatabase } from "./seed.js";

const { database, connectionLimit, ...connectionOptions } = config.mysql;

if (!/^[A-Za-z0-9_]+$/.test(database)) {
  throw new Error(`Некоректна назва бази даних: ${database}`);
}

export const pool = mysql.createPool({
  ...connectionOptions,
  database,
  waitForConnections: true,
  connectionLimit,
  queueLimit: 0,
  charset: "utf8mb4",
  namedPlaceholders: true,
  decimalNumbers: true,
  dateStrings: true,
});

export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function withTransaction(handler) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await handler(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function initDatabase() {
  if (!config.isProduction) {
    const bootstrap = await mysql.createConnection(connectionOptions);

    try {
      await bootstrap.query(
        `CREATE DATABASE IF NOT EXISTS \`${database}\`
         CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
      );
    } finally {
      await bootstrap.end();
    }
  }

  const connection = await pool.getConnection();

  try {
    await createSchema(connection);
    await seedDatabase(connection);
  } finally {
    connection.release();
  }
}
