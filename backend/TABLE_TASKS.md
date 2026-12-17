# Miniworld Endpoint Task Inventory

## Scope and conventions

- Every application endpoint uses `POST` unless the OAuth callback needs `GET`.
- Polymorphic paths use only `READ | CREATE | UPDATE | DELETE` in `operationType`.
- The table below is the endpoint contract for the current Prisma schema. Fixed Miniworld categories and requirement codes are seed/migration data; normal APIs must never create, edit, delete, or purge them.
- Protected routes verify the session-backed JWT and use the account's current database role.
- Lecturer access is scoped by active department/PIC assignments and the relevant `program_study_id`; verificator/verifier access is read/review scoped; admin and director can manage master data according to each row below.
- All create, update, delete, restore, and purge actions append an action log. Soft-deleted records use `deleted_at` and are excluded from normal lists unless the route explicitly says otherwise.

## 1. Authentication, accounts, sessions, and notifications

| Endpoint                             | Operations           | Access                                          | Purpose                                                            |
| ------------------------------------ | -------------------- | ----------------------------------------------- | ------------------------------------------------------------------ |
| `POST /accounts/auth/request/google` | Public OAuth request | Public logged-out                               | Create the Google authorization URL.                               |
| `GET /accounts/auth/callback/google` | OAuth callback       | Public callback                                 | Exchange the callback code and create or reuse an account/session. |
| `POST /accounts/`                    | `CREATE`             | Admin/director                                  | Create an account.                                                 |
| `POST /accounts/approvalprovision`   | `UPDATE`             | Director                                        | Approve or provision an account.                                   |
| `POST /accounts/editfromadmin`       | `UPDATE`             | Admin/director                                  | Edit account fields and role.                                      |
| `POST /accounts/deletefromadmin`     | `DELETE`             | Admin/director                                  | Soft-delete an account and revoke active sessions.                 |
| `POST /accounts/restore`             | `UPDATE`             | Director                                        | Restore a soft-deleted account.                                    |
| `POST /accounts/purgefromadmin`      | `DELETE`             | Director                                        | Permanently purge an eligible soft-deleted account.                |
| `POST /accounts/getdeleted/`         | `READ`               | Admin/director                                  | List soft-deleted accounts.                                        |
| `POST /accounts/find`                | `READ`               | All authenticated roles                         | Search/list active accounts.                                       |
| `POST /accounts/getspecific`         | `READ`               | All authenticated roles                         | Retrieve one account for the permitted scope.                      |
| `POST /accounts/selfedit`            | `UPDATE`             | All authenticated roles                         | Edit the current account profile.                                  |
| `POST /session/current`              | `READ`               | Active session                                  | Return current account/session context.                            |
| `POST /sessions/revokecurrent`       | `UPDATE`             | Active session                                  | Revoke the current session.                                        |
| `POST /sessions/getalllist`          | `READ`               | Admin/director and optionally the account owner | List account sessions.                                             |
| `POST /notifications/getalllist`     | `READ`               | Account owner/admin/director                    | List notifications for an account.                                 |
| `POST /notifications/getspecific`    | `READ`               | Account owner/admin/director                    | Retrieve one notification.                                         |
| `POST /notifications/delete`         | `DELETE`             | Account owner/admin/director                    | Delete a notification.                                             |

## 2. Infrastructure master data

