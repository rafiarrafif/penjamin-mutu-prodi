BEGIN TRY

BEGIN TRAN;

IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

CREATE TABLE [dbo].[account_notification] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id] UNIQUEIDENTIFIER NOT NULL,
    [title] VARCHAR(500) NOT NULL,
    [description] VARCHAR(500) NOT NULL,
    CONSTRAINT [account_notification_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[accounts] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [sub] VARCHAR(255) NOT NULL,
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
    CONSTRAINT [accounts_pkey] PRIMARY KEY CLUSTERED ([id] ASC,[sub] ASC),
    CONSTRAINT [accounts_email_key] UNIQUE NONCLUSTERED ([email] ASC),
    CONSTRAINT [accounts_id_key] UNIQUE NONCLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[action_logs] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id_related] UNIQUEIDENTIFIER NOT NULL,
    [session_id_related] UNIQUEIDENTIFIER,
    [table_id_related] VARCHAR(155) NOT NULL,
    [table_name] VARCHAR(155) NOT NULL,
    [action] VARCHAR(8) NOT NULL,
    [description] VARCHAR(500) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [action_logs_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[data_categories] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [slug] VARCHAR(255) NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [data_categories_pkey] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [index_2] UNIQUE NONCLUSTERED ([slug] ASC)
);

