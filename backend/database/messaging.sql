
CREATE TABLE IF NOT EXISTS conversations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    conversation_type ENUM('direct', 'visitor') NOT NULL DEFAULT 'direct',
    status ENUM('active', 'blocked', 'closed') NOT NULL DEFAULT 'active',
    created_by_user_id INT NULL,
    visitor_name VARCHAR(150) NULL,
    visitor_email VARCHAR(150) NULL,
    visitor_phone VARCHAR(30) NULL,
    visitor_token_hash VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    last_message_at TIMESTAMP NULL,

    INDEX idx_conversations_type (conversation_type),
    INDEX idx_conversations_status (status),
    INDEX idx_conversations_last_message (last_message_at),

    CONSTRAINT fk_conversations_creator
        FOREIGN KEY (created_by_user_id)
        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS conversation_participants (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    conversation_id BIGINT UNSIGNED NOT NULL,
    user_id INT NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_read_at TIMESTAMP NULL,
    is_muted TINYINT(1) DEFAULT 0,

    UNIQUE KEY unique_conversation_user (conversation_id, user_id),
    INDEX idx_participant_user (user_id),

    CONSTRAINT fk_participant_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id) ON DELETE CASCADE,

    CONSTRAINT fk_participant_user
        FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversation_messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    conversation_id BIGINT UNSIGNED NOT NULL,
    sender_type ENUM('user', 'visitor') NOT NULL,
    sender_user_id INT NULL,
    sender_display_name VARCHAR(150) NULL,
    message_type ENUM('text', 'system') NOT NULL DEFAULT 'text',
    message TEXT NOT NULL,
    is_deleted TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_messages_conversation (conversation_id, created_at),
    INDEX idx_messages_sender (sender_user_id),

    CONSTRAINT fk_message_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id) ON DELETE CASCADE,

    CONSTRAINT fk_message_sender
        FOREIGN KEY (sender_user_id)
        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS message_reports (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    message_id BIGINT UNSIGNED NOT NULL,
    conversation_id BIGINT UNSIGNED NOT NULL,
    reporter_user_id INT NOT NULL,
    reason VARCHAR(1000) NOT NULL,
    status ENUM('pending', 'reviewed', 'resolved') DEFAULT 'pending',
    reviewed_by_user_id INT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_reports_status (status),

    CONSTRAINT fk_report_message
        FOREIGN KEY (message_id)
        REFERENCES conversation_messages(id) ON DELETE CASCADE,

    CONSTRAINT fk_report_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id) ON DELETE CASCADE,

    CONSTRAINT fk_report_reporter
        FOREIGN KEY (reporter_user_id)
        REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT fk_report_reviewer
        FOREIGN KEY (reviewed_by_user_id)
        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    conversation_id BIGINT UNSIGNED NULL,
    endpoint TEXT NOT NULL,
    endpoint_hash CHAR(64) NOT NULL,
    p256dh_key VARCHAR(255) NOT NULL,
    auth_key VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_push_endpoint (endpoint_hash),
    INDEX idx_push_user (user_id),
    INDEX idx_push_conversation (conversation_id),

    CONSTRAINT fk_push_user
        FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT fk_push_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id) ON DELETE CASCADE
);