| Endpoint                           | Operations | Access                  | Purpose                                                            |
| ---------------------------------- | ---------- | ----------------------- | ------------------------------------------------------------------ |
| `POST /frequencies/`               | `CREATE`   | Admin/director          | Create a collection frequency.                                     |
| `POST /frequencies/getalllist`     | `READ`     | All authenticated roles | List frequencies.                                                  |
| `POST /frequencies/getspecific`    | `READ`     | All authenticated roles | Retrieve one frequency.                                            |
| `POST /frequencies/edit`           | `UPDATE`   | Admin/director          | Edit a frequency label.                                            |
| `POST /frequencies/delete`         | `DELETE`   | Admin/director          | Delete a frequency only when no period references it.              |
| `POST /periods/`                   | `CREATE`   | Admin/director          | Create a concrete collection period.                               |
| `POST /periods/getalllist`         | `READ`     | All authenticated roles | List/filter periods by frequency, year, month, semester, and date. |
| `POST /periods/getspecific`        | `READ`     | All authenticated roles | Retrieve one period.                                               |
| `POST /periods/edit`               | `UPDATE`   | Admin/director          | Edit period schedule fields.                                       |
| `POST /periods/delete`             | `DELETE`   | Admin/director          | Delete a period only when it has no submissions or category data.  |
| `POST /programstudies/`            | `CREATE`   | Admin/director          | Create a program study.                                            |
| `POST /programstudies/getalllist`  | `READ`     | All authenticated roles | List active program studies.                                       |
| `POST /programstudies/getspecific` | `READ`     | All authenticated roles | Retrieve one program study.                                        |
| `POST /programstudies/edit`        | `UPDATE`   | Admin/director          | Edit program-study identity fields.                                |
| `POST /programstudies/delete`      | `DELETE`   | Admin/director          | Soft-delete a program study with reference checks.                 |
| `POST /programstudies/getdeleted`  | `READ`     | Admin/director          | List soft-deleted program studies.                                 |
| `POST /programstudies/restore`     | `UPDATE`   | Director                | Restore a soft-deleted program study.                              |
| `POST /programstudies/purge`       | `DELETE`   | Director                | Permanently purge an eligible soft-deleted program study.          |

## 3. Fixed Miniworld categories and requirements

| Endpoint                                   | Operations | Access                  | Purpose                                                        |
| ------------------------------------------ | ---------- | ----------------------- | -------------------------------------------------------------- |
| `POST /miniworld/categories/getalllist`    | `READ`     | All authenticated roles | List exactly the seven fixed categories in `sort_order`.       |
| `POST /miniworld/categories/getspecific`   | `READ`     | All authenticated roles | Retrieve one fixed category and its active requirements.       |
| `POST /miniworld/requirements/getalllist`  | `READ`     | All authenticated roles | List fixed requirements filtered by category and active state. |
| `POST /miniworld/requirements/getspecific` | `READ`     | All authenticated roles | Retrieve one fixed requirement and allowed submission type.    |

No create, update, delete, or purge endpoint is permitted for `MiniworldCategory` or `MiniworldRequirement`.

## 4. Departments, memberships, PICs, and account-program scope

| Endpoint                             | Operations | Access                  | Purpose                                                                                 |
| ------------------------------------ | ---------- | ----------------------- | --------------------------------------------------------------------------------------- |
| `POST /departments/`                 | `CREATE`   | Admin/director          | Create a department.                                                                    |
| `POST /departments/getalllist`       | `READ`     | All authenticated roles | List departments and active counts.                                                     |
| `POST /departments/getspecific`      | `READ`     | All authenticated roles | Retrieve department details.                                                            |
| `POST /departments/edit`             | `UPDATE`   | Admin/director          | Edit department master fields.                                                          |
| `POST /departments/delete`           | `DELETE`   | Admin/director          | Soft-delete a department and end active memberships.                                    |
| `POST /departments/members/assign`   | `CREATE`   | Admin/director          | Assign an account to a department with a start date.                                    |
| `POST /departments/members/unassign` | `UPDATE`   | Admin/director          | End an active department membership.                                                    |
| `POST /departments/members/getlist`  | `READ`     | All authenticated roles | List active or historical memberships.                                                  |
| `POST /departments/pics/assign`      | `CREATE`   | Admin/director          | Assign a department to a fixed Miniworld requirement.                                   |
| `POST /departments/pics/unassign`    | `UPDATE`   | Admin/director          | End an active department/PIC assignment.                                                |
| `POST /departments/pics/getlist`     | `READ`     | All authenticated roles | List active or historical PIC assignments by department, requirement, or program study. |
| `POST /accountprograms/assign`       | `CREATE`   | Admin/director          | Add an account to a program-study scope.                                                |
| `POST /accountprograms/unassign`     | `UPDATE`   | Admin/director          | End an active account/program-study assignment.                                         |
| `POST /accountprograms/getlist`      | `READ`     | All authenticated roles | List active or historical account-program assignments.                                  |

## 5. Miniworld submissions and evidence

