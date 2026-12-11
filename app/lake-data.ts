import type { Language, LocalizedText } from "./fishing-data";
import {
  generatedStockedLakes,
  stockingFetchedAt,
  type GeneratedStockingEvent,
} from "./stocked-lakes.generated";

export type LakeSpecies =
  | "RainbowTrout"
  | "Cutthroat"
  | "BrookTrout"
  | "LakeTrout"
  | "Kokanee"
  | "Steelhead"
  | "LargemouthBass"
  | "SmallmouthBass"
  | "Perch"
  | "Sunfish";

export type StockingEvent = GeneratedStockingEvent;

export type LakeSpot = {
  id: string;
  wbid?: string;
  region: string;
  water: LocalizedText;
  town: LocalizedText;
  coordinates: [number, number];
  species: LakeSpecies[];
  stocking: StockingEvent[];
  shoreFriendly?: boolean;
  summary?: LocalizedText;
  specialRules?: LocalizedText[];
  sourceUrl: string;
};

export const BC_SYNOPSIS_REGION2_URL =
  "https://www2.gov.bc.ca/gov/content/sports-culture/recreation/fishing-hunting/fishing/fishing-regulations";
export const GOFISHBC_STOCKING_URL = "https://www.gofishbc.com/stocked-fish/";

export const lakeSpeciesName: Record<Language, Record<LakeSpecies, string>> = {
  en: {
    RainbowTrout: "Rainbow Trout",
    Cutthroat: "Cutthroat Trout",
    BrookTrout: "Brook Trout",
    LakeTrout: "Lake Trout",
    Kokanee: "Kokanee",
    Steelhead: "Steelhead",
    LargemouthBass: "Largemouth Bass",
    SmallmouthBass: "Smallmouth Bass",
    Perch: "Yellow Perch",
    Sunfish: "Pumpkinseed / Sunfish",
  },
  zh: {
    RainbowTrout: "虹鳟",
    Cutthroat: "割喉鳟",
    BrookTrout: "溪鳟",
    LakeTrout: "湖鳟",
    Kokanee: "科卡尼（陆封红鲑）",
    Steelhead: "硬头鳟",
    LargemouthBass: "大口鲈鱼",
    SmallmouthBass: "小口鲈鱼",
    Perch: "黄鲈",
    Sunfish: "太阳鱼",
  },
};

export const stageLabel: Record<Language, Record<StockingEvent["stage"], string>> = {
  en: {
    catchable: "Catchable",
    yearling: "Yearling",
    fry: "Fry",
    other: "Stocked",
  },
  zh: {
    catchable: "成鱼（可直接钓）",
    yearling: "一龄鱼",
    fry: "鱼苗",
    other: "放流鱼",
  },
};

export const region2ProvincialRules: LocalizedText[] = [
  {
    en: "Region 2 lakes default: 4 trout/char daily quota (only 1 over 50 cm), unless a lake-specific exception applies in the BC Synopsis.",
    zh: "BC 第 2 区湖泊默认配额：鳟鱼/红点鲑每日最多 4 条（其中超过 50 厘米最多 1 条），具体湖泊如有特例以省政府 Synopsis 为准。",
  },
  {
    en: "Bass & warmwater fish (Largemouth / Smallmouth Bass, Sunfish): generally no daily quota in Region 2 lakes; verify lake-specific rules before keeping.",
    zh: "鲈鱼与温水鱼（大口/小口鲈、太阳鱼）：第 2 区湖泊通常无每日数量上限，带走前请确认该湖有无特殊规定。",
  },
  {
    en: "A BC Freshwater Fishing Licence is required for non-tidal lakes and rivers (separate from a tidal salmon licence).",
    zh: "在非潮汐湖泊和河流钓鱼需要办理 BC 省淡水钓鱼证（与海钓/潮汐证分开）。",
  },
];

