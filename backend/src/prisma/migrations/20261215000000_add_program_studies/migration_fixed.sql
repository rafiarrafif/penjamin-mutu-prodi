BEGIN TRY

BEGIN TRAN;

IF OBJECT_ID(N'[dbo].[program_studies]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[program_studies] (
        [id] UNIQUEIDENTIFIER NOT NULL,
        [name] VARCHAR(255) NOT NULL,
        [slug] VARCHAR(255) NOT NULL,
        [sortname] VARCHAR(255) NULL,
        [level] CHAR(2) NOT NULL,
        [created_at] DATETIME2 NOT NULL,
        [updated_at] DATETIME2 NOT NULL,
        [deleted_at] DATETIME2 NULL,
        CONSTRAINT [program_studies_pkey] PRIMARY KEY ([id]),
        CONSTRAINT [program_studies_slug_key] UNIQUE ([slug])
    );
END;

IF NOT EXISTS (
    SELECT 1 FROM [sys].[columns]
    WHERE [object_id] = OBJECT_ID(N'[dbo].[data_submissions]')
      AND [name] = N'program_study_id'
)
BEGIN
    ALTER TABLE [dbo].[data_submissions] ADD [program_study_id] UNIQUEIDENTIFIER NULL;
END;

IF NOT EXISTS (
    SELECT 1 FROM [dbo].[program_studies]
    WHERE [id] = '00000000-0000-4000-8000-000000000001'
)
BEGIN
    INSERT INTO [dbo].[program_studies] (
        [id], [name], [slug], [sortname], [level], [created_at], [updated_at], [deleted_at]
    )
    VALUES (
        '00000000-0000-4000-8000-000000000001',
        'Belum Ditentukan',
        'belum-ditentukan',
        'TBD',
        'NA',
        SYSUTCDATETIME(),
        SYSUTCDATETIME(),
        NULL
    );
END;

EXEC(N'UPDATE [dbo].[data_submissions]
SET [program_study_id] = ''00000000-0000-4000-8000-000000000001''
WHERE [program_study_id] IS NULL');

EXEC(N'ALTER TABLE [dbo].[data_submissions] ALTER COLUMN [program_study_id] UNIQUEIDENTIFIER NOT NULL');

IF NOT EXISTS (
    SELECT 1 FROM [sys].[foreign_keys]
    WHERE [name] = N'data_submissions_program_study_id_fkey'
)
BEGIN
    ALTER TABLE [dbo].[data_submissions]
    ADD CONSTRAINT [data_submissions_program_study_id_fkey]
    FOREIGN KEY ([program_study_id]) REFERENCES [dbo].[program_studies] ([id])
    ON DELETE NO ACTION ON UPDATE NO ACTION;
END;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
