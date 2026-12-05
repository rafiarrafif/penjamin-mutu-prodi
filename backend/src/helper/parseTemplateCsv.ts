import * as math from "mathjs";
import { parseCsvText } from "./csvParser";

export const TEMPLATE_COLUMN_TYPES = ["boolean", "string", "number"] as const;
export type TemplateColumnType = (typeof TEMPLATE_COLUMN_TYPES)[number];
export type TemplateColumn = {
  column_no: number;
  column_name: string;
  column_type: TemplateColumnType;
};
export const MAX_TEMPLATE_COLUMNS = 100;

const RESERVED_NAMES = new Set([
  "mod",
  "to",
  "in",
  "and",
  "xor",
  "or",
  "not",
  "end",
  "true",
  "false",
  "null",
  "undefined",
  "Infinity",
  "NaN",
  "i",
]);

export function parseTemplateCsv(
  text: string,
): { ok: true; columns: TemplateColumn[] } | { ok: false; issues: string[] } {
  let rows: string[][];
  try {
    rows = parseCsvText(text);
  } catch (error) {
    return {
      ok: false,
      issues: [error instanceof Error ? error.message : String(error)],
    };
  }

  const issues: string[] = [];
  if (rows.length !== 2) {
    issues.push(`CSV must contain exactly 2 rows: found ${rows.length}.`);
  }

  const namesRow = rows[0] ?? [];
  const typesRow = rows[1] ?? [];
  if (namesRow.length !== typesRow.length) {
    issues.push(
      `Column name and type rows must have the same number of cells (found ${namesRow.length} and ${typesRow.length}).`,
    );
  }

  const count = Math.max(namesRow.length, typesRow.length);
  if (count < 1) issues.push("CSV must contain at least 1 column.");
  if (count > MAX_TEMPLATE_COLUMNS)
    issues.push(`CSV must contain at most ${MAX_TEMPLATE_COLUMNS} columns.`);

  const seen = new Map<string, number>();
  const columns: TemplateColumn[] = [];
  for (
    let index = 0;
    index < namesRow.length && index < typesRow.length;
    index++
  ) {
    const position = index + 1;
    const rawName = namesRow[index] ?? "";
    const name = rawName.trim();
    const rawType = typesRow[index] ?? "";
    const type = rawType.trim().toLowerCase();

    if (!name) issues.push(`Column ${position}: name must not be empty.`);
    else {
      if (/\s/.test(name))
        issues.push(
          `Column ${position} ("${name}"): name must not contain spaces.`,
        );
      if (name.length > 155)
        issues.push(
          `Column ${position} ("${name}"): name must be at most 155 characters.`,
        );
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name))
        issues.push(
          `Column ${position} ("${name}"): name is not a valid mathjs symbol.`,
        );
      if (name in math || RESERVED_NAMES.has(name))
        issues.push(
          `Column ${position} ("${name}"): name is a reserved or built-in word.`,
        );

      const prior = seen.get(name);
      if (prior !== undefined)
        issues.push(
          `Column ${position} ("${name}"): name duplicates Column ${prior}.`,
        );
      else seen.set(name, position);
    }

    if (!(TEMPLATE_COLUMN_TYPES as readonly string[]).includes(type)) {
      issues.push(
        `Column ${position}: type "${rawType.trim()}" must be one of ${TEMPLATE_COLUMN_TYPES.join(", ")}.`,
      );
    } else {
      columns.push({
        column_no: index,
        column_name: name,
        column_type: type as TemplateColumnType,
      });
    }
  }

  return issues.length ? { ok: false, issues } : { ok: true, columns };
}
