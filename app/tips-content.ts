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
