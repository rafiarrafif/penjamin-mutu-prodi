BEGIN TRY

BEGIN TRAN;

ALTER TABLE [dbo].[data_entries] DROP CONSTRAINT [data_entries_data_requirement_id_fkey];
ALTER TABLE [dbo].[data_entries] DROP CONSTRAINT [data_entries_period_id_fkey];
ALTER TABLE [dbo].[file_uploads] DROP CONSTRAINT [file_uploads_data_entry_id_fkey];
ALTER TABLE [dbo].[scoring_result] DROP CONSTRAINT [scoring_result_data_entry_id_fkey];
ALTER TABLE [dbo].[submissions] DROP CONSTRAINT [submissions_data_entry_id_fkey];

DELETE FROM [dbo].[scoring_result];
DELETE FROM [dbo].[submissions];
DELETE FROM [dbo].[file_uploads];
DELETE FROM [dbo].[data_entries];

ALTER TABLE [dbo].[data_entries] DROP COLUMN [data_requirement_id], [file_size], [filename], [filetype], [period_id];
ALTER TABLE [dbo].[data_entries] ADD [created_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    [file_name] VARCHAR(255) NOT NULL,
    [file_size_bytes] BIGINT NOT NULL,
    [file_type] VARCHAR(12) NOT NULL,
    [storage_path] VARCHAR(300) NOT NULL,
    [submission_id] UNIQUEIDENTIFIER NOT NULL,
    [updated_at] DATETIME2 NOT NULL;

ALTER TABLE [dbo].[department_histories] ADD [deleted_at] DATETIME2;
ALTER TABLE [dbo].[department_histories] ADD [updated_at] DATETIME2 NOT NULL CONSTRAINT [department_histories_updated_at_migration_df] DEFAULT SYSUTCDATETIME();
ALTER TABLE [dbo].[department_histories] DROP CONSTRAINT [department_histories_updated_at_migration_df];

ALTER TABLE [dbo].[department_pics] ADD [deleted_at] DATETIME2;
ALTER TABLE [dbo].[department_pics] ADD [updated_at] DATETIME2 NOT NULL CONSTRAINT [department_pics_updated_at_migration_df] DEFAULT SYSUTCDATETIME();
ALTER TABLE [dbo].[department_pics] DROP CONSTRAINT [department_pics_updated_at_migration_df];

ALTER TABLE [dbo].[frequencies] ADD [deleted_at] DATETIME2;
ALTER TABLE [dbo].[frequencies] ADD
    [created_at] DATETIME2 NOT NULL CONSTRAINT [frequencies_created_at_migration_df] DEFAULT SYSUTCDATETIME(),
    [updated_at] DATETIME2 NOT NULL CONSTRAINT [frequencies_updated_at_migration_df] DEFAULT SYSUTCDATETIME();
ALTER TABLE [dbo].[frequencies] DROP CONSTRAINT [frequencies_created_at_migration_df], [frequencies_updated_at_migration_df];

ALTER TABLE [dbo].[periods] ADD [deleted_at] DATETIME2;
ALTER TABLE [dbo].[periods] ADD
    [created_at] DATETIME2 NOT NULL CONSTRAINT [periods_created_at_migration_df] DEFAULT SYSUTCDATETIME(),
    [updated_at] DATETIME2 NOT NULL CONSTRAINT [periods_updated_at_migration_df] DEFAULT SYSUTCDATETIME();
ALTER TABLE [dbo].[periods] DROP CONSTRAINT [periods_created_at_migration_df], [periods_updated_at_migration_df];

ALTER TABLE [dbo].[scoring_result] DROP CONSTRAINT [scoring_result_pkey];
ALTER TABLE [dbo].[scoring_result] DROP COLUMN [data_entry_id];
ALTER TABLE [dbo].[scoring_result] ADD [created_at] DATETIME2 NOT NULL,
    [data_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [deleted_at] DATETIME2,
    [updated_at] DATETIME2 NOT NULL;
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_pkey] PRIMARY KEY CLUSTERED ([data_submission_id], [scoring_method_id]);

DROP TABLE [dbo].[file_uploads];
DROP TABLE [dbo].[submissions];

CREATE TABLE [dbo].[data_submissions] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [data_requirement_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [account_id_submitter] UNIQUEIDENTIFIER NOT NULL,
    [account_id_reviewer] UNIQUEIDENTIFIER,
    [status] VARCHAR(8) NOT NULL CONSTRAINT [data_submissions_status_df] DEFAULT 'hold',
    [reviewer_message] VARCHAR(255),
    [reviewed_at] DATETIME2,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [data_submissions_pkey] PRIMARY KEY CLUSTERED ([id])
);

ALTER TABLE [dbo].[data_entries] ADD CONSTRAINT [data_entries_submission_id_key] UNIQUE NONCLUSTERED ([submission_id]);
ALTER TABLE [dbo].[data_entries] ADD CONSTRAINT [data_entries_submission_id_fkey] FOREIGN KEY ([submission_id]) REFERENCES [dbo].[data_submissions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_submissions] ADD CONSTRAINT [data_submissions_data_requirement_id_fkey] FOREIGN KEY ([data_requirement_id]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_submissions] ADD CONSTRAINT [data_submissions_period_id_fkey] FOREIGN KEY ([period_id]) REFERENCES [dbo].[periods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_submissions] ADD CONSTRAINT [data_submissions_account_id_submitter_fkey] FOREIGN KEY ([account_id_submitter]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_submissions] ADD CONSTRAINT [data_submissions_account_id_reviewer_fkey] FOREIGN KEY ([account_id_reviewer]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_data_submission_id_fkey] FOREIGN KEY ([data_submission_id]) REFERENCES [dbo].[data_submissions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH
IF @@TRANCOUNT > 0 BEGIN ROLLBACK TRAN; END;
THROW
END CATCH;
