import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import express from "express";
import { errorHandler, notFound } from "../src/middleware/errorHandler.js";
import { ApiError } from "../src/utils/ApiError.js";

function createResponse({ headersSent = false } = {}) {
  return {
    headersSent,
    statusCode: null,
    body: null,
    ended: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

function invoke(error, options) {
  const res = createResponse(options);
  errorHandler(error, {}, res, () => {});
  return res;
}

function makeDbError(code, message, sql) {
  return Object.assign(new Error(message), {
    code,
    errno: 1146,
    sqlState: "42S02",
    sqlMessage: message,
    sql,
  });
}

let logged = [];
let originalConsoleError;

beforeEach(() => {
  logged = [];
  originalConsoleError = console.error;
  console.error = (...args) => logged.push(args);
});

afterEach(() => {
  console.error = originalConsoleError;
});

describe("errorHandler: unit", () => {
  test("hides unknown database errors behind a generic 500 message", () => {
    const error = makeDbError(
      "ER_NO_SUCH_TABLE",
      "Table 'dyvylo.titles' doesn't exist",
      "SELECT * FROM titles",
    );

    const res = invoke(error);

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { message: "Внутрішня помилка сервера" });

    const serialized = JSON.stringify(res.body);
    assert.doesNotMatch(serialized, /dyvylo|titles|SELECT|ER_NO_SUCH_TABLE/i);

    assert.equal(logged.length, 1);
    assert.equal(logged[0][1], error);
  });

  test("maps known database constraint errors to safe messages", () => {
    const cases = [
      ["ER_DUP_ENTRY", 409, "Запис уже існує"],
      ["ER_NO_REFERENCED_ROW_2", 400, "Пов'язаний запис не знайдено"],
      ["ER_ROW_IS_REFERENCED_2", 409, "Запис використовується іншими даними"],
      ["ER_DATA_TOO_LONG", 400, "Передані дані занадто довгі"],
    ];

    for (const [code, status, message] of cases) {
      const res = invoke(
        makeDbError(
          code,
          `Duplicate entry 'secret@example.com' for key 'users.email'`,
          "INSERT INTO users ...",
        ),
      );

      assert.equal(res.statusCode, status, code);
      assert.deepEqual(res.body, { message }, code);
      assert.doesNotMatch(JSON.stringify(res.body), /secret|users\.email|INSERT/i);
    }
  });

  test("maps database connection failures to 503", () => {
    const res = invoke(
      Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:3306"), {
        code: "ECONNREFUSED",
        errno: -61,
      }),
    );

    assert.equal(res.statusCode, 503);
    assert.deepEqual(res.body, {
      message: "Сервіс тимчасово недоступний. Спробуйте пізніше",
    });
    assert.doesNotMatch(JSON.stringify(res.body), /ECONNREFUSED|127\.0\.0\.1|3306/);
  });

  test("hides raw internal errors and their stack", () => {
    const error = new Error(
      "Cannot read properties of undefined (reading 'password_hash') at /srv/app/src/db.js:42",
    );

    const res = invoke(error);

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { message: "Внутрішня помилка сервера" });
    assert.doesNotMatch(JSON.stringify(res.body), /password_hash|db\.js|stack/i);
  });

  test("keeps safe ApiError validation responses", () => {
    const error = new ApiError(400, "Некоректна електронна пошта", {
      email: "Вкажіть адресу у форматі name@example.com",
    });

    const res = invoke(error);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
      message: "Некоректна електронна пошта",
      errors: { email: "Вкажіть адресу у форматі name@example.com" },
    });
    assert.equal(logged.length, 0);
  });

  test("sanitizes even ApiError responses with 5xx status", () => {
    const error = new ApiError(
      500,
      "Table 'dyvylo.users' doesn't exist",
      { sql: "SELECT password_hash FROM users" },
    );

    const res = invoke(error);

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { message: "Внутрішня помилка сервера" });
  });

  test("sanitizes non-ApiError 4xx errors", () => {
    const error = Object.assign(new Error("Malformed URI: /titles/%E0%A4%A"), {
      status: 400,
    });

    const res = invoke(error);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { message: "Некоректний запит" });
    assert.doesNotMatch(JSON.stringify(res.body), /Malformed|%E0%A4%A/);
  });

  test("does not write a response when headers were already sent", () => {
    const res = invoke(new Error("late failure"), { headersSent: true });

    assert.equal(res.ended, true);
    assert.equal(res.statusCode, null);
    assert.equal(res.body, null);
    assert.equal(logged.length, 1);
  });
});

describe("errorHandler: HTTP integration", () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = express();
    app.use(express.json({ limit: "1kb" }));

    app.get("/db-fail", (_req, _res, next) => {
      next(
        makeDbError(
          "ER_BAD_FIELD_ERROR",
          "Unknown column 'users.secret_hash' in 'field list'",
          "SELECT `users`.`secret_hash` FROM `users`",
        ),
      );
    });

    app.get("/api-error", (_req, _res, next) => {
      next(new ApiError(404, "Тайтл не знайдено"));
    });

    app.post("/echo", (req, res) => {
      res.json(req.body);
    });

    app.use(notFound);
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  test("returns only a generic message for an unknown DB error over HTTP", async () => {
    const response = await fetch(`${baseUrl}/db-fail`);
    const text = await response.text();

    assert.equal(response.status, 500);
    assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
    assert.deepEqual(JSON.parse(text), { message: "Внутрішня помилка сервера" });
    assert.doesNotMatch(text, /secret_hash|users|SELECT|ER_BAD_FIELD_ERROR|sqlMessage|stack/i);
    assert.equal(logged.length, 1);
  });

  test("returns safe ApiError message over HTTP", async () => {
    const response = await fetch(`${baseUrl}/api-error`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.deepEqual(body, { message: "Тайтл не знайдено" });
  });

  test("returns a friendly 400 for malformed JSON bodies", async () => {
    const response = await fetch(`${baseUrl}/echo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"email": "broken"',
    });
    const text = await response.text();

    assert.equal(response.status, 400);
    assert.deepEqual(JSON.parse(text), {
      message: "Некоректний формат даних у запиті",
    });
    assert.doesNotMatch(text, /Unexpected|position|SyntaxError|stack/i);
  });

  test("returns a friendly 413 for oversized request bodies", async () => {
    const response = await fetch(`${baseUrl}/echo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: "x".repeat(2048) }),
    });
    const text = await response.text();

    assert.equal(response.status, 413);
    assert.deepEqual(JSON.parse(text), { message: "Запит занадто великий" });
    assert.doesNotMatch(text, /entity\.too\.large|limit|stack/i);
  });

  test("keeps notFound responses user-friendly", async () => {
    const response = await fetch(`${baseUrl}/missing-route`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.message, "Маршрут GET /missing-route не знайдено");
  });
});
