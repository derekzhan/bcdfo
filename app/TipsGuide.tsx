"use client";

import Link from "next/link";
import { ExternalLink, Languages } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { lakeTips, tipNotes } from "./tips-content";
import { useLanguage } from "./use-language";

const copy = {
  zh: {
    eyebrow: "钓友笔记 · 不是 DFO 规定",
    brand: "BC 钓鱼地图",
    title: "钓法指南",
    lead: "涵盖河流三文鱼笔记与大温放鱼湖虹鳟、鲈鱼实用入门。能不能钓、能不能留，回来看地图上的官方规定。",
    salmonSection: "河流三文鱼 · 钓友笔记",
    lakeSection: "湖泊垂钓 · 虹鳟与鲈鱼入门",
    back: "地图",
    open: "打开原文",
  },
  en: {
    eyebrow: "Anglers' notes · not a DFO rule",
    brand: "BC Fishing Map",
    title: "How to fish",
    lead: "River salmon notes plus practical shore guides for Lower Mainland stocked rainbow trout and bass lakes. Always verify limits on the map.",
    salmonSection: "River salmon · Anglers' notes",
    lakeSection: "Lake fishing · Trout & bass basics",
    back: "Map",
    open: "Open the note",
  },
};

export default function TipsGuide() {
  const [language, setLanguage] = useLanguage();
  const text = copy[language];

  return (
    <main className="site-shell tips-page">
      <header className="topbar">
        <Link className="brand-lockup" href="/">
          <div className="brand-mark"><BrandLogo size={26} /></div>
          <div className="brand-copy">
            <span>{text.eyebrow}</span>
            <strong>{text.brand}</strong>
          </div>
        </Link>
        <div className="topbar-spacer" />
        <Link className="source-link" href="/">{text.back}</Link>
        <button
          className="language-button"
          type="button"
          onClick={() => setLanguage(language === "zh" ? "en" : "zh")}
          aria-label={language === "zh" ? "Switch to English" : "切换到中文"}
        >
          <Languages size={17} />
          {language === "zh" ? "EN" : "中文"}
        </button>
      </header>

      <article className="tips-article tips-jump">
        <h1>{text.title}</h1>
        <p className="tips-lead">{text.lead}</p>
        <h2 className="tips-section-title">{text.salmonSection}</h2>
        <div className="tips-notes">
          {tipNotes.map((note) => (
            <a key={note.href} className="tips-note" href={note.href} target="_blank" rel="noreferrer">
              <strong>{note.title[language]}</strong>
              <span>{note.about[language]}</span>
              <em>{text.open} <ExternalLink size={14} /></em>
            </a>
          ))}
        </div>

        <h2 className="tips-section-title">{text.lakeSection}</h2>
        <div className="lake-tips-grid">
          {lakeTips.map((guide) => (
            <section className="lake-tip-card" key={guide.id}>
              <span className="lake-tip-badge">{guide.badge[language]}</span>
              <h3>{guide.title[language]}</h3>
              <p>{guide.summary[language]}</p>
              <ul>
                {guide.points.map((pt) => (
                  <li key={pt.en}>{pt[language]}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