CREATE TABLE [dbo].[data_entries] (
    [data_requirement_id] UNIQUEIDENTIFIER NOT NULL,
    [id] UNIQUEIDENTIFIER NOT NULL,
    [period_id] UNIQUEIDENTIFIER NOT NULL,
    [filename] VARCHAR(255) NOT NULL,
    [filetype] VARCHAR(12) NOT NULL,
    [file_size] INT NOT NULL,
    [is_secret] BIT NOT NULL,
    CONSTRAINT [data_entries_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[data_requirements] (
    [data_category_id] UNIQUEIDENTIFIER NOT NULL,
    [id] UNIQUEIDENTIFIER NOT NULL,
    [frequency_code] VARCHAR(32) NOT NULL,
    [name] VARCHAR(500) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [data_requirements_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[department_histories] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [account_id] UNIQUEIDENTIFIER NOT NULL,
    [department_id] UNIQUEIDENTIFIER NOT NULL,
    [start_date] DATE NOT NULL,
    [end_date] DATE,
    [account_id_assigner] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [department_histories_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[department_pics] (
    [department_id] UNIQUEIDENTIFIER NOT NULL,
    [data_requirement_id] UNIQUEIDENTIFIER NOT NULL,
    [account_id_assigner] UNIQUEIDENTIFIER NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    CONSTRAINT [department_pics_pkey] PRIMARY KEY CLUSTERED ([department_id] ASC,[data_requirement_id] ASC)
);

CREATE TABLE [dbo].[departments] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] VARCHAR(115) NOT NULL,
    [description] VARCHAR(255),
    [account_id_creator] UNIQUEIDENTIFIER NOT NULL,
    [account_id_updater] UNIQUEIDENTIFIER,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [departments_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[failed_login_logs] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [email] VARCHAR(255) NOT NULL,
    [name] VARCHAR(255),
    [ip_address] VARCHAR(45),
    [device_info] VARCHAR(255),
    [browser_info] VARCHAR(255),
    [attempt_at] DATETIME2 NOT NULL,
    CONSTRAINT [failed_login_logs_pkey] PRIMARY KEY CLUSTERED ([id] ASC,[email] ASC)
);

CREATE TABLE [dbo].[file_uploads] (
    [data_entry_id] UNIQUEIDENTIFIER NOT NULL,
    [blob] VARCHAR(500) NOT NULL,
    CONSTRAINT [file_uploads_pkey] PRIMARY KEY CLUSTERED ([data_entry_id] ASC)
);

CREATE TABLE [dbo].[frequencies] (
    [code] VARCHAR(32) NOT NULL,
    [label] VARCHAR(225) NOT NULL,
    CONSTRAINT [frequencies_pkey] PRIMARY KEY CLUSTERED ([code] ASC)
);

CREATE TABLE [dbo].[periods] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [frequency_code] VARCHAR(32) NOT NULL,
    [label] VARCHAR(64) NOT NULL,
    [year] SMALLINT NOT NULL,
    [month] SMALLINT,
    [semester] SMALLINT,
    [start_date] DATE NOT NULL,
    [end_date] DATE NOT NULL,
    CONSTRAINT [periods_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[scoring_formula] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [scoring_method_id] UNIQUEIDENTIFIER NOT NULL,
    [attribute] VARCHAR(255) NOT NULL,
    [attribute_type] VARCHAR(10) NOT NULL,
    [description] VARCHAR(400),
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [scoring_formula_pkey] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [scoring_formula_attribute_key] UNIQUE NONCLUSTERED ([attribute] ASC)
);

CREATE TABLE [dbo].[scoring_methods] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] VARCHAR(255) NOT NULL,
    [success_rate] DECIMAL(5,2) NOT NULL,
    [pass_rate] DECIMAL(5,2) NOT NULL,
    [created_at] DATETIME2 NOT NULL,
    [update_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [scoring_methods_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[scoring_result] (
    [data_entry_id] UNIQUEIDENTIFIER NOT NULL,
    [scoring_method_id] UNIQUEIDENTIFIER NOT NULL,
    [proof_link] VARCHAR(255) NOT NULL,
    [period] VARCHAR(255) NOT NULL,
    CONSTRAINT [scoring_result_pkey] PRIMARY KEY CLUSTERED ([data_entry_id] ASC,[scoring_method_id] ASC)
);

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
    CONSTRAINT [sessions_pkey] PRIMARY KEY CLUSTERED ([id] ASC)
);

CREATE TABLE [dbo].[submissions] (
    [data_entry_id] UNIQUEIDENTIFIER NOT NULL,
    [status] VARCHAR(8) NOT NULL CONSTRAINT [submissions_status_df] DEFAULT 'hold',
    [reviewer_message] VARCHAR(255),
    [reviewed_at] DATETIME2,
    [created_at] DATETIME2 NOT NULL,
    [updated_at] DATETIME2 NOT NULL,
    [deleted_at] DATETIME2,
    CONSTRAINT [submissions_pkey] PRIMARY KEY CLUSTERED ([data_entry_id] ASC)
);

ALTER TABLE [dbo].[account_notification] ADD CONSTRAINT [account_notification_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[action_logs] ADD CONSTRAINT [action_logs_account_id_related_fkey] FOREIGN KEY ([account_id_related]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[action_logs] ADD CONSTRAINT [action_logs_session_id_related_fkey] FOREIGN KEY ([session_id_related]) REFERENCES [dbo].[sessions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_entries] ADD CONSTRAINT [data_entries_data_requirement_id_fkey] FOREIGN KEY ([data_requirement_id]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_entries] ADD CONSTRAINT [data_entries_period_id_fkey] FOREIGN KEY ([period_id]) REFERENCES [dbo].[periods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_requirements] ADD CONSTRAINT [data_requirements_data_category_id_fkey] FOREIGN KEY ([data_category_id]) REFERENCES [dbo].[data_categories]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[data_requirements] ADD CONSTRAINT [data_requirements_frequency_code_fkey] FOREIGN KEY ([frequency_code]) REFERENCES [dbo].[frequencies]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[department_histories] ADD CONSTRAINT [department_histories_account_id_assigner_fkey] FOREIGN KEY ([account_id_assigner]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[department_histories] ADD CONSTRAINT [department_histories_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[department_histories] ADD CONSTRAINT [department_histories_department_id_fkey] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_account_id_assigner_fkey] FOREIGN KEY ([account_id_assigner]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_data_requirement_id_fkey] FOREIGN KEY ([data_requirement_id]) REFERENCES [dbo].[data_requirements]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[department_pics] ADD CONSTRAINT [department_pics_department_id_fkey] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[departments] ADD CONSTRAINT [departments_account_id_creator_fkey] FOREIGN KEY ([account_id_creator]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[departments] ADD CONSTRAINT [departments_account_id_updater_fkey] FOREIGN KEY ([account_id_updater]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[file_uploads] ADD CONSTRAINT [file_uploads_data_entry_id_fkey] FOREIGN KEY ([data_entry_id]) REFERENCES [dbo].[data_entries]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[periods] ADD CONSTRAINT [periods_frequency_code_fkey] FOREIGN KEY ([frequency_code]) REFERENCES [dbo].[frequencies]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[scoring_formula] ADD CONSTRAINT [scoring_formula_scoring_method_id_fkey] FOREIGN KEY ([scoring_method_id]) REFERENCES [dbo].[scoring_methods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_data_entry_id_fkey] FOREIGN KEY ([data_entry_id]) REFERENCES [dbo].[data_entries]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[scoring_result] ADD CONSTRAINT [scoring_result_scoring_method_id_fkey] FOREIGN KEY ([scoring_method_id]) REFERENCES [dbo].[scoring_methods]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[sessions] ADD CONSTRAINT [sessions_account_id_fkey] FOREIGN KEY ([account_id]) REFERENCES [dbo].[accounts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE [dbo].[submissions] ADD CONSTRAINT [submissions_data_entry_id_fkey] FOREIGN KEY ([data_entry_id]) REFERENCES [dbo].[data_entries]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH
IF @@TRANCOUNT > 0 BEGIN ROLLBACK TRAN; END;
THROW
END CATCH;