| Endpoint                                  | Operations | Access                                                     | Purpose                                                                                                                                           |
| ----------------------------------------- | ---------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /submissions/`                      | `CREATE`   | Lecturer/PIC, admin/director                               | Create a document, table, or category-record submission. Requires fixed `category_code`, `requirement_code`, `program_study_id`, and `period_id`. |
| `POST /submissions/getalllist`            | `READ`     | All authenticated roles, scoped                            | List submissions filtered by category, requirement, program study, period, status, public state, and version.                                     |
| `POST /submissions/getspecific`           | `READ`     | All authenticated roles, scoped                            | Retrieve one submission with category/requirement, entry, and review metadata.                                                                    |
| `POST /submissions/edit`                  | `UPDATE`   | Submission creator/PIC where hold; admin/director          | Edit an active hold submission and optionally replace evidence.                                                                                   |
| `POST /submissions/delete`                | `DELETE`   | Submission creator/PIC where hold; admin/director          | Soft-delete an active hold submission and clean up a new unaccepted entry.                                                                        |
| `POST /submissions/history`               | `READ`     | All authenticated roles, scoped                            | List submission versions for the program-study/period/category/requirement scope.                                                                 |
| `POST /submissions/statushistory/getlist` | `READ`     | All authenticated roles, scoped                            | List every hold/accept/reject/revision transition and actor.                                                                                      |
| `POST /submissions/review`                | `UPDATE`   | Verificator/verifier/admin/director within scope           | Review the latest active hold/revision version.                                                                                                   |
| `POST /submissions/setpublic`             | `UPDATE`   | Admin/director or submission owner for accepted submission | Set or clear `is_public`.                                                                                                                         |
| `POST /submissions/proof/edit`            | `UPDATE`   | Admin/director or scoped submission owner                  | Set, replace, or clear the submission proof link.                                                                                                 |
| `POST /submissions/entry/getlist`         | `READ`     | All authenticated roles, scoped                            | Read submission entry metadata.                                                                                                                   |
| `POST /submissions/entry/download`        | `READ`     | All roles under secret-entry visibility rules              | Download document or evidence content.                                                                                                            |
| `POST /submissions/entry/setsecret`       | `UPDATE`   | Admin/director                                             | Set or clear the entry secret flag.                                                                                                               |

`SubmissionEntry` belongs to a single submission. `SubmissionStatusHistory` is append-only and has no normal update or delete endpoints.

## 6. Category 1 — Lecturer/Profile

Entity: `Lecturer`.

| Endpoint                                | Operations | Access                                                | Purpose                                                                                          |
| --------------------------------------- | ---------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `POST /miniworld/lecturers/`            | `CREATE`   | Admin/director or accepted category-record submission | Create a lecturer identity/profile row.                                                          |
| `POST /miniworld/lecturers/getalllist`  | `READ`     | All authenticated roles, scoped                       | List lecturer rows by program study, period, submission, employment status, degree, or position. |
| `POST /miniworld/lecturers/getspecific` | `READ`     | All authenticated roles, scoped                       | Retrieve one lecturer row.                                                                       |
| `POST /miniworld/lecturers/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner    | Update one lecturer row without losing traceability fields.                                      |
| `POST /miniworld/lecturers/delete`      | `DELETE`   | Admin/director                                        | Soft-delete a lecturer row; reject if a dependent Miniworld workflow requires it.                |

Fields are explicit: `nidn`, `nip`, `full_name`, `employment_status`, `highest_degree`, `functional_position`, `academic_field`, `program_study_id`, `period_id`, and `source_submission_id`.

## 7. Category 2 — Academic/Student Data

Entities: `Cohort`, `StudentOutcome`.

| Endpoint                                        | Operations | Access                                                      | Purpose                                                          |
| ----------------------------------------------- | ---------- | ----------------------------------------------------------- | ---------------------------------------------------------------- |
| `POST /miniworld/students/cohorts/`             | `CREATE`   | Admin/director or accepted table/category-record submission | Create a cohort row.                                             |
| `POST /miniworld/students/cohorts/getalllist`   | `READ`     | All authenticated roles, scoped                             | List cohorts by program study, period, and year.                 |
| `POST /miniworld/students/cohorts/getspecific`  | `READ`     | All authenticated roles, scoped                             | Retrieve one cohort.                                             |
| `POST /miniworld/students/cohorts/edit`         | `UPDATE`   | Admin/director or accepted latest submission owner          | Update counts for an existing cohort.                            |
| `POST /miniworld/students/cohorts/delete`       | `DELETE`   | Admin/director                                              | Soft-delete a cohort row.                                        |
| `POST /miniworld/students/outcomes/`            | `CREATE`   | Admin/director or accepted table/category-record submission | Create a student-outcome row.                                    |
| `POST /miniworld/students/outcomes/getalllist`  | `READ`     | All authenticated roles, scoped                             | List outcomes by cohort year, status, period, and program study. |
| `POST /miniworld/students/outcomes/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve one outcome.                                            |
| `POST /miniworld/students/outcomes/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update outcome status, waiting time, or suitability.             |
| `POST /miniworld/students/outcomes/delete`      | `DELETE`   | Admin/director                                              | Soft-delete an outcome row.                                      |

