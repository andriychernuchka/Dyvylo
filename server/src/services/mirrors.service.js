import { query, queryOne } from "../db/index.js";
import { ApiError } from "../utils/ApiError.js";
import { requiredString } from "../utils/validate.js";
import { getTitleRow } from "./titles.service.js";

function mapMirror(row) {
  return {
    id: row.id,
    name: row.name,
    ping: row.ping,
    load: row.load,
  };
}

export async function listMirrors() {
  const rows = await query("SELECT * FROM `mirrors` ORDER BY `sort_order` ASC");

  return rows.map(mapMirror);
}

export async function getSelection(userId, titleId) {
  if (!(await getTitleRow(titleId))) throw new ApiError(404, "Тайтл не знайдено");

  const row = await queryOne(
    `SELECT m.*
     FROM \`mirror_selections\` ms
     JOIN \`mirrors\` m ON m.id = ms.mirror_id
     WHERE ms.user_id = ? AND ms.title_id = ?`,
    [userId, titleId],
  );

  if (row) {
    return {
      titleId,
      mirrorId: row.id,
      mirror: mapMirror(row),
    };
  }

  const fallback = await queryOne(
    "SELECT * FROM `mirrors` ORDER BY `sort_order` ASC LIMIT 1",
  );

  return {
    titleId,
    mirrorId: fallback?.id || null,
    mirror: fallback ? mapMirror(fallback) : null,
  };
}

export async function setSelection(userId, titleId, payload) {
  if (!(await getTitleRow(titleId))) throw new ApiError(404, "Тайтл не знайдено");

  const mirrorId = requiredString(payload?.mirrorId, "mirrorId", {
    min: 1,
    max: 120,
  });

  const mirror = await queryOne("SELECT * FROM `mirrors` WHERE `id` = ?", [
    mirrorId,
  ]);

  if (!mirror) throw new ApiError(404, "Зеркало не знайдено");

  await query(
    `INSERT INTO \`mirror_selections\` (\`user_id\`, \`title_id\`, \`mirror_id\`, \`updated_at\`)
     VALUES (?, ?, ?, ?) AS \`new\`
     ON DUPLICATE KEY UPDATE
       \`mirror_id\` = \`new\`.\`mirror_id\`,
       \`updated_at\` = \`new\`.\`updated_at\``,
    [userId, titleId, mirrorId, new Date().toISOString()],
  );

  return {
    titleId,
    mirrorId: mirror.id,
    mirror: mapMirror(mirror),
  };
}
