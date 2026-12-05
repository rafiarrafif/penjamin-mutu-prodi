import * as math from "mathjs";
import { extractVariables } from "./extractorVariableFormula";
import {
  DISABLED_SCORING_FUNCTIONS,
  SCORING_FORMULA_MAX_LENGTH,
} from "./scoringMath";

const EXTRA_BLOCKED_FUNCTIONS = new Set([
  "compile",
  "parser",
  "simplifyCore",
  "simplifyConstant",
  "rationalize",
  "config",
  "typed",
  "create",
  "factory",
  "help",
  "chain",
  "random",
  "randomInt",
  "pickRandom",
]);

export function validateScoringFormula(
  formula: string,
  columnNames: string[],
): { ok: true; variables: string[] } | { ok: false; issues: string[] } {
  const issues: string[] = [];
  const trimmed = formula.trim();
  if (!trimmed) issues.push("Formula must not be empty.");
  if (formula.length > SCORING_FORMULA_MAX_LENGTH)
    issues.push(
      `Formula must not exceed ${SCORING_FORMULA_MAX_LENGTH} characters.`,
    );
  if (issues.length) return { ok: false, issues };

  let initialVariables: string[];
  try {
    initialVariables = extractVariables(trimmed);
  } catch (error) {
    return {
      ok: false,
      issues: [
        `Formula syntax is invalid: ${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }

  const root = math.parse(trimmed);
  root.traverse((node: any) => {
    if (
      [
        "AssignmentNode",
        "FunctionAssignmentNode",
        "BlockNode",
        "ObjectNode",
      ].includes(node.type)
    )
      issues.push(`Formula must not contain ${node.type}.`);

    if (node.type === "FunctionNode") {
      if (node.fn?.type !== "SymbolNode") {
        issues.push("Function name must be a symbol.");
        return;
      }
      const name = String(node.fn.name);
      if (
        typeof (math as unknown as Record<string, unknown>)[name] !== "function"
      )
        issues.push(`Unknown function "${name}"`);
      if ((DISABLED_SCORING_FUNCTIONS as readonly string[]).includes(name))
        issues.push(`Function "${name}" is disabled.`);
      if (EXTRA_BLOCKED_FUNCTIONS.has(name))
        issues.push(`Function "${name}" is disabled.`);
    }
  });

  let variables: string[];
  try {
    variables = extractVariables(trimmed);
  } catch (error) {
    return {
      ok: false,
      issues: [
        `Formula syntax is invalid: ${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }
  if (variables.length === 0)
    issues.push("Formula must reference at least one variable.");

  const allowed = new Set(columnNames);
  const missing = [...new Set(variables.filter((name) => !allowed.has(name)))];
  if (missing.length)
    issues.push(
      `Unknown column(s) in formula: ${missing.join(", ")}. Define them in the requirement template first.`,
    );

  if (issues.length) return { ok: false, issues: [...new Set(issues)] };
  return { ok: true, variables: initialVariables };
}
