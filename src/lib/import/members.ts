import { normalizePhone, phoneIsValid } from "@/lib/phone";
// Turns the rows of the legacy member list (Excel) into the JSON the
// admin_import_members database function expects. Pure functions, no I/O.

export type ImportField =
  | "uye_no"
  | "ad"
  | "soyad"
  | "sirket"
  | "unvan"
  | "sehir"
  | "telefon"
  | "eposta";

export type ImportRow = Record<ImportField, string>;

export const REQUIRED_FIELDS: ImportField[] = ["uye_no", "ad", "soyad"];

// Header text (normalised) -> field. Accepts the association's own headings
// with or without Turkish letters, plus common English variants.
const HEADER_ALIASES: Record<string, ImportField> = {
  uyeno: "uye_no",
  uyenumarasi: "uye_no",
  memberno: "uye_no",
  membershipnumber: "uye_no",
  ad: "ad",
  adi: "ad",
  isim: "ad",
  firstname: "ad",
  soyad: "soyad",
  soyadi: "soyad",
  lastname: "soyad",
  surname: "soyad",
  sirket: "sirket",
  firma: "sirket",
  company: "sirket",
  unvan: "unvan",
  gorev: "unvan",
  title: "unvan",
  sehir: "sehir",
  il: "sehir",
  city: "sehir",
  telefon: "telefon",
  tel: "telefon",
  gsm: "telefon",
  phone: "telefon",
  eposta: "eposta",
  email: "eposta",
  mail: "eposta",
};

// Same letter folding as public.normalize_search in the database.
const FOLD: Record<string, string> = {
  "İ": "i", I: "i", "ı": "i",
  "Ş": "s", "ş": "s",
  "Ğ": "g", "ğ": "g",
  "Ü": "u", "ü": "u",
  "Ö": "o", "ö": "o",
  "Ç": "c", "ç": "c",
};

export function normalizeHeader(text: string): string {
  return text
    .replace(/[İIıŞşĞğÜüÖöÇç]/g, (ch) => FOLD[ch])
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
}

export type MappedSheet = {
  rows: ImportRow[];
  columns: Partial<Record<ImportField, string>>; // field -> original header
  missing: ImportField[];
  ignoredHeaders: string[];
  phoneWarnings: number; // phones that could not be read
};

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

// `data` is the sheet as rows of cells, first row = headers.
export function mapSheet(data: unknown[][]): MappedSheet {
  const headerRowIndex = data.findIndex((row) => row.some((cell) => cellToString(cell) !== ""));
  const headers = headerRowIndex >= 0 ? data[headerRowIndex].map(cellToString) : [];

  const columns: Partial<Record<ImportField, string>> = {};
  const indexOf: Partial<Record<ImportField, number>> = {};
  const ignoredHeaders: string[] = [];

  headers.forEach((header, i) => {
    if (!header) return;
    const field = HEADER_ALIASES[normalizeHeader(header)];
    if (field && indexOf[field] === undefined) {
      indexOf[field] = i;
      columns[field] = header;
    } else {
      ignoredHeaders.push(header);
    }
  });

  const missing = REQUIRED_FIELDS.filter((f) => indexOf[f] === undefined);
  const fields = Object.keys(HEADER_ALIASES)
    .map((k) => HEADER_ALIASES[k])
    .filter((f, i, all) => all.indexOf(f) === i);

  const rows: ImportRow[] = [];
  let phoneWarnings = 0;
  for (const raw of data.slice(headerRowIndex + 1)) {
    if (!raw.some((cell) => cellToString(cell) !== "")) continue; // skip blank lines
    const row = {} as ImportRow;
    for (const f of fields) {
      const idx = indexOf[f];
      row[f] = idx === undefined ? "" : cellToString(raw[idx]);
    }
    // Store phones as +90..., which also repairs the leading zero that Excel
    // drops from 05xx numbers. Numbers that cannot be read are kept as written.
    if (row.telefon) {
      if (phoneIsValid(row.telefon)) row.telefon = normalizePhone(row.telefon) ?? row.telefon;
      else phoneWarnings++;
    }
    rows.push(row);
  }

  return { rows, columns, missing, ignoredHeaders, phoneWarnings };
}
