
import pool from "./config/db.js";

async function createCommunityTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS community_messages (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        sender_id INT NOT NULL,
        message_text TEXT NULL,
        attachment_url VARCHAR(500) NULL,
        attachment_type ENUM('image', 'video', 'audio') NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

        PRIMARY KEY (id),

        INDEX idx_community_created_at (created_at),
        INDEX idx_community_sender (sender_id),

        CONSTRAINT fk_community_sender
          FOREIGN KEY (sender_id)
          REFERENCES users(id)
          ON DELETE CASCADE

      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log("Community messages table created successfully!");
  } catch (error) {
    console.error("Table creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

createCommunityTable();
