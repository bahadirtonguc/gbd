// Company directory: shared types and options.

export const LOGO_BUCKET = "company-logos";

export const COMPANY_TYPES = [
  "Shipbroker",
  "Shipowner",
  "Ship manager",
  "Charterer / operator",
  "Port agency",
  "Freight forwarder",
  "Ship chandler",
  "Bunker supplier",
  "Insurance / P&I",
  "Law firm",
  "Surveyor / inspection",
  "Shipyard",
  "Port / terminal",
  "Bank / finance",
  "Other",
];

const TYPE_TR: Record<string, string> = {
  Shipbroker: "Gemi brokeri",
  Shipowner: "Armatör",
  "Ship manager": "Gemi işletmecisi",
  "Charterer / operator": "Kiracı / operatör",
  "Port agency": "Gemi acentesi",
  "Freight forwarder": "Forwarder",
  "Ship chandler": "Gemi kumanyacısı",
  "Bunker supplier": "Bunker tedarikçisi",
  "Insurance / P&I": "Sigorta / P&I",
  "Law firm": "Hukuk bürosu",
  "Surveyor / inspection": "Sörvey / ekspertiz",
  Shipyard: "Tersane",
  "Port / terminal": "Liman / terminal",
  "Bank / finance": "Banka / finans",
  Other: "Diğer",
};

// Types are stored in English; shown in Turkish.
export const typeLabel = (t: string) => TYPE_TR[t] ?? t;

export type CompanyRow = {
  id: string;
  name: string;
  city: string | null;
  types: string[];
  logo_path: string | null;
  website: string | null;
  members: number;
  areas: string[];
};

export type Company = {
  id: string;
  name: string;
  legal_name: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  linkedin_url: string | null;
  logo_path: string | null;
  types: string[];
  status: "pending" | "approved";
};

export type CompanyPerson = {
  member_id: string;
  first_name: string;
  last_name: string;
  photo_path: string | null;
  title: string | null;
  headline: string | null;
  current: boolean;
};

export type CompanyProfile = {
  company: Company;
  areas: number[];
  area_names: string[];
  can_edit: boolean;
  managers: string[];
  people: CompanyPerson[];
};

export type MyAffiliation = {
  id: string;
  company_id: string;
  title: string | null;
  start_date: string | null;
  end_date: string | null;
  is_primary: boolean;
  status: "pending" | "approved" | "rejected";
  review_note: string | null;
  company: { id: string; name: string; city: string | null; status: string } | null;
};

export function CompanyLogo({ url, name, size = 48 }: { url?: string | null; name: string; size?: number }) {
  const style = { width: size, height: size };
  if (url)
    // eslint-disable-next-line @next/next/no-img-element -- signed URL to private storage
    return <img src={url} alt={name} style={style} className="shrink-0 rounded-lg border border-gbd-line bg-white object-contain p-1" />;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div style={{ ...style, fontSize: size * 0.34 }} className="flex shrink-0 items-center justify-center rounded-lg bg-gbd-mist font-bold text-gbd-navy">
      {initials}
    </div>
  );
}