const townZh: Record<string, string> = {
  Coquitlam: "高贵林",
  "North Vancouver": "北温哥华",
  "West Vancouver": "西温哥华",
  Surrey: "素里",
  Abbotsford: "阿伯茨福德",
  Burnaby: "本拿比",
  "Hastings Park": "温哥华 · 喜士定公园",
  Ioco: "穆迪港 · Ioco",
  "Maple Ridge": "枫树岭",
  "Stave Falls": "枫树岭 · Stave Falls",
  "Brittania Beach": "斯阔米什南 · Britannia",
  Squamish: "斯阔米什",
  Whistler: "惠斯勒",
  Pemberton: "彭伯顿",
  Harrison: "哈里森",
  Hope: "霍普",
  Mission: "米申",
  Chilliwack: "奇利瓦克",
  Agassiz: "阿加西",
  "Halfmoon Bay": "阳光海岸 · 半月湾",
  "Garden Bay": "阳光海岸 · Garden Bay",
  "D'Arcy": "D'Arcy",
  Laidlaw: "霍普 · Laidlaw",
  Ruskin: "枫树岭 · Ruskin",
  Errock: "哈里森 · Errock",
  Haney: "枫树岭 · Haney",
};

type LakeOverlay = {
  zhName: string;
  extraSpecies?: LakeSpecies[];
  shoreFriendly?: boolean;
  summary?: LocalizedText;
  specialRules?: LocalizedText[];
};