## 8. Category 3 — Curriculum and Learning

Entities: `Course`, `LearningOutcome`.

| Endpoint                                                  | Operations | Access                                                      | Purpose                                                                                          |
| --------------------------------------------------------- | ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `POST /miniworld/curriculum/courses/`                     | `CREATE`   | Admin/director or accepted table/category-record submission | Create a course.                                                                                 |
| `POST /miniworld/curriculum/courses/getalllist`           | `READ`     | All authenticated roles, scoped                             | List courses by program study, period, code, semester, practicum, or P2M indicator.              |
| `POST /miniworld/curriculum/courses/getspecific`          | `READ`     | All authenticated roles, scoped                             | Retrieve a course and its learning outcomes.                                                     |
| `POST /miniworld/curriculum/courses/edit`                 | `UPDATE`   | Admin/director or accepted latest submission owner          | Update course fields.                                                                            |
| `POST /miniworld/curriculum/courses/delete`               | `DELETE`   | Admin/director                                              | Soft-delete a course and reject/clean up the operation according to dependent learning outcomes. |
| `POST /miniworld/curriculum/learningoutcomes/`            | `CREATE`   | Admin/director or accepted table/category-record submission | Create a course learning outcome/CPL mapping.                                                    |
| `POST /miniworld/curriculum/learningoutcomes/getalllist`  | `READ`     | All authenticated roles, scoped                             | List learning outcomes by course, code, period, and program study.                               |
| `POST /miniworld/curriculum/learningoutcomes/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve one learning outcome.                                                                   |
| `POST /miniworld/curriculum/learningoutcomes/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update learning-outcome code or description.                                                     |
| `POST /miniworld/curriculum/learningoutcomes/delete`      | `DELETE`   | Admin/director                                              | Permanently delete or soft-deletion lifecycle only if schema constraints permit the operation.   |

## 9. Category 4 — Research

Entities: `Research`, `ResearchStudent`.

| Endpoint                                        | Operations | Access                                                      | Purpose                                                          |
| ----------------------------------------------- | ---------- | ----------------------------------------------------------- | ---------------------------------------------------------------- |
| `POST /miniworld/research/projects/`            | `CREATE`   | Admin/director or accepted table/category-record submission | Create a research project.                                       |
| `POST /miniworld/research/projects/getalllist`  | `READ`     | All authenticated roles, scoped                             | List projects by year, type, funding, period, and program study. |
| `POST /miniworld/research/projects/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve a project and participating students.                   |
| `POST /miniworld/research/projects/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update research project fields.                                  |
| `POST /miniworld/research/projects/delete`      | `DELETE`   | Admin/director                                              | Soft-delete a project and its participation rows.                |
| `POST /miniworld/research/students/assign`      | `CREATE`   | Admin/director or accepted latest submission owner          | Assign a student participant to a research project.              |
| `POST /miniworld/research/students/unassign`    | `DELETE`   | Admin/director or accepted latest submission owner          | Remove a student participant.                                    |
| `POST /miniworld/research/students/getlist`     | `READ`     | All authenticated roles, scoped                             | List student participants for a project.                         |

## 10. Category 5 — Community Service/PkM

Entities: `CommunityService`, `CommunityServiceStudent`.

