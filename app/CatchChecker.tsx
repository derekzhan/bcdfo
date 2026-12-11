"use client";

import {
  Ban,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Fish,
  HelpCircle,
  MapPin,
  NotebookPen,
  Ruler,
  ShieldAlert,
  TriangleAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  checkCatch,
  lengthLimits,
  listedSpecies,
  salmonSpecies,
  type FinClip,
  type Limit,
  type Salmon,
  type Verdict,
} from "./catch-check";
import {
  addCatch,
  freshwaterSpecies,
  shrinkPhoto,
  type FreshwaterSpecies,
  type LoggableSpecies,
} from "./catch-log";
import { deviceId, newId, setStoredNickname, useNickname } from "./device";
import { nearLimit } from "./measure";
import { shareCatch } from "./share-catch";
import { currentAccountId, pushPhoto, pushRecord } from "./sync-log";
import PhotoMeasure from "./PhotoMeasure";
import {
  fishingSpots,
  regionById,
  regions,
  speciesName,
  type FishingRule,
  type FishingSpot,
  type Language,
  type LocalizedText,
} from "./fishing-data";
import {
  BC_SYNOPSIS_REGION2_URL,
  lakeSpeciesName,
  lakeSpots,
  type LakeSpot,
} from "./lake-data";
import NoticeDetails from "./NoticeDetails";

const provincialRegulations =
  "https://www2.gov.bc.ca/gov/content/sports-culture/recreation/fishing-hunting/fishing/fishing-regulations";

const t = (en: string, zh: string): LocalizedText => ({ en, zh });

const copy = {
  en: {
    eyebrow: "Catch check",
    title: "Can I keep this fish?",
    close: "Close",
    place: "Fishing location",
    changePlace: "Change",
    donePlace: "Done",
    region: "Region",
    water: "Water and reach",
    pickWater: "Choose a water…",
    addPhoto: "Add photo",
    retakePhoto: "Change photo",
    removePhoto: "Remove photo",
    photoMeasureQuick: "Photo measure",
    photoNote: "Photos stay private on your device or signed-in account—never posted to the public board.",
    species: "1. Which fish is it?",
    notListed: "not listed here",
    other: "Not a salmon / unsure",
    otherBody:
      "Trout, steelhead and other freshwater fish fall under the provincial Freshwater Fishing Regulations, not these DFO salmon tables. If you cannot tell which salmon it is, release it.",
    otherLink: "BC freshwater fishing regulations",
    yourPhoto: "Your photo",
    idGuide: "ID guide",
    quickCheck: "2. Quick check",
    fin: "Adipose fin",
    finWhere: "Where is it?",
    finHint: "Small fleshy fin on the back between the dorsal fin and tail. Hatchery fish have it clipped off.",
    clipped: "Clipped",
    intact: "Present",
    unsure: "Can't tell",
    length: "Length (nose to tail fork)",
    lengthPlaceholder: "e.g. 55",
    verdict: "Result",
    chooseWater: "Select a water above to check today's rules.",
    chooseSpecies: "Tap a species above to see if you may keep it.",
    retain: "You may keep it",
    release: "Release it",
    closed: "No fishing here today",
    needs: "One more answer",
    manual: "Check the DFO wording",
    needsFin: "This limit is for hatchery-marked fish only—check the adipose fin above.",
    needsLength: "This limit depends on length—enter or measure the fish above.",
    manualBody: "The rule here is worded in a way this checker does not decide for you. Read it below.",
    basis: "DFO rule details",
    gear: "Also in effect",
    tally: "Count what you have already kept today, including the region-wide limit for all salmon.",
    official: "Official DFO table",
    disclaimer:
      "For reference only. DFO notices and posted signs take precedence. When unsure, release the fish.",
    measure: "Measure on photo",
    nearLimit: (cm: number) => `Within 2 cm of the ${cm} cm limit on the photo—verify with a tape before keeping.`,
    logTitle: "Save to Catch Log",
    logKept: "I kept it",
    logReleased: "I released it",
    logSaved: "Saved to your log.",
    logSavedShared: "Saved and shared.",
    logShareFailed: "Saved locally; sharing did not go through.",
    logView: "View my catches",
    logRecord: "Record any retained salmon on your licence right away.",
    logFailed: "This browser could not save it.",
    shareToggle: "Also share to nearby catches & board",
    shareNote: "Shares nickname, species, length, water and date only. Your photo stays private.",
    nickname: "Nickname",
    nicknamePlaceholder: "Your angler name",
    needName: "Add a nickname before sharing.",
  },
  zh: {
    eyebrow: "识鱼助手",
    title: "这条鱼能带走吗？",
    close: "关闭",
    place: "垂钓水域",
    changePlace: "更换",
    donePlace: "完成",
    region: "区域",
    water: "水域与河段",
    pickWater: "选择水域…",
    addPhoto: "拍照对比",
    retakePhoto: "换照片",
    removePhoto: "移除照片",
    photoMeasureQuick: "拍照量体长",
    photoNote: "照片仅保存在本机或你登录的账号里，不会公开到排行榜。",
    species: "1. 选择鱼种",
    notListed: "本河段未列",
    other: "不是鲑鱼 / 不确定",
    otherBody: "鳟鱼、硬头鳟等淡水鱼归 BC 省淡水钓鱼规定管，不在 DFO 的鲑鱼表里。认不准是哪种鲑鱼时，请放生。",
    otherLink: "BC 省淡水钓鱼规定",
    yourPhoto: "你的照片",
    idGuide: "辨认要点",
    quickCheck: "2. 补充确认",
    fin: "脂鳍状态",
    finWhere: "脂鳍在哪？",
    finHint: "背鳍与尾鳍之间的小肉鳍。孵化场放流的鱼会剪掉脂鳍，通常留有愈合疤痕。",
    clipped: "已剪（有标记）",
    intact: "还在（无标记）",
    unsure: "看不清",
    length: "体长（鼻尖到尾叉）",
    lengthPlaceholder: "如 55",
    verdict: "判断结论",
    chooseWater: "请先在上方选择垂钓水域，再按今日规定判断。",
    chooseSpecies: "点击上方鱼种，立即查看今天能否带走。",
    retain: "可以带走",
    release: "必须放生",
    closed: "此处今天禁钓",
    needs: "还差一项确认",
    manual: "请按原文判断",
    needsFin: "这里只允许保留有孵化场标记的鱼，请在上方选择脂鳍状态。",
    needsLength: "这条规定与体长有关，请在上方输入或测量体长。",
    manualBody: "这条规定的写法本助手不代为判断，请展开下方原文确认。",
    basis: "依据的 DFO 规定原文",
    gear: "同时有效",
    tally: "请自行核对今天已带走的数量，并注意本区所有鲑鱼合计的每日上限。",
    official: "DFO 官方表格",
    disclaimer: "仅供参考，以 DFO 公告和现场标志为准；认不准鱼种或标记时请放生。",
    measure: "在照片上量",
    nearLimit: (cm: number) => `照片量出的长度离 ${cm} 厘米界线不到 2 厘米，请用尺子复核再决定。`,
    logTitle: "一键记入我的渔获",
    logKept: "带走了",
    logReleased: "放生了",
    logSaved: "已记入渔获。",
    logSavedShared: "已记入，并分享到排行榜。",
    logShareFailed: "已记在本机，分享暂时未成功。",
    logView: "查看我的渔获",
    logRecord: "带走的鲑鱼须立即登记在钓鱼执照上。",
    logFailed: "这个浏览器无法保存记录。",
    shareToggle: "同时分享到附近鱼情和排行榜",
    shareNote: "仅发送昵称、鱼种、长度、河段和日期，照片不会公开。",
    nickname: "昵称",
    nicknamePlaceholder: "输入你的钓友昵称",
    needName: "勾选分享时请先填写昵称。",
  },
} as const;