const lakeOverlaysByWbid: Record<string, LakeOverlay> = {
  "00649LFRA": {
    zhName: "拉法基湖",
    shoreFriendly: true,
    summary: {
      en: "SkyTrain-accessible urban lake stocked heavily in spring and fall; easy shore & pier casting.",
      zh: "天车直达的城市放鱼湖，春秋高频放成鱼，绕湖步道与栈桥岸钓非常友好。",
    },
    specialRules: [
      {
        en: "No motorized boats; urban park rules apply.",
        zh: "禁止机动船只，遵守城市公园岸钓规定。",
      },
    ],
  },
  "00956SQAM": {
    zhName: "莱斯湖",
    shoreFriendly: true,
    summary: {
      en: "Lower Seymour forest lake with a dedicated wheelchair-accessible fishing dock and frequent catchable rainbow stockings.",
      zh: "北温森林湖泊，设有专用钓鱼栈桥，春秋季高频放流成鱼虹鳟，新手与亲子首选。",
    },
    specialRules: [
      {
        en: "No boats, float tubes, or swimming (drinking-water park watershed).",
        zh: "仅限岸钓/栈桥，禁止下船、浮圈及游泳。",
      },
    ],
  },
  "01184LFRA": {
    zhName: "绿林湖",
    shoreFriendly: true,
    summary: {
      en: "Surrey urban park lake with floating fishing dock and regular spring/fall catchable trout releases.",
      zh: "素里城市公园湖，配有浮桥钓台，春秋季定期放流成鱼虹鳟。",
    },
  },
  "00744LFRA": {
    zhName: "科莫湖",
    shoreFriendly: true,
    summary: {
      en: "Popular Coquitlam neighbourhood lake stocked repeatedly with catchable rainbows; full perimeter walking path.",
      zh: "高贵林热门社区放鱼湖，环湖步道方便岸钓，春秋季多次放流成鱼虹鳟。",
    },
  },
  "01096LFRA": {
    zhName: "米尔湖",
    extraSpecies: ["LargemouthBass", "Sunfish"],
    shoreFriendly: true,
    summary: {
      en: "Abbotsford urban lake combining spring/fall stocked rainbow trout with summer largemouth bass around weed beds.",
      zh: "阿伯茨福德城市湖，春秋钓放流虹鳟，夏季水草区可路亚大口鲈鱼与太阳鱼。",
    },
  },
  "00943SQAM": {
    zhName: "邦岑湖",
    extraSpecies: ["Cutthroat", "Kokanee"],
    shoreFriendly: true,
    summary: {
      en: "Scenic BC Hydro reservoir with stocked rainbow trout, native cutthroat, and shore/dock access near South Beach.",
      zh: "风景极佳的森林水库，有放流虹鳟与野生割喉鳟，南岸及钓台适合岸钓与皮划艇。",
    },
    specialRules: [
      {
        en: "Electric motors and non-motorized craft only (no gas motors).",
        zh: "仅限电动马达及无动力船只，禁止燃油船。",
      },
    ],
  },
  FFSBC3893: {
    zhName: "喜士定公园庇护池",
    shoreFriendly: true,
    summary: {
      en: "Small Vancouver urban pond stocked for beginner and family shore fishing.",
      zh: "温哥华市内小型放鱼池，适合新手与亲子体验岸钓虹鳟。",
    },
  },
  "00775LFRA": {
    zhName: "罗利湖",
    extraSpecies: ["Cutthroat"],
    shoreFriendly: true,
    summary: {
      en: "Provincial park lake with peaceful forested shoreline, stocked rainbows and native cutthroat.",
      zh: "省立公园森林湖，环境安静，适合岸钓与皮划艇钓虹鳟和割喉鳟。",
    },
    specialRules: [
      {
        en: "Electric motors and non-motorized boats only.",
        zh: "禁止燃油船，仅限电动或无动力船。",
      },
    ],
  },
  "00688SQAM": {
    zhName: "布朗宁湖（Murrin 公园）",
    shoreFriendly: true,
    summary: {
      en: "Sea-to-Sky roadside lake in Murrin Provincial Park with easy shore trails and regular rainbow stockings.",
      zh: "海天公路旁 Murrin 省立公园小湖，步道平缓易岸钓，定期放流成鱼虹鳟。",
    },
  },
  "00271HARR": {
    zhName: "格雷斯湖",
    summary: {
      en: "Harrison West forestry lake stocked with rainbow trout; best by kayak, canoe, or float tube.",
      zh: "哈里森西侧林区湖泊，放流虹鳟，适合皮划艇/独木舟或浮圈作钓。",
    },
  },
  "00684LFRA": {
    zhName: "迈克湖",
    shoreFriendly: true,
    summary: {
      en: "Quiet Golden Ears Provincial Park lake with stocked catchable rainbow trout and dock/shore access.",
      zh: "金耳朵省立公园内幽静小湖，放流成鱼虹鳟，可岸钓或划皮划艇。",
    },
    specialRules: [
      {
        en: "No motorized boats.",
        zh: "禁止机动船只。",
      },
    ],
  },
  "00982SQAM": {
    zhName: "萨萨马特湖",
    extraSpecies: ["Cutthroat"],
    shoreFriendly: true,
    summary: {
      en: "Belcarra Regional Park lake with floating bridge, fishing dock, stocked rainbows and resident cutthroat.",
      zh: "Belcarra 公园热门湖泊，有浮桥与钓鱼栈桥，放流虹鳟且有常驻割喉鳟。",
    },
    specialRules: [
      {
        en: "No gas motors.",
        zh: "禁止燃油马达船。",
      },
    ],
  },
  "00806LFRA": {
    zhName: "本拿比鹿湖",
    extraSpecies: ["LargemouthBass", "Perch", "Sunfish"],
    shoreFriendly: true,
    summary: {
      en: "Burnaby's premier warmwater & stocked urban lake — spring trout stockings plus strong summer largemouth bass fishing.",
      zh: "本拿比核心城市钓场：春季放流虹鳟，夏秋季以大口鲈鱼、黄鲈和太阳鱼闻名，可岸钓或租船。",
    },
    specialRules: [
      {
        en: "Electric motors and non-motorized craft only; check park dock signs.",
        zh: "禁止燃油船，仅限无动力/电动船；注意公园栈桥与湿地保护区标志。",
      },
    ],
  },
  "00600FRCN": {
    zhName: "施卡姆湖",
    shoreFriendly: true,
    summary: {
      en: "Roadside lake near Hope stocked with both rainbow and coastal cutthroat trout.",
      zh: "霍普附近路边湖泊，同时放流虹鳟与沿海割喉鳟。",
    },
  },
  "00241SQAM": {
    zhName: "阿尔法湖",
    shoreFriendly: true,
    summary: {
      en: "Whistler Creekside lake with park docks and stocked rainbow trout.",
      zh: "惠斯勒 Creekside 公园湖，有栈桥，放流虹鳟。",
    },
  },
  "00819LILL": {
    zhName: "阿尔塔湖",
    extraSpecies: ["RainbowTrout"],
    shoreFriendly: true,
    summary: {
      en: "Whistler's main lake stocked with coastal cutthroat and holding rainbow trout.",
      zh: "惠斯勒主湖，放流沿海割喉鳟并栖息虹鳟，适合岸钓与划船。",
    },
  },
  "00614SQAM": {
    zhName: "伊迪丝湖",
    summary: {
      en: "Squamish forest lake stocked with rainbow trout; popular for kayak and shore casting.",
      zh: "斯阔米什森林湖，放流虹鳟，适合皮划艇与岸钓。",
    },
  },
  "00839LFRA": {
    zhName: "沃诺克湖",
    extraSpecies: ["LargemouthBass", "Sunfish"],
    shoreFriendly: true,
    summary: {
      en: "Sheltered Maple Ridge park lake with a public dock, stocked rainbow trout, and summer lily-pad largemouth bass.",
      zh: "枫树岭公园湖泊，有公共栈桥与睡莲水草区，放流虹鳟同时盛产大口鲈鱼与太阳鱼，适合岸钓与皮划艇。",
    },
    specialRules: [
      {
        en: "No gas motors.",
        zh: "禁止燃油船。",
      },
    ],
  },
  "00252HARR": {
    zhName: "希克斯湖",
    extraSpecies: ["Cutthroat", "Kokanee"],
    shoreFriendly: true,
    summary: {
      en: "Sasquatch Provincial Park lake with stocked rainbow trout, cutthroat, and kokanee; calm waters for canoes and kayaks.",
      zh: "Sasquatch 省立公园湖泊，放流虹鳟且有割喉鳟与科卡尼，水面平静适合皮划艇与家庭露营垂钓。",
    },
    specialRules: [
      {
        en: "Electric motors and non-motorized craft only (no gas motors).",
        zh: "仅限电动马达及无动力船只。",
      },
    ],
  },
};

