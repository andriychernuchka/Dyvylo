import bcrypt from "bcrypt";
import { config } from "../config.js";
import { MOCK_RELEASES, MOCK_EPISODES, STREAM_NODES } from "./seedData.js";

function minutesToSeconds(value) {
  const match = String(value).match(/(\d+)\s*хв/);
  return match ? Number(match[1]) * 60 : 0;
}

function timecodeToSeconds(value) {
  const [minutes, seconds] = String(value).split(":").map(Number);
  return (minutes || 0) * 60 + (seconds || 0);
}

export async function seedDatabase(connection) {
  await connection.beginTransaction();

  try {
    await seedCatalog(connection);
    if (!config.isProduction) {
      await seedDemoUser(connection);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}

async function seedCatalog(connection) {
  const now = new Date().toISOString();

  for (const release of MOCK_RELEASES) {
    await connection.query(
      `INSERT IGNORE INTO \`titles\` (
        \`id\`, \`title\`, \`title_uk\`, \`type\`, \`creator\`, \`year\`, \`genre\`,
        \`quality\`, \`rating\`, \`duration\`, \`duration_sec\`, \`bitrate\`,
        \`badge_text\`, \`studio\`, \`episodes_count\`, \`synopsis\`, \`poster\`,
        \`backdrop\`, \`tags\`, \`created_at\`
      ) VALUES (
        :id, :title, :titleUk, :type, :creator, :year, :genre,
        :quality, :rating, :duration, :durationSec, :bitrate,
        :badgeText, :studio, :episodesCount, :synopsis, :poster,
        :backdrop, :tags, :createdAt
      )`,
      {
        id: release.id,
        title: release.title,
        titleUk: release.titleUk,
        type: release.type,
        creator: release.creator,
        year: release.year,
        genre: release.genre,
        quality: release.quality,
        rating: release.rating,
        duration: release.duration,
        durationSec: minutesToSeconds(release.duration),
        bitrate: release.bitrate,
        badgeText: release.badgeText || null,
        studio: release.studio,
        episodesCount: release.episodesCount || null,
        synopsis: release.synopsis,
        poster: release.poster || null,
        backdrop: release.backdrop || null,
        tags: JSON.stringify(release.tags || []),
        createdAt: now,
      },
    );
  }

  for (const [index, episode] of MOCK_EPISODES.entries()) {
    await connection.query(
      `INSERT IGNORE INTO \`episodes\` (
        \`id\`, \`title_id\`, \`num\`, \`title\`, \`duration\`,
        \`duration_sec\`, \`description\`, \`sort_order\`
      ) VALUES (
        :id, :titleId, :num, :title, :duration,
        :durationSec, :description, :sortOrder
      )`,
      {
        id: episode.id,
        titleId: "cyberpunk-edgerunners",
        num: episode.num,
        title: episode.title,
        duration: episode.duration,
        durationSec: timecodeToSeconds(episode.duration),
        description: episode.desc,
        sortOrder: index + 1,
      },
    );
  }

  for (const [index, mirror] of STREAM_NODES.entries()) {
    await connection.query(
      `INSERT IGNORE INTO \`mirrors\` (\`id\`, \`name\`, \`ping\`, \`load\`, \`sort_order\`)
       VALUES (:id, :name, :ping, :load, :sortOrder)`,
      {
        id: mirror.id,
        name: mirror.name,
        ping: mirror.ping,
        load: mirror.load,
        sortOrder: index + 1,
      },
    );
  }
}

async function seedDemoUser(connection) {
  const demoEmail = "operator@dyvylo.net";
  const [existing] = await connection.query(
    "SELECT `id` FROM `users` WHERE `email` = ? LIMIT 1",
    [demoEmail],
  );

  if (existing.length) return;

  const now = new Date();
  const userId = "user_demo";

  await connection.query(
    `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password_hash\`, \`created_at\`)
     VALUES (?, ?, ?, ?, ?)`,
    [
      userId,
      "nick",
      demoEmail,
      await bcrypt.hash("demo", config.bcryptRounds),
      now.toISOString(),
    ],
  );

  const bookmarks = ["blade-runner-2049", "cyberpunk-edgerunners", "akira"];

  for (const [index, titleId] of bookmarks.entries()) {
    await connection.query(
      `INSERT IGNORE INTO \`bookmarks\` (\`user_id\`, \`title_id\`, \`created_at\`)
       VALUES (?, ?, ?)`,
      [userId, titleId, new Date(now.getTime() - index * 60_000).toISOString()],
    );
  }

  const progress = [
    {
      titleId: "cyberpunk-edgerunners",
      episodeId: "ep-2",
      positionSec: 1512 * 0.75,
      durationSec: 1512,
      completed: 0,
      updatedAt: new Date(now.getTime() - 10 * 60_000).toISOString(),
    },
    {
      titleId: "blade-runner-2049",
      episodeId: "",
      positionSec: 42 * 60 + 18,
      durationSec: 164 * 60,
      completed: 0,
      updatedAt: new Date(now.getTime() - 60 * 60_000).toISOString(),
    },
    {
      titleId: "ghost-in-the-shell",
      episodeId: "",
      positionSec: 83 * 60,
      durationSec: 83 * 60,
      completed: 1,
      updatedAt: new Date(now.getTime() - 24 * 60 * 60_000).toISOString(),
    },
  ];

  for (const item of progress) {
    await connection.query(
      `INSERT IGNORE INTO \`watch_progress\` (
        \`user_id\`, \`title_id\`, \`episode_id\`,
        \`position_sec\`, \`duration_sec\`, \`completed\`, \`updated_at\`
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        item.titleId,
        item.episodeId,
        item.positionSec,
        item.durationSec,
        item.completed,
        item.updatedAt,
      ],
    );
  }

  await connection.query(
    `INSERT IGNORE INTO \`mirror_selections\` (
      \`user_id\`, \`title_id\`, \`mirror_id\`, \`updated_at\`
    ) VALUES (?, ?, ?, ?)`,
    [userId, "blade-runner-2049", "uakino-proxy", now.toISOString()],
  );
}
