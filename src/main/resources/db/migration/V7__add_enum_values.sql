-- Migration V7: ajout des nouvelles valeurs d'enum pour les complétifs et transactions

-- Ajouter ANNULE à statut_completif (pour les complétifs jamais complétés avant la fin d'une course)
ALTER TYPE statut_completif ADD VALUE IF NOT EXISTS 'ANNULE';

-- Ajouter REMBOURSEMENT à type_transaction (pour les remboursements de complétifs annulés)
ALTER TYPE type_transaction ADD VALUE IF NOT EXISTS 'REMBOURSEMENT';