| Endpoint                                                | Operations | Access                                                      | Purpose                                                                   |
| ------------------------------------------------------- | ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| `POST /miniworld/communityservice/projects/`            | `CREATE`   | Admin/director or accepted table/category-record submission | Create a community-service/PkM project.                                   |
| `POST /miniworld/communityservice/projects/getalllist`  | `READ`     | All authenticated roles, scoped                             | List projects by year, type, funding, partner, period, and program study. |
| `POST /miniworld/communityservice/projects/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve a project and participating students.                            |
| `POST /miniworld/communityservice/projects/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update PkM project fields.                                                |
| `POST /miniworld/communityservice/projects/delete`      | `DELETE`   | Admin/director                                              | Soft-delete a project and its participation rows.                         |
| `POST /miniworld/communityservice/students/assign`      | `CREATE`   | Admin/director or accepted latest submission owner          | Assign a student participant to a PkM project.                            |
| `POST /miniworld/communityservice/students/unassign`    | `DELETE`   | Admin/director or accepted latest submission owner          | Remove a student participant.                                             |
| `POST /miniworld/communityservice/students/getlist`     | `READ`     | All authenticated roles, scoped                             | List PkM student participants for a project.                              |

## 11. Category 6 — Publications and Intellectual Property

Entities: `Publication`, `Citation`, `IpOutput`.

| Endpoint                                             | Operations | Access                                                      | Purpose                                                                  |
| ---------------------------------------------------- | ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| `POST /miniworld/publications/`                      | `CREATE`   | Admin/director or accepted table/category-record submission | Create a publication row.                                                |
| `POST /miniworld/publications/getalllist`            | `READ`     | All authenticated roles, scoped                             | List publications by type, level, date, period, and program study.       |
| `POST /miniworld/publications/getspecific`           | `READ`     | All authenticated roles, scoped                             | Retrieve a publication and citation history.                             |
| `POST /miniworld/publications/edit`                  | `UPDATE`   | Admin/director or accepted latest submission owner          | Update publication fields.                                               |
| `POST /miniworld/publications/delete`                | `DELETE`   | Admin/director                                              | Soft-delete a publication and handle citation references.                |
| `POST /miniworld/publications/citations/`            | `CREATE`   | Admin/director or accepted latest submission owner          | Add a citation snapshot for a publication.                               |
| `POST /miniworld/publications/citations/getalllist`  | `READ`     | All authenticated roles, scoped                             | List citation snapshots by publication and date.                         |
| `POST /miniworld/publications/citations/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve one citation snapshot.                                          |
| `POST /miniworld/publications/citations/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update citation count/date.                                              |
| `POST /miniworld/publications/citations/delete`      | `DELETE`   | Admin/director                                              | Delete a citation snapshot.                                              |
| `POST /miniworld/publications/ipoutputs/`            | `CREATE`   | Admin/director or accepted table/category-record submission | Create an HKI/IP/book/TTG output.                                        |
| `POST /miniworld/publications/ipoutputs/getalllist`  | `READ`     | All authenticated roles, scoped                             | List IP outputs by type, registration number, period, and program study. |
| `POST /miniworld/publications/ipoutputs/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve one IP output.                                                  |
| `POST /miniworld/publications/ipoutputs/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update one IP output.                                                    |
| `POST /miniworld/publications/ipoutputs/delete`      | `DELETE`   | Admin/director                                              | Soft-delete one IP output.                                               |

## 12. Category 7 — Achievements, Tracer, and Partnerships

Entities: `Achievement`, `TracerResponse`, `Partnership`.

| Endpoint                                                | Operations | Access                                                      | Purpose                                                                                           |
| ------------------------------------------------------- | ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `POST /miniworld/achievements/records/`                 | `CREATE`   | Admin/director or accepted table/category-record submission | Create a student achievement.                                                                     |
| `POST /miniworld/achievements/records/getalllist`       | `READ`     | All authenticated roles, scoped                             | List achievements by student, category, level, date, period, and program study.                   |
| `POST /miniworld/achievements/records/getspecific`      | `READ`     | All authenticated roles, scoped                             | Retrieve one achievement.                                                                         |
| `POST /miniworld/achievements/records/edit`             | `UPDATE`   | Admin/director or accepted latest submission owner          | Update achievement fields.                                                                        |
| `POST /miniworld/achievements/records/delete`           | `DELETE`   | Admin/director                                              | Soft-delete an achievement.                                                                       |
| `POST /miniworld/achievements/tracer/`                  | `CREATE`   | Admin/director or accepted table/category-record submission | Create a tracer response.                                                                         |
| `POST /miniworld/achievements/tracer/getalllist`        | `READ`     | All authenticated roles, scoped                             | List tracer responses by employment status, waiting time, suitability, period, and program study. |
| `POST /miniworld/achievements/tracer/getspecific`       | `READ`     | All authenticated roles, scoped                             | Retrieve one tracer response.                                                                     |
| `POST /miniworld/achievements/tracer/edit`              | `UPDATE`   | Admin/director or accepted latest submission owner          | Update a tracer response.                                                                         |
| `POST /miniworld/achievements/tracer/delete`            | `DELETE`   | Admin/director                                              | Soft-delete a tracer response.                                                                    |
| `POST /miniworld/achievements/partnerships/`            | `CREATE`   | Admin/director or accepted table/category-record submission | Create a partnership.                                                                             |
| `POST /miniworld/achievements/partnerships/getalllist`  | `READ`     | All authenticated roles, scoped                             | List partnerships by type and active date range.                                                  |
| `POST /miniworld/achievements/partnerships/getspecific` | `READ`     | All authenticated roles, scoped                             | Retrieve one partnership.                                                                         |
| `POST /miniworld/achievements/partnerships/edit`        | `UPDATE`   | Admin/director or accepted latest submission owner          | Update partnership fields.                                                                        |
| `POST /miniworld/achievements/partnerships/delete`      | `DELETE`   | Admin/director                                              | Soft-delete a partnership.                                                                        |

