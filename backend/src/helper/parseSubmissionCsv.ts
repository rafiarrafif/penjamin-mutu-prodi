import { parseCsvText } from "./csvParser";
import type { TemplateColumn } from "./parseTemplateCsv";

export function parseSubmissionCsv(
  text: string,
  columns: TemplateColumn[],
):
  | { ok: true; rows: Array<Array<string | number | boolean | null>> }
  | { ok: false; issues: string[] } {
  let parsed: string[][];
  try {
    parsed = parseCsvText(text);
  } catch (error) {
    return {
      ok: false,
      issues: [error instanceof Error ? error.message : String(error)],
    };
  }

  const issues: string[] = [];
  const header = (parsed[0] ?? []).map((cell) => cell.trim());
  const expected = columns.map((column) => column.column_name);

  if (
    header.length !== expected.length ||
    header.some((name, index) => name !== expected[index])
  ) {
    const missing = expected.filter((name) => !header.includes(name));
    const unexpected = header.filter((name) => !expected.includes(name));
    const onlyOrderDiffers =
      missing.length === 0 &&
      unexpected.length === 0 &&
      header.length === expected.length;

    issues.push(
      `Submission header mismatch: missing [${missing.join(", ")}]; unexpected [${unexpected.join(", ")}]; ${onlyOrderDiffers ? "only the order differs" : "names or count differ"}.`,
    );
  }

  if (parsed.length < 2) {
    issues.push("Submission contains no data rows");
  }

  const rows: Array<Array<string | number | boolean | null>> = [];
  for (let rowIndex = 1; rowIndex < parsed.length; rowIndex++) {
    if (issues.length >= 20) break;
    const rawRow = parsed[rowIndex] ?? [];
    if (rawRow.length !== columns.length) {
      issues.push(
        `Row ${rowIndex + 1}: expected ${columns.length} cells, found ${rawRow.length}.`,
      );
      continue;
    }

    const typedRow: Array<string | number | boolean | null> = [];
    for (let columnIndex = 0; columnIndex < columns.length; columnIndex++) {
      if (issues.length >= 20) break;
      const column = columns[columnIndex];
      const raw = String(rawRow[columnIndex] ?? "").trim();
      if (raw === "") {
        typedRow.push(null);
        continue;
      }

      if (column.column_type === "number") {
        if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(raw)) {
          issues.push(
            `Row ${rowIndex + 1}, column "${column.column_name}": "${raw}" is not a valid number`,
          );
          continue;
        }
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          issues.push(
            `Row ${rowIndex + 1}, column "${column.column_name}": "${raw}" is not a valid number`,
          );
        } else typedRow.push(value);
      } else if (column.column_type === "boolean") {
        const lower = raw.toLowerCase();
        if (lower === "true") typedRow.push(true);
        else if (lower === "false") typedRow.push(false);
        else
          issues.push(
            `Row ${rowIndex + 1}, column "${column.column_name}": "${raw}" is not a valid boolean`,
          );
      } else {
        typedRow.push(raw);
      }
    }

    if (typedRow.length === columns.length) rows.push(typedRow);
  }

  const uniqueIssues = [...new Set(issues)].slice(0, 20);
  return uniqueIssues.length
    ? { ok: false, issues: uniqueIssues }
    : { ok: true, rows };
}