const guide: Record<Salmon, LocalizedText[]> = {
  Chinook: [
    t("Black gums and mouth", "牙龈和口腔是黑色的"),
    t("Large spots on the back and on both lobes of the tail", "背部和尾鳍上下两叶都有大斑点"),
    t("The largest salmon", "体型最大的鲑鱼"),
  ],
  Coho: [
    t("Dark mouth but white or grey gums at the base of the teeth", "口腔发黑，但齿根处的牙龈是白色或灰白色"),
    t("Small spots on the back; spots on the upper lobe of the tail only", "背部斑点细小；尾鳍只有上半叶有斑点"),
    t("Thick tail wrist; spawners turn red with a dark back", "尾柄粗壮；产卵期体侧变红、背部发黑"),
  ],
  Sockeye: [
    t("No distinct black spots on the back or tail", "背部和尾鳍没有明显的黑斑"),
    t("Spawners: bright red body with a green head", "产卵期：身体鲜红、头部绿色"),
    t("Slender body", "体型修长"),
  ],
  Pink: [
    t("Large oval black spots on both lobes of the tail", "尾鳍上下两叶都有椭圆形大黑斑"),
    t("Very small scales; spawning males grow a pronounced hump", "鳞片非常细小；产卵期雄鱼背部明显隆起"),
    t("The smallest salmon", "体型最小的鲑鱼"),
  ],
  Chum: [
    t("No black spots; fine silver streaks on the tail", "没有黑斑，尾鳍有细密的银色条纹"),
    t("Spawners: purple and green vertical bars", "产卵期体侧有紫绿相间的竖纹"),
    t("Spawning males have large canine-like teeth; lower fins tipped white", "产卵期雄鱼有大犬齿；腹鳍和臀鳍末端发白"),
  ],
};

type Palette = { back: string; belly: string; head?: string };
const palettes: Record<Salmon, Palette> = {
  Chinook: { back: "#44503f", belly: "#b8b59f" },
  Coho: { back: "#2f463c", belly: "#c4574a" },
  Sockeye: { back: "#b8302b", belly: "#d9473d", head: "#4f7a3c" },
  Pink: { back: "#56605d", belly: "#e2dfd4" },
  Chum: { back: "#666c42", belly: "#b4b28c" },
};

const bodyPath =
  "M6 44 C 18 30, 48 22, 80 22 C 110 22, 132 30, 148 37 L 180 18 L 170 44 L 180 70 L 148 51 C 132 58, 110 66, 80 66 C 48 66, 18 58, 6 44 Z";
const humpedBodyPath =
  "M6 44 C 16 28, 38 8, 74 8 C 106 8, 130 28, 148 37 L 180 18 L 170 44 L 180 70 L 148 51 C 132 58, 110 66, 80 66 C 48 66, 18 58, 6 44 Z";

const spots: Record<Salmon, Array<[number, number, number, number]>> = {
  Chinook: [
    [60, 28, 2.3, 2.3], [73, 26, 2.3, 2.3], [87, 27, 2.3, 2.3], [101, 28, 2.3, 2.3], [114, 31, 2.3, 2.3],
    [127, 34, 2, 2], [138, 38, 2, 2], [80, 33, 2, 2], [96, 34, 2, 2], [159, 31, 2, 2], [167, 27, 2, 2],
    [174, 23, 1.8, 1.8], [163, 37, 1.8, 1.8], [159, 57, 2, 2], [167, 61, 2, 2], [174, 65, 1.8, 1.8], [163, 51, 1.8, 1.8],
  ],
  Coho: [
    [64, 27, 1.4, 1.4], [80, 26, 1.4, 1.4], [96, 27, 1.4, 1.4], [110, 29, 1.4, 1.4], [124, 33, 1.4, 1.4],
    [159, 31, 1.6, 1.6], [167, 27, 1.6, 1.6], [174, 23, 1.5, 1.5],
  ],
  Sockeye: [],
  Pink: [
    [66, 16, 3, 1.8], [84, 13, 3, 1.8], [102, 17, 3, 1.8], [118, 25, 3, 1.8], [158, 31, 3.4, 2.1],
    [169, 25, 3.4, 2.1], [164, 39, 3, 1.9], [158, 57, 3.4, 2.1], [169, 63, 3.4, 2.1], [164, 49, 3, 1.9],
  ],
  Chum: [],
};

// Dashed rings around the feature each guide leads with.
const highlights: Record<Salmon, Array<[number, number, number]>> = {
  Chinook: [[14, 45, 11], [167, 44, 21]],
  Coho: [[14, 45, 11], [167, 34, 14]],
  Sockeye: [[26, 42, 18], [100, 36, 16]],
  Pink: [[84, 16, 20], [166, 44, 21]],
  Chum: [[96, 44, 24], [167, 44, 21]],
};

