CREATE TABLE IF NOT EXISTS records (
 id uuid PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id), module varchar(30) NOT NULL,
 employee_id uuid REFERENCES employees(id), title varchar(160) NOT NULL, details text, amount numeric(12,2),
 status varchar(20) NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now());
