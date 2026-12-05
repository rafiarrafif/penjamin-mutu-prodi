export function canViewSecretEntry({
  role,
  is_secret,
  data_requirement_id,
  pic_requirement_ids,
}: {
  role: string;
  is_secret: boolean;
  data_requirement_id: string;
  pic_requirement_ids: readonly string[];
}): boolean {
  if (!is_secret) return true;
  const normalized = role.toLowerCase();
  if (["admin", "director", "verificator", "verifier"].includes(normalized))
    return true;
  return (
    normalized === "lecturer" &&
    pic_requirement_ids.includes(data_requirement_id)
  );
}
