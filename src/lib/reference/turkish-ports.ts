// Main Turkish ports and terminals, for the interactive port map.
// Positions are approximate (the port area, not a berth). Terminal and
// operator names change: check with the port or the agent before relying on them.

export type Region = "Marmara" | "Aegean" | "Mediterranean" | "Black Sea";

export type CargoType = "Container" | "Dry bulk" | "Liquid bulk" | "Ro-Ro" | "General cargo" | "Cruise" | "LNG" | "Steel" | "Ship recycling";

export type TurkishPort = {
  id: string;
  name: string;
  locode?: string; // UN/LOCODE in the distance tool's port list
  region: Region;
  lat: number;
  lon: number;
  types: CargoType[];
  terminals?: string;
  notes: string;
};

export const REGION_COLORS: Record<Region, string> = {
  Marmara: "#262e67",
  Aegean: "#4c86ab",
  Mediterranean: "#e8b808",
  "Black Sea": "#0f766e",
};

export const CARGO_TYPES: CargoType[] = ["Container", "Dry bulk", "Liquid bulk", "Ro-Ro", "General cargo", "Steel", "LNG", "Cruise", "Ship recycling"];

export const TURKISH_PORTS: TurkishPort[] = [
  // Marmara
  {
    id: "ambarli",
    name: "Ambarli (Istanbul)",
    locode: "TRAMB",
    region: "Marmara",
    lat: 40.965,
    lon: 28.69,
    types: ["Container", "General cargo", "Liquid bulk", "Ro-Ro"],
    terminals: "Marport, Kumport, Mardas",
    notes: "Turkey's busiest container cluster, on the European side of Istanbul. Ships arriving from the Aegean do not need to transit the Istanbul Strait.",
  },
  {
    id: "haydarpasa",
    name: "Haydarpasa (Istanbul)",
    locode: "TRHAY",
    region: "Marmara",
    lat: 41.0,
    lon: 29.017,
    types: ["Container", "General cargo", "Ro-Ro"],
    terminals: "TCDD",
    notes: "State port on the Asian side at the southern entrance of the Istanbul Strait.",
  },
  {
    id: "galataport",
    name: "Galataport (Istanbul)",
    region: "Marmara",
    lat: 41.027,
    lon: 28.983,
    types: ["Cruise"],
    notes: "Istanbul's cruise terminal at Karakoy, inside the Istanbul Strait.",
  },
  {
    id: "istanbul-strait",
    name: "Istanbul Strait (Bosphorus)",
    locode: "TRIST",
    region: "Marmara",
    lat: 41.12,
    lon: 29.07,
    types: [],
    notes:
      "About 17 nm long, under Turkish Straits VTS. Large ships and laden tankers follow the Turkish Straits rules (one-way traffic for large vessels, daylight transits, pilotage strongly recommended). Expect waiting time at the anchorages in bad weather or fog.",
  },
  {
    id: "tekirdag",
    name: "Tekirdag",
    locode: "TRTEK",
    region: "Marmara",
    lat: 40.96,
    lon: 27.5,
    types: ["Container", "General cargo", "Dry bulk"],
    terminals: "Asyaport, Martas, Akport",
    notes: "Asyaport (Barbaros) is a deep-sea container terminal able to take very large container ships.",
  },
  {
    id: "marmara-ereglisi",
    name: "Marmara Ereglisi",
    locode: "TRMAR",
    region: "Marmara",
    lat: 40.965,
    lon: 27.955,
    types: ["LNG", "Liquid bulk"],
    terminals: "BOTAS LNG import terminal",
    notes: "LNG import terminal on the northern Marmara coast.",
  },
  {
    id: "gebze",
    name: "Gebze / Dilovasi (Kocaeli)",
    locode: "TRGEB",
    region: "Marmara",
    lat: 40.775,
    lon: 29.5,
    types: ["Container", "Ro-Ro", "Liquid bulk", "General cargo"],
    terminals: "Yilport Gebze, Diliskelesi terminals",
    notes: "Entrance of Izmit Bay; container, Ro-Ro and chemical terminals.",
  },
  {
    id: "izmit-bay",
    name: "Izmit Bay (Yarimca, Korfez, Derince)",
    locode: "TRIZT",
    region: "Marmara",
    lat: 40.755,
    lon: 29.78,
    types: ["Container", "Liquid bulk", "Ro-Ro", "Dry bulk", "General cargo"],
    terminals: "DP World Yarimca, Evyap, Belde, Tupras Izmit refinery, Derince",
    notes: "Industrial heart of Turkey: refinery, petrochemicals, cars and containers. Many private terminals along the bay.",
  },
  {
    id: "gemlik",
    name: "Gemlik",
    locode: "TRGEM",
    region: "Marmara",
    lat: 40.425,
    lon: 29.1,
    types: ["Container", "Ro-Ro", "Dry bulk", "General cargo"],
    terminals: "Gemport, Borusan, Roda",
    notes: "Serves Bursa's automotive and industrial area.",
  },
  {
    id: "bandirma",
    name: "Bandirma",
    locode: "TRBDM",
    region: "Marmara",
    lat: 40.355,
    lon: 27.975,
    types: ["Dry bulk", "General cargo", "Ro-Ro"],
    notes: "Grain, fertiliser, boron and minerals from western Anatolia.",
  },
  {
    id: "canakkale-strait",
    name: "Canakkale Strait (Dardanelles)",
    region: "Marmara",
    lat: 40.15,
    lon: 26.4,
    types: [],
    notes: "About 38 nm long, under Turkish Straits VTS, same rules as the Istanbul Strait. Kepez port at Canakkale handles general cargo.",
  },

  // Aegean
  {
    id: "aliaga",
    name: "Aliaga / Nemrut Bay",
    locode: "TRALI",
    region: "Aegean",
    lat: 38.8,
    lon: 26.95,
    types: ["Container", "Liquid bulk", "Dry bulk", "Steel", "Ship recycling", "LNG"],
    terminals: "Nemport, SOCAR Terminal, TCE Ege, Tupras Izmir refinery, STAR refinery, Ege Gaz LNG",
    notes: "Refineries, steel mills (scrap imports), container terminals and Turkey's ship recycling yards.",
  },
  {
    id: "izmir",
    name: "Izmir (Alsancak)",
    locode: "TRIZM",
    region: "Aegean",
    lat: 38.445,
    lon: 27.145,
    types: ["Container", "General cargo", "Ro-Ro", "Cruise"],
    terminals: "TCDD Alsancak",
    notes: "City port at the inner end of Izmir Bay. Draft is limited by the long dredged channel.",
  },
  {
    id: "kusadasi",
    name: "Kusadasi",
    region: "Aegean",
    lat: 37.865,
    lon: 27.255,
    types: ["Cruise"],
    notes: "Cruise port for Ephesus.",
  },
  {
    id: "gulluk",
    name: "Gulluk",
    region: "Aegean",
    lat: 37.24,
    lon: 27.6,
    types: ["Dry bulk", "General cargo"],
    notes: "Minerals exports from southwestern Anatolia.",
  },

  // Mediterranean
  {
    id: "antalya",
    name: "Antalya",
    locode: "TRAYT",
    region: "Mediterranean",
    lat: 36.835,
    lon: 30.615,
    types: ["Container", "General cargo", "Dry bulk", "Cruise"],
    terminals: "QTerminals Antalya",
    notes: "Multipurpose port west of the city; marble, minerals and agricultural cargo.",
  },
  {
    id: "tasucu",
    name: "Tasucu",
    region: "Mediterranean",
    lat: 36.315,
    lon: 33.885,
    types: ["Ro-Ro", "General cargo"],
    notes: "Ro-Ro and ferry links to Northern Cyprus.",
  },
  {
    id: "mersin",
    name: "Mersin",
    locode: "TRMER",
    region: "Mediterranean",
    lat: 36.79,
    lon: 34.645,
    types: ["Container", "General cargo", "Dry bulk", "Liquid bulk", "Ro-Ro"],
    terminals: "MIP (Mersin International Port)",
    notes: "Turkey's largest port on the Mediterranean; gateway for Central Anatolia, Iraq and the Middle East.",
  },
  {
    id: "ceyhan",
    name: "Ceyhan / Yumurtalik",
    region: "Mediterranean",
    lat: 36.88,
    lon: 35.93,
    types: ["Liquid bulk"],
    terminals: "BTC crude terminal (Haydar Aliyev), BOTAS Ceyhan",
    notes: "Crude oil export terminals for the Baku-Tbilisi-Ceyhan and Iraq-Turkey pipelines. Aframax and Suezmax loadings.",
  },
  {
    id: "iskenderun",
    name: "Iskenderun",
    locode: "TRISK",
    region: "Mediterranean",
    lat: 36.59,
    lon: 36.18,
    types: ["Container", "Dry bulk", "General cargo", "Steel", "Liquid bulk"],
    terminals: "Limak Iskenderun, Isdemir, Assan, Toros (Sarseki), Dortyol terminals",
    notes: "Steel and coal hub: Isdemir and other mills import iron ore, coal and scrap and export steel. Many private terminals around the bay.",
  },

  // Black Sea
  {
    id: "zonguldak",
    name: "Zonguldak",
    region: "Black Sea",
    lat: 41.46,
    lon: 31.785,
    types: ["Dry bulk", "General cargo"],
    notes: "Coal port of Turkey's hard coal basin.",
  },
  {
    id: "eregli",
    name: "Karadeniz Ereglisi",
    region: "Black Sea",
    lat: 41.29,
    lon: 31.42,
    types: ["Steel", "Dry bulk"],
    terminals: "Erdemir",
    notes: "Erdemir integrated steel plant: iron ore and coal imports, steel exports.",
  },
  {
    id: "samsun",
    name: "Samsun",
    locode: "TRSSX",
    region: "Black Sea",
    lat: 41.3,
    lon: 36.345,
    types: ["General cargo", "Dry bulk", "Ro-Ro", "Container"],
    terminals: "Samsunport, Toros (Samsun)",
    notes: "Largest port on Turkey's Black Sea coast; Ro-Ro links to Russia and Ukraine trades, grain and fertiliser.",
  },
  {
    id: "trabzon",
    name: "Trabzon",
    locode: "TRTZX",
    region: "Black Sea",
    lat: 41.005,
    lon: 39.735,
    types: ["General cargo", "Dry bulk", "Container"],
    notes: "Transit cargo to Iran, the Caucasus and Central Asia.",
  },
  {
    id: "hopa",
    name: "Hopa",
    region: "Black Sea",
    lat: 41.41,
    lon: 41.42,
    types: ["General cargo", "Dry bulk"],
    notes: "Close to the Georgian border; transit cargo to the Caucasus and Central Asia.",
  },
];
