-- Migration V8 : ajout du champ pmu_ref_code pour la déduplication lors de la synchro PMU.fr
ALTER TABLE courses ADD COLUMN IF NOT EXISTS pmu_ref_code VARCHAR(30);
CREATE UNIQUE INDEX IF NOT EXISTS uq_courses_pmu_ref_code ON courses(pmu_ref_code) WHERE pmu_ref_code IS NOT NULL;
