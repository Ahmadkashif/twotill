/** Splits pasted or opened tables into cells. Quotes may hold separators and line ends. */
export function table(text: string, given?: string): string[][] {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? "", sep = given ?? (first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",");
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  const end = () => { row.push(cell.trim()); cell = ""; };
  for (let k = 0; k < text.length; k++) {
    const c = text[k]!;
    if (quoted) { if (c === '"' && text[k + 1] === '"') { cell += '"'; k++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ""; }
    else if (c === sep) end();
    else if (c === "\n") { end(); if (row.some(Boolean)) rows.push(row); row = []; }
    else if (c !== "\r") cell += c;
  }
  end(); if (row.some(Boolean)) rows.push(row);
  return rows;
}
export const cellsOf = (line: string, sep: string): string[] => table(line, sep)[0] ?? [];
