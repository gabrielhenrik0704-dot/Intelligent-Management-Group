ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id uuid UNIQUE REFERENCES employees(id);
CREATE TABLE IF NOT EXISTS time_entries (
 id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
 employee_id uuid NOT NULL REFERENCES employees(id),
 clock_in timestamptz NOT NULL DEFAULT now(), clock_out timestamptz);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_entry ON time_entries(employee_id) WHERE clock_out IS NULL;
CREATE TABLE IF NOT EXISTS documents (
 id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
 employee_id uuid NOT NULL REFERENCES employees(id), title varchar(160) NOT NULL, content text NOT NULL,
 status varchar(20) NOT NULL DEFAULT 'pending', answered_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS login_attempts (email varchar(190) NOT NULL, at timestamptz NOT NULL DEFAULT now());
