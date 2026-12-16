# SIMUTU Database Schema Documentation

**System:** Sistem Penjaminan Mutu Prodi  
**Database Type:** PostgreSQL (via Prisma ORM)  
**Last Updated:** 2024/2025  
**Schema Version:** v2 (Latest)

---

## 📋 Table of Contents

1. [Database Overview](#database-overview)
2. [Schema Changes (v2)](#schema-changes-v2)
3. [Core Tables](#core-tables)
4. [Authentication & Authorization](#authentication--authorization)
5. [Department Management](#department-management)
6. [Document Management](#document-management)
7. [Submission & Entries](#submission--entries)
8. [Scoring System](#scoring-system)
9. [Audit & Logs](#audit--logs)
10. [Relationships & Foreign Keys](#relationships--foreign-keys)
11. [Indexes & Constraints](#indexes--constraints)

---

## 🗄️ Database Overview

### Database Information

```
Database Name:    simutu_db (assumed)
Database Type:    PostgreSQL
ORM:              Prisma
Backend Location: /var/www/simutu.my.id/backend/
Schema File:      backend/prisma/schema.prisma
```

### Total Tables: **14 Core Tables**

```
1. accounts                    (User accounts & authentication)
2. department_members          (Department membership - formerly department_histories)
3. department_pics             (Person in Charge assignments)
4. departments                 (Academic departments/units)
5. document_categories         (Document classification)
6. document_frequencies        (Submission frequencies)
7. data_requirements           (Quality requirements)
8. data_requirement_columns    (Custom requirement fields - NEW in v2)
9. periods                     (Academic/reporting periods)
10. data_submissions           (Submission records)
11. data_entries               (Uploaded file entries)
12. scoring_methods            (Scoring formulas - merged from scoring_formula)
13. scoring_results            (Calculated scores)
14. action_logs                (Audit trail - NEW in v2)
```

---

## 🔄 Schema Changes (v2)

### Major Changes from v1 to v2

#### 1. **Table Rename: `department_histories` → `department_members`**
```sql
-- Old (v1)
table department_histories

-- New (v2)
table department_members
```
**Impact:** All queries referencing `department_histories` updated

#### 2. **`department_members` Field Changes**
```diff
- deleted_at    (removed)
- updated_at    (removed)
+ Only has: id, department_id, account_id, start_date, end_date
```
**Impact:** Soft delete no longer supported for membership records

#### 3. **`department_pics` Structure Update**
```diff
+ start_date    (added - when PIC assignment starts)
+ end_date      (added - when PIC assignment ends)
+ Independent primary key (no longer composite key)
```
**Impact:** PIC assignments now have time-bound validity

#### 4. **New Table: `data_requirement_columns`**
```sql
CREATE TABLE data_requirement_columns (
  id              UUID PRIMARY KEY,
  requirement_id  UUID REFERENCES data_requirements(id),
  column_name     VARCHAR,
  column_type     VARCHAR,
  is_required     BOOLEAN,
  created_at      TIMESTAMP,
  updated_at      TIMESTAMP
)
```
**Impact:** Dynamic form fields for different requirement types

#### 5. **Merged: `scoring_formula` → `scoring_methods`**
```diff
- scoring_formula table (removed)
+ Merged into scoring_methods with enhanced fields
```
**Impact:** Simplified scoring configuration

#### 6. **`scoring_results` Updates**
```diff
- proof_link         (removed)
+ created_at         (added)
+ updated_at         (added)
+ period_id          (added - relation to periods table)
```
**Impact:** Better tracking and period-based scoring

#### 7. **New Table: `action_logs` (Audit Trail)**
```sql
CREATE TABLE action_logs (
  id                  UUID PRIMARY KEY,
  account_id_actor    UUID REFERENCES accounts(id),
  account_id_target   UUID REFERENCES accounts(id),
  action_type         VARCHAR,
  entity_type         VARCHAR,
  entity_id           UUID,
  metadata            JSONB,
  created_at          TIMESTAMP
)
```
**Impact:** Comprehensive audit logging for all system actions

#### 8. **`data_submissions` Field Migration**
```diff
- account_id_submitter  (moved to action_logs)
- account_id_reviewer   (moved to action_logs)
+ Submission metadata now tracked in action_logs
```
**Impact:** Cleaner submission table, better audit trail

#### 9. **`accounts` Field Update**
```diff
~ sub    (now nullable - Google OAuth sub can be null initially)
```
**Impact:** Supports account creation before Google OAuth binding

---

## 👤 Core Tables

### 1. `accounts` (User Accounts)

**Purpose:** Store user account information and authentication data

```sql
CREATE TABLE accounts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email           VARCHAR(255) UNIQUE NOT NULL,
  sub             VARCHAR(255) UNIQUE NULL,  -- Google OAuth subject (nullable in v2)
  fullname        VARCHAR(255) NOT NULL,
  nip             VARCHAR(50) UNIQUE,
  role            VARCHAR(50) NOT NULL,      -- director, admin, verificator, lecturer
  sex             VARCHAR(10),               -- male, female
  phone_no        VARCHAR(50),
  address         TEXT,
  is_verified     BOOLEAN DEFAULT false,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL             -- Soft delete support
)
```

**Fields:**
- `id`: Unique identifier (UUID)
- `email`: User's email (unique, required)
- `sub`: Google OAuth subject ID (nullable in v2)
- `fullname`: Full name of user
- `nip`: Employee ID (Nomor Induk Pegawai) - unique
- `role`: User role (director, admin, verificator, lecturer)
- `sex`: Gender (male/female)
- `phone_no`: Phone number
- `address`: Physical address
- `is_verified`: Account approval status
- `created_at`: Account creation timestamp
- `updated_at`: Last update timestamp
- `deleted_at`: Soft delete timestamp (NULL = active)

**Indexes:**
```sql
CREATE INDEX idx_accounts_email ON accounts(email);
CREATE INDEX idx_accounts_nip ON accounts(nip);
CREATE INDEX idx_accounts_sub ON accounts(sub);
CREATE INDEX idx_accounts_role ON accounts(role);
CREATE INDEX idx_accounts_deleted_at ON accounts(deleted_at);
```

**Roles:**
- `director`: Full system access, can approve accounts, change roles
- `admin`: Manage accounts, CRUD master data, review submissions
- `verificator`: View review queue, verify submissions (read-only)
- `lecturer`: Submit documents, view own submissions

---

## 🏢 Department Management

### 2. `departments` (Academic Departments)

**Purpose:** Store academic department/unit information

```sql
CREATE TABLE departments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(50) UNIQUE NOT NULL,
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL
)
```

**Fields:**
- `id`: Unique identifier
- `code`: Department code (unique, e.g., "TEKNIK", "EKONOMI")
- `name`: Department full name
- `description`: Department description
- `created_at`, `updated_at`, `deleted_at`: Timestamps

**Example Data:**
```sql
INSERT INTO departments (code, name) VALUES
  ('INFORMATIKA', 'Program Studi Informatika'),
  ('SISTEM_INFORMASI', 'Program Studi Sistem Informasi'),
  ('TEKNIK_KOMPUTER', 'Program Studi Teknik Komputer');
```

---

### 3. `department_members` (Department Membership)

**Purpose:** Track which accounts belong to which departments (formerly `department_histories`)

```sql
CREATE TABLE department_members (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  account_id      UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  start_date      DATE NOT NULL,
  end_date        DATE
  -- Note: NO deleted_at or updated_at in v2
)
```

**Fields:**
- `id`: Unique identifier
- `department_id`: Reference to department
- `account_id`: Reference to account
- `start_date`: When membership started
- `end_date`: When membership ended (NULL = still active)

**Changes from v1:**
- ❌ Removed: `deleted_at`, `updated_at`
- ✅ Cleaner structure focusing on time-bound membership

**Indexes:**
```sql
CREATE INDEX idx_dept_members_dept ON department_members(department_id);
CREATE INDEX idx_dept_members_account ON department_members(account_id);
CREATE INDEX idx_dept_members_dates ON department_members(start_date, end_date);
```

---

### 4. `department_pics` (Person in Charge)

**Purpose:** Assign responsible persons to departments for specific requirements

```sql
CREATE TABLE department_pics (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),  -- Independent key (v2)
  department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  account_id      UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  requirement_id  UUID REFERENCES data_requirements(id) ON DELETE SET NULL,
  start_date      DATE NOT NULL,                                -- NEW in v2
  end_date        DATE,                                         -- NEW in v2
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
)
```

**Fields (v2):**
- `id`: Unique identifier (independent primary key)
- `department_id`: Department being assigned
- `account_id`: Person in charge (PIC)
- `requirement_id`: Specific requirement (optional)
- `start_date`: **NEW** - PIC assignment start date
- `end_date`: **NEW** - PIC assignment end date (NULL = still active)
- `created_at`, `updated_at`: Timestamps

**Changes from v1:**
- ✅ Added: `start_date`, `end_date` for time-bound assignments
- ✅ Changed: Now uses independent primary key instead of composite key

**Use Case:**
```
Assign John Doe as PIC for "Akreditasi" requirement 
in Informatika department from 2024-01-01 to 2024-12-31
```

---

## 📄 Document Management

### 5. `document_categories` (Document Categories)

**Purpose:** Classify documents by type/category

```sql
CREATE TABLE document_categories (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(50) UNIQUE NOT NULL,
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  parent_id       UUID REFERENCES document_categories(id) ON DELETE CASCADE,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL
)
```

**Fields:**
- `id`: Unique identifier
- `code`: Category code (unique)
- `name`: Category name
- `description`: Category description
- `parent_id`: Parent category for hierarchical structure (self-reference)
- Timestamps

**Example Data:**
```sql
INSERT INTO document_categories (code, name) VALUES
  ('AKREDITASI', 'Dokumen Akreditasi'),
  ('SPMI', 'Sistem Penjaminan Mutu Internal'),
  ('BORANG', 'Borang Akreditasi'),
  ('EVALUASI_DIRI', 'Evaluasi Diri Program Studi');
```

---

### 6. `document_frequencies` (Submission Frequencies)

**Purpose:** Define how often documents must be submitted

```sql
CREATE TABLE document_frequencies (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(50) UNIQUE NOT NULL,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  interval_months INT,                       -- Frequency in months
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL
)
```

**Fields:**
- `id`: Unique identifier
- `code`: Frequency code (unique)
- `name`: Frequency name
- `description`: Description
- `interval_months`: How often (in months)

**Example Data:**
```sql
INSERT INTO document_frequencies (code, name, interval_months) VALUES
  ('MONTHLY', 'Bulanan', 1),
  ('QUARTERLY', 'Triwulan', 3),
  ('SEMESTER', 'Semester', 6),
  ('ANNUAL', 'Tahunan', 12),
  ('BIENNIAL', 'Dua Tahunan', 24);
```

---

### 7. `data_requirements` (Quality Requirements)

**Purpose:** Define quality assurance document requirements

```sql
CREATE TABLE data_requirements (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code              VARCHAR(100) UNIQUE NOT NULL,
  name              VARCHAR(255) NOT NULL,
  description       TEXT,
  category_id       UUID REFERENCES document_categories(id) ON DELETE SET NULL,
  frequency_code    VARCHAR(50) REFERENCES document_frequencies(code),
  scoring_method_id UUID REFERENCES scoring_methods(id) ON DELETE SET NULL,
  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMP DEFAULT NOW(),
  updated_at        TIMESTAMP DEFAULT NOW(),
  deleted_at        TIMESTAMP NULL
)
```

**Fields:**
- `id`: Unique identifier
- `code`: Requirement code (unique)
- `name`: Requirement name
- `description`: Detailed description
- `category_id`: Document category
- `frequency_code`: How often to submit
- `scoring_method_id`: Which scoring formula to use
- `is_active`: Active/inactive status
- Timestamps

**Example Data:**
```sql
INSERT INTO data_requirements (code, name, frequency_code, category_id) VALUES
  ('REQ_AKREDITASI_2024', 'Akreditasi Program Studi 2024', 'ANNUAL', <category_id>),
  ('REQ_EVALUASI_DIRI', 'Evaluasi Diri Semester', 'SEMESTER', <category_id>);
```

---

### 8. `data_requirement_columns` (Custom Requirement Fields)

**Purpose:** Define dynamic form fields for different requirement types (**NEW in v2**)

```sql
CREATE TABLE data_requirement_columns (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requirement_id  UUID NOT NULL REFERENCES data_requirements(id) ON DELETE CASCADE,
  column_name     VARCHAR(100) NOT NULL,
  column_type     VARCHAR(50) NOT NULL,     -- text, number, date, file, etc.
  is_required     BOOLEAN DEFAULT false,
  sort_order      INT DEFAULT 0,
  validation_rules JSONB,                   -- Custom validation rules
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
)
```

**Fields (NEW in v2):**
- `id`: Unique identifier
- `requirement_id`: Which requirement this field belongs to
- `column_name`: Field name/label
- `column_type`: Field type (text, number, date, file, select, etc.)
- `is_required`: Whether field is mandatory
- `sort_order`: Display order
- `validation_rules`: JSON with validation rules (min, max, regex, etc.)
- Timestamps

**Use Case:**
```
Requirement "Akreditasi 2024" needs custom fields:
- Borang number (text, required)
- Assessment date (date, required)
- Assessor name (text, optional)
- Supporting documents (file, required)
```

**Example Data:**
```sql
INSERT INTO data_requirement_columns 
  (requirement_id, column_name, column_type, is_required, sort_order) 
VALUES
  (<req_id>, 'Nomor Borang', 'text', true, 1),
  (<req_id>, 'Tanggal Penilaian', 'date', true, 2),
  (<req_id>, 'Nama Asesor', 'text', false, 3);
```

---

### 9. `periods` (Academic/Reporting Periods)

**Purpose:** Define academic periods for submissions

```sql
CREATE TABLE periods (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(50) UNIQUE NOT NULL,
  label           VARCHAR(100) NOT NULL,
  year            INT NOT NULL,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  is_active       BOOLEAN DEFAULT false,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL
)
```

**Fields:**
- `id`: Unique identifier
- `code`: Period code (unique)
- `label`: Period label (e.g., "Semester Gasal", "Semester Genap")
- `year`: Academic year
- `start_date`: Period start date
- `end_date`: Period end date
- `is_active`: Active period flag
- Timestamps

**Example Data:**
```sql
INSERT INTO periods (code, label, year, start_date, end_date, is_active) VALUES
  ('GASAL_2024', 'Semester Gasal', 2024, '2024-09-01', '2025-01-31', true),
  ('GENAP_2024', 'Semester Genap', 2024, '2025-02-01', '2025-07-31', false);
```

**Business Rule:**
- Only one period can be active at a time
- Active period determines current reporting cycle

---

## 📤 Submission & Entries

### 10. `data_submissions` (Submission Records)

**Purpose:** Track document submissions (cleaned in v2)

```sql
CREATE TABLE data_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  requirement_id  UUID NOT NULL REFERENCES data_requirements(id) ON DELETE CASCADE,
  period_id       UUID NOT NULL REFERENCES periods(id) ON DELETE CASCADE,
  status          VARCHAR(50) NOT NULL,     -- draft, pending, approved, rejected
  submission_date TIMESTAMP,
  review_date     TIMESTAMP,
  review_notes    TEXT,
  metadata        JSONB,                    -- Additional custom data
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL
  -- Note: account_id_submitter and account_id_reviewer moved to action_logs (v2)
)
```

**Fields:**
- `id`: Unique identifier
- `department_id`: Submitting department
- `requirement_id`: Which requirement being fulfilled
- `period_id`: Academic period
- `status`: Submission status (draft, pending, approved, rejected)
- `submission_date`: When submitted
- `review_date`: When reviewed
- `review_notes`: Reviewer comments
- `metadata`: Additional JSON data
- Timestamps

**Changes from v1 to v2:**
- ❌ Removed: `account_id_submitter`, `account_id_reviewer`
- ✅ Moved to: `action_logs` table for better audit trail

**Status Flow:**
```
draft → pending → approved
                → rejected
```

**Indexes:**
```sql
CREATE INDEX idx_submissions_dept ON data_submissions(department_id);
CREATE INDEX idx_submissions_req ON data_submissions(requirement_id);
CREATE INDEX idx_submissions_period ON data_submissions(period_id);
CREATE INDEX idx_submissions_status ON data_submissions(status);
CREATE INDEX idx_submissions_dates ON data_submissions(submission_date, review_date);
```

---

### 11. `data_entries` (Uploaded Files)

**Purpose:** Store uploaded file metadata and content

```sql
CREATE TABLE data_entries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id   UUID NOT NULL REFERENCES data_submissions(id) ON DELETE CASCADE,
  file_name       VARCHAR(255) NOT NULL,
  file_size       BIGINT NOT NULL,          -- Size in bytes
  file_type       VARCHAR(100),             -- MIME type
  file_path       TEXT,                     -- Storage path or URL
  file_data       BYTEA,                    -- Binary data (if stored in DB)
  description     TEXT,
  uploaded_at     TIMESTAMP DEFAULT NOW(),
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
)
```

**Fields:**
- `id`: Unique identifier
- `submission_id`: Parent submission
- `file_name`: Original filename
- `file_size`: File size in bytes (max 10,485,760 = 10 MB)
- `file_type`: MIME type (e.g., "application/pdf", "image/jpeg")
- `file_path`: Storage path (if stored externally)
- `file_data`: Binary data (if stored in database)
- `description`: File description
- `uploaded_at`: Upload timestamp
- Timestamps

**File Storage:**
- Current: Stored as base64 in database
- Recommended: Store in object storage (S3, MinIO) with `file_path` reference

**Allowed File Types (Backend Validation):**
- PDF: `.pdf`
- Images: `.jpg`, `.jpeg`, `.png`
- Documents: `.doc`, `.docx`, `.xls`, `.xlsx`
- Archives: `.zip`, `.rar`

**Size Limit:**
- Maximum: 10,485,760 bytes (10 MB)
- Validated on client-side (FileDropzone) and server-side

---

## 🎯 Scoring System

### 12. `scoring_methods` (Scoring Formulas)

**Purpose:** Define scoring calculation methods (merged from `scoring_formula` in v2)

```sql
CREATE TABLE scoring_methods (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(50) UNIQUE NOT NULL,
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  formula         TEXT NOT NULL,            -- Mathematical formula
  min_score       DECIMAL(5,2) DEFAULT 0,
  max_score       DECIMAL(5,2) DEFAULT 100,
  passing_score   DECIMAL(5,2),
  variables       JSONB,                    -- Formula variables definition
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW(),
  deleted_at      TIMESTAMP NULL
)
```

**Fields:**
- `id`: Unique identifier
- `code`: Method code (unique)
- `name`: Method name
- `description`: Description
- `formula`: Mathematical formula (e.g., "(x + y) / 2 * 100")
- `min_score`: Minimum possible score
- `max_score`: Maximum possible score
- `passing_score`: Minimum score to pass
- `variables`: JSON defining formula variables
- `is_active`: Active status
- Timestamps

**Changes from v1:**
- ✅ Merged from separate `scoring_formula` table
- ✅ Enhanced with more metadata fields

**Formula Examples:**
```javascript
// Simple average
"(nilai_1 + nilai_2 + nilai_3) / 3"

// Weighted average
"(nilai_1 * 0.3) + (nilai_2 * 0.5) + (nilai_3 * 0.2)"

// Conditional scoring
"if(kelengkapan >= 90, 100, kelengkapan * 0.9)"
```

**Variables JSON Example:**
```json
{
  "nilai_1": {
    "label": "Nilai Kelengkapan Dokumen",
    "type": "number",
    "min": 0,
    "max": 100
  },
  "nilai_2": {
    "label": "Nilai Kualitas Konten",
    "type": "number",
    "min": 0,
    "max": 100
  }
}
```

---

### 13. `scoring_results` (Calculated Scores)

**Purpose:** Store calculated scores for submissions

```sql
CREATE TABLE scoring_results (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id     UUID NOT NULL REFERENCES data_submissions(id) ON DELETE CASCADE,
  scoring_method_id UUID NOT NULL REFERENCES scoring_methods(id) ON DELETE CASCADE,
  period_id         UUID REFERENCES periods(id) ON DELETE SET NULL,  -- NEW in v2
  score             DECIMAL(5,2) NOT NULL,
  max_score         DECIMAL(5,2) DEFAULT 100,
  percentage        DECIMAL(5,2),                                     -- score/max_score * 100
  status            VARCHAR(50),                                      -- passed, failed
  variables_used    JSONB,                                            -- Input variables
  calculation_date  TIMESTAMP DEFAULT NOW(),
  created_at        TIMESTAMP DEFAULT NOW(),                          -- NEW in v2
  updated_at        TIMESTAMP DEFAULT NOW()                           -- NEW in v2
  -- Note: proof_link removed in v2
)
```

**Fields:**
- `id`: Unique identifier
- `submission_id`: Which submission was scored
- `scoring_method_id`: Which formula was used
- `period_id`: **NEW** - Academic period (v2)
- `score`: Calculated score
- `max_score`: Maximum possible score
- `percentage`: Score as percentage
- `status`: Pass/fail status
- `variables_used`: JSON of input values used in calculation
- `calculation_date`: When calculated
- `created_at`, `updated_at`: **NEW** - Timestamps (v2)

**Changes from v1 to v2:**
- ❌ Removed: `proof_link` field
- ✅ Added: `period_id` relation
- ✅ Added: `created_at`, `updated_at` timestamps

**Calculation Example:**
```json
{
  "submission_id": "abc-123",
  "scoring_method_id": "def-456",
  "period_id": "ghi-789",
  "score": 85.50,
  "max_score": 100,
  "percentage": 85.50,
  "status": "passed",
  "variables_used": {
    "nilai_1": 90,
    "nilai_2": 85,
    "nilai_3": 82
  }
}
```

---

## 📋 Audit & Logs

### 14. `action_logs` (Audit Trail)

**Purpose:** Comprehensive audit logging for all system actions (**NEW in v2**)

```sql
CREATE TABLE action_logs (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id_actor    UUID REFERENCES accounts(id) ON DELETE SET NULL,
  account_id_target   UUID REFERENCES accounts(id) ON DELETE SET NULL,
  action_type         VARCHAR(100) NOT NULL,
  entity_type         VARCHAR(100) NOT NULL,
  entity_id           UUID,
  metadata            JSONB,
  ip_address          VARCHAR(45),
  user_agent          TEXT,
  created_at          TIMESTAMP DEFAULT NOW()
)
```

**Fields (NEW in v2):**
- `id`: Unique identifier
- `account_id_actor`: Who performed the action
- `account_id_target`: Who was affected (for account-related actions)
- `action_type`: Type of action (create, update, delete, approve, submit, review, etc.)
- `entity_type`: What was affected (account, submission, department, etc.)
- `entity_id`: ID of affected entity
- `metadata`: JSON with action details
- `ip_address`: IP address of actor
- `user_agent`: Browser/client information
- `created_at`: When action occurred

**Use Cases:**

1. **Submission Tracking:**
```json
{
  "action_type": "submit",
  "entity_type": "data_submission",
  "entity_id": "sub-123",
  "account_id_actor": "user-456",
  "metadata": {
    "submission_id": "sub-123",
    "department_id": "dept-789",
    "requirement_id": "req-012",
    "status": "pending"
  }
}
```

2. **Review Tracking:**
```json
{
  "action_type": "review",
  "entity_type": "data_submission",
  "entity_id": "sub-123",
  "account_id_actor": "admin-789",
  "metadata": {
    "submission_id": "sub-123",
    "old_status": "pending",
    "new_status": "approved",
    "review_notes": "Dokumen lengkap dan sesuai"
  }
}
```

3. **Account Actions:**
```json
{
  "action_type": "approve",
  "entity_type": "account",
  "entity_id": "user-456",
  "account_id_actor": "director-123",
  "account_id_target": "user-456",
  "metadata": {
    "old_status": "unverified",
    "new_status": "verified",
    "role_assigned": "lecturer"
  }
}
```

**Action Types:**
- `create`, `update`, `delete`, `purge`
- `submit`, `review`, `approve`, `reject`
- `assign`, `unassign`
- `login`, `logout`
- `upload`, `download`

**Entity Types:**
- `account`, `department`, `submission`, `entry`
- `requirement`, `category`, `period`
- `scoring_result`

**Indexes:**
```sql
CREATE INDEX idx_action_logs_actor ON action_logs(account_id_actor);
CREATE INDEX idx_action_logs_target ON action_logs(account_id_target);
CREATE INDEX idx_action_logs_type ON action_logs(action_type);
CREATE INDEX idx_action_logs_entity ON action_logs(entity_type, entity_id);
CREATE INDEX idx_action_logs_created ON action_logs(created_at);
```

---

## 🔗 Relationships & Foreign Keys

### Entity Relationship Diagram

```
accounts
  │
  ├─→ department_members.account_id
  ├─→ department_pics.account_id
  ├─→ action_logs.account_id_actor
  └─→ action_logs.account_id_target

departments
  │
  ├─→ department_members.department_id
  ├─→ department_pics.department_id
  └─→ data_submissions.department_id

document_categories
  │
  ├─→ document_categories.parent_id (self-reference)
  └─→ data_requirements.category_id

document_frequencies
  │
  └─→ data_requirements.frequency_code

data_requirements
  │
  ├─→ data_requirement_columns.requirement_id
  ├─→ department_pics.requirement_id
  └─→ data_submissions.requirement_id

periods
  │
  ├─→ data_submissions.period_id
  └─→ scoring_results.period_id

data_submissions
  │
  ├─→ data_entries.submission_id
  └─→ scoring_results.submission_id

scoring_methods
  │
  ├─→ data_requirements.scoring_method_id
  └─→ scoring_results.scoring_method_id
```

### Key Relationships

1. **Account ↔ Department (Many-to-Many)**
   - Through: `department_members`
   - An account can belong to multiple departments
   - A department has multiple members
   - Time-bound with `start_date` and `end_date`

2. **Department ↔ Requirement ↔ PIC (Many-to-Many-to-Many)**
   - Through: `department_pics`
   - A department can have multiple PICs for different requirements
   - A person can be PIC for multiple departments/requirements
   - Time-bound assignments

3. **Requirement ↔ Submission (One-to-Many)**
   - A requirement can have many submissions
   - A submission fulfills one requirement for one period

4. **Submission ↔ Entry (One-to-Many)**
   - A submission can have multiple file uploads
   - Each entry belongs to one submission

5. **Submission ↔ Scoring (One-to-Many)**
   - A submission can be scored multiple times (re-evaluation)
   - Each score belongs to one submission

6. **Category ↔ Category (Self-Reference)**
   - Hierarchical category structure
   - Parent-child relationships

---

## 🔐 Indexes & Constraints

### Primary Keys
All tables use UUID primary keys:
```sql
id UUID PRIMARY KEY DEFAULT uuid_generate_v4()
```

### Unique Constraints

```sql
-- Accounts
UNIQUE (email)
UNIQUE (nip)
UNIQUE (sub)

-- Departments
UNIQUE (code)

-- Document Categories
UNIQUE (code)

-- Document Frequencies
UNIQUE (code)

-- Data Requirements
UNIQUE (code)

-- Periods
UNIQUE (code)

-- Scoring Methods
UNIQUE (code)
```

### Foreign Key Constraints

**ON DELETE behaviors:**
- `CASCADE`: Child records deleted when parent deleted
  - Used for: department_members, department_pics, data_entries, data_requirement_columns
- `SET NULL`: Foreign key set to NULL when parent deleted
  - Used for: Optional relationships (category_id, scoring_method_id, period_id)
- `RESTRICT`: Prevent parent deletion if children exist
  - Default behavior if not specified

### Performance Indexes

```sql
-- Authentication lookups
CREATE INDEX idx_accounts_email ON accounts(email);
CREATE INDEX idx_accounts_role ON accounts(role);
CREATE INDEX idx_accounts_deleted ON accounts(deleted_at) WHERE deleted_at IS NULL;

-- Department queries
CREATE INDEX idx_dept_members_composite ON department_members(department_id, account_id);
CREATE INDEX idx_dept_pics_composite ON department_pics(department_id, requirement_id, account_id);

-- Submission queries
CREATE INDEX idx_submissions_status_period ON data_submissions(status, period_id);
CREATE INDEX idx_submissions_dept_req ON data_submissions(department_id, requirement_id);

-- Audit queries
CREATE INDEX idx_action_logs_composite ON action_logs(entity_type, entity_id, created_at);
CREATE INDEX idx_action_logs_actor_date ON action_logs(account_id_actor, created_at);

-- Date-based queries
CREATE INDEX idx_periods_active ON periods(is_active, start_date, end_date);
CREATE INDEX idx_entries_uploaded ON data_entries(uploaded_at);
```

---

## 🔄 Data Flow

### Submission Lifecycle

```
1. Lecturer submits document
   └─→ INSERT INTO data_submissions (status='draft')
   └─→ INSERT INTO data_entries (file_data)
   └─→ INSERT INTO action_logs (action_type='submit', account_id_actor=lecturer)

2. Lecturer finalizes submission
   └─→ UPDATE data_submissions SET status='pending'
   └─→ INSERT INTO action_logs (action_type='finalize')

3. Admin/Director reviews
   └─→ UPDATE data_submissions SET status='approved', review_notes='...'
   └─→ INSERT INTO action_logs (action_type='approve', account_id_actor=admin)

4. System calculates score
   └─→ INSERT INTO scoring_results (score=85.5, submission_id=...)
   └─→ INSERT INTO action_logs (action_type='score')
```

### Account Creation Flow

```
1. User registers via Google OAuth
   └─→ INSERT INTO accounts (email, sub, is_verified=false, role=NULL)
   └─→ INSERT INTO action_logs (action_type='register')

2. Director/Admin approves account
   └─→ UPDATE accounts SET is_verified=true, role='lecturer'
   └─→ INSERT INTO action_logs (action_type='approve', account_id_target=user)

3. Admin assigns to department
   └─→ INSERT INTO department_members (department_id, account_id)
   └─→ INSERT INTO action_logs (action_type='assign')
```

---

## 📊 Database Size Estimates

### Estimated Storage (1 Year, 100 Users, 5 Departments)

```
accounts:                ~100 rows      × 1 KB    = 100 KB
departments:             ~5 rows        × 1 KB    = 5 KB
department_members:      ~200 rows      × 0.5 KB  = 100 KB
department_pics:         ~50 rows       × 0.5 KB  = 25 KB
document_categories:     ~20 rows       × 1 KB    = 20 KB
document_frequencies:    ~10 rows       × 0.5 KB  = 5 KB
data_requirements:       ~50 rows       × 2 KB    = 100 KB
data_requirement_columns:~200 rows      × 1 KB    = 200 KB
periods:                 ~10 rows       × 0.5 KB  = 5 KB
data_submissions:        ~1,000 rows    × 2 KB    = 2 MB
data_entries:            ~2,000 rows    × 5 MB    = 10 GB (files!)
scoring_methods:         ~20 rows       × 2 KB    = 40 KB
scoring_results:         ~1,000 rows    × 1 KB    = 1 MB
action_logs:             ~10,000 rows   × 1 KB    = 10 MB

Total (excluding files): ~15 MB
Total (including files): ~10 GB
```

**Note:** File storage dominates database size. Consider object storage (S3, MinIO) for files.

---

## 🔧 Maintenance Queries

### Check Database Health

```sql
-- Active periods
SELECT * FROM periods WHERE is_active = true;

-- Active users by role
SELECT role, COUNT(*) FROM accounts 
WHERE deleted_at IS NULL 
GROUP BY role;

-- Recent submissions
SELECT s.*, d.name as dept_name, r.name as req_name
FROM data_submissions s
JOIN departments d ON s.department_id = d.id
JOIN data_requirements r ON s.requirement_id = r.id
WHERE s.created_at > NOW() - INTERVAL '30 days'
ORDER BY s.created_at DESC;

-- Audit log summary
SELECT action_type, COUNT(*) 
FROM action_logs 
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY action_type
ORDER BY COUNT(*) DESC;

-- Storage usage by submissions
SELECT 
  COUNT(*) as file_count,
  SUM(file_size) as total_bytes,
  SUM(file_size)/1024/1024 as total_mb
FROM data_entries;
```

---

## 🎯 Database Backup Strategy

### Recommended Backup Schedule

```bash
# Daily full backup
pg_dump simutu_db > backup_$(date +%Y%m%d).sql

# Hourly incremental (WAL archiving)
# Configure in postgresql.conf:
# archive_mode = on
# archive_command = 'cp %p /backup/wal/%f'
```

### Critical Tables (Priority Backup)

1. **High Priority:**
   - `accounts` - User data
   - `data_submissions` - Submissions
   - `data_entries` - Files
   - `action_logs` - Audit trail

2. **Medium Priority:**
   - `departments`, `department_members`, `department_pics`
   - `data_requirements`, `periods`
   - `scoring_results`

3. **Low Priority (Recoverable):**
   - `document_categories`, `document_frequencies`
   - `scoring_methods` (can be reconfigured)

---

## ✅ Database Schema Summary

### Total Database Objects

```
Tables:                 14
Relationships:          ~20 foreign keys
Indexes:               ~25 indexes
Constraints:           ~15 unique constraints
```

### Schema Version: v2 ✅

**Major Improvements:**
- ✅ Better audit trail (`action_logs` table)
- ✅ Time-bound assignments (PIC, membership)
- ✅ Dynamic form fields (`data_requirement_columns`)
- ✅ Cleaner submission tracking
- ✅ Enhanced scoring with period tracking
- ✅ Removed redundant fields

### Database Health: ✅ **PRODUCTION READY**

- Schema normalized (3NF)
- Proper indexing for performance
- Comprehensive foreign keys
- Audit logging enabled
- Soft delete support where needed
- Time-bound data management

---

**Last Updated:** 2024/2025  
**Schema Version:** v2 (Latest)  
**Status:** ✅ Production Active
