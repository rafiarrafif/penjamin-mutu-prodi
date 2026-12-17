# CHANGE SPEC — Fixed Miniworld Data Model Overhaul

## 1. Purpose

This specification replaces the current extensible quality-document model with a rigid Miniworld-aligned model.

The target system will:

- Support exactly seven fixed Miniworld data categories.
- Store category-specific data in explicit database tables rather than generic category/requirement configuration.
- Keep submissions tied to a program study, period, category, and explicit requirement record.
- Preserve the existing authentication, session, department/PIC, review, scoring, file-storage, and action-log foundations.
- Be driven by database constraints and enums for category identity, data types, and fixed relationships.
- Prevent administrative creation, editing, deletion, or purge of the seven category definitions.

This document is a design specification only. No application code or migration is implemented in this phase.

## 2. Source of Truth

The attached Miniworld ERD is authoritative for the target business entities. The existing implementation plan also establishes these Miniworld domains:

- Lecturer profiles and lecturer identity data
- Student/cohort outcomes and student activity
- Curriculum and course data
- Research
- Community service / PkM
- Publications, citations, and intellectual-property outputs
- Student achievements, tracer responses, and partnerships

The ERD grouping is not a generic `data_categories` table. The seven category codes below are fixed application contracts; their labels and database names must match the final approved ERD before implementation.

| Code                             | Fixed category                                             | Primary explicit entities                                                       |
| -------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `LECTURER_PROFILE`               | Lecturer/Profile data                                      | `Lecturer`, `LecturerEducation`, `LecturerPublication` or ERD-equivalent tables |
| `ACADEMIC_STUDENT_DATA`          | Student, cohort, and academic result data                  | `Cohort`, `StudentOutcome` or ERD-equivalent tables                             |
| `CURRICULUM_LEARNING`            | Curriculum and learning data                               | `Course`, `CurriculumCourse`, `CourseLearningOutcome`                           |
| `RESEARCH`                       | Research and research-student participation                | `Research`, `ResearchStudent`                                                   |
| `COMMUNITY_SERVICE`              | Community service/PkM and student participation            | `CommunityService`, `CommunityServiceStudent`                                   |
| `PUBLICATION_IP`                 | Publications, citations, and intellectual-property outputs | `Publication`, `Citation`, `IpOutput`                                           |
| `ACHIEVEMENT_TRACER_PARTNERSHIP` | Achievements, tracer survey, and partnerships              | `Achievement`, `TracerResponse`, `Partnership`                                  |

> **Review point:** The table names and exact seven display labels must be reconciled with the attached ERD before migration. The category codes must never be user-editable.

## 3. Replaced Data Model

The following generic entities will no longer be the source of truth:

- `DataCategory`
- `DataRequirement`
- `DataRequirementColumn`
- `DataSubmission`
- `DataEntry` as the generic requirement submission entry

The database will use explicit category modules and explicit submission types rather than creating category, requirement, and CSV column records at runtime.

### 3.1 Generic records retained

Retain these infrastructure entities:

- `Account`
- `Session`
- `Department`
- `DepartmentMember`
- `DepartmentPic`
- `ProgramStudy`
- `Period`
- `Frequency`
- `ScoringMethod`
- `ScoringResult`
- `ActionLog`
- `AccountNotification`
- `FailedLoginLog`

### 3.2 Program-study scope

The existing `program_study_id` on submissions is mandatory for every new Miniworld submission.

The system must not allow a submission to:

- Use a deleted program study.
- Use a period outside the category/requirement schedule.
- Submit data belonging to a different program study.
- Reuse the same requirement/period/program-study key for another independent active version unless versioning is explicitly retained.

## 4. Fixed Category Schema

All fixed category entities must include the following common traceability fields:

- `id: uniqueidentifier`, primary key
- `program_study_id: uniqueidentifier`, required
- `period_id: uniqueidentifier`, required
- `source_submission_id: uniqueidentifier`, required when loaded from a submission
- `status: enum`, with the existing submission lifecycle
- `created_at: datetime2`
- `updated_at: datetime2`
- `deleted_at: datetime2?`

