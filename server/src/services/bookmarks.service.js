import { query } from "../db/index.js";
import { ApiError } from "../utils/ApiError.js";
import { requiredString } from "../utils/validate.js";
import { getTitleRow, rowToTitle } from "./titles.service.js";

export async function listBookmarks(userId) {
  const rows = await query(
    `SELECT t.*
     FROM \`bookmarks\` b
     JOIN \`titles\` t ON t.id = b.title_id
     WHERE b.user_id = ?
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return rows.map(rowToTitle);
}

export async function addBookmark(userId, payload) {
  const titleId = requiredString(payload?.id ?? payload?.titleId, "id", {
    min: 1,
    max: 120,
  });

  const title = await getTitleRow(titleId);

  if (!title) throw new ApiError(404, "Тайтл не знайдено");

  await query(
    `INSERT IGNORE INTO \`bookmarks\` (\`user_id\`, \`title_id\`, \`created_at\`)
     VALUES (?, ?, ?)`,
    [userId, titleId, new Date().toISOString()],
  );

  return rowToTitle(title);
}

export async function removeBookmark(userId, titleId) {
  await query(
    "DELETE FROM `bookmarks` WHERE `user_id` = ? AND `title_id` = ?",
    [userId, titleId],
  );

  return { ok: true };
}

export async function clearBookmarks(userId) {
  await query("DELETE FROM `bookmarks` WHERE `user_id` = ?", [userId]);
}
