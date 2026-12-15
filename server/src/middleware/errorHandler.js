import { ApiError } from "../utils/ApiError.js";

const GENERIC_SERVER_ERROR = "Внутрішня помилка сервера";
const SERVICE_UNAVAILABLE_MESSAGE =
  "Сервіс тимчасово недоступний. Спробуйте пізніше";

// Known database errors mapped to safe, user-friendly responses.
// Never forward raw database messages to the client.
const DB_ERROR_RESPONSES = {
  ER_DUP_ENTRY: [409, "Запис уже існує"],
  ER_NO_REFERENCED_ROW_2: [400, "Пов'язаний запис не знайдено"],
  ER_ROW_IS_REFERENCED_2: [409, "Запис використовується іншими даними"],
  ER_DATA_TOO_LONG: [400, "Передані дані занадто довгі"],
  ER_WARN_DATA_OUT_OF_RANGE: [400, "Передане значення поза допустимим діапазоном"],
  WARN_DATA_TRUNCATED: [400, "Передане значення має некоректний формат"],
  ER_TRUNCATED_WRONG_VALUE: [400, "Передане значення має некоректний формат"],
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: [400, "Передане значення має некоректний формат"],
  ER_NO_DEFAULT_FOR_FIELD: [400, "Не заповнено обов'язкове поле"],
  ER_LOCK_DEADLOCK: [409, "Не вдалося виконати операцію. Спробуйте ще раз"],
  ER_LOCK_WAIT_TIMEOUT: [503, SERVICE_UNAVAILABLE_MESSAGE],
};

// Connection/configuration database errors: report as temporary outage.
const DB_UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "ECONNRESET",
  "EPIPE",
  "PROTOCOL_CONNECTION_LOST",
  "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
  "PROTOCOL_ENQUEUE_AFTER_QUIT",
  "PROTOCOL_PACKETS_OUT_OF_ORDER",
  "ER_ACCESS_DENIED_ERROR",
  "ER_BAD_DB_ERROR",
  "ER_BAD_HOST_ERROR",
  "ER_CON_COUNT_ERROR",
  "ER_HOST_IS_BLOCKED",
  "ER_SERVER_SHUTDOWN",
  "ER_CLIENT_INTERACTION_TIMEOUT",
]);

const CLIENT_ERROR_MESSAGES = {
  400: "Некоректний запит",
  401: "Потрібна авторизація",
  403: "Доступ заборонено",
  404: "Ресурс не знайдено",
  405: "Метод не підтримується",
  409: "Конфлікт даних",
  413: "Запит занадто великий",
  415: "Непідтримуваний формат даних",
  422: "Некоректні дані запиту",
  429: "Забагато запитів. Спробуйте пізніше",
};

function isDatabaseError(error) {
  if (!error || typeof error !== "object") return false;

  const code = typeof error.code === "string" ? error.code : "";

  return (
    typeof error.sqlMessage === "string" ||
    typeof error.sqlState === "string" ||
    typeof error.errno === "number" ||
    code.startsWith("ER_") ||
    code.startsWith("PROTOCOL_") ||
    DB_UNAVAILABLE_CODES.has(code)
  );
}

function isBodyParserError(error) {
  return (
    error?.type === "entity.parse.failed" ||
    error?.type === "entity.too.large" ||
    (error instanceof SyntaxError && error.status === 400 && "body" in error)
  );
}

function toPublicError(error) {
  // Our own ApiError messages are written for users. Never expose 5xx details though.
  if (error instanceof ApiError) {
    const status = Number.isInteger(error.status) ? error.status : 500;

    if (status >= 500) {
      return { status: 500, message: GENERIC_SERVER_ERROR };
    }

    return { status, message: error.message, errors: error.errors };
  }

  // Malformed JSON / oversized request body produced by express.json().
  if (isBodyParserError(error)) {
    if (error.type === "entity.too.large" || error.status === 413) {
      return { status: 413, message: CLIENT_ERROR_MESSAGES[413] };
    }

    return { status: 400, message: "Некоректний формат даних у запиті" };
  }

  // Raw database errors: map to safe status/message only.
  if (isDatabaseError(error)) {
    const code = typeof error.code === "string" ? error.code : "";
    const mapped = DB_ERROR_RESPONSES[code];

    if (mapped) return { status: mapped[0], message: mapped[1] };

    if (
      DB_UNAVAILABLE_CODES.has(code) ||
      error.fatal === true ||
      error.status === 503
    ) {
      return { status: 503, message: SERVICE_UNAVAILABLE_MESSAGE };
    }

    return { status: 500, message: GENERIC_SERVER_ERROR };
  }

  // Other known client errors (e.g. URI parsing errors) without leaking internals.
  const status = Number.isInteger(error?.status) ? error.status : 500;

  if (status >= 400 && status < 500) {
    return {
      status,
      message: CLIENT_ERROR_MESSAGES[status] || CLIENT_ERROR_MESSAGES[400],
    };
  }

  return { status: 500, message: GENERIC_SERVER_ERROR };
}

export function notFound(req, _res, next) {
  next(new ApiError(404, `Маршрут ${req.method} ${req.originalUrl} не знайдено`));
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) {
    console.error("[server]", error);
    res.end();
    return;
  }

  const { status, message, errors } = toPublicError(error);

  // Log full details on the server, never send them to the client.
  if (status >= 500 || !(error instanceof ApiError)) {
    console.error("[server]", error);
  }

  const payload = { message };

  if (errors) payload.errors = errors;

  return res.status(status).json(payload);
}
