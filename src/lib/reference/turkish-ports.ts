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

export const REGION_TR: Record<Region, string> = {
  Marmara: "Marmara",
  Aegean: "Ege",
  Mediterranean: "Akdeniz",
  "Black Sea": "Karadeniz",
};

export const CARGO_TR: Record<CargoType, string> = {
  Container: "Konteyner",
  "Dry bulk": "Dökme kuru yük",
  "Liquid bulk": "Dökme sıvı yük",
  "Ro-Ro": "Ro-Ro",
  "General cargo": "Genel kargo",
  Cruise: "Kruvaziyer",
  LNG: "LNG",
  Steel: "Çelik",
  "Ship recycling": "Gemi geri dönüşümü",
};

export const CARGO_TYPES: CargoType[] = ["Container", "Dry bulk", "Liquid bulk", "Ro-Ro", "General cargo", "Steel", "LNG", "Cruise", "Ship recycling"];

export const TURKISH_PORTS: TurkishPort[] = [
  // Marmara
  {
    id: "ambarli",
    name: "Ambarlı (İstanbul)",
    locode: "TRAMB",
    region: "Marmara",
    lat: 40.965,
    lon: 28.69,
    types: ["Container", "General cargo", "Liquid bulk", "Ro-Ro"],
    terminals: "Marport, Kumport, Mardas",
    notes: "Türkiye'nin en yoğun konteyner bölgesi, İstanbul'un Avrupa yakasında. Ege'den gelen gemilerin İstanbul Boğazı'nı geçmesi gerekmez.",
  },
  {
    id: "haydarpasa",
    name: "Haydarpaşa (İstanbul)",
    locode: "TRHAY",
    region: "Marmara",
    lat: 41.0,
    lon: 29.017,
    types: ["Container", "General cargo", "Ro-Ro"],
    terminals: "TCDD",
    notes: "İstanbul Boğazı'nın güney girişinde, Anadolu yakasındaki devlet limanı.",
  },
  {
    id: "galataport",
    name: "Galataport (İstanbul)",
    region: "Marmara",
    lat: 41.027,
    lon: 28.983,
    types: ["Cruise"],
    notes: "İstanbul'un Karaköy'deki kruvaziyer terminali, İstanbul Boğazı içinde.",
  },
  {
    id: "istanbul-strait",
    name: "İstanbul Boğazı",
    locode: "TRIST",
    region: "Marmara",
    lat: 41.12,
    lon: 29.07,
    types: [],
    notes:
      "Yaklaşık 17 deniz mili uzunluğunda, Türk Boğazları GTH (VTS) kontrolünde. Büyük gemiler ve yüklü tankerler Türk Boğazları kurallarına uyar (büyük gemilerde tek yönlü trafik, gündüz geçişi, kılavuz kaptan alınması şiddetle önerilir). Kötü hava veya siste demir yerlerinde bekleme olabilir.",
  },
  {
    id: "tekirdag",
    name: "Tekirdağ",
    locode: "TRTEK",
    region: "Marmara",
    lat: 40.96,
    lon: 27.5,
    types: ["Container", "General cargo", "Dry bulk"],
    terminals: "Asyaport, Martas, Akport",
    notes: "Asyaport (Barbaros), çok büyük konteyner gemilerini alabilen derin su konteyner terminalidir.",
  },
  {
    id: "marmara-ereglisi",
    name: "Marmara Ereğlisi",
    locode: "TRMAR",
    region: "Marmara",
    lat: 40.965,
    lon: 27.955,
    types: ["LNG", "Liquid bulk"],
    terminals: "BOTAS LNG import terminal",
    notes: "Kuzey Marmara kıyısındaki LNG ithalat terminali.",
  },
  {
    id: "gebze",
    name: "Gebze / Dilovası (Kocaeli)",
    locode: "TRGEB",
    region: "Marmara",
    lat: 40.775,
    lon: 29.5,
    types: ["Container", "Ro-Ro", "Liquid bulk", "General cargo"],
    terminals: "Yilport Gebze, Diliskelesi terminals",
    notes: "İzmit Körfezi girişi; konteyner, Ro-Ro ve kimyasal terminaller.",
  },
  {
    id: "izmit-bay",
    name: "İzmit Körfezi (Yarımca, Körfez, Derince)",
    locode: "TRIZT",
    region: "Marmara",
    lat: 40.755,
    lon: 29.78,
    types: ["Container", "Liquid bulk", "Ro-Ro", "Dry bulk", "General cargo"],
    terminals: "DP World Yarimca, Evyap, Belde, Tupras Izmit refinery, Derince",
    notes: "Türkiye sanayisinin kalbi: rafineri, petrokimya, otomotiv ve konteyner. Körfez boyunca çok sayıda özel terminal var.",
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
    notes: "Bursa'nın otomotiv ve sanayi bölgesine hizmet verir.",
  },
  {
    id: "bandirma",
    name: "Bandırma",
    locode: "TRBDM",
    region: "Marmara",
    lat: 40.355,
    lon: 27.975,
    types: ["Dry bulk", "General cargo", "Ro-Ro"],
    notes: "Batı Anadolu'dan tahıl, gübre, bor ve mineraller.",
  },
  {
    id: "canakkale-strait",
    name: "Çanakkale Boğazı",
    region: "Marmara",
    lat: 40.15,
    lon: 26.4,
    types: [],
    notes: "Yaklaşık 38 deniz mili uzunluğunda, Türk Boğazları GTH kontrolünde; İstanbul Boğazı ile aynı kurallar geçerli. Çanakkale'deki Kepez limanı genel kargo elleçler.",
  },

  // Aegean
  {
    id: "aliaga",
    name: "Aliağa / Nemrut Körfezi",
    locode: "TRALI",
    region: "Aegean",
    lat: 38.8,
    lon: 26.95,
    types: ["Container", "Liquid bulk", "Dry bulk", "Steel", "Ship recycling", "LNG"],
    terminals: "Nemport, SOCAR Terminal, TCE Ege, Tupras Izmir refinery, STAR refinery, Ege Gaz LNG",
    notes: "Rafineriler, çelik fabrikaları (hurda ithalatı), konteyner terminalleri ve Türkiye'nin gemi geri dönüşüm tesisleri.",
  },
  {
    id: "izmir",
    name: "İzmir (Alsancak)",
    locode: "TRIZM",
    region: "Aegean",
    lat: 38.445,
    lon: 27.145,
    types: ["Container", "General cargo", "Ro-Ro", "Cruise"],
    terminals: "TCDD Alsancak",
    notes: "İzmir Körfezi'nin iç ucundaki şehir limanı. Uzun tarama kanalı nedeniyle draft sınırlıdır.",
  },
  {
    id: "kusadasi",
    name: "Kuşadası",
    region: "Aegean",
    lat: 37.865,
    lon: 27.255,
    types: ["Cruise"],
    notes: "Efes'e hizmet veren kruvaziyer limanı.",
  },
  {
    id: "gulluk",
    name: "Güllük",
    region: "Aegean",
    lat: 37.24,
    lon: 27.6,
    types: ["Dry bulk", "General cargo"],
    notes: "Güneybatı Anadolu'dan maden ihracatı.",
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
    notes: "Şehrin batısında çok amaçlı liman; mermer, maden ve tarım ürünleri.",
  },
  {
    id: "tasucu",
    name: "Taşucu",
    region: "Mediterranean",
    lat: 36.315,
    lon: 33.885,
    types: ["Ro-Ro", "General cargo"],
    notes: "Kuzey Kıbrıs'a Ro-Ro ve feribot bağlantıları.",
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
    notes: "Türkiye'nin Akdeniz'deki en büyük limanı; İç Anadolu, Irak ve Orta Doğu'nun kapısı.",
  },
  {
    id: "ceyhan",
    name: "Ceyhan / Yumurtalık",
    region: "Mediterranean",
    lat: 36.88,
    lon: 35.93,
    types: ["Liquid bulk"],
    terminals: "BTC crude terminal (Haydar Aliyev), BOTAS Ceyhan",
    notes: "Bakü-Tiflis-Ceyhan ve Irak-Türkiye boru hatlarının ham petrol ihracat terminalleri. Aframax ve Suezmax yüklemeleri.",
  },
  {
    id: "iskenderun",
    name: "İskenderun",
    locode: "TRISK",
    region: "Mediterranean",
    lat: 36.59,
    lon: 36.18,
    types: ["Container", "Dry bulk", "General cargo", "Steel", "Liquid bulk"],
    terminals: "Limak Iskenderun, Isdemir, Assan, Toros (Sarseki), Dortyol terminals",
    notes: "Çelik ve kömür merkezi: İsdemir ve diğer fabrikalar demir cevheri, kömür ve hurda ithal edip çelik ihraç eder. Körfez çevresinde çok sayıda özel terminal var.",
  },

  // Black Sea
  {
    id: "zonguldak",
    name: "Zonguldak",
    region: "Black Sea",
    lat: 41.46,
    lon: 31.785,
    types: ["Dry bulk", "General cargo"],
    notes: "Türkiye'nin taş kömürü havzasının kömür limanı.",
  },
  {
    id: "eregli",
    name: "Karadeniz Ereğlisi",
    region: "Black Sea",
    lat: 41.29,
    lon: 31.42,
    types: ["Steel", "Dry bulk"],
    terminals: "Erdemir",
    notes: "Erdemir entegre çelik tesisi: demir cevheri ve kömür ithalatı, çelik ihracatı.",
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
    notes: "Türkiye'nin Karadeniz kıyısındaki en büyük limanı; Rusya ve Ukrayna ticaretine Ro-Ro bağlantıları, tahıl ve gübre.",
  },
  {
    id: "trabzon",
    name: "Trabzon",
    locode: "TRTZX",
    region: "Black Sea",
    lat: 41.005,
    lon: 39.735,
    types: ["General cargo", "Dry bulk", "Container"],
    notes: "İran, Kafkasya ve Orta Asya'ya transit yük.",
  },
  {
    id: "hopa",
    name: "Hopa",
    region: "Black Sea",
    lat: 41.41,
    lon: 41.42,
    types: ["General cargo", "Dry bulk"],
    notes: "Gürcistan sınırına yakın; Kafkasya ve Orta Asya'ya transit yük.",
  },
];