// Curated popular Region 2 bass / warmwater / kokanee lakes that are not in the
// recent GoFishBC stocking feed (or are self-sustaining fisheries).
const residentLakes: LakeSpot[] = [
  {
    id: "lake-r2-hatzic-lake",
    region: "2",
    water: { en: "Hatzic Lake", zh: "Hatzic Lake" },
    town: { en: "Mission", zh: "米申" },
    coordinates: [49.1725, -122.2385],
    species: ["LargemouthBass", "SmallmouthBass", "Perch", "Sunfish"],
    stocking: [],
    shoreFriendly: true,
    summary: {
      en: "Classic Lower Mainland bass fishery with docks, lily pads, and slough channels holding both largemouth and smallmouth bass.",
      zh: "低陆平原最经典的鲈鱼钓场之一，水草区与汊道同时有大口鲈鱼和小口鲈鱼，春夏路亚极佳。",
    },
    specialRules: [
      {
        en: "Respect private docks and shoreline property; check BC Synopsis for Fraser Valley slough notes.",
        zh: "注意避让私人码头与岸线；出行前核对 BC 省 Synopsis 菲沙河谷区域细则。",
      },
    ],
    sourceUrl: BC_SYNOPSIS_REGION2_URL,
  },
  {
    id: "lake-r2-burnaby-lake",
    region: "2",
    water: { en: "Burnaby Lake", zh: "Burnaby Lake" },
    town: { en: "Burnaby", zh: "本拿比" },
    coordinates: [49.2433, -122.9447],
    species: ["LargemouthBass", "Sunfish", "Cutthroat"],
    stocking: [],
    shoreFriendly: true,
    summary: {
      en: "Shallow, weed-rich urban wildlife lake known for summer largemouth bass and panfish near Piper Spit and Rowing Pavilion.",
      zh: "本拿比浅水湿地湖，夏季水草丰富，Piper Spit 栈桥及划艇码头附近常钓获大口鲈鱼与太阳鱼。",
    },
    specialRules: [
      {
        en: "No motorized boats; stay on designated trails and docks in the regional park.",
        zh: "禁止机动船，仅限公园指定栈桥与岸线垂钓。",
      },
    ],
    sourceUrl: BC_SYNOPSIS_REGION2_URL,
  },
  {
    id: "lake-r2-cultus-lake",
    region: "2",
    water: { en: "Cultus Lake", zh: "Cultus Lake" },
    town: { en: "Chilliwack", zh: "奇利瓦克" },
    coordinates: [49.0558, -121.9815],
    species: ["SmallmouthBass", "Cutthroat", "RainbowTrout"],
    stocking: [],
    shoreFriendly: true,
    summary: {
      en: "Large clear lake with rocky drop-offs holding smallmouth bass and coastal cutthroat trout.",
      zh: "奇利瓦克大型清澈湖泊，岩石陡岸区盛产小口鲈鱼与割喉鳟，夏秋季路亚和船钓都很热门。",
    },
    specialRules: [
      {
        en: "Sockeye salmon are endangered in Cultus Lake — check BC Synopsis & DFO rules carefully; no retention of sockeye.",
        zh: "卡尔特斯湖红鲑属濒危种群，严禁保留红鲑；请务必核对省政府 Synopsis 特别条款。",
      },
    ],
    sourceUrl: BC_SYNOPSIS_REGION2_URL,
  },
  {
    id: "lake-r2-kawkawa-lake",
    region: "2",
    water: { en: "Kawkawa Lake", zh: "Kawkawa Lake" },
    town: { en: "Hope", zh: "霍普" },
    coordinates: [49.3834, -121.3992],
    species: ["Kokanee", "RainbowTrout", "Cutthroat"],
    stocking: [],
    shoreFriendly: true,
    summary: {
      en: "Deep Hope-area lake famous for kokanee trolling and shore casting for rainbow and cutthroat trout.",
      zh: "霍普附近深水湖，以船拖钓科卡尼（陆封红鲑）闻名，岸边也能钓获虹鳟与割喉鳟。",
    },
    sourceUrl: BC_SYNOPSIS_REGION2_URL,
  },
];