## 13. Scoring integration

The existing scoring engine should remain, but endpoints must be updated to use fixed category/requirement, program study, period, and explicit Miniworld aggregates.

| Endpoint                            | Operations | Access                                                                      | Purpose                                                                             |
| ----------------------------------- | ---------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `POST /scoring/methods/`            | `CREATE`   | Admin/director; lecturer only within assigned scope if explicitly permitted | Create a scoring method for one fixed requirement.                                  |
| `POST /scoring/methods/getalllist`  | `READ`     | All authenticated roles, scoped                                             | List scoring methods with category, requirement, program study, and period context. |
| `POST /scoring/methods/getspecific` | `READ`     | All authenticated roles, scoped                                             | Retrieve a method and its variables.                                                |
| `POST /scoring/methods/edit`        | `UPDATE`   | Admin/director or scoped lecturer                                           | Edit a method formula/metadata.                                                     |
| `POST /scoring/methods/delete`      | `DELETE`   | Admin/director or scoped lecturer                                           | Soft-delete a method if no loading result exists.                                   |
| `POST /scoring/results/calculate`   | `CREATE`   | Admin/director or authorized lecturer/PIC                                   | Start scoring for an accepted submission and matching fixed method.                 |
| `POST /scoring/results/abort`       | `UPDATE`   | Admin/director or authorized lecturer/PIC                                   | Abort a loading result.                                                             |
| `POST /scoring/results/getalllist`  | `READ`     | All authenticated roles, scoped                                             | List visible scoring results.                                                       |
| `POST /scoring/results/getspecific` | `READ`     | All authenticated roles, scoped                                             | Retrieve one scoring result.                                                        |

Formula variables must resolve from explicit category aggregates or generated rekap views. Arbitrary generic CSV template columns are prohibited.

## 14. Action logs and operational audit

| Endpoint                             | Operations | Access                                       | Purpose                          |
| ------------------------------------ | ---------- | -------------------------------------------- | -------------------------------- |
| `POST /logs/actions/getall`          | `READ`     | All authenticated roles, with scoped filters | List append-only action logs.    |
| `POST /logs/actions/getspecific`     | `READ`     | All authenticated roles, with scoped filters | Retrieve one action log entry.   |
| `POST /logs/failedlogins/getalllist` | `READ`     | Admin/director                               | List failed-login audit records. |

## 15. Submission ETL requirements shared by table submissions

All table-submission endpoints under `/submissions/` and `/miniworld/*` must enforce:

1. Fixed category and fixed requirement codes.
2. Existing active program study and period.
3. Matching category/requirement/period submission scope.
4. Exact category-specific CSV headers or exact category-specific structured payload fields.
5. Explicit database field types and constraints.
6. `source_submission_id` lineage on every inserted category row.
7. Natural-key upsert or version behavior.
8. Superseding of previous accepted-version category rows for the same scope.
9. Idempotent reruns.
10. Rejection of unknown fields, duplicate business keys, invalid enums, missing required fields, and mismatched program studies.
11. Category ETL execution only after submission review reaches `accept`.
12. A structured action log containing category, requirement, submission, period, program study, and affected-row count.
