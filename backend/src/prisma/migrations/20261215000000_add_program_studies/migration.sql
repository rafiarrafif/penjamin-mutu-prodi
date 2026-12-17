BEGIN TRY

BEGIN TRAN;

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

ALTER TABLE [dbo].[data_submissions] ADD [program_study_id] UNIQUEIDENTIFIER NULL;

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

UPDATE [dbo].[data_submissions]
SET [program_study_id] = '00000000-0000-4000-8000-000000000001'
WHERE [program_study_id] IS NULL;

ALTER TABLE [dbo].[data_submissions] ALTER COLUMN [program_study_id] UNIQUEIDENTIFIER NOT NULL;

ALTER TABLE [dbo].[data_submissions]
ADD CONSTRAINT [data_submissions_program_study_id_fkey]
FOREIGN KEY ([program_study_id]) REFERENCES [dbo].[program_studies] ([id])
ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