function buildLakeSpot(raw: (typeof generatedStockedLakes)[number]): LakeSpot {
  const overlay = lakeOverlaysByWbid[raw.wbid];
  const speciesSet = new Set<LakeSpecies>(raw.stocking.map((e) => e.species));
  for (const extra of overlay?.extraSpecies ?? []) speciesSet.add(extra);

  return {
    id: raw.id,
    wbid: raw.wbid,
    region: raw.region,
    water: {
      en: raw.nameEn,
      zh: raw.nameEn,
    },
    town: {
      en: raw.townEn,
      zh: townZh[raw.townEn] ?? raw.townEn,
    },
    coordinates: raw.coordinates,
    species: [...speciesSet],
    stocking: raw.stocking,
    shoreFriendly: overlay?.shoreFriendly,
    summary: overlay?.summary,
    specialRules: overlay?.specialRules,
    sourceUrl: GOFISHBC_STOCKING_URL,
  };
}

export const lakeSpots: LakeSpot[] = [
  ...generatedStockedLakes.map(buildLakeSpot),
  ...residentLakes,
];

export { stockingFetchedAt };

export function latestStocking(lake: LakeSpot): StockingEvent | null {
  return lake.stocking[0] ?? null;
}

export function latestCatchableStocking(lake: LakeSpot): StockingEvent | null {
  return lake.stocking.find((e) => e.stage === "catchable") ?? null;
}

export function daysSince(isoDate: string, now: Date = new Date()): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return 9999;
  const then = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.round((today - then) / 86_400_000));
}

export function isFreshlyStocked(lake: LakeSpot, withinDays = 45, now: Date = new Date()): boolean {
  const latest = latestCatchableStocking(lake) ?? latestStocking(lake);
  if (!latest) return false;
  return daysSince(latest.date, now) <= withinDays;
}

export function lakeHasBass(lake: LakeSpot): boolean {
  return lake.species.includes("LargemouthBass") || lake.species.includes("SmallmouthBass");
}

export function lakeHasTrout(lake: LakeSpot): boolean {
  return lake.species.some(
    (s) => s === "RainbowTrout" || s === "Cutthroat" || s === "BrookTrout" || s === "LakeTrout",
  );
}

export function totalStockedCount(lake: LakeSpot): number {
  return lake.stocking.reduce((sum, e) => sum + e.quantity, 0);
}