Cross-table references to the submission database remain application-managed and must be backed by database indexes. SQL Server cross-database foreign keys are not required.

### 4.1 Category 1 — Lecturer/Profile

Expected entities:

- Lecturer identity/profile
- Employment and position
- Educational qualifications
- Lecturing/research assignments

Required data must use explicit names and types such as:

- `nidn`
- `nip`
- `full_name`
- `employment_status`
- `highest_degree`
- `functional_position`
- `academic_field`
- `program_study_id`
- `period_id`

A Miniworld row must not store unknown CSV columns through a generic JSON data field.

### 4.2 Category 2 — Academic/Student Data

Expected entities:

- Cohort
- Enrollment/exit counts
- Timely-graduation counts
- Student outcomes or graduate status

Explicit fields must include cohort year, accepted count, graduate count, timely graduate count, withdrawn count, and program-study identity.

### 4.3 Category 3 — Curriculum and Learning

Expected entities:

- Course
- Curriculum course mapping
- Course/practicum characteristics
- Learning outcome/CPL mappings
- P2M integration indicators

Course and curriculum records must be separated from submission records. CSV ingestion may create or version these records but may not create arbitrary schemas.

### 4.4 Category 4 — Research

Expected entities:

- Research project
- Research funding amount
- Research classification/type
- Student participation
- Lecturer participation

Explicit fields must support all 18 AMI indicator inputs derived from research data.

### 4.5 Category 5 — Community Service/PkM

Expected entities:

- Community-service project
- Funding amount
- Lecturer participation
- Student participation
- Partner or beneficiary information

### 4.6 Category 6 — Publication and IP

Expected entities:

- Publication
- Publication level/classification
- Citation
- Citation count
- HKI/IP/book/TTG output

The category must contain explicit rows and classifications instead of a generic publication payload.

### 4.7 Category 7 — Achievement, Tracer, and Partnership

Expected entities:

- Student achievement
- Achievement level and academic/non-academic classification
- Tracer response
- Employment status and relevant waiting-time/outcome fields
- Partnership record

## 5. Submission Model

A rigid submission model replaces the generic file-only submission with a typed submission record.

```text
FixedSubmission
  id
  program_study_id
  period_id
  category_code          // exactly one of seven fixed codes
  requirement_code       // explicit code within the category
  submission_type        // DOCUMENT | TABLE | CATEGORY_RECORD
  status                 // hold | accept | reject | revision
  version
  is_public
  proof_link?
  reviewer_message?
  reviewed_at?
  created_at
  updated_at
  deleted_at?
```

A submission must be associated with one category and one explicit requirement code. It must not accept a free-form category or requirement identifier.

### 5.1 Submission data by type

#### Document submission

- Stores a `DataEntry` with original filename, file type, size, generated storage filename, and secret flag.
- Used for evidence documents that do not map to Miniworld tables.
- PDF and configured evidence formats remain allowed.

#### Table submission

- Stores an uploaded CSV plus parsed and normalized category-specific rows.
- CSV headers must match the explicit database-backed field set.
- Rows are inserted into category-specific tables after acceptance.
- Unknown columns, duplicate business keys, invalid enum values, and invalid required fields are rejected.

#### Category record submission

- Supports direct structured API payloads for category-specific records.
- Used where an uploaded file is not required and the ERD owns the natural data shape.
- The payload is validated by category-specific Zod schemas and persisted through category-specific repositories.

## 6. Fixed Requirements and Codes

Generic runtime requirement CRUD must be removed or disabled.

Each fixed requirement will use a stable code and database seed, for example:

- `LECTURER_PROFILE`
- `STUDENT_COHORT_OUTCOMES`
- `COURSES_AND_CURRICULUM`
- `RESEARCH_PROJECTS`
- `COMMUNITY_SERVICE_PROJECTS`
- `PUBLICATIONS_AND_IP_OUTPUTS`
- `ACHIEVEMENTS_TRACER_PARTNERSHIPS`

