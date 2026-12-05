BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[frequencies] (
    [code] VARCHAR(32) NOT NULL,
    [label] VARCHAR(225) NOT NULL,
    CONSTRAINT [frequencies_pkey] PRIMARY KEY CLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[data_categories] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [slug] VARCHAR(255) NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [data_categories_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [index_2] UNIQUE NONCLUSTERED ([slug])
);

-- CreateTable
CREATE TABLE [dbo].[data_requirements] (
    [data_category_id] UNIQUEIDENTIFIER NOT NULL,
    [id] UNIQUEIDENTIFIER NOT NULL,
    [frequency_code] VARCHAR(32) NOT NULL,
    [name] VARCHAR(500) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [data_requirements_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[data_requirement_columns] (
    [data_requirement_id] UNIQUEIDENTIFIER NOT NULL,
    [column_no] INT NOT NULL,
    [column_name] VARCHAR(155) NOT NULL,
    [column_type] VARCHAR(155) NOT NULL,
    [description] VARCHAR(255),
    CONSTRAINT [data_requirement_columns_pkey] PRIMARY KEY CLUSTERED ([data_requirement_id],[column_no])
);

-- CreateTable
CREATE TABLE [dbo].[data_entries] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [submission_id] UNIQUEIDENTIFIER NOT NULL,
    [file_name] VARCHAR(255) NOT NULL,
    [file_type] VARCHAR(12) NOT NULL,
    [file_size_bytes] BIGINT NOT NULL,
    [storage_path] VARCHAR(300) NOT NULL,
    [is_secret] BIT NOT NULL,
    CONSTRAINT [data_entries_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [data_entries_submission_id_key] UNIQUE NONCLUSTERED ([submission_id])
);

-- CreateTable
CREATE TABLE [dbo].[departments] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] VARCHAR(115) NOT NULL,
    [description] VARCHAR(255),
    [account_id_creator] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [departments_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[accounts] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [sub] VARCHAR(255),
    [fullname] VARCHAR(255) NOT NULL,
    [email] VARCHAR(255) NOT NULL,
    [profile_picture] VARCHAR(255),
    [role] VARCHAR(12) NOT NULL,
    [sex] VARCHAR(6) NOT NULL,
    [phone_no] VARCHAR(15),
    [address] VARCHAR(255),
    [is_verfied] BIT NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [accounts_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [accounts_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[sessions] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id] UNIQUEIDENTIFIER NOT NULL,
    [device_type] VARCHAR(8) NOT NULL,
    [device_os] VARCHAR(255),
    [browser] VARCHAR(255),
    [ip_address] VARCHAR(45),
    [access_token] VARCHAR(375),
    [refresh_token] VARCHAR(375),
    [logged_in_at] DATETIME2 NOT NULL,
    [revoked_at] DATETIME2,
    CONSTRAINT [sessions_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[account_notification] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id] UNIQUEIDENTIFIER NOT NULL,
    [title] VARCHAR(500) NOT NULL,
    [content] NVARCHAR(500) NOT NULL,
    CONSTRAINT [account_notification_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[department_members] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id] UNIQUEIDENTIFIER NOT NULL,
    [department_id] UNIQUEIDENTIFIER NOT NULL,
    [account_id_assigner] UNIQUEIDENTIFIER NOT NULL,
    [start_date] DATE NOT NULL,
    [end_date] DATE,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [department_members_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[department_pics] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [department_id] UNIQUEIDENTIFIER NOT NULL,
    [data_requirement_id] UNIQUEIDENTIFIER NOT NULL,
    [account_id_assigner] UNIQUEIDENTIFIER NOT NULL,
    [start_date] DATETIME2 NOT NULL,
    [end_date] DATETIME2,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [department_pics_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[data_submissions] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [data_requirement_id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [status] VARCHAR(8) NOT NULL CONSTRAINT [data_submissions_status_df] DEFAULT 'hold',
    [reviewer_message] VARCHAR(255),
    [reviewed_at] DATETIME2,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [data_submissions_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[scoring_methods] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [data_requirements_objective] UNIQUEIDENTIFIER NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [formula] NVARCHAR(500) NOT NULL,
    [success_rate] DECIMAL(5,2),
    [description] VARCHAR(255),
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [scoring_methods_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[scoring_result] (
    [data_submission_id] UNIQUEIDENTIFIER NOT NULL,
    [scoring_method_id] UNIQUEIDENTIFIER NOT NULL,
    [period] UNIQUEIDENTIFIER NOT NULL,
    [result] VARCHAR(255) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    CONSTRAINT [scoring_result_pkey] PRIMARY KEY CLUSTERED ([data_submission_id],[scoring_method_id],[period])
);

-- CreateTable
CREATE TABLE [dbo].[periods] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [frequency_code] VARCHAR(32) NOT NULL,
    [label] VARCHAR(64) NOT NULL,
    [year] SMALLINT NOT NULL,
    [month] SMALLINT,
    [semester] SMALLINT,
    [start_date] DATE NOT NULL,
    [end_date] DATE NOT NULL,
    CONSTRAINT [periods_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[action_logs] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id_related] UNIQUEIDENTIFIER NOT NULL,
    [session_id_related] UNIQUEIDENTIFIER,
    [table_id_related] VARCHAR(155) NOT NULL,
    [table_name] VARCHAR(155) NOT NULL,
    [action] VARCHAR(8) NOT NULL,
    [description] VARCHAR(500) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [action_logs_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[failed_login_logs] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [email] VARCHAR(255) NOT NULL,
    [name] VARCHAR(255),
    [ip_address] VARCHAR(45),
    [device_info] VARCHAR(255),
    [browser_info] VARCHAR(255),
    [attempt_at] DATETIME2 NOT NULL,
    CONSTRAINT [failed_login_logs_pkey] PRIMARY KEY CLUSTERED ([id],[email])
);

-- AddForeignKey
ALTER TABLE [dbo].[data_requirements] ADD CONSTRAINT [data_requirements_data_category_id_fkey] FOREIGN KEY ([data_category_id]) REFERENCES [dbo].[data_categories]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[data_requirements] ADD CONSTRAINT [data_requirements_frequency_code_fkey] FOREIGN KEY ([frequency_code]) REFERENCES [dbo].[frequencies]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[data_requirement_columns] ADD CONSTRAINT [data_requirement_columns_data_requirement_id_fkey] FOREIGN KEY ([data_requirement_id]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[data_entries] ADD CONSTRAINT [data_entries_submission_id_fkey] FOREIGN KEY ([submission_id]) REFERENCES [dbo].[data_submissions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[departments] ADD CONSTRAINT [departments_account_id_creator_fkey] FOREIGN KEY ([account_id_creator]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[sessions] ADD CONSTRAINT [sessions_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[account_notification] ADD CONSTRAINT [account_notification_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_members] ADD CONSTRAINT [department_members_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_members] ADD CONSTRAINT [department_members_account_id_assigner_fkey] FOREIGN KEY ([account_id_assigner]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_members] ADD CONSTRAINT [department_members_department_id_fkey] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_department_id_fkey] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_data_requirement_id_fkey] FOREIGN KEY ([data_requirement_id]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_account_id_assigner_fkey] FOREIGN KEY ([account_id_assigner]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[data_submissions] ADD CONSTRAINT [data_submissions_data_requirement_id_fkey] FOREIGN KEY ([data_requirement_id]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[data_submissions] ADD CONSTRAINT [data_submissions_period_id_fkey] FOREIGN KEY ([period_id]) REFERENCES [dbo].[periods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[scoring_methods] ADD CONSTRAINT [scoring_methods_data_requirements_objective_fkey] FOREIGN KEY ([data_requirements_objective]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_data_submission_id_fkey] FOREIGN KEY ([data_submission_id]) REFERENCES [dbo].[data_submissions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_scoring_method_id_fkey] FOREIGN KEY ([scoring_method_id]) REFERENCES [dbo].[scoring_methods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_period_fkey] FOREIGN KEY ([period]) REFERENCES [dbo].[periods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[periods] ADD CONSTRAINT [periods_frequency_code_fkey] FOREIGN KEY ([frequency_code]) REFERENCES [dbo].[frequencies]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[action_logs] ADD CONSTRAINT [action_logs_account_id_related_fkey] FOREIGN KEY ([account_id_related]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[action_logs] ADD CONSTRAINT [action_logs_session_id_related_fkey] FOREIGN KEY ([session_id_related]) REFERENCES [dbo].[sessions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH


CREATE UNIQUE NONCLUSTERED INDEX UX_department_members_active
ON dbo.department_members (account_id, department_id)
WHERE end_date IS NULL;

CREATE UNIQUE NONCLUSTERED INDEX UX_department_pics_active
ON dbo.department_pics (data_requirement_id, department_id)
WHERE end_date IS NULL;
