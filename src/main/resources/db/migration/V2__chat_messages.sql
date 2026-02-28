CREATE TABLE chat_messages (
    id          BIGSERIAL PRIMARY KEY,
    contenu     TEXT NOT NULL,
    auteur_id   BIGINT NOT NULL REFERENCES users(id),
    groupe_id   BIGINT NOT NULL REFERENCES groupes_parie(id),
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_groupe ON chat_messages(groupe_id, created_at);
