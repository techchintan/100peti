type Cell = string | number;

function toCell(value: Cell) {
  if (typeof value === "number") return String(value);
  // Excel runs cells that start with these characters as formulas.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function downloadCsv(filename: string, rows: Cell[][]) {
  const csv = rows.map((row) => row.map(toCell).join(",")).join("\r\n");
  // The byte-order mark makes Excel read ₹ and Gujarati text correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