The final codes must be reviewed as stable public API identifiers. They are not to be changed by an administrative UI.

A requirement may be marked active or deprecated in configuration only by migration/seed deployment, not through the normal category CRUD API.

## 7. CSV and ETL Rules

CSV imports are type adapters, not the database schema.

Every accepted table submission must:

1. Match the category-specific template and header contract.
2. Validate each field against the explicit database field type and constraints.
3. Resolve foreign keys by program study and period.
4. Upsert or version rows using category-specific natural keys.
5. Store `source_submission_id` for lineage.
6. Mark previous accepted version rows as superseded when a new accepted version replaces them.
7. Be idempotent when the ETL is rerun.
8. Write a structured action log entry containing category, requirement, submission, period, program study, and affected-row count.

Generic CSV column configuration will be deleted. `DataRequirementColumn`-based template management will be removed.

## 8. Scoring Integration

The existing scoring engine remains, but scoring variables will read explicit Miniworld views or explicit category aggregates rather than arbitrary submission template columns.

Scoring methods must use explicit requirement codes and category-specific aggregate inputs.

Examples:

- NDTPS comes from lecturer counts by program study and period.
- Student retention/graduation ratios come from cohort tables.
- Research funding and participation come from research tables.
- PkM funding and participation come from community-service tables.
- Publications, citations, HKI, and achievements come from category-specific tables.

Scoring formula validation must continue to use MathJS restrictions, but formula variables must resolve against category-specific datasets or generated rekap views.

## 9. Submission Lifecycle and Versioning

The new submission key is:

```text
(program_study_id, period_id, category_code, requirement_code, version)
```

Rules:

- A lecturer or authorized PIC may create a new version within an assigned scope.
- Review applies to the latest active version only.
- Every status transition writes `submission_status_history`.
- Accepted submissions trigger Miniworld normalization/ETL.
- Rejected or revised submissions do not update category-specific Miniworld rows.
- Editing a hold submission creates an update to the active version; a new accepted/rejected lifecycle does not overwrite previous version evidence.

If the existing system's single submission model is retained for backward compatibility, the replacement migration must backfill:

- A program study.
- A fixed category code.
- A fixed requirement code.
- A version of `1`.
- A legacy source marker.

## 10. Access Control

Role hierarchy remains unchanged:

```text
lecturer < verificator/verifier < admin < director
```

Additional scope rules:

- Lecturers/PICs are limited to assigned requirements and assigned program studies.
- Verifiers can read and review only submissions and Miniworld categories within their authorized scope.
- Admins manage master identity data and fixed category records across program studies.
- Directors have cross-program-study access.
- Fixed category definitions and requirement codes are never writable through normal APIs.

## 11. API Overhaul

### 11.1 Removed or replaced endpoints

Remove category and generic requirement CRUD APIs such:

- `/documents/categories/*`
- `/documents/requirements/*`
- `/documents/requirements/columns/*`

`/documents/frequencies` and `/documents/periods` remain infrastructure endpoints if still required, but are subject to fixed requirement schedules.

### 11.2 Replacement endpoint groups

Use explicit POST-RPC endpoints:

- `/miniworld/categories/getalllist`
- `/miniworld/categories/getspecific`
- `/miniworld/lecturers/*`
- `/miniworld/students/*`
- `/miniworld/curriculum/*`
- `/miniworld/research/*`
- `/miniworld/communityservice/*`
- `/miniworld/publications/*`
- `/miniworld/achievements/*`

Every route remains POST unless the OAuth callback requires GET.

Every route should provide route-specific Zod schemas and OpenAPI documentation. CRUD routes must map explicit category records to dedicated controllers; the router must not dispatch one generic category payload to arbitrary database tables.

### 11.3 Submission endpoints

Existing submission endpoints are retained but updated:

