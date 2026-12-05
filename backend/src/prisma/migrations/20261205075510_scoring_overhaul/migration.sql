BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[scoring_methods] ALTER COLUMN [formula] NVARCHAR(2000) NOT NULL;

-- AlterTable
ALTER TABLE [dbo].[scoring_result] ALTER COLUMN [result] VARCHAR(255) NULL;
ALTER TABLE [dbo].[scoring_result] ADD [status] VARCHAR(8) NOT NULL CONSTRAINT [scoring_result_status_df] DEFAULT 'loading';

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
