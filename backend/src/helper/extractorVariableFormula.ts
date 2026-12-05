import * as math from "mathjs";

export function extractVariables(formula: string): string[] {
  const root = math.parse(formula);
  const variables: string[] = [];
  const seen = new Set<string>();

  root.traverse((node: any, _path: any, parent: any) => {
    if (node?.type !== "SymbolNode") return;

    const name = String(node.name);
    if (parent?.type === "FunctionNode" && parent.fn === node) return;
    if (name in math) return;
    if (seen.has(name)) return;

    seen.add(name);
    variables.push(name);
  });

  return variables;
}
