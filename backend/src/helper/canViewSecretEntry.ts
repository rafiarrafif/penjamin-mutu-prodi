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
  if (
    normalized === "admin" ||
    normalized === "director" ||
    normalized === "verifier" ||
    normalized === "verificator"
  )
    return true;
  if (normalized !== "lecturer") return false;

  return pic_requirement_ids.includes(data_requirement_id);
}
