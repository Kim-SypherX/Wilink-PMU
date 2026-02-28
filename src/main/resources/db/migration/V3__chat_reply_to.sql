ALTER TABLE chat_messages ADD COLUMN reply_to_id BIGINT REFERENCES chat_messages(id);
