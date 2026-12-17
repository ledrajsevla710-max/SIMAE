-- GNOSIA / SIMAE v0.1.0
-- Initial migration. Run in a newly dedicated database only.
-- Schema is private; no anonymous/client privileges or access policies yet.
BEGIN;
CREATE SCHEMA gnosia;
REVOKE ALL ON SCHEMA gnosia FROM PUBLIC;
SET LOCAL search_path TO gnosia, pg_catalog;

CREATE TABLE networks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) > 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE schools (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 name text NOT NULL,
 code text NOT NULL,
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (network_id,code),
 UNIQUE (id,network_id)
);
-- Authentication identities will be bound by the trusted server, never by client input.
CREATE TABLE accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 auth_subject text NOT NULL UNIQUE,
 display_name text NOT NULL,
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 account_id uuid NOT NULL REFERENCES accounts(id),
 network_id uuid NOT NULL REFERENCES networks(id),
 school_id uuid,
 role text NOT NULL CHECK (role IN ('network_admin','school_manager','coordinator','teacher')),
 active boolean NOT NULL DEFAULT true,
 FOREIGN KEY (school_id,network_id) REFERENCES schools(id,network_id),
 CHECK ((role = 'network_admin' AND school_id IS NULL) OR (role <> 'network_admin' AND school_id IS NOT NULL)),
 UNIQUE NULLS NOT DISTINCT (account_id,network_id,school_id,role)
);
CREATE TABLE academic_years (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 year integer NOT NULL CHECK (year BETWEEN 2000 AND 2100),
 starts_on date,
 ends_on date,
 CHECK (starts_on IS NULL OR ends_on IS NULL OR ends_on >= starts_on),
 UNIQUE (network_id,year),
 UNIQUE (id,network_id)
);
CREATE TABLE classes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 school_id uuid NOT NULL,
 academic_year_id uuid NOT NULL,
 code text NOT NULL,
 grade smallint NOT NULL CHECK (grade BETWEEN 1 AND 9),
 shift text NOT NULL CHECK (shift IN ('morning','afternoon','full_time','evening')),
 FOREIGN KEY (school_id,network_id) REFERENCES schools(id,network_id),
 FOREIGN KEY (academic_year_id,network_id) REFERENCES academic_years(id,network_id),
 UNIQUE (school_id,academic_year_id,code),
 UNIQUE (id,network_id),
 UNIQUE (id,network_id,school_id,academic_year_id)
);
-- A longitudinal student code, not a name, photo or government ID.
CREATE TABLE students (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 student_code text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (network_id,student_code),
 UNIQUE (id,network_id)
);
CREATE TABLE enrollments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 student_id uuid NOT NULL,
 class_id uuid NOT NULL,
 school_id uuid NOT NULL,
 academic_year_id uuid NOT NULL,
 status text NOT NULL DEFAULT 'enrolled' CHECK(status IN ('enrolled','transferred','completed','withdrawn')),
 enrolled_on date NOT NULL DEFAULT current_date,
 ended_on date,
 FOREIGN KEY (student_id,network_id) REFERENCES students(id,network_id),
 FOREIGN KEY (class_id,network_id,school_id,academic_year_id) REFERENCES classes(id,network_id,school_id,academic_year_id),
 CHECK (ended_on IS NULL OR ended_on >= enrolled_on),
 UNIQUE (id,class_id,network_id),
 UNIQUE (id,network_id)
);
CREATE UNIQUE INDEX one_active_enrollment_per_year ON enrollments(student_id,academic_year_id) WHERE status='enrolled';
CREATE TABLE class_teachers (
 class_id uuid NOT NULL,
 network_id uuid NOT NULL,
 account_id uuid NOT NULL REFERENCES accounts(id),
 subject text NOT NULL,
 FOREIGN KEY (class_id,network_id) REFERENCES classes(id,network_id),
 PRIMARY KEY (class_id,account_id,subject)
);
CREATE TABLE curriculum_skills (
 code text PRIMARY KEY CHECK(length(trim(code)) > 0),
 subject text NOT NULL,
 description text NOT NULL,
 source text NOT NULL,
 source_version text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE lesson_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL,
 class_id uuid NOT NULL,
 teacher_id uuid NOT NULL REFERENCES accounts(id),
 subject text NOT NULL,
 title text NOT NULL,
 lesson_date date NOT NULL,
 objectives text NOT NULL,
 activities text NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','reviewed')),
 FOREIGN KEY (class_id,network_id) REFERENCES classes(id,network_id),
 FOREIGN KEY (class_id,teacher_id,subject) REFERENCES class_teachers(class_id,account_id,subject),
 UNIQUE (id,network_id)
);
CREATE TABLE lesson_plan_skills (
 plan_id uuid NOT NULL,
 network_id uuid NOT NULL,
 skill_code text NOT NULL REFERENCES curriculum_skills(code),
 FOREIGN KEY (plan_id,network_id) REFERENCES lesson_plans(id,network_id),
 PRIMARY KEY(plan_id,skill_code)
);
CREATE TABLE questions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL REFERENCES networks(id),
 author_id uuid REFERENCES accounts(id),
 skill_code text REFERENCES curriculum_skills(code),
 subject text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('objective','discursive')),
 prompt text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (id,network_id)
);
CREATE TABLE question_choices (
 question_id uuid NOT NULL REFERENCES questions(id),
 label text NOT NULL CHECK (label IN ('A','B','C','D','E')),
 choice_text text NOT NULL,
 PRIMARY KEY (question_id,label)
);
-- Separating answer keys gives the future server an explicit access boundary.
CREATE TABLE answer_keys (
 question_id uuid PRIMARY KEY REFERENCES questions(id),
 correct_choice text,
 rubric text,
 FOREIGN KEY(question_id,correct_choice) REFERENCES question_choices(question_id,label),
 CHECK (num_nonnulls(correct_choice,rubric)=1)
);
CREATE TABLE assessments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL,
 class_id uuid NOT NULL,
 title text NOT NULL,
 subject text NOT NULL,
 scheduled_on date NOT NULL,
 status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','applied','closed')),
 created_by uuid REFERENCES accounts(id),
 FOREIGN KEY (class_id,network_id) REFERENCES classes(id,network_id),
 UNIQUE (id,network_id),
 UNIQUE (id,class_id,network_id)
);
CREATE TABLE assessment_items (
 assessment_id uuid NOT NULL,
 question_id uuid NOT NULL,
 network_id uuid NOT NULL,
 position integer NOT NULL CHECK(position>0),
 max_points numeric(8,2) NOT NULL CHECK(max_points>0),
 FOREIGN KEY (assessment_id,network_id) REFERENCES assessments(id,network_id),
 FOREIGN KEY (question_id,network_id) REFERENCES questions(id,network_id),
 PRIMARY KEY (assessment_id,question_id),
 UNIQUE (assessment_id,position)
);
CREATE TABLE assessment_results (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL,
 assessment_id uuid NOT NULL,
 class_id uuid NOT NULL,
 enrollment_id uuid NOT NULL,
 score_percent numeric(5,2) NOT NULL CHECK(score_percent BETWEEN 0 AND 100),
 graded_by uuid REFERENCES accounts(id),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (assessment_id,class_id,network_id) REFERENCES assessments(id,class_id,network_id),
 FOREIGN KEY (enrollment_id,class_id,network_id) REFERENCES enrollments(id,class_id,network_id),
 UNIQUE (assessment_id,enrollment_id)
);
CREATE TABLE indicator_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL,
 school_id uuid NOT NULL,
 source text NOT NULL CHECK (source IN ('SAEB','SAEPI','IDEB','INTERNAL')),
 reference_year integer NOT NULL CHECK(reference_year BETWEEN 2000 AND 2100),
 metric text NOT NULL,
 value numeric NOT NULL CHECK(value>=0),
 unit text NOT NULL,
 source_reference text NOT NULL,
 verified boolean NOT NULL DEFAULT false,
 FOREIGN KEY (school_id,network_id) REFERENCES schools(id,network_id),
 UNIQUE (school_id,source,reference_year,metric,unit)
);
CREATE TABLE progression_proposals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 network_id uuid NOT NULL,
 enrollment_id uuid NOT NULL,
 next_class_id uuid NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewed_by uuid REFERENCES accounts(id),
 reviewed_at timestamptz,
 CHECK ((status='pending' AND reviewed_by IS NULL AND reviewed_at IS NULL) OR (status<>'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
 FOREIGN KEY (enrollment_id,network_id) REFERENCES enrollments(id,network_id),
 FOREIGN KEY (next_class_id,network_id) REFERENCES classes(id,network_id),
 UNIQUE(enrollment_id,next_class_id)
);
CREATE TABLE audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 network_id uuid NOT NULL REFERENCES networks(id),
 actor_id uuid REFERENCES accounts(id),
 action text NOT NULL,
 entity_type text NOT NULL,
 entity_id text,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enrollments_class_idx ON enrollments(class_id);
CREATE INDEX results_assessment_idx ON assessment_results(assessment_id);
CREATE INDEX plans_class_date_idx ON lesson_plans(class_id,lesson_date);
CREATE INDEX membership_account_idx ON memberships(account_id,network_id);
CREATE INDEX indicators_school_year_idx ON indicator_records(school_id,reference_year);
CREATE INDEX audit_network_date_idx ON audit_events(network_id,occurred_at);

-- Fail closed: future, tested server authorization + explicit policies required.
DO $$
DECLARE t record;
BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='gnosia' LOOP
  EXECUTE format('ALTER TABLE gnosia.%I ENABLE ROW LEVEL SECURITY',t.tablename);
  EXECUTE format('ALTER TABLE gnosia.%I FORCE ROW LEVEL SECURITY',t.tablename);
 END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA gnosia FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA gnosia FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA gnosia REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA gnosia REVOKE ALL ON SEQUENCES FROM PUBLIC;
COMMIT;
