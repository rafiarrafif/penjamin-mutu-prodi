BEGIN TRY

BEGIN TRAN;

ALTER TABLE [dbo].[department_pics] DROP CONSTRAINT [department_pics_pkey];

ALTER TABLE [dbo].[department_pics] ADD
    [id] UNIQUEIDENTIFIER NULL,
    [start_date] DATE NULL,
    [end_date] DATE NULL;

EXEC sp_executesql N'UPDATE [dbo].[department_pics]
SET
    [id] = NEWID(),
    [start_date] = CAST([created_at] AS DATE),
    [end_date] = CAST([deleted_at] AS DATE);';

ALTER TABLE [dbo].[department_pics] ALTER COLUMN [id] UNIQUEIDENTIFIER NOT NULL;
ALTER TABLE [dbo].[department_pics] ALTER COLUMN [start_date] DATE NOT NULL;
ALTER TABLE [dbo].[department_pics] DROP COLUMN [deleted_at];

ALTER TABLE [dbo].[department_pics]
ADD CONSTRAINT [department_pics_pkey] PRIMARY KEY CLUSTERED ([id] ASC);

EXEC sp_executesql N'CREATE UNIQUE NONCLUSTERED INDEX [UX_department_pics_active]
ON [dbo].[department_pics] ([department_id], [data_requirement_id])
WHERE [end_date] IS NULL;';

COMMIT TRAN;

END TRY
BEGIN CATCH
IF @@TRANCOUNT > 0 BEGIN ROLLBACK TRAN; END;
THROW
END CATCH;
