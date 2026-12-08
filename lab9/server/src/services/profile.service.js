import bcrypt from "bcrypt";
import { query, queryOne } from "../db/index.js";
import { config } from "../config.js";
import { ApiError } from "../utils/ApiError.js";
import {
  requiredEmail,
  requiredPassword,
  requiredString,
} from "../utils/validate.js";
import { getUserById, toPublicUser } from "./auth.service.js";

export async function getProfile(userId) {
  const user = await getUserById(userId);

  const bookmarksRow = await queryOne(
    "SELECT COUNT(*) AS `count` FROM `bookmarks` WHERE `user_id` = ?",
    [userId],
  );

  const watched = await queryOne(
    `SELECT
       COALESCE(SUM(
         CASE
           WHEN duration_sec > 0 AND position_sec > duration_sec THEN duration_sec
           ELSE position_sec
         END
       ), 0) AS seconds,
       COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed
     FROM \`watch_progress\`
     WHERE \`user_id\` = ?`,
    [userId],
  );

  return {
    ...toPublicUser(user),
    stats: {
      bookmarksCount: Number(bookmarksRow?.count || 0),
      watchedHours: Number((Number(watched?.seconds || 0) / 3600).toFixed(1)),
      completedCount: Number(watched?.completed || 0),
      uptimePercent: 99.98,
    },
  };
}

export async function updateProfile(userId, payload) {
  const current = await getUserById(userId);

  const name = payload?.name === undefined
    ? undefined
    : requiredString(payload.name, "name", { min: 2, max: 50 });

  const email = payload?.email === undefined
    ? undefined
    : requiredEmail(payload.email);

  if (name === undefined && email === undefined) {
    throw new ApiError(400, "Немає полів для оновлення", {
      body: "Передайте name та/або email",
    });
  }

  if (email && email !== current.email) {
    const conflict = await queryOne(
      "SELECT `id` FROM `users` WHERE `email` = ? AND `id` <> ?",
      [email, userId],
    );

    if (conflict) {
      throw new ApiError(409, "Користувач з такою поштою вже існує", {
        email: "Ця пошта вже зареєстрована",
      });
    }
  }

  await query(
    `UPDATE \`users\`
     SET \`name\` = COALESCE(?, \`name\`),
         \`email\` = COALESCE(?, \`email\`)
     WHERE \`id\` = ?`,
    [name ?? null, email ?? null, userId],
  );

  return getProfile(userId);
}

export async function changePassword(userId, payload) {
  const currentPassword = typeof payload?.currentPassword === "string"
    ? payload.currentPassword
    : "";
  const newPassword = requiredPassword(payload?.newPassword, "newPassword");

  if (!currentPassword) {
    throw new ApiError(400, "Вкажіть поточний пароль", {
      currentPassword: "Поточний пароль є обов'язковим",
    });
  }

  const user = await getUserById(userId);
  const matches = await bcrypt.compare(currentPassword, user.password_hash);

  if (!matches) {
    throw new ApiError(400, "Поточний пароль невірний", {
      currentPassword: "Пароль не збігається",
    });
  }

  const passwordHash = await bcrypt.hash(newPassword, config.bcryptRounds);

  await query("UPDATE `users` SET `password_hash` = ? WHERE `id` = ?", [
    passwordHash,
    userId,
  ]);

  return { ok: true };
}
