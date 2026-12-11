import type { LocalizedText } from "./fishing-data";

const t = (zh: string, en: string): LocalizedText => ({ zh, en });

// The tokens are what let the posts open without a login wall.
export const tipNotes = [
  {
    href: "https://www.xiaohongshu.com/explore/6ae2d64d000000001400c400?xsec_token=ABaXCRZM-OGiXpOiykhyO_URnRphkMxdYJmr_mQSG6P7E=&xsec_source=pc_user",
    title: t("鱼证办对，规矩搞懂", "Get the licence right, and the rules straight"),
    about: t("办证、留鱼登记、认鱼、河边用语。图和原文都在笔记里。", "Licence, recording a fish, telling species apart, river English. The pictures and the original text are in the note."),
  },
  {
    href: "https://www.xiaohongshu.com/explore/6ae4cd16000000001901dc00?xsec_token=AB2ESHp-PVaBO8LKPUHaeFtonuDSyQHOOzB-HcZFAECCk=&xsec_source=pc_user",
    title: t("Vedder钓位怎么选？先看清浊", "Picking a Vedder spot starts with clear or stained"),
    about: t("到了河边先看清还是浑，再选时间和钓位。配图在笔记里。", "At the river, look at the colour first, then the time and the spot. The pictures are in the note."),
  },
];

export type LakeTipSection = {
  id: string;
  badge: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  points: LocalizedText[];
};

export const lakeTips: LakeTipSection[] = [
  {
    id: "stocked-trout",
    badge: t("湖钓虹鳟 · 放鱼湖", "Stocked Rainbow Trout"),
    title: t("放鱼湖岸钓虹鳟：抓准放鱼窗口与水层", "Shore fishing stocked lakes: timing and rigs"),
    summary: t(
      "GoFishBC 放流「成鱼（Catchable）」后的 1–3 周开口最好，清晨与黄昏最容易在岸边与栈桥连口。",
      "The first 1–3 weeks after a GoFishBC catchable release are prime; dawn and dusk bring trout close to docks and shorelines.",
    ),
    points: [
      t("沉底浮起（Carolina + PowerBait）：铅坠沉底，40–60 cm 子线配浮水鱼饵或棉花糖，让饵漂离水底水草。", "Bottom rig with PowerBait: sliding sinker + 40–60 cm leader so floating bait hovers just above weeds."),
      t("浮漂钓法：单钩挂蚯蚓、小虾或软虫，水深调 1–2 米，适合 Lafarge、Rice、Como 等有栈桥的城市湖。", "Bobber rig: single hook with worm or small jig suspended 1–2 m down — ideal off piers at Lafarge, Rice, or Como."),
      t("亮片/小路亚：1/8–1/4 oz 小勺（Spoon）或旋转亮片（Spinner），慢收停顿，风起或阴天效果最好。", "Light spoons & spinners (1/8–1/4 oz): slow retrieve with pauses, especially effective with a light chop."),
    ],
  },
  {
    id: "bass-warmwater",
    badge: t("湖钓鲈鱼 · 温水湖", "Largemouth & Smallmouth Bass"),
    title: t("大温鲈鱼入门：找水草、栈桥与岩石陡岸", "Lower Mainland bass: weeds, docks, and rocky drop-offs"),
    summary: t(
      "5 月底至 9 月水温升高后鲈鱼最活跃。大口鲈鱼偏爱睡莲与水草区（如 Deer Lake、Hatzic、Burnaby Lake），小口鲈鱼偏爱清澈石底（如 Cultus Lake）。",
      "Bass peak from late May through September. Look for largemouth around lily pads and docks (Deer, Hatzic, Burnaby Lake) and smallmouth on rocky drop-offs (Cultus Lake).",
    ),
    points: [
      t("Wacky Rig（无铅软虫）：4–5 寸 Senko 从中间挂钩，抛到睡莲边缘自由下沉，新手最容易中鱼。", "Wacky-rigged 4–5\" Senko: pitch beside lily pads or docks and let it flutter down on slack line."),
      t("防挂底 Texas Rig：草密处用子弹铅 + 藏钩尖软虫，顺着草缝轻跳。", "Weedless Texas rig: bullet weight + hidden hook point for working thick pads and submerged wood."),
      t("早晚水面系：清晨和日落用波扒（Popper）或雷蛙（Frog）贴草边抽停，视觉冲击力极强。", "Topwater at dawn/dusk: poppers or hollow-body frogs paused along weed edges draw explosive strikes."),
    ],
  },
];
