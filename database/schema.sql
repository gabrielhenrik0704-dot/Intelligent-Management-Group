CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY, name varchar(120) NOT NULL, slug varchar(80) UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
  name varchar(140) NOT NULL, email varchar(190) NOT NULL UNIQUE,
  password_hash text NOT NULL, role varchar(30) NOT NULL DEFAULT 'admin',
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
  name varchar(120) NOT NULL, cost_center varchar(60), status varchar(20) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,name)
);
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
  department_id uuid REFERENCES departments(id), name varchar(140) NOT NULL,
  email varchar(190) NOT NULL, phone varchar(40), job_title varchar(120),
  hire_date date, status varchar(20) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(organization_id,email)
);
CREATE INDEX IF NOT EXISTS employees_org_name_idx ON employees(organization_id,name);
CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
  employee_id uuid NOT NULL REFERENCES employees(id), start_date date NOT NULL, end_date date NOT NULL,
  days integer NOT NULL CHECK(days>0), reason text, status varchar(20) NOT NULL DEFAULT 'pending',
  requested_by uuid REFERENCES users(id), reviewed_by uuid REFERENCES users(id), reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), CHECK(end_date>=start_date)
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
  user_id uuid REFERENCES users(id), action varchar(40) NOT NULL, entity varchar(60) NOT NULL,
  entity_id uuid, details jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_org_created_idx ON audit_logs(organization_id,created_at DESC);
