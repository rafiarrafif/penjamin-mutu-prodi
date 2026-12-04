CREATE UNIQUE NONCLUSTERED INDEX UX_department_histories_active
ON dbo.department_histories (account_id, department_id)
WHERE end_date IS NULL;
