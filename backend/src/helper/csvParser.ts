import Papa from "papaparse";

export function parseCsvText(text: string): string[][] {
  const stripped = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const parsed = Papa.parse<string[]>(stripped, {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });

  for (const error of parsed.errors) {
    if (error.type === "Quotes") {
      throw new Error(
        `Malformed CSV: ${error.message} (row ${(error.row ?? 0) + 1})`,
      );
    }
  }

  return parsed.data
    .filter((row) => row.some((cell) => cell.trim().length > 0))
    .map((row) => row.map((cell) => String(cell ?? "")));
}