export function SalmonFigure({ species, detailed }: { species: Salmon; detailed?: boolean }) {
  const id = useId().replace(/:/g, "");
  const palette = palettes[species];
  const body = species === "Pink" ? humpedBodyPath : bodyPath;
  const dorsal = species === "Pink" ? "M80 10 L 92 -2 L 104 12 Z" : "M74 23 L 86 8 L 100 23 Z";
  return (
    <svg className="salmon-figure" viewBox="0 -6 200 90" role="img" aria-label={speciesName.en[species]}>
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.back} />
          <stop offset="1" stopColor={palette.belly} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={body} />
        </clipPath>
      </defs>
      <path d={dorsal} fill={palette.back} />
      <path d="M122 29 Q 128 21 134 30 Z" fill={palette.back} />
      <path d="M74 65 L 82 75 L 90 65 Z" fill={palette.back} opacity="0.85" />
      <path d="M112 61 L 122 71 L 128 58 Z" fill={palette.back} opacity="0.85" />
      <path d={body} fill={`url(#${id}-fill)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {palette.head && <path d="M0 0 H 40 C 44 30, 44 58, 40 90 H 0 Z" fill={palette.head} />}
        {species === "Chum" &&
          [58, 74, 90, 106, 122, 138].map((x) => (
            <path key={x} d={`M${x} 18 C ${x + 5} 34, ${x - 3} 50, ${x + 4} 70`} stroke="#6f3f63" strokeWidth="5" fill="none" opacity="0.7" />
          ))}
        {species === "Chum" && <path d="M150 44 L 178 30 M150 44 L 178 58 M152 44 L 178 44" stroke="#dfe3dc" strokeWidth="1" opacity="0.8" />}
      </g>
      {spots[species].map(([cx, cy, rx, ry]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="#15201b" />
      ))}
      <path d="M36 31 C 42 40, 42 50, 36 58" stroke="#1d2a24" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <path d="M34 52 L 46 62 L 48 52 Z" fill={palette.back} opacity="0.7" />
      <path d="M6 44 L 22 47" stroke="#1d2a24" strokeWidth="1.3" />
      <circle cx="20" cy="39" r="2.6" fill="#101814" />
      <circle cx="20.8" cy="38.3" r="0.8" fill="#fff" />
      {detailed &&
        highlights[species].map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="none" stroke="#f0a020" strokeWidth="2" strokeDasharray="4 3" />
        ))}
    </svg>
  );
}

export function FreshwaterFigure({ species }: { species: FreshwaterSpecies }) {
  const id = useId().replace(/:/g, "");
  const isPanfish = species === "Sunfish";
  const isBass = species === "LargemouthBass" || species === "SmallmouthBass";
  const isPerch = species === "Perch";

  const body = isPanfish
    ? "M8 44 C 20 18, 62 12, 108 18 C 132 22, 144 33, 154 38 L 180 22 L 172 44 L 180 66 L 154 50 C 144 55, 132 66, 108 70 C 62 76, 20 70, 8 44 Z"
    : isBass || isPerch
      ? "M6 45 C 18 24, 56 18, 104 22 C 128 25, 142 35, 154 39 L 182 23 L 176 44 L 182 65 L 154 49 C 142 53, 128 63, 104 66 C 56 70, 18 64, 6 45 Z"
      : bodyPath;

  const palettes: Record<FreshwaterSpecies, { back: string; belly: string; fin: string }> = {
    RainbowTrout: { back: "#4f6d5a", belly: "#e3ece6", fin: "#5e7a67" },
    Cutthroat: { back: "#6c6f3e", belly: "#e9e6ce", fin: "#737245" },
    Kokanee: { back: "#3c6882", belly: "#e4edf2", fin: "#4a748c" },
    LargemouthBass: { back: "#3d5e37", belly: "#dfe8d8", fin: "#4a6b43" },
    SmallmouthBass: { back: "#6f5d32", belly: "#e8dfb8", fin: "#7a6638" },
    Perch: { back: "#8c8225", belly: "#f4df68", fin: "#d95b26" },
    Sunfish: { back: "#2f6e62", belly: "#f0b44c", fin: "#427d70" },
  };
  const p = palettes[species];

  return (
    <svg className="salmon-figure" viewBox="0 -6 200 90" role="img" aria-label={lakeSpeciesName.en[species]}>
      <defs>
        <linearGradient id={`${id}-fw-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.back} />
          <stop offset="1" stopColor={p.belly} />
        </linearGradient>
        <clipPath id={`${id}-fw-clip`}>
          <path d={body} />
        </clipPath>
      </defs>

      {/* Dorsal fins */}
      {isBass || isPerch ? (
        <>
          <path d="M56 23 L 64 9 L 74 11 L 84 13 L 94 21 Z" fill={p.back} />
          <path d="M96 22 L 106 10 L 122 14 L 126 26 Z" fill={p.back} opacity="0.9" />
        </>
      ) : isPanfish ? (
        <path d="M52 19 L 66 5 L 86 6 L 108 10 L 124 22 Z" fill={p.back} />
      ) : (
        <>
          <path d="M74 23 L 86 8 L 100 23 Z" fill={p.back} />
          <path d="M122 29 Q 128 21 134 30 Z" fill={p.back} />
        </>
      )}

      {/* Lower fins */}
      <path d="M72 64 L 82 76 L 90 64 Z" fill={p.fin} opacity="0.9" />
      <path d="M110 61 L 122 72 L 128 58 Z" fill={p.fin} opacity="0.9" />

      {/* Body */}
      <path d={body} fill={`url(#${id}-fw-fill)`} />

      <g clipPath={`url(#${id}-fw-clip)`}>
        {/* Rainbow trout pink lateral stripe */}
        {species === "RainbowTrout" && (
          <path d="M24 44 Q 88 38, 152 44" stroke="#df6f8b" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.62" />
        )}
        {/* Cutthroat crimson jaw slash */}
        {species === "Cutthroat" && (
          <path d="M16 53 L 34 55" stroke="#d63b2f" strokeWidth="3.6" strokeLinecap="round" />
        )}
        {/* Kokanee subtle blue-silver sheen */}
        {species === "Kokanee" && (
          <path d="M30 42 Q 90 36, 150 42" stroke="#9ac6de" strokeWidth="5" fill="none" opacity="0.45" />
        )}
        {/* Largemouth bass dark horizontal lateral band */}
        {species === "LargemouthBass" && (
          <path d="M34 44 L 54 41 L 72 45 L 92 40 L 114 44 L 138 42 L 154 44" stroke="#1e311b" strokeWidth="6.5" strokeLinecap="round" fill="none" opacity="0.72" />
        )}
        {/* Smallmouth bass vertical tiger bars */}
        {species === "SmallmouthBass" &&
          [56, 72, 88, 104, 120, 136].map((x) => (
            <path key={x} d={`M${x} 20 C ${x + 3} 34, ${x - 2} 46, ${x + 2} 58`} stroke="#453719" strokeWidth="4.5" fill="none" opacity="0.62" />
          ))}
        {/* Yellow perch dark saddle bars */}
        {species === "Perch" &&
          [54, 70, 86, 102, 118, 134].map((x) => (
            <path key={x} d={`M${x} 18 L ${x + 2} 54`} stroke="#252814" strokeWidth="6" strokeLinecap="round" opacity="0.72" />
          ))}
        {/* Sunfish turquoise cheek stripes & orange spots */}
        {species === "Sunfish" && (
          <>
            <path d="M20 46 Q 28 43, 36 47 M22 52 Q 30 49, 38 53" stroke="#2cb5c0" strokeWidth="2.2" fill="none" />
            {[58, 74, 90, 106, 120].map((x) => (
              <circle key={x} cx={x} cy={38 + (x % 3) * 5} r="2.2" fill="#e07428" opacity="0.85" />
            ))}
          </>
        )}
      </g>

      {/* Spots for Rainbow & Cutthroat */}
      {(species === "RainbowTrout" || species === "Cutthroat") &&
        [
          [54, 28], [66, 25], [78, 29], [90, 25], [104, 28], [116, 32],
          [130, 35], [144, 38], [160, 34], [166, 44], [160, 52],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={species === "Cutthroat" ? 1.8 : 1.5} fill="#18221c" opacity="0.85" />
        ))}

      {/* Gill plate & pectoral fin */}
      <path d="M36 31 C 42 40, 42 50, 36 58" stroke="#1d2a24" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      {species === "Sunfish" && (
        <>
          <circle cx="40" cy="43" r="3.2" fill="#111815" />
          <circle cx="42.4" cy="43" r="1.5" fill="#dc2626" />
        </>
      )}
      <path d="M34 52 L 46 62 L 48 52 Z" fill={p.fin} opacity="0.75" />

      {/* Mouth & eye */}
      <path d={species === "LargemouthBass" ? "M6 46 L 26 50" : "M6 44 L 21 47"} stroke="#1d2a24" strokeWidth="1.5" />
      <circle cx="20" cy="39" r="2.7" fill={species === "SmallmouthBass" ? "#b45309" : "#101814"} />
      <circle cx="20.8" cy="38.3" r="0.9" fill="#fff" />
    </svg>
  );
}