- Submission create/read/edit/delete requests require `category_code` and `requirement_code`.
- Submission create accepts `category_payload` only for category-record submissions.
- Table submissions require the fixed CSV contract for the category and requirement.
- Document submissions retain file upload behavior.
- All list/detail/history endpoints filter by program study and fixed category.

### 11.4 Scoring endpoints

Existing scoring endpoints remain but gain:

- Fixed category/requirement context.
- Program-study context.
- Period context.
- Explicit source aggregation.

## 12. Database Migration Strategy

### Phase A — Add the fixed model

1. Create the Miniworld category tables.
2. Create fixed category and requirement lookup tables or SQL `CHECK` constraints.
3. Add submission category, requirement, and version fields as nullable for migration safety.
4. Add traceability and supersession fields.
5. Add indexes and unique constraints.

### Phase B — Backfill

1. Create a legacy program study if it does not exist.
2. Classify existing submissions using a reviewed migration mapping.
3. Backfill category and requirement codes.
4. Convert existing generic CSV columns into explicit seed data where a deterministic mapping exists.
5. Preserve original files and action logs.

### Phase C — Enforce the rigid model

1. Make category and requirement fields non-nullable.
2. Remove generic requirement and category CRUD routes.
3. Add database constraints for fixed category codes.
4. Add unique submission constraints.
5. Drop obsolete tables only after backup and data validation.

## 13. Audit and Observability

The existing action log remains append-oriented.

Every Miniworld write must log:

- Acting account
- Session
- Category code
- Requirement code
- Program study
- Period
- Source submission
- Rows affected
- Operation

ETL runs must be idempotent and emit a summary of inserted, updated, superseded, skipped, and rejected rows.

## 14. Backward-Compatibility Policy

No generic category or requirement must remain writable after migration.

Read compatibility may exist temporarily through compatibility services that translate legacy IDs into fixed category codes, but no compatibility route may create a new category or requirement.

A migration rollback must:

- Preserve a database backup.
- Restore legacy category/requirement tables if they were removed.
- Restore legacy submission associations.
- Never silently discard Miniworld category rows.

## 15. Testing Requirements

Before implementation is considered complete:

- No API can create a category or requirement outside the seven fixed categories.
- Database rejects unknown category codes.
- Program-study/period/category/requirement uniqueness is enforced.
- Deleted or inactive program studies cannot receive submissions.
- ETL reruns produce no duplicates.
- Accepted submissions create lineage rows in category-specific tables.
- Rejected/revised submissions do not trigger ETL.
- Lecturer scope is isolated per program study and PIC assignment.
- Verifier, admin, and director cross-scope behavior is verified.
- Secret documents remain protected across category and program-study boundaries.
- Scoring formulas resolve category-specific variables for the correct period and program study.
- Legacy submissions migrate without lost evidence or action logs.

## 16. Open Decisions for Review

1. Confirm the exact English/Indonesian display names and database names for all seven ERD category blocks.
2. Confirm whether the 7 blocks are exactly the list proposed in section 2 or whether some ERD blocks are split or merged differently.
3. Confirm whether category-specific data is entered directly or only through accepted CSV submissions.
4. Confirm whether a submission is versioned inside a category or whether the whole requirement/period/program-study key is versioned.
5. Confirm natural keys for every category-specific table.
6. Confirm whether existing generic submissions are archived or permanently migrated.
7. Confirm whether document-only requirements remain as a fixed Miniworld submission type.
8. Confirm which aggregate views are required for each AMI indicator.

## 17. Implementation Sequencing

1. Reconcile the attached ERD against the category and entity list in this document.
2. Produce the exact Prisma models and migration plan.
3. Seed the fixed seven categories and fixed requirement codes.
4. Implement category-specific repositories and Zod schemas.
5. Replace submission validation and persistence.
6. Replace generic category/requirement routes.
7. Implement category-specific ETL and supersession logic.
8. Update scoring variables and scoring views.
9. Update OpenAPI documentation and route inventory.
10. Run migration, backfill, and UAT in staging.
11. Deploy with rollback and evidence retention.
