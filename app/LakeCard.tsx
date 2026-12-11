"use client";

import {
  Camera,
  CalendarDays,
  ChevronDown,
  Droplets,
  ExternalLink,
  Fish,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { Language } from "./fishing-data";
import {
  BC_SYNOPSIS_REGION2_URL,
  GOFISHBC_STOCKING_URL,
  daysSince,
  isFreshlyStocked,
  lakeHasBass,
  lakeSpeciesName,
  latestCatchableStocking,
  latestStocking,
  region2ProvincialRules,
  stageLabel,
  totalStockedCount,
  type LakeSpot,
} from "./lake-data";

const lakeCopy = {
  en: {
    lakeBadge: "Lake",
    shoreFriendly: "Shore & dock friendly",
    freshStocked: "Recently stocked",
    bassTag: "Bass",
    stockedTag: "Stocked",
    residentTag: "Wild / Resident",
    details: "Lake info & stocking",
    close: "Close details",
    speciesTitle: "Fish species",
    stockingTitle: "GoFishBC stocking history",
    stockingSummary: (total: number, count: number) =>
      `${total.toLocaleString()} fish across ${count} releases (2025–2026)`,
    noStocking: "Self-sustaining / wild fishery — no recent GoFishBC trout stocking records.",
    daysAgo: (d: number) => (d === 0 ? "Today" : `${d}d ago`),
    fishUnit: "fish",
    avgSize: (g: number) => `~${g}g`,
    specialRulesTitle: "Lake-specific notes",
    provincialTitle: "BC Provincial regulations (Region 2 default)",
    navigate: "Navigate",
    gofishLink: "GoFishBC Stocking",
    synopsisLink: "BC Synopsis",
    latestRelease: (date: string, qty: number) => `Stocked ${date} · ${qty.toLocaleString()} fish`,
  },
  zh: {
    lakeBadge: "湖泊",
    shoreFriendly: "岸钓/栈桥友好",
    freshStocked: "近期放鱼",
    bassTag: "含鲈鱼",
    stockedTag: "放鱼湖",
    residentTag: "常驻/野生湖",
    details: "湖泊信息与放鱼记录",
    close: "关闭详情",
    speciesTitle: "常见鱼种",
    stockingTitle: "GoFishBC 放鱼记录",
    stockingSummary: (total: number, count: number) =>
      `2025–2026 共放流 ${count} 次，累计 ${total.toLocaleString()} 条`,
    noStocking: "该湖以常驻/野生鱼群为主，近期无 GoFishBC 放鱼记录。",
    daysAgo: (d: number) => (d === 0 ? "今天" : `${d} 天前`),
    fishUnit: "条",
    avgSize: (g: number) => `约 ${g}g`,
    specialRulesTitle: "本湖特别提示",
    provincialTitle: "BC 省淡水法规（第 2 区默认配额）",
    navigate: "导航",
    gofishLink: "GoFishBC 放鱼表",
    synopsisLink: "BC 省法规原文",
    latestRelease: (date: string, qty: number) => `${date} 放鱼 · ${qty.toLocaleString()} 条`,
  },
} as const;

export default function LakeCard({
  lake,
  index,
  language,
  isSelected,
  onToggle,
  onCheckHere,
}: {
  lake: LakeSpot;
  index: number;
  language: Language;
  isSelected: boolean;
  onToggle: () => void;
  onCheckHere: () => void;
}) {
  const text = lakeCopy[language];
  const latest = latestCatchableStocking(lake) ?? latestStocking(lake);
  const fresh = isFreshlyStocked(lake, 60);
  const hasBass = lakeHasBass(lake);
  const totalQty = totalStockedCount(lake);
  const markerTone = fresh ? "lake-fresh" : hasBass ? "lake-bass" : "lake";

  return (
    <article
      className={`water-card lake-card${isSelected ? " is-selected" : ""}`}
      data-lake={lake.id}
    >
      <button
        type="button"
        className="water-card-summary"
        onClick={onToggle}
        aria-expanded={isSelected}
      >
        <span className={`list-index marker-${markerTone}`}>
          <b>{index + 1}</b>
        </span>
        <span className="water-card-title">
          <strong>{lake.water[language]}</strong>
          <span>
            {lake.town[language]}
            {latest ? ` · ${text.latestRelease(latest.date, latest.quantity)}` : ` · ${lake.species.slice(0, 3).map((s) => lakeSpeciesName[language][s]).join(language === "zh" ? " / " : " / ")}`}
          </span>
        </span>
        <span className="card-meta">
          <span className={`status-pill status-${markerTone}`}>
            {fresh ? text.freshStocked : hasBass ? text.bassTag : lake.stocking.length > 0 ? text.stockedTag : text.residentTag}
          </span>
          <ChevronDown className="card-chevron" size={16} />
        </span>
      </button>

      {isSelected && (
        <div className="water-card-detail lake-detail">
          <div className="detail-heading">
            <span>{text.details}</span>
            <button type="button" onClick={onToggle} aria-label={text.close}>
              <X size={16} />
            </button>
          </div>

          <div className="lake-badges">
            <span className="lake-type-chip">
              <Droplets size={13} />
              {text.lakeBadge} · {lake.town[language]}
            </span>
            {lake.shoreFriendly && (
              <span className="lake-type-chip is-shore">
                <Sparkles size={13} />
                {text.shoreFriendly}
              </span>
            )}
          </div>

          {lake.summary && <p className="lake-summary">{lake.summary[language]}</p>}

          <div className="lake-section">
            <span className="lake-section-title">
              <Fish size={14} />
              {text.speciesTitle}
            </span>
            <div className="lake-species-list">
              {lake.species.map((sp) => {
                const isBass = sp === "LargemouthBass" || sp === "SmallmouthBass";
                return (
                  <span key={sp} className={`lake-species-pill${isBass ? " is-bass" : ""}`}>
                    {lakeSpeciesName[language][sp]}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="lake-section">
            <div className="lake-section-head">
              <span className="lake-section-title">
                <CalendarDays size={14} />
                {text.stockingTitle}
              </span>
              {lake.stocking.length > 0 && (
                <small>{text.stockingSummary(totalQty, lake.stocking.length)}</small>
              )}
            </div>
            {lake.stocking.length === 0 ? (
              <p className="lake-empty-stocking">{text.noStocking}</p>
            ) : (
              <ul className="stocking-timeline">
                {lake.stocking.slice(0, 6).map((ev, i) => {
                  const days = daysSince(ev.date);
                  return (
                    <li key={`${ev.date}-${ev.species}-${i}`} className={ev.stage === "catchable" ? "is-catchable" : ""}>
                      <div className="stocking-row-top">
                        <strong>{ev.date}</strong>
                        <span className={`stocking-stage is-${ev.stage}`}>
                          {stageLabel[language][ev.stage]}
                        </span>
                        {days <= 90 && <em className="stocking-ago">{text.daysAgo(days)}</em>}
                      </div>
                      <div className="stocking-row-meta">
                        <span>{lakeSpeciesName[language][ev.species]}</span>
                        <span>·</span>
                        <strong>{ev.quantity.toLocaleString()} {text.fishUnit}</strong>
                        {ev.sizeG ? <><span>·</span><span>{text.avgSize(ev.sizeG)}</span></> : null}
                        {ev.strain ? <><span>·</span><span>{ev.strain}</span></> : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {lake.specialRules && lake.specialRules.length > 0 && (
            <div className="lake-special-rules">
              <span className="lake-section-title">
                <ShieldAlert size={14} />
                {text.specialRulesTitle}
              </span>
              <ul>
                {lake.specialRules.map((rule) => (
                  <li key={rule.en}>{rule[language]}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="lake-provincial-box">
            <span className="lake-section-title">
              <MapPin size={14} />
              {text.provincialTitle}
            </span>
            <ul>
              {region2ProvincialRules.map((rule) => (
                <li key={rule.en}>{rule[language]}</li>
              ))}
            </ul>
          </div>

          <button className="catch-here-button" type="button" onClick={onCheckHere} data-catch-open="lake">
            <Camera size={16} />
            {language === "zh" ? "在这里钓到鱼了" : "I caught a fish here"}
          </button>

          <div className="detail-actions">
            <a
              className="navigate-button"
              href={`https://www.google.com/maps/dir/?api=1&destination=${lake.coordinates[0]},${lake.coordinates[1]}`}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation size={17} />
              {text.navigate}
            </a>
            <a
              className="official-button"
              href={lake.stocking.length > 0 ? GOFISHBC_STOCKING_URL : BC_SYNOPSIS_REGION2_URL}
              target="_blank"
              rel="noreferrer"
            >
              {lake.stocking.length > 0 ? text.gofishLink : text.synopsisLink}
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      )}
    </article>
  );
}