function AdiposeFigure({ language }: { language: Language }) {
  return (
    <svg className="adipose-figure" viewBox="0 -6 200 90" role="img" aria-label={copy[language].fin}>
      <path d="M74 23 L 86 8 L 100 23 Z" fill="#9aa8a1" />
      <path d="M122 29 Q 128 19 134 30 Z" fill="#f0a020" />
      <path d="M74 65 L 82 75 L 90 65 Z" fill="#9aa8a1" />
      <path d="M112 61 L 122 71 L 128 58 Z" fill="#9aa8a1" />
      <path d={bodyPath} fill="#c7d1cc" />
      <circle cx="20" cy="39" r="2.6" fill="#4f665f" />
      <circle cx="128" cy="25" r="11" fill="none" stroke="#f0a020" strokeWidth="2" strokeDasharray="4 3" />
      <text x="128" y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#9a5a0a">
        {language === "zh" ? "脂鳍" : "Adipose fin"}
      </text>
    </svg>
  );
}

const listJoin = (language: Language) => (language === "zh" ? "、" : ", ");

function describeLimit(limit: Limit, species: Salmon, lengthCm: number | undefined, language: Language) {
  const name = speciesName[language][species];
  if (language === "zh") {
    const parts = [`每日最多保留 ${limit.daily} 条${name}`];
    if (limit.markedOnly && limit.unmarkedMax !== undefined) parts.push(`其中无孵化场标记的最多 ${limit.unmarkedMax} 条`);
    else if (limit.markedOnly) parts.push("须有孵化场标记");
    if (limit.over && limit.over.max > 0) parts.push(`其中超过 ${limit.over.cm} 厘米的最多 ${limit.over.max} 条`);
    if (limit.over?.max === 0) parts.push(`不得超过 ${limit.over.cm} 厘米`);
    if (limit.maxCm !== undefined) parts.push(`不得超过 ${limit.maxCm} 厘米`);
    let text = `${parts.join("，")}。`;
    if (limit.over && limit.over.max > 0 && lengthCm !== undefined && lengthCm > limit.over.cm) {
      text += `这条超过 ${limit.over.cm} 厘米，计入「超过 ${limit.over.cm} 厘米」的名额。`;
    }
    return text;
  }
  const parts = [`Up to ${limit.daily} ${name} per day`];
  if (limit.markedOnly && limit.unmarkedMax !== undefined) parts.push(`no more than ${limit.unmarkedMax} unmarked`);
  else if (limit.markedOnly) parts.push("hatchery-marked only");
  if (limit.over && limit.over.max > 0) parts.push(`only ${limit.over.max} over ${limit.over.cm} cm`);
  if (limit.over?.max === 0) parts.push(`none over ${limit.over.cm} cm`);
  if (limit.maxCm !== undefined) parts.push(`none over ${limit.maxCm} cm`);
  let text = `${parts.join(", ")}.`;
  if (limit.over && limit.over.max > 0 && lengthCm !== undefined && lengthCm > limit.over.cm) {
    text += ` This one is over ${limit.over.cm} cm and counts toward that allowance.`;
  }
  return text;
}

