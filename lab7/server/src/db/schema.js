export async function createSchema(connection) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`users\` (
      \`id\` VARCHAR(64) NOT NULL,
      \`name\` VARCHAR(120) NOT NULL,
      \`email\` VARCHAR(255) NOT NULL,
      \`password_hash\` VARCHAR(255) NOT NULL,
      \`created_at\` VARCHAR(32) NOT NULL,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_users_email\` (\`email\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`titles\` (
      \`id\` VARCHAR(64) NOT NULL,
      \`title\` VARCHAR(255) NOT NULL,
      \`title_uk\` VARCHAR(255) NOT NULL,
      \`type\` VARCHAR(32) NOT NULL,
      \`creator\` VARCHAR(255) NOT NULL,
      \`year\` SMALLINT UNSIGNED NOT NULL,
      \`genre\` VARCHAR(255) NOT NULL,
      \`quality\` VARCHAR(64) NOT NULL,
      \`rating\` DECIMAL(4,1) NOT NULL,
      \`duration\` VARCHAR(32) NOT NULL,
      \`duration_sec\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`bitrate\` VARCHAR(32) NOT NULL,
      \`badge_text\` VARCHAR(64) NULL,
      \`studio\` VARCHAR(255) NOT NULL,
      \`episodes_count\` VARCHAR(64) NULL,
      \`synopsis\` TEXT NOT NULL,
      \`poster\` VARCHAR(512) NULL,
      \`backdrop\` VARCHAR(512) NULL,
      \`tags\` TEXT NOT NULL,
      \`created_at\` VARCHAR(32) NOT NULL,
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`episodes\` (
      \`id\` VARCHAR(64) NOT NULL,
      \`title_id\` VARCHAR(64) NOT NULL,
      \`num\` VARCHAR(32) NOT NULL,
      \`title\` VARCHAR(255) NOT NULL,
      \`duration\` VARCHAR(32) NOT NULL,
      \`duration_sec\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`description\` TEXT NOT NULL,
      \`sort_order\` INT NOT NULL DEFAULT 0,
      PRIMARY KEY (\`id\`),
      KEY \`idx_episodes_title\` (\`title_id\`, \`sort_order\`),
      CONSTRAINT \`fk_episodes_title\` FOREIGN KEY (\`title_id\`)
        REFERENCES \`titles\` (\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`mirrors\` (
      \`id\` VARCHAR(64) NOT NULL,
      \`name\` VARCHAR(120) NOT NULL,
      \`ping\` VARCHAR(32) NOT NULL,
      \`load\` VARCHAR(32) NOT NULL,
      \`sort_order\` INT NOT NULL DEFAULT 0,
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`bookmarks\` (
      \`user_id\` VARCHAR(64) NOT NULL,
      \`title_id\` VARCHAR(64) NOT NULL,
      \`created_at\` VARCHAR(32) NOT NULL,
      PRIMARY KEY (\`user_id\`, \`title_id\`),
      KEY \`idx_bookmarks_user\` (\`user_id\`, \`created_at\`),
      CONSTRAINT \`fk_bookmarks_user\` FOREIGN KEY (\`user_id\`)
        REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
      CONSTRAINT \`fk_bookmarks_title\` FOREIGN KEY (\`title_id\`)
        REFERENCES \`titles\` (\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`watch_progress\` (
      \`user_id\` VARCHAR(64) NOT NULL,
      \`title_id\` VARCHAR(64) NOT NULL,
      \`episode_id\` VARCHAR(64) NOT NULL DEFAULT '',
      \`position_sec\` DOUBLE NOT NULL DEFAULT 0,
      \`duration_sec\` DOUBLE NOT NULL DEFAULT 0,
      \`completed\` TINYINT(1) NOT NULL DEFAULT 0,
      \`updated_at\` VARCHAR(32) NOT NULL,
      PRIMARY KEY (\`user_id\`, \`title_id\`, \`episode_id\`),
      KEY \`idx_progress_user\` (\`user_id\`, \`updated_at\`),
      CONSTRAINT \`fk_progress_user\` FOREIGN KEY (\`user_id\`)
        REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
      CONSTRAINT \`fk_progress_title\` FOREIGN KEY (\`title_id\`)
        REFERENCES \`titles\` (\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`mirror_selections\` (
      \`user_id\` VARCHAR(64) NOT NULL,
      \`title_id\` VARCHAR(64) NOT NULL,
      \`mirror_id\` VARCHAR(64) NOT NULL,
      \`updated_at\` VARCHAR(32) NOT NULL,
      PRIMARY KEY (\`user_id\`, \`title_id\`),
      CONSTRAINT \`fk_selections_user\` FOREIGN KEY (\`user_id\`)
        REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
      CONSTRAINT \`fk_selections_title\` FOREIGN KEY (\`title_id\`)
        REFERENCES \`titles\` (\`id\`) ON DELETE CASCADE,
      CONSTRAINT \`fk_selections_mirror\` FOREIGN KEY (\`mirror_id\`)
        REFERENCES \`mirrors\` (\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS \`password_resets\` (
      \`id\` VARCHAR(64) NOT NULL,
      \`user_id\` VARCHAR(64) NOT NULL,
      \`token_hash\` CHAR(64) NOT NULL,
      \`expires_at\` VARCHAR(32) NOT NULL,
      \`created_at\` VARCHAR(32) NOT NULL,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_password_resets_token\` (\`token_hash\`),
      KEY \`idx_password_resets_user\` (\`user_id\`),
      CONSTRAINT \`fk_password_resets_user\` FOREIGN KEY (\`user_id\`)
        REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);
}
