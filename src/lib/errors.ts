// Messages from the database and Supabase are in English; show them in Turkish.
const EXACT: Record<string, string> = {
  "A company with this name is already in the directory. Search for it and choose it from the list.":
    "Bu isimde bir şirket rehberde zaten var. Arayıp listeden seçin.",
  "A member with this e-mail already exists": "Bu e-posta adresiyle kayıtlı bir üye zaten var.",
  "Admins only": "Bu işlem yalnızca yöneticiler içindir.",
  "Choose two different companies": "İki farklı şirket seçin.",
  "Enter a valid amount": "Geçerli bir tutar girin.",
  "Enter the company name": "Şirket adını girin.",
  "First and last name are required": "Ad ve soyad zorunludur.",
  "Link not found": "Bağlantı bulunamadı.",
  "No member record for this account": "Bu hesaba bağlı üye kaydı yok.",
  "Only active members can open the CV bank": "CV bankasını yalnızca aktif üyeler açabilir.",
  "Only active members can search the directory": "Rehberde yalnızca aktif üyeler arama yapabilir.",
  "Only active members can see the company directory": "Şirket rehberini yalnızca aktif üyeler görebilir.",
  "Only admins can import members": "Üye aktarımını yalnızca yöneticiler yapabilir.",
  "Only an approved, current company can be your main company": "Yalnızca onaylı ve şu an çalıştığınız bir şirket ana şirketiniz olabilir.",
  "Only company managers and GBD admins can edit this company": "Bu şirketi yalnızca sayfa yöneticileri ve GBD yöneticileri düzenleyebilir.",
  "Request not found": "Talep bulunamadı.",
  "The LinkedIn address must start with https://": "LinkedIn adresi https:// ile başlamalı.",
  "The company e-mail address is not valid": "Şirket e-posta adresi geçerli değil.",
  "The company name is required": "Şirket adı zorunludur.",
  "The e-mail address is not valid": "E-posta adresi geçerli değil.",
  "The end date is before the start date": "Bitiş tarihi başlangıç tarihinden önce.",
  "Too many rows in one import (max 5000)": "Tek aktarımda çok fazla satır var (en fazla 5000).",
  "Unknown company": "Şirket bulunamadı.",
  "You are already linked to this company, or a request is waiting": "Bu şirkete zaten bağlısınız ya da onay bekleyen bir talebiniz var.",
  "User already registered": "Bu e-posta adresiyle zaten bir hesap var.",
  "Failed to fetch": "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
};

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Membership number (.+) is already in use$/, (m) => `${m[1]} üye numarası zaten kullanılıyor.`],
  [/^Unknown status (.+)$/, (m) => `Bilinmeyen durum: ${m[1]}`],
  [/duplicate key value/i, () => "Bu kayıt zaten var."],
  [/row-level security|permission denied/i, () => "Bu işlem için yetkiniz yok."],
  [/rate limit/i, () => "Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin."],
];

export function trError(msg: string): string {
  const m = msg.trim();
  if (EXACT[m]) return EXACT[m];
  for (const [re, f] of PATTERNS) {
    const hit = m.match(re);
    if (hit) return f(hit);
  }
  return m;
}