function explain(verdict: Verdict, species: Salmon, fin: FinClip | undefined, lengthCm: number | undefined, language: Language) {
  const name = speciesName[language][species];
  const zh = language === "zh";
  switch (verdict.kind) {
    case "retain":
      return describeLimit(verdict.limit, species, lengthCm, language);
    case "closed":
      if (verdict.rule.species.includes("All")) {
        return zh ? "今天这里禁止垂钓三文鱼。" : "Salmon fishing is closed here today.";
      }
      return zh ? `今天这里禁钓${name}，误钓须立即放生。` : `Fishing for ${name} is closed here today; release any you hook.`;
    case "needs":
      return verdict.field === "fin" ? copy[language].needsFin : copy[language].needsLength;
    case "manual":
      return copy[language].manualBody;
    case "release":
      switch (verdict.reason) {
        case "rule":
          return zh ? `今天这里的${name}只能钓获即放。` : `${name} are catch-and-release here today.`;
        case "none":
          return zh ? `今天这里没有允许保留${name}的规定。` : `Nothing lets you keep ${name} here today.`;
        case "pending":
          return zh ? `DFO 尚未公布这里${name}的规定，按不得保留处理。` : `DFO has not announced ${name} rules here yet, so it may not be kept.`;
        case "zero":
          return zh ? "这里的每日限额为 0。" : "The daily limit here is zero.";
        case "unmarked":
          return fin === "unsure"
            ? zh
              ? `这里只允许保留有孵化场标记的${name}。看不清脂鳍时按野生鱼处理。`
              : `Only hatchery-marked ${name} may be kept here. A fin you cannot check counts as wild.`
            : zh
              ? `这里只允许保留有孵化场标记（脂鳍已剪）的${name}。`
              : `Only hatchery-marked (adipose-clipped) ${name} may be kept here.`;
        case "undersize":
          return zh ? `本区保留的${name}须达 ${verdict.cm} 厘米以上。` : `Retained ${name} must be at least ${verdict.cm} cm in this region.`;
        case "oversize":
          return zh
            ? `这里保留的${name}不得超过 ${verdict.cm} 厘米${lengthCm !== undefined ? `，这条 ${lengthCm} 厘米` : ""}。`
            : `${name} kept here may not exceed ${verdict.cm} cm${lengthCm !== undefined ? `; this one is ${lengthCm} cm` : ""}.`;
      }
  }
}

function verdictRules(verdict: Verdict): FishingRule[] {
  if (verdict.kind === "manual") return verdict.rules;
  if ("rule" in verdict && verdict.rule) return [verdict.rule];
  return [];
}

const verdictTone = (verdict: Verdict) =>
  verdict.kind === "retain" ? "retain" : verdict.kind === "release" ? "release" : verdict.kind === "closed" ? "closed" : "pending";

function VerdictIcon({ kind }: { kind: Verdict["kind"] }) {
  switch (kind) {
    case "retain":
      return <CheckCircle2 size={22} />;
    case "release":
      return <TriangleAlert size={22} />;
    case "closed":
      return <Ban size={22} />;
    default:
      return <HelpCircle size={22} />;
  }
}

function RuleCitation({ rule, language }: { rule: FishingRule; language: Language }) {
  return (
    <li>
      <span>{rule.species.map((name) => speciesName[language][name]).join(listJoin(language))} · {rule.season[language]}{rule.stretch && ` · ${rule.stretch[language]}`}</span>
      <strong>{rule.regulation[language]}</strong>
      <NoticeDetails rule={rule} language={language} />
    </li>
  );
}

