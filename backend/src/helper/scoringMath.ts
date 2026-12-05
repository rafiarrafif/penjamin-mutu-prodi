import { create, all } from "mathjs";

export const SCORING_FORMULA_MAX_LENGTH = 2000;
export const DISABLED_SCORING_FUNCTIONS = [
  "import",
  "createUnit",
  "reviver",
  "evaluate",
  "parse",
  "simplify",
  "derivative",
  "resolve",
] as const;

const math = create(all, { number: "number", predictable: false });
const safeCompile = math.compile;

math.import(
  Object.fromEntries(
    DISABLED_SCORING_FUNCTIONS.map((name) => [
      name,
      () => {
        throw new Error(`Function ${name} is disabled`);
      },
    ]),
  ),
  { override: true },
);

export function evaluateScoringFormula(
  formula: string,
  scope: Map<string, unknown>,
): number {
  if (formula.length > SCORING_FORMULA_MAX_LENGTH)
    throw new Error(
      `Formula must not exceed ${SCORING_FORMULA_MAX_LENGTH} characters`,
    );

  const result: unknown = safeCompile(formula).evaluate(scope);
  if (typeof result === "number") {
    if (Number.isFinite(result)) return result;
  } else if (math.isNumeric(result)) {
    const converted = math.number(result);
    if (typeof converted === "number" && Number.isFinite(converted))
      return converted;
  }

  throw new Error(
    `Formula did not produce a finite number (got ${math.typeOf(result)})`,
  );
}
