-- Extension pour UUID (optionnel mais utile)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum types PostgreSQL
CREATE TYPE role_type AS ENUM ('CLIENT', 'ADMIN');
CREATE TYPE type_pari AS ENUM ('TIERCE', 'QUARTE', 'QUINTE');
CREATE TYPE type_groupe AS ENUM ('BLEU', 'ORANGE');
CREATE TYPE statut_course AS ENUM ('EN_ATTENTE', 'EN_COURS', 'TERMINEE');
CREATE TYPE statut_pari AS ENUM ('EN_ATTENTE', 'GAGNANT', 'PERDANT');
CREATE TYPE statut_groupe AS ENUM ('OUVERT', 'COMPLET', 'TERMINE');
CREATE TYPE statut_credit AS ENUM ('ACTIF', 'REMBOURSE', 'EN_RETARD');
CREATE TYPE statut_completif AS ENUM ('EN_ATTENTE', 'COMPLET', 'JOUE');
CREATE TYPE statut_transaction AS ENUM ('EN_ATTENTE', 'TERMINE', 'ECHOUE');
CREATE TYPE type_transaction AS ENUM ('DEPOT', 'RETRAIT', 'PARI', 'GAIN', 'CREDIT_ACCORDE', 'CREDIT_REMBOURSE', 'COMPLETIF');
CREATE TYPE source_financement AS ENUM ('SOLDE', 'CREDIT', 'COMPLETIF');
CREATE TYPE type_remboursement AS ENUM ('EN_CAS_DE_GAIN', 'EN_CAS_DE_PERTE', 'FLEXIBLE');

-- Table users
CREATE TABLE users (
    id                  BIGSERIAL PRIMARY KEY,
    email               VARCHAR(150) NOT NULL UNIQUE,
    password            VARCHAR(255) NOT NULL,
    nom                 VARCHAR(100),
    prenom              VARCHAR(100),
    telephone           VARCHAR(20),
    role                role_type NOT NULL DEFAULT 'CLIENT',
    solde               NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    credit_disponible   NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    actif               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Table courses
CREATE TABLE courses (
    id                      BIGSERIAL PRIMARY KEY,
    lieu                    VARCHAR(150) NOT NULL,
    date_heure              TIMESTAMP NOT NULL,
    type_pari_disponible    type_pari NOT NULL,
    nombre_chevaux          INTEGER NOT NULL DEFAULT 20,
    statut                  statut_course NOT NULL DEFAULT 'EN_ATTENTE',
    resultat_officiel       VARCHAR(50),
    created_at              TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Table groupes_parie
CREATE TABLE groupes_parie (
    id              BIGSERIAL PRIMARY KEY,
    nom             VARCHAR(150) NOT NULL,
    type            type_groupe NOT NULL,
    statut          statut_groupe NOT NULL DEFAULT 'OUVERT',
    capacite_max    INTEGER NOT NULL DEFAULT 10,
    createur_id     BIGINT NOT NULL REFERENCES users(id),
    course_id       BIGINT NOT NULL REFERENCES courses(id),
    total_gains     NUMERIC(15,2) DEFAULT 0.00,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Table groupe_membres (relation ManyToMany)
CREATE TABLE groupe_membres (
    groupe_id   BIGINT NOT NULL REFERENCES groupes_parie(id),
    user_id     BIGINT NOT NULL REFERENCES users(id),
    PRIMARY KEY (groupe_id, user_id)
);

-- Table paris
CREATE TABLE paris (
    id                      BIGSERIAL PRIMARY KEY,
    joueur_id               BIGINT NOT NULL REFERENCES users(id),
    course_id               BIGINT NOT NULL REFERENCES courses(id),
    groupe_id               BIGINT REFERENCES groupes_parie(id),
    type_pari               type_pari NOT NULL,
    source                  source_financement NOT NULL DEFAULT 'SOLDE',
    mise_par_combinaison    NUMERIC(10,2) NOT NULL,
    mise_total              NUMERIC(10,2) NOT NULL,
    gain_obtenu             NUMERIC(15,2),
    statut                  statut_pari NOT NULL DEFAULT 'EN_ATTENTE',
    created_at              TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Table pari_combinaisons (ElementCollection)
CREATE TABLE pari_combinaisons (
    pari_id         BIGINT NOT NULL REFERENCES paris(id),
    combinaison     VARCHAR(30) NOT NULL
);

-- Table paris_completifs
CREATE TABLE paris_completifs (
    id              BIGSERIAL PRIMARY KEY,
    course_id       BIGINT NOT NULL REFERENCES courses(id),
    combinaison     VARCHAR(30) NOT NULL,
    mise_cible      NUMERIC(10,2) NOT NULL,
    mise_cumulee    NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    statut          statut_completif NOT NULL DEFAULT 'EN_ATTENTE',
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Table participations_completif
CREATE TABLE participations_completif (
    id                  BIGSERIAL PRIMARY KEY,
    pari_completif_id   BIGINT NOT NULL REFERENCES paris_completifs(id),
    joueur_id           BIGINT NOT NULL REFERENCES users(id),
    montant_contribue   NUMERIC(10,2) NOT NULL,
    gain_partiel        NUMERIC(15,2)
);

-- Table credits
CREATE TABLE credits (
    id                  BIGSERIAL PRIMARY KEY,
    joueur_id           BIGINT NOT NULL REFERENCES users(id),
    admin_accordeur_id  BIGINT NOT NULL REFERENCES users(id),
    montant_accorde     NUMERIC(10,2) NOT NULL,
    montant_rembourse   NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    montant_restant     NUMERIC(10,2) NOT NULL,
    type_remboursement  type_remboursement NOT NULL,
    statut              statut_credit NOT NULL DEFAULT 'ACTIF',
    date_echeance       DATE,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Table transactions
CREATE TABLE transactions (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id),
    pari_id     BIGINT REFERENCES paris(id),
    type        type_transaction NOT NULL,
    montant     NUMERIC(15,2) NOT NULL,
    solde_avant NUMERIC(15,2) NOT NULL,
    solde_apres NUMERIC(15,2) NOT NULL,
    description VARCHAR(255),
    reference   VARCHAR(100),
    statut      statut_transaction NOT NULL DEFAULT 'TERMINE',
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Index utiles pour les performances
CREATE INDEX idx_paris_joueur ON paris(joueur_id);
CREATE INDEX idx_paris_course ON paris(course_id);
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_created ON transactions(created_at);
CREATE INDEX idx_courses_statut ON courses(statut);
CREATE INDEX idx_groupes_statut ON groupes_parie(statut);