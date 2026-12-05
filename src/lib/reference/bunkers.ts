// Bunker ports and fuel grades for the admin-entered bunker price table.

export const BUNKER_GRADES = ["VLSFO", "HSFO", "MGO"] as const;
export type BunkerGrade = (typeof BUNKER_GRADES)[number];

export const GRADE_INFO: Record<BunkerGrade, string> = {
  VLSFO: "Çok düşük kükürtlü fuel oil, en fazla %0,50 S (IMO 2020 uyumlu)",
  HSFO: "Yüksek kükürtlü fuel oil (IFO 380), scrubber’lı gemiler için",
  MGO: "Marin motorin, en fazla %0,10 S (ECA bölgeleri, AB limanlarında)",
};

// Turkish ports first, then the main hubs Turkish owners compare against.
export const BUNKER_PORTS: { port: string; group: "Turkey" | "Mediterranean" | "Hubs" }[] = [
  { port: "Istanbul", group: "Turkey" },
  { port: "Izmit", group: "Turkey" },
  { port: "Aliaga", group: "Turkey" },
  { port: "Mersin", group: "Turkey" },
  { port: "Iskenderun", group: "Turkey" },
  { port: "Piraeus", group: "Mediterranean" },
  { port: "Malta", group: "Mediterranean" },
  { port: "Gibraltar", group: "Mediterranean" },
  { port: "Port Said", group: "Mediterranean" },
  { port: "Rotterdam", group: "Hubs" },
  { port: "Fujairah", group: "Hubs" },
  { port: "Singapore", group: "Hubs" },
];

// Automatic world average series (see src/lib/feeds/bunkers.ts).
export const BUNKER_FEED_PORT = "Dünya ort. (20 liman)";
export const BUNKER_FEED_SOURCE = {
  label: "USDA AgTransport, from Ship & Bunker",
  url: "https://agtransport.usda.gov/Fuel/Daily-Bunker-Fuel-Prices/4v3x-mj86",
};
export type FeedRow = { as_of: string; grade: BunkerGrade; price: number };
