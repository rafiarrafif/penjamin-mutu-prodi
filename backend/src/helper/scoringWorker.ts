import { parseSubmissionCsv } from "./parseSubmissionCsv";
import { evaluateScoringFormula } from "./scoringMath";
import type { TemplateColumn } from "./parseTemplateCsv";

export type ScoringWorkerInput = {
  formula: string;
  columns: TemplateColumn[];
  csvText: string;
};

export type ScoringWorkerOutput =
  | { ok: true; result: number }
  | { ok: false; message: string };

self.onmessage = (event: MessageEvent<ScoringWorkerInput>) => {
  try {
    const input = event.data;
    const parsed = parseSubmissionCsv(input.csvText, input.columns);
    if (!parsed.ok) {
      self.postMessage({
        ok: false,
        message: parsed.issues.join("; ").slice(0, 300),
      } satisfies ScoringWorkerOutput);
      return;
    }

    const scope = new Map<string, unknown>();
    for (const column of input.columns) {
      const values = parsed.rows
        .map((row) => row[column.column_no])
        .filter((value) => value !== null);
      scope.set(column.column_name, values);
    }

    const result = evaluateScoringFormula(input.formula, scope);
    self.postMessage({ ok: true, result } satisfies ScoringWorkerOutput);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    self.postMessage({
      ok: false,
      message: message.slice(0, 300),
    } satisfies ScoringWorkerOutput);
  }
};
