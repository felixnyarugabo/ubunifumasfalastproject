import pool from "../config/db.js";
try {
    const [rows] = await pool.query("SHOW TABLES");
    const names = rows.map(row => Object.values(row)[0]);
    const expected = [
        "conversations",
        "conversation_participants",
        "conversation_messages",
        "message_reports",
        "push_subscriptions"
    ];
    console.table(
        expected.map(table => ({
            table,
            exists: names.includes(table)
        }))
    );
} catch (error) {
    console.error(error.message);
} finally {
    await pool.end();
}
