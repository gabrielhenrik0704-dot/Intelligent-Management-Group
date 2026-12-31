export default async function ensureSchema(sql) {
  // One transaction-scoped advisory lock serializes bootstrap across serverless instances.
  await sql`DO $img_schema$
  BEGIN
    PERFORM pg_advisory_xact_lock(984512342);

    CREATE TABLE IF NOT EXISTS organizations (
      id uuid PRIMARY KEY, name varchar(120) NOT NULL, slug varchar(80) UNIQUE NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS users (
      id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
      name varchar(140) NOT NULL, email varchar(190) NOT NULL UNIQUE,
      password_hash text NOT NULL, role varchar(30) NOT NULL DEFAULT 'admin',
      active boolean NOT NULL DEFAULT true, employee_id uuid UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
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
    CREATE TABLE IF NOT EXISTS login_attempts (email varchar(190) NOT NULL, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS time_entries (
      id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
      employee_id uuid NOT NULL REFERENCES employees(id), clock_in timestamptz NOT NULL DEFAULT now(), clock_out timestamptz
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_open_entry ON time_entries(employee_id) WHERE clock_out IS NULL;
    CREATE TABLE IF NOT EXISTS documents (
      id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
      employee_id uuid NOT NULL REFERENCES employees(id), title varchar(160) NOT NULL, content text NOT NULL,
      status varchar(20) NOT NULL DEFAULT 'pending', answered_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id),
      user_id uuid REFERENCES users(id), title varchar(160) NOT NULL, message text NOT NULL,
      read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS notifications_user_created_idx ON notifications(organization_id,user_id,created_at DESC);
    CREATE TABLE IF NOT EXISTS records (
      id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id), module varchar(30) NOT NULL,
      employee_id uuid REFERENCES employees(id), title varchar(160) NOT NULL, details text, amount numeric(12,2),
      status varchar(20) NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now()
    );

    ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_path text;
    ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_name varchar(255);
    ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_type varchar(120);
    ALTER TABLE records ADD COLUMN IF NOT EXISTS file_path text;
    ALTER TABLE records ADD COLUMN IF NOT EXISTS file_name varchar(255);
    ALTER TABLE records ADD COLUMN IF NOT EXISTS file_type varchar(120);
    CREATE TABLE IF NOT EXISTS document_signatures (id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id), document_id uuid REFERENCES documents(id), record_id uuid REFERENCES records(id), user_id uuid NOT NULL REFERENCES users(id), employee_id uuid NOT NULL REFERENCES employees(id), signer_name varchar(140) NOT NULL, decision varchar(20) NOT NULL CHECK(decision IN ('signed','refused')), signed_at timestamptz NOT NULL DEFAULT now(), CHECK ((document_id IS NOT NULL)::int + (record_id IS NOT NULL)::int = 1));
    ALTER TABLE document_signatures ADD COLUMN IF NOT EXISTS signature_data text;
    CREATE INDEX IF NOT EXISTS document_signatures_org_idx ON document_signatures(organization_id,signed_at DESC);
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_employee_id_fkey') THEN
      ALTER TABLE users ADD CONSTRAINT users_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id);
    END IF;
  END
  $img_schema$;`;
}
