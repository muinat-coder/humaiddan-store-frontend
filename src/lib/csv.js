/**
 * Neutralizes spreadsheet formula injection (CWE-1236) before CSV quoting.
 * Cells starting with =, +, -, @, tab, or CR are prefixed with a single quote
 * so Excel, LibreOffice, and Google Sheets treat them strictly as text.
 */
export function neutralizeCsvFormula(value) {
  const s = String(value ?? "");
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export function csvCell(value) {
  const safe = neutralizeCsvFormula(value);
  return `"${safe.replace(/"/g, '""')}"`;
}

export function csvRow(cells = []) {
  return cells.map(csvCell).join(",");
}
