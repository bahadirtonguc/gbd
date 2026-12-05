import { formatPhone, telHref } from "@/lib/phone";
// Messaging links and options for member contact fields.

export const SEGMENT_OPTIONS = [
  "Dry bulk",
  "Tankers",
  "Chemicals",
  "Gas (LPG / LNG)",
  "Containers",
  "Short sea / coasters",
  "General cargo / multipurpose",
  "Project & heavy lift",
  "Ro-Ro / car carriers",
  "Offshore",
  "Sale & purchase",
  "Newbuilding",
  "Demolition / recycling",
];

export const LANGUAGE_OPTIONS = ["Turkish", "English", "Greek", "Russian", "Ukrainian", "Arabic", "Persian", "German", "French", "Italian", "Spanish", "Chinese"];

export const CONTACT_LABELS: Record<string, string> = {
  email: "E-posta",
  phone: "Ofis telefonu",
  mobile: "Cep telefonu",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  wechat: "WeChat",
  signal: "Signal",
  teams: "Microsoft Teams",
  skype: "Skype",
};

const digits = (v: string) => v.replace(/\D/g, "");

export type ContactFields = {
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  whatsapp?: string | null;
  telegram?: string | null;
  wechat?: string | null;
  signal?: string | null;
  teams?: string | null;
  skype?: string | null;
};

const PHONE_KEYS = new Set(["mobile", "phone", "whatsapp", "signal"]);

// [label, shown value, link or null] for every filled-in contact field.
export function contactLinks(c: ContactFields): { key: string; label: string; value: string; href: string | null }[] {
  const out: { key: string; label: string; value: string; href: string | null }[] = [];
  const add = (key: keyof ContactFields, href: (v: string) => string | null) => {
    const v = c[key]?.trim();
    if (v) out.push({ key, label: CONTACT_LABELS[key], value: PHONE_KEYS.has(key) ? formatPhone(v) : v, href: href(v) });
  };
  add("email", (v) => `mailto:${v}`);
  add("mobile", telHref);
  add("phone", telHref);
  add("whatsapp", (v) => (digits(v).length >= 7 ? `https://wa.me/${digits(v)}` : null));
  add("telegram", (v) => (/^\+?\d[\d\s]{6,}$/.test(v) ? `https://t.me/+${digits(v)}` : `https://t.me/${v.replace(/^@/, "")}`));
  add("signal", (v) => (digits(v).length >= 7 ? `https://signal.me/#p/+${digits(v)}` : null));
  add("teams", (v) => (v.includes("@") ? `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(v)}` : null));
  add("skype", (v) => `skype:${encodeURIComponent(v)}?chat`);
  add("wechat", () => null);
  return out;
}

// A vCard 3.0 file, so a member can be saved to the phone's address book.
export function vcard(m: {
  first_name: string;
  last_name: string;
  company_name?: string | null;
  title?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  website_url?: string | null;
  linkedin_url?: string | null;
  office_address?: string | null;
  city?: string | null;
}) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(m.last_name)};${esc(m.first_name)};;;`,
    `FN:${esc(`${m.first_name} ${m.last_name}`)}`,
  ];
  if (m.company_name) lines.push(`ORG:${esc(m.company_name)}`);
  if (m.title) lines.push(`TITLE:${esc(m.title)}`);
  if (m.email) lines.push(`EMAIL;TYPE=WORK:${m.email}`);
  if (m.mobile) lines.push(`TEL;TYPE=CELL:${m.mobile}`);
  if (m.phone) lines.push(`TEL;TYPE=WORK:${m.phone}`);
  if (m.website_url) lines.push(`URL:${m.website_url}`);
  if (m.linkedin_url) lines.push(`URL:${m.linkedin_url}`);
  if (m.office_address || m.city) lines.push(`ADR;TYPE=WORK:;;${esc(m.office_address ?? "")};${esc(m.city ?? "")};;;`);
  lines.push("NOTE:GBD uyesi", "END:VCARD");
  return lines.join("\r\n");
}

export function downloadVcard(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/vcard;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name.replace(/[^\w-]+/g, "-")}.vcf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
