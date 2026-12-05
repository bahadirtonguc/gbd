// Bunker ports and fuel grades for the admin-entered bunker price table.

export const BUNKER_GRADES = ["VLSFO", "HSFO", "MGO"] as const;
export type BunkerGrade = (typeof BUNKER_GRADES)[number];

export const GRADE_INFO: Record<BunkerGrade, string> = {
  VLSFO: "Very low sulphur fuel oil, max 0.50% S (IMO 2020 compliant)",
  HSFO: "High sulphur fuel oil (IFO 380), for ships with scrubbers",
  MGO: "Marine gasoil, max 0.10% S (ECA zones, in port in the EU)",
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
