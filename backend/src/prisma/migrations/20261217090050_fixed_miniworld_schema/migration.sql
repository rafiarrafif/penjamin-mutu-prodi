/*
  Warnings:

  - You are about to drop the column `data_requirement_id` on the `department_pics` table. All the data in the column will be lost.
  - You are about to drop the `data_categories` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `data_entries` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `data_requirement_columns` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `data_requirements` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `data_submissions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `scoring_methods` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `scoring_result` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[code]` on the table `departments` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[code]` on the table `program_studies` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `requirement_code` to the `department_pics` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `departments` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `program_studies` table without a default value. This is not possible if the table is not empty.

*/
BEGIN TRY

BEGIN TRAN;

-- DropForeignKey
ALTER TABLE [dbo].[data_entries] DROP CONSTRAINT [data_entries_submission_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[data_requirement_columns] DROP CONSTRAINT [data_requirement_columns_data_requirement_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[data_requirements] DROP CONSTRAINT [data_requirements_data_category_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[data_requirements] DROP CONSTRAINT [data_requirements_frequency_code_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[data_submissions] DROP CONSTRAINT [data_submissions_data_requirement_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[data_submissions] DROP CONSTRAINT [data_submissions_period_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[data_submissions] DROP CONSTRAINT [data_submissions_program_study_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[department_pics] DROP CONSTRAINT [department_pics_data_requirement_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[scoring_methods] DROP CONSTRAINT [scoring_methods_data_requirements_objective_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[scoring_result] DROP CONSTRAINT [scoring_result_account_id_assigner_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[scoring_result] DROP CONSTRAINT [scoring_result_data_submission_id_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[scoring_result] DROP CONSTRAINT [scoring_result_period_fkey];

-- DropForeignKey
ALTER TABLE [dbo].[scoring_result] DROP CONSTRAINT [scoring_result_scoring_method_id_fkey];

IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UX_department_pics_active'
      AND object_id = OBJECT_ID(N'[dbo].[department_pics]')
)
BEGIN
    DROP INDEX [UX_department_pics_active] ON [dbo].[department_pics];
END;

-- AlterTable
ALTER TABLE [dbo].[department_pics] DROP COLUMN [data_requirement_id];
ALTER TABLE [dbo].[department_pics] ADD [program_study_id] UNIQUEIDENTIFIER NULL,
[requirement_code] VARCHAR(64) NULL;

-- AlterTable: departments and program studies
ALTER TABLE [dbo].[departments] ADD [code] VARCHAR(32) NULL,
[parent_department_id] UNIQUEIDENTIFIER NULL,
[sort_order] INT NOT NULL CONSTRAINT [departments_sort_order_df] DEFAULT 0;

EXEC(N'UPDATE [dbo].[departments]
SET [code] = CONCAT(''DEPT-'', RIGHT(REPLACE(UPPER(CONVERT(VARCHAR(36), [id])), ''-'', ''''), 16))
WHERE [code] IS NULL');

ALTER TABLE [dbo].[departments] ALTER COLUMN [code] VARCHAR(32) NOT NULL;

ALTER TABLE [dbo].[program_studies] ADD [code] VARCHAR(32) NULL,
[is_active] BIT NOT NULL CONSTRAINT [program_studies_is_active_df] DEFAULT 1,
[kind] VARCHAR(16) NOT NULL CONSTRAINT [program_studies_kind_df] DEFAULT 'PRODI';

EXEC(N'UPDATE [dbo].[program_studies]
SET [code] = CASE
    WHEN [slug] IS NOT NULL AND LEN([slug]) > 0
        THEN LEFT(REPLACE(UPPER([slug]), ''-'', ''_''), 32)
    ELSE CONCAT(''PRODI-'', RIGHT(REPLACE(UPPER(CONVERT(VARCHAR(36), [id])), ''-'', ''''), 16))
END
WHERE [code] IS NULL');

ALTER TABLE [dbo].[program_studies] ALTER COLUMN [code] VARCHAR(32) NOT NULL;

-- DropTable
DROP TABLE [dbo].[data_categories];

-- DropTable
DROP TABLE [dbo].[data_entries];

-- DropTable
DROP TABLE [dbo].[data_requirement_columns];

-- DropTable
DROP TABLE [dbo].[data_requirements];

-- DropTable
DROP TABLE [dbo].[data_submissions];

-- DropTable
DROP TABLE [dbo].[scoring_methods];

-- DropTable
DROP TABLE [dbo].[scoring_result];

-- CreateTable
CREATE TABLE [dbo].[miniworld_categories] (
    [code] VARCHAR(64) NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [sort_order] INT NOT NULL,
    CONSTRAINT [miniworld_categories_pkey] PRIMARY KEY CLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[miniworld_requirements] (
    [code] VARCHAR(64) NOT NULL,
    [category_code] VARCHAR(64) NOT NULL,
    [name] VARCHAR(500) NOT NULL,
    [submission_type] VARCHAR(32) NOT NULL,
    [is_active] BIT NOT NULL CONSTRAINT [miniworld_requirements_is_active_df] DEFAULT 1,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    CONSTRAINT [miniworld_requirements_pkey] PRIMARY KEY CLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[miniworld_submissions] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [category_code] VARCHAR(64) NOT NULL,
    [requirement_code] VARCHAR(64) NOT NULL,
    [submission_type] VARCHAR(32) NOT NULL,
    [status] VARCHAR(8) NOT NULL CONSTRAINT [miniworld_submissions_status_df] DEFAULT 'hold',
    [version] INT NOT NULL CONSTRAINT [miniworld_submissions_version_df] DEFAULT 1,
    [reviewer_id] UNIQUEIDENTIFIER,
    [reviewer_message] VARCHAR(255),
    [reviewed_at] DATETIME2,
    [created_by_id] UNIQUEIDENTIFIER NOT NULL,
    [is_public] BIT NOT NULL CONSTRAINT [miniworld_submissions_is_public_df] DEFAULT 0,
    [proof_link] VARCHAR(255),
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [miniworld_submissions_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UX_miniworld_submissions_version] UNIQUE NONCLUSTERED ([program_study_id],[period_id],[requirement_code],[version])
);

-- CreateTable
CREATE TABLE [dbo].[submission_entries] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [submission_id] UNIQUEIDENTIFIER NOT NULL,
    [file_name] VARCHAR(255) NOT NULL,
    [file_type] VARCHAR(12) NOT NULL,
    [file_size_bytes] BIGINT NOT NULL,
    [storage_path] VARCHAR(300) NOT NULL,
    [is_secret] BIT NOT NULL,
    CONSTRAINT [submission_entries_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [submission_entries_submission_id_key] UNIQUE NONCLUSTERED ([submission_id])
);

-- CreateTable
CREATE TABLE [dbo].[submission_status_histories] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [submission_id] UNIQUEIDENTIFIER NOT NULL,
    [from_status] VARCHAR(8),
    [to_status] VARCHAR(8) NOT NULL,
    [actor_id] UNIQUEIDENTIFIER NOT NULL,
    [note] NVARCHAR(500),
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [submission_status_histories_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[account_programs] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id] UNIQUEIDENTIFIER NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [start_date] DATE NOT NULL,
    [end_date] DATE,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [account_programs_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UX_account_program_active] UNIQUE NONCLUSTERED ([account_id],[program_study_id],[start_date])
);

-- CreateTable
CREATE TABLE [dbo].[lecturers] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [nidn] VARCHAR(32),
    [nip] VARCHAR(32),
    [full_name] VARCHAR(255) NOT NULL,
    [employment_status] VARCHAR(32) NOT NULL,
    [highest_degree] VARCHAR(32),
    [functional_position] VARCHAR(64),
    [academic_field] VARCHAR(255),
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [lecturers_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [lecturers_nidn_key] UNIQUE NONCLUSTERED ([nidn])
);

-- CreateTable
CREATE TABLE [dbo].[cohorts] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [year] INT NOT NULL,
    [accepted_count] INT NOT NULL,
    [graduate_count] INT NOT NULL,
    [timely_graduate_count] INT NOT NULL,
    [withdrawn_count] INT NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [cohorts_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UX_cohort_scope] UNIQUE NONCLUSTERED ([program_study_id],[period_id],[year])
);

-- CreateTable
CREATE TABLE [dbo].[student_outcomes] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [cohort_year] INT NOT NULL,
    [status] VARCHAR(32) NOT NULL,
    [waiting_days] INT,
    [suitability_score] DECIMAL(5,2),
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [student_outcomes_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[courses] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [code] VARCHAR(32) NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [credits] INT,
    [semester] INT,
    [is_practicum] BIT NOT NULL,
    [integrates_p2m] BIT NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [courses_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UX_course_scope] UNIQUE NONCLUSTERED ([program_study_id],[period_id],[code])
);

-- CreateTable
CREATE TABLE [dbo].[learning_outcomes] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [course_id] UNIQUEIDENTIFIER NOT NULL,
    [code] VARCHAR(32) NOT NULL,
    [description] NVARCHAR(500) NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [learning_outcomes_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UX_learning_outcome] UNIQUE NONCLUSTERED ([course_id],[code])
);

-- CreateTable
CREATE TABLE [dbo].[research] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [title] NVARCHAR(500) NOT NULL,
    [research_type] VARCHAR(64) NOT NULL,
    [funding_amount] DECIMAL(18,2) NOT NULL,
    [year] INT NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [research_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[research_students] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [research_id] UNIQUEIDENTIFIER NOT NULL,
    [student_identifier] VARCHAR(64) NOT NULL,
    [role] VARCHAR(64) NOT NULL,
    CONSTRAINT [research_students_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[community_services] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [title] NVARCHAR(500) NOT NULL,
    [service_type] VARCHAR(64) NOT NULL,
    [funding_amount] DECIMAL(18,2) NOT NULL,
    [partner_name] VARCHAR(255),
    [year] INT NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [community_services_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[community_service_students] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [community_service_id] UNIQUEIDENTIFIER NOT NULL,
    [student_identifier] VARCHAR(64) NOT NULL,
    [role] VARCHAR(64) NOT NULL,
    CONSTRAINT [community_service_students_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[publications] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [title] NVARCHAR(500) NOT NULL,
    [publication_type] VARCHAR(64) NOT NULL,
    [publication_level] VARCHAR(64) NOT NULL,
    [published_at] DATE,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [publications_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[citations] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [publication_id] UNIQUEIDENTIFIER NOT NULL,
    [cited_at] DATE NOT NULL,
    [citation_count] INT NOT NULL,
    CONSTRAINT [citations_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[ip_outputs] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [type] VARCHAR(32) NOT NULL,
    [title] NVARCHAR(500) NOT NULL,
    [registration_no] VARCHAR(64),
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [ip_outputs_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[achievements] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [student_identifier] VARCHAR(64) NOT NULL,
    [title] NVARCHAR(500) NOT NULL,
    [category] VARCHAR(32) NOT NULL,
    [level] VARCHAR(32) NOT NULL,
    [achieved_at] DATE NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [achievements_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[tracer_responses] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [alumni_identifier] VARCHAR(64) NOT NULL,
    [waiting_days] INT,
    [employment_status] VARCHAR(32) NOT NULL,
    [field_suitability] BIT NOT NULL,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [tracer_responses_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[partnerships] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [type] VARCHAR(64) NOT NULL,
    [start_date] DATE NOT NULL,
    [end_date] DATE,
    [program_study_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [source_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [partnerships_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- Seed the exactly seven fixed Miniworld categories and their fixed requirements
MERGE [dbo].[miniworld_categories] AS target
USING (VALUES
    ('LECTURER_PROFILE', 'Lecturer and Academic Staff Data', 1),
    ('ACADEMIC_STUDENT_DATA', 'Student and Academic Data', 2),
    ('CURRICULUM_LEARNING', 'Curriculum and Learning Data', 3),
    ('RESEARCH', 'Research Data', 4),
    ('COMMUNITY_SERVICE', 'Community Service and PkM Data', 5),
    ('PUBLICATION_IP', 'Publication, Citation, and Intellectual Property Data', 6),
    ('ACHIEVEMENT_TRACER_PARTNERSHIP', 'Achievement, Tracer, and Partnership Data', 7)
) AS source ([code], [name], [sort_order])
ON target.[code] = source.[code]
WHEN MATCHED THEN UPDATE SET target.[name] = source.[name], target.[sort_order] = source.[sort_order]
WHEN NOT MATCHED THEN INSERT ([code], [name], [sort_order]) VALUES (source.[code], source.[name], source.[sort_order]);

MERGE [dbo].[miniworld_requirements] AS target
USING (VALUES
    ('LECTURER_PROFILE', 'LECTURER_PROFILE', 'Lecturer and Academic Staff Profile', 'TABLE'),
    ('STUDENT_COHORT_OUTCOMES', 'ACADEMIC_STUDENT_DATA', 'Student Cohort and Outcome Data', 'TABLE'),
    ('COURSES_AND_CURRICULUM', 'CURRICULUM_LEARNING', 'Courses and Curriculum Data', 'TABLE'),
    ('RESEARCH_PROJECTS', 'RESEARCH', 'Research Projects and Participation', 'TABLE'),
    ('COMMUNITY_SERVICE_PROJECTS', 'COMMUNITY_SERVICE', 'Community Service and PkM Projects', 'TABLE'),
    ('PUBLICATIONS_AND_IP_OUTPUTS', 'PUBLICATION_IP', 'Publications, Citations, and IP Outputs', 'TABLE'),
    ('ACHIEVEMENTS_TRACER_PARTNERSHIPS', 'ACHIEVEMENT_TRACER_PARTNERSHIP', 'Achievements, Tracer Responses, and Partnerships', 'TABLE')
) AS source ([code], [category_code], [name], [submission_type])
ON target.[code] = source.[code]
WHEN MATCHED THEN UPDATE SET target.[category_code] = source.[category_code], target.[name] = source.[name], target.[submission_type] = source.[submission_type], target.[is_active] = 1, target.[updated_at] = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT ([code], [category_code], [name], [submission_type], [is_active], [created_at], [updated_at])
VALUES (source.[code], source.[category_code], source.[name], source.[submission_type], 1, SYSUTCDATETIME(), SYSUTCDATETIME());

EXEC(N'UPDATE [dbo].[department_pics]
SET [requirement_code] = ''LECTURER_PROFILE''
WHERE [requirement_code] IS NULL');

ALTER TABLE [dbo].[department_pics] ALTER COLUMN [requirement_code] VARCHAR(64) NOT NULL;

-- CreateIndex
CREATE NONCLUSTERED INDEX [IX_miniworld_submissions_scope] ON [dbo].[miniworld_submissions]([category_code], [requirement_code], [period_id], [program_study_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [IX_submission_status_history_submission] ON [dbo].[submission_status_histories]([submission_id], [created_at]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [IX_lecturers_scope] ON [dbo].[lecturers]([program_study_id], [period_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [IX_department_pics_active] ON [dbo].[department_pics]([department_id], [requirement_code], [end_date]);

-- CreateIndex
ALTER TABLE [dbo].[departments] ADD CONSTRAINT [departments_code_key] UNIQUE NONCLUSTERED ([code]);

-- CreateIndex
ALTER TABLE [dbo].[program_studies] ADD CONSTRAINT [program_studies_code_key] UNIQUE NONCLUSTERED ([code]);

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_requirements] ADD CONSTRAINT [miniworld_requirements_category_code_fkey] FOREIGN KEY ([category_code]) REFERENCES [dbo].[miniworld_categories]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[departments] ADD CONSTRAINT [departments_parent_department_id_fkey] FOREIGN KEY ([parent_department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_requirement_code_fkey] FOREIGN KEY ([requirement_code]) REFERENCES [dbo].[miniworld_requirements]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_program_study_id_fkey] FOREIGN KEY ([program_study_id]) REFERENCES [dbo].[program_studies]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_submissions] ADD CONSTRAINT [miniworld_submissions_program_study_id_fkey] FOREIGN KEY ([program_study_id]) REFERENCES [dbo].[program_studies]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_submissions] ADD CONSTRAINT [miniworld_submissions_period_id_fkey] FOREIGN KEY ([period_id]) REFERENCES [dbo].[periods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_submissions] ADD CONSTRAINT [miniworld_submissions_category_code_fkey] FOREIGN KEY ([category_code]) REFERENCES [dbo].[miniworld_categories]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_submissions] ADD CONSTRAINT [miniworld_submissions_requirement_code_fkey] FOREIGN KEY ([requirement_code]) REFERENCES [dbo].[miniworld_requirements]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_submissions] ADD CONSTRAINT [miniworld_submissions_created_by_id_fkey] FOREIGN KEY ([created_by_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[miniworld_submissions] ADD CONSTRAINT [miniworld_submissions_reviewer_id_fkey] FOREIGN KEY ([reviewer_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[submission_entries] ADD CONSTRAINT [submission_entries_submission_id_fkey] FOREIGN KEY ([submission_id]) REFERENCES [dbo].[miniworld_submissions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[submission_status_histories] ADD CONSTRAINT [submission_status_histories_submission_id_fkey] FOREIGN KEY ([submission_id]) REFERENCES [dbo].[miniworld_submissions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[account_programs] ADD CONSTRAINT [account_programs_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[account_programs] ADD CONSTRAINT [account_programs_program_study_id_fkey] FOREIGN KEY ([program_study_id]) REFERENCES [dbo].[program_studies]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[research_students] ADD CONSTRAINT [research_students_research_id_fkey] FOREIGN KEY ([research_id]) REFERENCES [dbo].[research]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[community_service_students] ADD CONSTRAINT [community_service_students_community_service_id_fkey] FOREIGN KEY ([community_service_id]) REFERENCES [dbo].[community_services]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[citations] ADD CONSTRAINT [citations_publication_id_fkey] FOREIGN KEY ([publication_id]) REFERENCES [dbo].[publications]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
