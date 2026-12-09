/*
  Warnings:

  - A unique constraint covering the columns `[nip]` on the table `accounts` will be added. If there are existing duplicate values, this will fail.

*/
BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[accounts] ADD [nip] CHAR(18) NULL;

-- SQL Server permits multiple NULL values only with a filtered unique index.
CREATE UNIQUE INDEX [accounts_nip_key]
ON [dbo].[accounts] ([nip])
WHERE [nip] IS NOT NULL;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
