-- Round 2: courses own groups and assignments; work is submitted by a group or by one student.

CREATE TABLE courses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code         TEXT NOT NULL UNIQUE CHECK (code = upper(code) AND length(trim(code)) > 0),
  title        TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description  TEXT NOT NULL DEFAULT '',
  professor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX courses_professor_id_idx ON courses (professor_id);

CREATE TABLE enrollments (
  course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, student_id)
);
CREATE INDEX enrollments_student_id_idx ON enrollments (student_id);

-- Round 1 data had no courses: everything moves into one, taught by the first professor.
-- The seed reuses this id. A new database has no professor yet, so this inserts nothing.
INSERT INTO courses (id, code, title, description, professor_id)
SELECT '00000000-0000-4000-8000-000000000401', 'CS301', 'Full-Stack Engineering',
       'Design, build and ship a complete web application, from schema to interface.', id
FROM users WHERE role = 'ADMIN' ORDER BY created_at, id LIMIT 1;

INSERT INTO enrollments (course_id, student_id, enrolled_at)
SELECT c.id, u.id, u.created_at FROM courses c CROSS JOIN users u WHERE u.role = 'STUDENT';

-- Groups: names are unique within a course.
ALTER TABLE groups ADD COLUMN course_id UUID REFERENCES courses(id) ON DELETE RESTRICT;
UPDATE groups SET course_id = (SELECT id FROM courses);
ALTER TABLE groups
  ALTER COLUMN course_id SET NOT NULL,
  ADD CONSTRAINT groups_id_course_key UNIQUE (id, course_id);
DROP INDEX groups_name_ci_key;
CREATE UNIQUE INDEX groups_name_ci_key ON groups (course_id, lower(name));

-- Members: course_id is repeated here so the database itself can enforce
-- "one group per student per course" and "members are enrolled in the group's course".
ALTER TABLE group_members ADD COLUMN course_id UUID;
UPDATE group_members gm SET course_id = g.course_id FROM groups g WHERE g.id = gm.group_id;
ALTER TABLE group_members
  ALTER COLUMN course_id SET NOT NULL,
  DROP CONSTRAINT group_members_one_group_per_user,
  DROP CONSTRAINT group_members_group_id_fkey,
  ADD CONSTRAINT group_members_one_group_per_course UNIQUE (course_id, user_id),
  ADD CONSTRAINT group_members_group_fkey FOREIGN KEY (group_id, course_id)
    REFERENCES groups (id, course_id) ON DELETE CASCADE,
  ADD CONSTRAINT group_members_enrolled_fkey FOREIGN KEY (course_id, user_id)
    REFERENCES enrollments (course_id, student_id) ON DELETE CASCADE;
CREATE INDEX group_members_user_id_idx ON group_members (user_id);

-- Assignments: all Round 1 work was group work. Individual work always goes to everyone enrolled.
ALTER TABLE assignments
  ADD COLUMN course_id UUID REFERENCES courses(id) ON DELETE RESTRICT,
  ADD COLUMN submission_type TEXT NOT NULL DEFAULT 'GROUP' CHECK (submission_type IN ('INDIVIDUAL', 'GROUP'));
-- The backfill isn't an edit, so it must not touch updated_at.
ALTER TABLE assignments DISABLE TRIGGER assignments_set_updated_at;
UPDATE assignments SET course_id = (SELECT id FROM courses);
ALTER TABLE assignments ENABLE TRIGGER assignments_set_updated_at;
ALTER TABLE assignments
  ALTER COLUMN course_id SET NOT NULL,
  ALTER COLUMN submission_type DROP DEFAULT,
  ADD CONSTRAINT assignments_id_course_key UNIQUE (id, course_id),
  ADD CONSTRAINT assignments_individual_targets_all CHECK (submission_type = 'GROUP' OR target_type = 'ALL');
CREATE INDEX assignments_course_due_idx ON assignments (course_id, due_date);

-- Targets: a group can only be given work from its own course.
ALTER TABLE assignment_groups ADD COLUMN course_id UUID;
UPDATE assignment_groups ag SET course_id = a.course_id FROM assignments a WHERE a.id = ag.assignment_id;
ALTER TABLE assignment_groups
  ALTER COLUMN course_id SET NOT NULL,
  DROP CONSTRAINT assignment_groups_assignment_id_fkey,
  DROP CONSTRAINT assignment_groups_group_id_fkey,
  ADD CONSTRAINT assignment_groups_assignment_fkey FOREIGN KEY (assignment_id, course_id)
    REFERENCES assignments (id, course_id) ON DELETE CASCADE,
  ADD CONSTRAINT assignment_groups_group_fkey FOREIGN KEY (group_id, course_id)
    REFERENCES groups (id, course_id) ON DELETE CASCADE;

-- Submissions belong to exactly one group or one student.
ALTER TABLE submissions
  ALTER COLUMN group_id DROP NOT NULL,
  ADD COLUMN student_id UUID REFERENCES users(id) ON DELETE RESTRICT,
  ADD CONSTRAINT submissions_assignment_student_key UNIQUE (assignment_id, student_id),
  ADD CONSTRAINT submissions_one_owner CHECK (num_nonnulls(group_id, student_id) = 1),
  ADD CONSTRAINT submissions_individual_is_personal CHECK (
    student_id IS NULL OR (acknowledged_by = student_id AND (confirmed_by IS NULL OR confirmed_by = student_id))
  );
CREATE INDEX submissions_student_id_idx ON submissions (student_id);
