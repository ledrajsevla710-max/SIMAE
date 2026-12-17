-- GNOSIA 0.2: separate versioned reference matrices and item-level review.
BEGIN;
SET LOCAL search_path TO gnosia, pg_catalog;
CREATE TABLE evaluation_matrices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 source text NOT NULL CHECK(source IN ('SAEB','SAEPI','INTERNA')),
 version text NOT NULL CHECK(length(trim(version))>0),
 grade smallint NOT NULL CHECK(grade BETWEEN 1 AND 9),
 subject text NOT NULL,
 source_reference text NOT NULL CHECK(length(trim(source_reference))>0),
 verified_at timestamptz,
 UNIQUE(network_id,source,version,grade,subject),
 UNIQUE(id,network_id)
);
CREATE TABLE matrix_skills (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 matrix_id uuid NOT NULL,
 network_id uuid NOT NULL,
 code text NOT NULL,
 description text NOT NULL,
 FOREIGN KEY(matrix_id,network_id) REFERENCES evaluation_matrices(id,network_id),
 UNIQUE(matrix_id,code),
 UNIQUE(id,network_id)
);
CREATE TABLE question_matrix_skills (
 question_id uuid NOT NULL,
 matrix_skill_id uuid NOT NULL,
 network_id uuid NOT NULL,
 FOREIGN KEY(question_id,network_id) REFERENCES questions(id,network_id),
 FOREIGN KEY(matrix_skill_id,network_id) REFERENCES matrix_skills(id,network_id),
 PRIMARY KEY(question_id,matrix_skill_id)
);
ALTER TABLE assessments ADD COLUMN reference_month date;
ALTER TABLE assessments ADD CONSTRAINT assessment_month_first_day CHECK(reference_month IS NULL OR (EXTRACT(day FROM reference_month)=1 AND date_trunc('month',scheduled_on::timestamp)::date=reference_month));
CREATE INDEX assessments_month_idx ON assessments(network_id,reference_month);
ALTER TABLE assessment_results ADD CONSTRAINT assessment_results_id_exam_net UNIQUE(id,assessment_id,network_id);
ALTER TABLE assessment_items ADD CONSTRAINT assessment_items_exam_question_net UNIQUE(assessment_id,question_id,network_id);
CREATE TABLE assessment_item_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL,
 result_id uuid NOT NULL,
 assessment_id uuid NOT NULL,
 question_id uuid NOT NULL,
 response_method text NOT NULL CHECK(response_method IN ('manual','omr','discursive_review')),
 marked_option text CHECK(marked_option IN ('A','B','C','D','E')),
 points numeric(8,2) NOT NULL CHECK(points>=0),
 max_points numeric(8,2) NOT NULL CHECK(max_points>0 AND points<=max_points),
 reviewed_by uuid NOT NULL REFERENCES accounts(id),
 reviewed_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(result_id,assessment_id,network_id) REFERENCES assessment_results(id,assessment_id,network_id),
 FOREIGN KEY(assessment_id,question_id,network_id) REFERENCES assessment_items(assessment_id,question_id,network_id),
 UNIQUE(result_id,question_id)
);
ALTER TABLE evaluation_matrices ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_matrices FORCE ROW LEVEL SECURITY;
ALTER TABLE matrix_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_skills FORCE ROW LEVEL SECURITY;
ALTER TABLE question_matrix_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_matrix_skills FORCE ROW LEVEL SECURITY;
ALTER TABLE assessment_item_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_item_reviews FORCE ROW LEVEL SECURITY;
REVOKE ALL ON evaluation_matrices,matrix_skills,question_matrix_skills,assessment_item_reviews FROM PUBLIC;
COMMIT;