const shorten = (text: string, max = 70) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export default function CatchChecker({
  language,
  initialSpot,
  initialLake,
  initialRegionId,
  onClose,
}: {
  language: Language;
  initialSpot: FishingSpot | null;
  initialLake?: LakeSpot | null;
  initialRegionId: string;
  onClose: () => void;
}) {
  const text = copy[language];
  const [today] = useState(() => new Date());
  const [regionId, setRegionId] = useState(initialLake?.region ?? initialSpot?.region ?? initialRegionId);
  const [spotId, setSpotId] = useState(initialLake?.id ?? initialSpot?.id ?? "");
  const [editingSpot, setEditingSpot] = useState(!initialSpot && !initialLake);
  const [speciesTab, setSpeciesTab] = useState<"salmon" | "lake">(initialLake ? "lake" : "salmon");
  const [species, setSpecies] = useState<LoggableSpecies | "other" | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [finHelpOpen, setFinHelpOpen] = useState(false);
  const [fin, setFin] = useState<FinClip | undefined>();
  const [length, setLength] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const closeMeasure = useCallback(() => setMeasuring(false), []);
  // The length the photo gave, so a hand-typed length gets no photo warning.
  const [measuredCm, setMeasuredCm] = useState<number | null>(null);
  // Which answers were saved, so changing any of them offers a fresh save.
  const [saved, setSaved] = useState<{ key: string; kept: boolean; shared: boolean; wantedShare: boolean } | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "failed" | "need-name">("idle");
  const [shareOn, setShareOn] = useState(false);
  const nickname = useNickname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo);
  }, [photo]);

  const regionSpots = useMemo(
    () =>
      fishingSpots
        .filter((spot) => spot.region === regionId)
        .sort((a, b) =>
          a.water[language].localeCompare(b.water[language], language === "zh" ? "zh-CN" : "en-CA") ||
          a.area[language].localeCompare(b.area[language]),
        ),
    [language, regionId],
  );
  const regionLakes = useMemo(
    () =>
      lakeSpots
        .filter((lake) => lake.region === regionId)
        .sort((a, b) => a.water[language].localeCompare(b.water[language], language === "zh" ? "zh-CN" : "en-CA")),
    [language, regionId],
  );
  const spot = regionSpots.find((item) => item.id === spotId) ?? null;
  const lake = regionLakes.find((item) => item.id === spotId) ?? null;
  const activeWater = spot
    ? { id: spot.id, region: spot.region, name: spot.water.en, sub: spot.area[language] }
    : lake
      ? { id: lake.id, region: lake.region, name: lake.water[language], sub: lake.town[language] }
      : null;
  const region = regionById(regionId);

  const ordered = useMemo(() => {
    const named = spot ? listedSpecies(spot) : [];
    return [...named, ...salmonSpecies.filter((item) => !named.includes(item))].map((item) => ({
      species: item,
      named: !spot || named.includes(item) || spot.rules.some((rule) => rule.species.includes("All")),
    }));
  }, [spot]);

  const lengthCm = length.trim() === "" ? undefined : Number(length);
  const salmon = species && salmonSpecies.includes(species as Salmon) ? (species as Salmon) : null;
  const freshwater =
    species && freshwaterSpecies.includes(species as FreshwaterSpecies) ? (species as FreshwaterSpecies) : null;
  const result = spot && salmon ? checkCatch(spot, { species: salmon, fin, lengthCm }, today) : null;
  const closeToLimit =
    spot && salmon && result && lengthCm !== undefined && lengthCm === measuredCm
      ? nearLimit(lengthCm, lengthLimits(spot, salmon, result.verdict))
      : null;
  const answersKey = `${spotId}|${species}|${fin ?? ""}|${length}|${photo ?? ""}`;
  const savedNow = saved?.key === answersKey ? saved : null;
  const rulesList = result ? verdictRules(result.verdict) : [];

  const changeRegion = (next: string) => {
    setRegionId(next);
    setSpotId("");
  };

  const pickPhotoFile = (file: File | undefined, openMeasureAfter = false) => {
    if (!file) return;
    setPhoto(URL.createObjectURL(file));
    if (openMeasureAfter) {
      setMeasuring(true);
    } else if (salmon) {
      setGuideOpen(true);
    }
  };

  const save = async (kept: boolean) => {
    const chosenSpecies = salmon ?? freshwater;
    if (!activeWater || !chosenSpecies) return;
    const name = nickname.trim();
    if (shareOn && salmon && !name) {
      setSaveState("need-name");
      return;
    }
    setSaveState("saving");
    try {
      const id = newId();
      const createdAt = new Date().toISOString();
      const lengthValue = lengthCm !== undefined && Number.isFinite(lengthCm) && lengthCm > 0 ? lengthCm : undefined;
      const actor = (await currentAccountId()) ?? deviceId();
      let shared = false;
      if (shareOn && salmon && spot) {
        setStoredNickname(name);
        shared = await shareCatch({
          id,
          deviceId: actor,
          nickname: name,
          species: salmon,
          lengthCm: lengthValue,
          spotId: spot.id,
          region: spot.region,
          kept,
          createdAt,
        });
      }
      const record = {
        id,
        createdAt,
        region: activeWater.region,
        spotId: activeWater.id,
        species: chosenSpecies,
        fin: salmon ? fin : undefined,
        lengthCm: lengthValue,
        kept,
        photo: photo ? await shrinkPhoto(photo) : undefined,
        shared,
        ...(shared ? { deviceId: actor } : {}),
      };
      await addCatch(record);
      // The private log syncs even when the public board was left unchecked.
      void pushRecord(record);
      if (record.photo) void pushPhoto(record.id, record.photo);
      setSaved({ key: answersKey, kept, shared, wantedShare: Boolean(shareOn && salmon) });
      setSaveState("idle");
    } catch {
      setSaveState("failed");
    }
  };

  return (
    <div className="catch-backdrop" onClick={onClose}>
      <section
        className="catch-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="catch-head">
          <div>
            <span><Fish size={14} />{text.eyebrow}</span>
            <h2 id={titleId}>{text.title}</h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={text.close}><X size={18} /></button>
        </header>

        <div className="catch-body">
          {/* Compact Location Bar */}
          <section className="catch-location-bar">
            {activeWater && !editingSpot ? (
              <div className="catch-location-summary">
                <div className="catch-location-info">
                  <MapPin size={16} />
                  <div>
                    <strong>{activeWater.name}</strong>
                    <span>
                      {language === "zh" ? `第 ${region.id} 区` : `Region ${region.id}`}
                      {activeWater.sub ? ` · ${shorten(activeWater.sub, 46)}` : ""}
                    </span>
                  </div>
                </div>
                <button type="button" className="catch-location-toggle" onClick={() => setEditingSpot(true)}>
                  {text.changePlace}
                </button>
              </div>
            ) : (
              <div className="catch-location-editor">
                <div className="catch-location-editor-head">
                  <span><MapPin size={14} />{text.place}</span>
                  {activeWater && (
                    <button type="button" className="catch-location-toggle" onClick={() => setEditingSpot(false)}>
                      {text.donePlace}
                    </button>
                  )}
                </div>
                <div className="catch-location-fields">
                  <label className="catch-field">
                    <span>{text.region}</span>
                    <select value={regionId} onChange={(event) => changeRegion(event.target.value)}>
                      {regions.map((item) => (
                        <option key={item.id} value={item.id}>
                          {`${language === "zh" ? `第 ${item.id} 区` : `Region ${item.id}`} · ${item.name[language]}`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="catch-field">
                    <span>{text.water}</span>
                    <select
                      value={spotId}
                      onChange={(event) => {
                        const val = event.target.value;
                        setSpotId(val);
                        if (val) {
                          setEditingSpot(false);
                          if (regionLakes.some((l) => l.id === val)) setSpeciesTab("lake");
                        }
                      }}
                      data-catch-spot
                    >
                      <option value="">{text.pickWater}</option>
                      {regionSpots.length > 0 && (
                        <optgroup label={language === "zh" ? "河流 · DFO 三文鱼" : "Rivers · DFO Salmon"}>
                          {regionSpots.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.area[language] ? `${item.water.en} · ${shorten(item.area[language])}` : item.water.en}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {regionLakes.length > 0 && (
                        <optgroup label={language === "zh" ? "湖泊 · 虹鳟 / 鲈鱼" : "Lakes · Trout & Bass"}>
                          {regionLakes.map((item) => (
                            <option key={item.id} value={item.id}>
                              {`${item.water.en} · ${item.town[language]}`}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Step 1: Species Picker + Optional Photo */}
          <section className="catch-step">
            <div className="catch-step-head">
              <h3>{text.species}</h3>
              <div className="catch-photo-actions">
                <label className="catch-photo-pill">
                  <Camera size={14} />
                  <span>{photo ? text.retakePhoto : text.addPhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(event) => pickPhotoFile(event.target.files?.[0])}
                  />
                </label>
                {photo && (
                  <button
                    type="button"
                    className="catch-photo-clear"
                    onClick={() => setPhoto(null)}
                    aria-label={text.removePhoto}
                    title={text.removePhoto}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {photo && !salmon && (
              <div className="catch-photo-preview">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL, never optimised or uploaded */}
                <img className="catch-photo" src={photo} alt={text.yourPhoto} />
                <p className="catch-note">{text.photoNote}</p>
              </div>
            )}

            <div className="catch-species-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={speciesTab === "salmon"}
                className={speciesTab === "salmon" ? "is-active" : ""}
                onClick={() => {
                  setSpeciesTab("salmon");
                  setSpecies(null);
                }}
              >
                {language === "zh" ? "三文鱼（5 种）" : "Salmon (5)"}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={speciesTab === "lake"}
                className={speciesTab === "lake" ? "is-active" : ""}
                onClick={() => {
                  setSpeciesTab("lake");
                  setSpecies(null);
                }}
              >
                {language === "zh" ? "湖泊鱼种（7 种）" : "Lake fish (7)"}
              </button>
            </div>

            {speciesTab === "salmon" ? (
              <div className="species-grid">
                {ordered.map(({ species: item, named }) => (
                  <button
                    type="button"
                    key={item}
                    className={`species-card${species === item ? " is-active" : ""}${named ? "" : " is-unlisted"}`}
                    aria-pressed={species === item}
                    onClick={() => setSpecies(item)}
                    data-species={item}
                  >
                    {species === item && <span className="species-check"><Check size={12} /></span>}
                    <SalmonFigure species={item} />
                    <strong>{speciesName[language][item]}</strong>
                    {language === "zh" && <small>{speciesName.en[item]}</small>}
                    {!named && <em>{text.notListed}</em>}
                  </button>
                ))}
                <button
                  type="button"
                  className={`species-card species-other${species === "other" ? " is-active" : ""}`}
                  aria-pressed={species === "other"}
                  onClick={() => setSpecies("other")}
                  data-species="other"
                >
                  <ShieldAlert size={20} />
                  <strong>{text.other}</strong>
                </button>
              </div>
            ) : (
              <div className="species-grid is-lake-grid">
                {freshwaterSpecies.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`species-card${species === item ? " is-active" : ""}`}
                    aria-pressed={species === item}
                    onClick={() => setSpecies(item)}
                    data-species={item}
                  >
                    {species === item && <span className="species-check"><Check size={12} /></span>}
                    <FreshwaterFigure species={item} />
                    <strong>{lakeSpeciesName[language][item]}</strong>
                    {language === "zh" && <small>{lakeSpeciesName.en[item]}</small>}
                  </button>
                ))}
              </div>
            )}

            {freshwater && !activeWater && (
              <p className="catch-note">
                {language === "zh" ? "请先在上方选择水域（河流或湖泊），再查看该鱼种的规定。" : "Choose a river or lake above to see the rules for this species."}
              </p>
            )}

            {freshwater && activeWater && (
              <section className="catch-verdict verdict-retain" aria-live="polite">
                <div className="catch-verdict-head">
                  <span className="catch-verdict-icon"><CheckCircle2 size={22} /></span>
                  <div>
                    <strong>{lakeSpeciesName[language][freshwater]}</strong>
                    <p>
                      {freshwater === "RainbowTrout" || freshwater === "Cutthroat"
                        ? language === "zh"
                          ? "BC 第 2 区湖泊默认每日最多保留 4 条鳟鱼（其中超过 50 厘米最多 1 条）；具体湖泊如有特例以省政府 Synopsis 为准。"
                          : "Region 2 lakes default: up to 4 trout/char per day (max 1 over 50 cm). Check BC Synopsis for lake-specific exceptions."
                        : freshwater === "Kokanee"
                          ? language === "zh"
                            ? "BC 第 2 区科卡尼通常每日最多 2 条，出发前请核对 BC 省 Synopsis 对应湖泊规定。"
                            : "Region 2 default is typically 2 kokanee/day; confirm lake-specific exceptions in the BC Synopsis."
                          : language === "zh"
                            ? "第 2 区湖泊鲈鱼与温水鱼通常无每日数量上限；带走前请确认该湖有无特殊规定。"
                            : "Bass and panfish generally have no daily quota in Region 2 lakes; verify lake-specific notes before keeping."}
                    </p>
                  </div>
                </div>
                {lake?.specialRules && lake.specialRules.length > 0 && (
                  <ul className="catch-lake-notes">
                    {lake.specialRules.map((r) => <li key={r.en}>{r[language]}</li>)}
                  </ul>
                )}
                <div className="catch-lake-length">
                  <label className="catch-field">
                    <span>{text.length}</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="1"
                      max="199"
                      step="0.5"
                      value={length}
                      onChange={(event) => setLength(event.target.value)}
                      placeholder={language === "zh" ? "选填（厘米）" : "Optional (cm)"}
                    />
                  </label>
                </div>
                <div className="catch-log-actions">
                  {savedNow ? (
                    <p className="catch-log-saved">
                      <Check size={15} />
                      {savedNow.kept
                        ? language === "zh" ? "已记入渔获日志（带走）" : "Saved to catch log (kept)"
                        : language === "zh" ? "已记入渔获日志（放生）" : "Saved to catch log (released)"}
                      <Link href="/log">{language === "zh" ? "查看日志" : "Open log"}</Link>
                    </p>
                  ) : (
                    <>
                      <button type="button" className="catch-save-kept" onClick={() => save(true)} disabled={saveState === "saving"}>
                        {language === "zh" ? "记为带走" : "Log as kept"}
                      </button>
                      <button type="button" className="catch-save-released" onClick={() => save(false)} disabled={saveState === "saving"}>
                        {language === "zh" ? "记为放生" : "Log as released"}
                      </button>
                    </>
                  )}
                </div>
                <a className="catch-official-link" href={BC_SYNOPSIS_REGION2_URL} target="_blank" rel="noreferrer">
                  {language === "zh" ? "查看 BC 省淡水法规原文" : "View BC Freshwater Regulations"}
                  <ExternalLink size={13} />
                </a>
              </section>
            )}

            {salmon && (
              <div className={`species-guide-wrap${guideOpen ? " is-open" : ""}`}>
                <button
                  type="button"
                  className="species-guide-toggle"
                  onClick={() => setGuideOpen((open) => !open)}
                  aria-expanded={guideOpen}
                >
                  <span>
                    <b>{text.idGuide}</b>
                    {!guideOpen && <small>{guide[salmon][0][language]}</small>}
                  </span>
                  <ChevronDown size={15} />
                </button>
                {guideOpen && (
                  <div className="species-guide">
                    <div className="species-guide-art">
                      <SalmonFigure species={salmon} detailed />
                      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL */}
                      {photo && <img src={photo} alt={text.yourPhoto} />}
                    </div>
                    <ul>
                      {guide[salmon].map((point) => <li key={point.en}>{point[language]}</li>)}
                    </ul>
                    {photo && <p className="catch-note">{text.photoNote}</p>}
                  </div>
                )}
              </div>
            )}

            {species === "other" && (
              <div className="species-guide is-other">
                <p>{text.otherBody}</p>
                <a href={provincialRegulations} target="_blank" rel="noreferrer">{text.otherLink}<ExternalLink size={13} /></a>
              </div>
            )}
          </section>

          {/* Step 2: Dynamic Follow-up (Only when DFO rule requires Fin or Length) */}
          {(result?.asks.fin || result?.asks.length) && (
            <section className="catch-step catch-followup">
              <h3>{text.quickCheck}</h3>

              {result.asks.fin && (
                <div className="catch-subquestion">
                  <div className="catch-subquestion-head">
                    <span>{text.fin}</span>
                    <button
                      type="button"
                      className="catch-help-toggle"
                      onClick={() => setFinHelpOpen((open) => !open)}
                      aria-expanded={finHelpOpen}
                    >
                      {text.finWhere}
                    </button>
                  </div>
                  {(finHelpOpen || !fin) && (
                    <div className="catch-fin-help">
                      <AdiposeFigure language={language} />
                      <p className="catch-note">{text.finHint}</p>
                    </div>
                  )}
                  <div className="choice-row" role="group" aria-label={text.fin}>
                    {(["clipped", "intact", "unsure"] as const).map((option) => (
                      <button
                        type="button"
                        key={option}
                        className={fin === option ? "is-active" : ""}
                        aria-pressed={fin === option}
                        onClick={() => setFin(option)}
                        data-fin={option}
                      >
                        {text[option]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {result.asks.length && (
                <div className="catch-subquestion">
                  <div className="catch-subquestion-head">
                    <span>{text.length}</span>
                  </div>
                  <div className="catch-length-row">
                    <label className="catch-length">
                      <Ruler size={17} />
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="150"
                        step="0.5"
                        placeholder={text.lengthPlaceholder}
                        value={length}
                        onChange={(event) => {
                          setLength(event.target.value);
                          setMeasuredCm(null);
                        }}
                        aria-label={text.length}
                        data-catch-length
                      />
                      <span>cm</span>
                    </label>
                    {photo ? (
                      <button
                        type="button"
                        className="catch-measure-button"
                        onClick={() => setMeasuring(true)}
                        data-catch-measure
                      >
                        <Ruler size={15} />{text.measure}
                      </button>
                    ) : (
                      <label className="catch-measure-button">
                        <Camera size={15} />
                        <span>{text.photoMeasureQuick}</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(event) => pickPhotoFile(event.target.files?.[0], true)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Live Verdict Card */}
          {speciesTab === "salmon" && species !== "other" && (
            <section
              className={`catch-verdict tone-${result ? verdictTone(result.verdict) : "idle"}`}
              aria-live="polite"
              data-verdict={result?.verdict.kind ?? "idle"}
            >
              {!spot ? (
                <p className="catch-verdict-empty">{text.chooseWater}</p>
              ) : !result || !salmon ? (
                <p className="catch-verdict-empty">{text.chooseSpecies}</p>
              ) : (
                <>
                  <div className="catch-verdict-head">
                    <span className="catch-verdict-icon"><VerdictIcon kind={result.verdict.kind} /></span>
                    <div>
                      <span className="catch-verdict-label">{text.verdict}</span>
                      <strong>{text[result.verdict.kind]}</strong>
                    </div>
                  </div>
                  <p className="catch-verdict-explain">{explain(result.verdict, salmon, fin, lengthCm, language)}</p>
                  {closeToLimit !== null && (
                    <p className="catch-measure-warning" data-catch-near-limit><TriangleAlert size={15} />{text.nearLimit(closeToLimit)}</p>
                  )}
                  {result.verdict.kind === "retain" && <p className="catch-tally">{text.tally}</p>}
                  {(rulesList.length > 0 || result.gear.length > 0) && (
                    <details className="catch-basis-details" open={result.verdict.kind === "manual"}>
                      <summary>
                        <span>{text.basis}</span>
                        <ChevronDown size={14} />
                      </summary>
                      <div className="catch-basis-body">
                        {rulesList.length > 0 && (
                          <div className="catch-basis">
                            <ul>{rulesList.map((rule, index) => <RuleCitation key={index} rule={rule} language={language} />)}</ul>
                          </div>
                        )}
                        {result.gear.length > 0 && (
                          <div className="catch-basis">
                            <span>{text.gear}</span>
                            <ul>{result.gear.map((rule, index) => <RuleCitation key={index} rule={rule} language={language} />)}</ul>
                          </div>
                        )}
                      </div>
                    </details>
                  )}
                </>
              )}
              <a className="catch-official" href={`${region.sourceUrl}${spot?.sourceAnchor ? `#${spot.sourceAnchor}` : ""}`} target="_blank" rel="noreferrer">
                {text.official}<ExternalLink size={13} />
              </a>
            </section>
          )}

          {/* One-Tap Quick Log */}
          {spot && salmon && result && (
            <section className="catch-step catch-log" data-catch-log>
              <h3><NotebookPen size={16} />{text.logTitle}</h3>
              {savedNow ? (
                <div className="catch-log-done">
                  <p className="catch-log-saved">
                    <Check size={16} />
                    <span>{savedNow.shared ? text.logSavedShared : savedNow.wantedShare ? text.logShareFailed : text.logSaved}</span>
                    <Link href="/log">{text.logView}</Link>
                  </p>
                  {savedNow.kept && <p className="catch-note">{text.logRecord}</p>}
                </div>
              ) : (
                <>
                  {/* Only a fish the rules let you keep can be logged as kept. */}
                  <div className="choice-row catch-log-choices">
                    {result.verdict.kind === "retain" && (
                      <button type="button" onClick={() => save(true)} disabled={saveState === "saving"} data-catch-save="kept" className="catch-save-kept">
                        {text.logKept}
                      </button>
                    )}
                    <button type="button" onClick={() => save(false)} disabled={saveState === "saving"} data-catch-save="released" className="catch-save-released">
                      {text.logReleased}
                    </button>
                  </div>
                  <label className="catch-share">
                    <input type="checkbox" checked={shareOn} onChange={(event) => setShareOn(event.target.checked)} data-catch-share />
                    <span>{text.shareToggle}</span>
                  </label>
                  {shareOn && (
                    <div className="catch-share-extra">
                      <label className="catch-field">
                        <span>{text.nickname}</span>
                        <input
                          value={nickname}
                          maxLength={24}
                          placeholder={text.nicknamePlaceholder}
                          onChange={(event) => setStoredNickname(event.target.value)}
                        />
                      </label>
                      <p className="catch-note">{text.shareNote}</p>
                    </div>
                  )}
                  {(saveState === "failed" || saveState === "need-name") && (
                    <p className="catch-save-error">{saveState === "failed" ? text.logFailed : text.needName}</p>
                  )}
                </>
              )}
            </section>
          )}

          <p className="catch-disclaimer"><ShieldAlert size={14} />{text.disclaimer}</p>
        </div>
      </section>
      {measuring && photo && (
        <PhotoMeasure
          photo={photo}
          language={language}
          onClose={closeMeasure}
          onUse={(cm) => {
            setLength(String(cm));
            setMeasuredCm(cm);
            setMeasuring(false);
          }}
        />
      )}
    </div>
  );
}
