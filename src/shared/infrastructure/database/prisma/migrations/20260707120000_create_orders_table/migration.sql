-- CreateTable: orders
CREATE TABLE orders (
  id                      SERIAL PRIMARY KEY,
  organization_id         INTEGER NOT NULL REFERENCES organizations(id),

  -- Status & type
  status                  VARCHAR(20)  NOT NULL DEFAULT 'pending',
  order_type              VARCHAR(30)  NOT NULL,

  -- Patient information
  first_name              VARCHAR(100) NOT NULL,
  last_name               VARCHAR(100) NOT NULL,
  email                   VARCHAR(255) NOT NULL,
  phone                   VARCHAR(20)  NOT NULL,
  date_of_birth           DATE,
  gender                  VARCHAR(20),
  address                 VARCHAR(500),
  city                    VARCHAR(100),
  state                   VARCHAR(10),
  zip_code                VARCHAR(20),

  -- Case information
  date_of_injury          DATE,
  mechanism_of_injury     VARCHAR(50),
  case_type               VARCHAR(50),

  -- Attorney info (populated when case_type = 'lop_attorney_lien')
  attorney_partner_id     INTEGER      REFERENCES partners(id),
  attorney_firm           VARCHAR(255),
  attorney_name           VARCHAR(255),
  claim_number            VARCHAR(100),
  attorney_phone          VARCHAR(20),
  attorney_email          VARCHAR(255),

  -- Referring provider (free-text from Patient Info tab)
  referring_provider_name VARCHAR(255),
  referring_npi           VARCHAR(50),
  referring_license       VARCHAR(50),

  -- Referring clinic FK (from Order Type tab)
  referring_clinic_id     INTEGER      REFERENCES clinics(id),
  referring_doctor_name   VARCHAR(255),

  -- Audit
  created_by              INTEGER      REFERENCES users(id),
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  deleted_at              TIMESTAMPTZ
);

CREATE INDEX idx_orders_organization_id     ON orders(organization_id);
CREATE INDEX idx_orders_status              ON orders(status);
CREATE INDEX idx_orders_attorney_partner_id ON orders(attorney_partner_id);
CREATE INDEX idx_orders_referring_clinic_id ON orders(referring_clinic_id);
CREATE INDEX idx_orders_deleted_at          ON orders(deleted_at);
