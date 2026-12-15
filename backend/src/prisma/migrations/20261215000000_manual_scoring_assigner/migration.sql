IF COL_LENGTH('dbo.scoring_result', 'account_id_assigner') IS NULL
BEGIN
    ALTER TABLE [dbo].[scoring_result]
        ADD [account_id_assigner] uniqueidentifier NULL;
END;

IF COL_LENGTH('dbo.scoring_result', 'description') IS NULL
BEGIN
    ALTER TABLE [dbo].[scoring_result]
        ADD [description] varchar(500) NULL;
END;

ALTER TABLE [dbo].[scoring_result]
    ALTER COLUMN [status] varchar(32) NOT NULL;

IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'scoring_result_account_id_assigner_fkey'
)
BEGIN
    ALTER TABLE [dbo].[scoring_result]
        ADD CONSTRAINT [scoring_result_account_id_assigner_fkey]
        FOREIGN KEY ([account_id_assigner]) REFERENCES [dbo].[accounts] ([id])
        ON DELETE NO ACTION ON UPDATE NO ACTION;
END;
