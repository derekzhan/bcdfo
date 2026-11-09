"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Languages, Waves } from "lucide-react";
import type { Language } from "./fishing-data";
import { tipNotes } from "./tips-content";

const copy = {
  zh: {
    eyebrow: "钓友笔记 · 不是 DFO 规定",
    brand: "BC 三文鱼地图",
    title: "钓法",
    lead: "这两篇是 Bill 河边笔记。配图和讲法都在原文里，点开就到小红书。能不能钓、能不能留，回来看地图上的 DFO 表格。",
    back: "地图",
    open: "打开原文",
  },
  en: {
    eyebrow: "Anglers' notes · not a DFO rule",
    brand: "BC Salmon Map",
    title: "How to fish",
    lead: "Both are from Bill's River Notes. The pictures and the explanation stay in the original posts; open them on Xiaohongshu. Whether you may fish or keep a fish is the DFO table on the map.",
    back: "Map",
    open: "Open the note",
  },
};

export default function TipsGuide() {
  const [language, setLanguage] = useState<Language>("zh");
  const text = copy[language];

  useEffect(() => {
    const saved = window.localStorage.getItem("salmon-guide-language");
    if (saved === "en" || saved === "zh") setLanguage(saved);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("salmon-guide-language", language);
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  }, [language]);

  return (
    <main className="site-shell tips-page">
      <header className="topbar">
        <Link className="brand-lockup" href="/">
          <div className="brand-mark"><Waves size={21} /></div>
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
          onClick={() => setLanguage((current) => (current === "zh" ? "en" : "zh"))}
          aria-label={language === "zh" ? "Switch to English" : "切换到中文"}
        >
          <Languages size={17} />
          {language === "zh" ? "EN" : "中文"}
        </button>
      </header>

      <article className="tips-article tips-jump">
        <h1>{text.title}</h1>
        <p className="tips-lead">{text.lead}</p>
        <div className="tips-notes">
          {tipNotes.map((note) => (
            <a key={note.href} className="tips-note" href={note.href} target="_blank" rel="noreferrer">
              <strong>{note.title[language]}</strong>
              <span>{note.about[language]}</span>
              <em>{text.open} <ExternalLink size={14} /></em>
            </a>
          ))}
        </div>
      </article>
    </main>
  );
}
