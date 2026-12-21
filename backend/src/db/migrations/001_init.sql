CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name     TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
  email         TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  student_code  TEXT UNIQUE CHECK (student_code = upper(student_code)),
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('STUDENT', 'ADMIN')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT students_have_code CHECK (role = 'ADMIN' OR student_code IS NOT NULL)
);

CREATE TABLE groups (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL CHECK (length(trim(name)) > 0),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX groups_name_ci_key ON groups (lower(name));
CREATE INDEX groups_created_by_idx ON groups (created_by);

CREATE TABLE group_members (
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL CHECK (member_role IN ('LEADER', 'MEMBER')),
  joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id),
  -- A student belongs to at most one group, so student-wise status is unambiguous.
  CONSTRAINT group_members_one_group_per_user UNIQUE (user_id)
);
CREATE UNIQUE INDEX group_members_one_leader ON group_members (group_id) WHERE member_role = 'LEADER';

CREATE TABLE assignments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description  TEXT NOT NULL,
  onedrive_url TEXT NOT NULL CHECK (onedrive_url LIKE 'https://%'),
  due_date     TIMESTAMPTZ NOT NULL,
  target_type  TEXT NOT NULL CHECK (target_type IN ('ALL', 'SPECIFIC_GROUPS')),
  created_by   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX assignments_due_date_idx ON assignments (due_date);
CREATE INDEX assignments_created_by_idx ON assignments (created_by);

CREATE TABLE assignment_groups (
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  group_id      UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  PRIMARY KEY (assignment_id, group_id)
);
CREATE INDEX assignment_groups_group_id_idx ON assignment_groups (group_id);

CREATE TABLE submissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id   UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  status          TEXT NOT NULL CHECK (status IN ('ACKNOWLEDGED', 'SUBMITTED')),
  acknowledged_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_by    UUID REFERENCES users(id) ON DELETE RESTRICT,
  confirmed_at    TIMESTAMPTZ,
  notes           TEXT CHECK (length(notes) <= 500),
  CONSTRAINT submissions_assignment_group_key UNIQUE (assignment_id, group_id),
  CONSTRAINT submissions_confirmation_consistent CHECK (
    (status = 'SUBMITTED') = (confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL)
  )
);
CREATE INDEX submissions_group_id_idx ON submissions (group_id);
CREATE INDEX submissions_acknowledged_by_idx ON submissions (acknowledged_by);
CREATE INDEX submissions_confirmed_by_idx ON submissions (confirmed_by);

CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER assignments_set_updated_at
  BEFORE UPDATE ON assignments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
