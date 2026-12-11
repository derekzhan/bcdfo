"use client";

import {
  Award,
  Calendar,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Fish,
  Languages,
  LogIn,
  LogOut,
  MapPin,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  Waves,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { localLogPlan } from "./account";
import BrandLogo from "./BrandLogo";
import { salmonSpecies, type Salmon } from "./catch-check";
import { FreshwaterFigure, SalmonFigure } from "./CatchChecker";
import {
  allSpeciesCollection,
  clearCatches,
  daysThisMonth,
  deleteCatch,
  listCatches,
  loggableSpecies,
  yearSummary,
  type CatchRecord,
  type FreshwaterSpecies,
  type LoggableSpecies,
} from "./catch-log";
import { deviceId } from "./device";
import { fishingSpots, speciesName, type Language } from "./fishing-data";
import { lakeSpeciesName, lakeSpots, type LakeSpecies } from "./lake-data";
import { loadBoard, unshareCatch } from "./share-catch";
import type { BoardEntry } from "./shared-catches";
import { drawCatchCard } from "./share-card";
import { browserClient } from "./supabase/browser";
import {
  clearOwnerCode,
  clearStoredAccountId,
  deleteAccount,
  importOwner,
  peekOwnerCode,
  pullRecords,
  reconcile,
  removeRemote,
  setStoredAccountId,
  storedAccountId,
  useAccount,
} from "./sync-log";
import { useLanguage } from "./use-language";

type RecordFilter = "all" | "kept" | "released";

const copy = {
  zh: {
    eyebrow: "我的个人钓场日记",
    brand: "BC 钓鱼地图",
    title: "我的渔获",
    lead: "每一次出钓、每一条三文鱼与图鉴进度，都在这里整齐归档。",
    local: "未登录时记录保存在本机浏览器；登录后自动同步到你的账号。排行榜仅显示主动勾选分享的渔获，不含照片。",
    account: "账号同步",
    signIn: "登录同步多设备",
    signOut: "退出",
    deleteAccount: "删除账号",
    confirmDeleteAccount: "删除这个账号，以及账号里的记录和照片？",
    deleteAccountFailed: "账号没有删掉。请稍后再试。",
    syncing: "正在同步…",
    synced: "已同步",
    syncLocal: "仅本机保存",
    syncFailed: "同步失败，显示本机记录",
    deleteFailed: "这条还在账号里，没有删掉。请登录后再试。",
    statYear: "今年渔获",
    statMonth: "本月出钓",
    statCollection: "已点亮图鉴",
    statKept: "今年带走",
    unitFish: "条",
    unitDays: "天",
    year: "今年战绩",
    yearEmpty: (year: string) => `${year} 年还没有记录。`,
    yearCaught: (year: string, parts: string) => `${year} 年钓到${parts}。`,
    yearSpecies: (name: string, count: number) => `${name} ${count} 条`,
    yearMeta: (total: number, kept: number, days: number) => `一共 ${total} 条 · 带走 ${kept} 条 · 出钓 ${days} 天`,
    yearDetail: (kept: number, released: number, longest?: number) =>
      [`带走 ${kept}`, `放生 ${released}`, longest !== undefined ? `最长 ${longest} cm` : ""].filter(Boolean).join(" · "),
    yearNote: "按太平洋时区的日历年统计。登录后，同一账号下的记录算在一起；下方图鉴为历史累计。",
    month: "本月出钓",
    monthDays: (count: number) => `${count} 天`,
    monthNote: "记满几次后，河段卡片上的推荐出门时段会结合你的上鱼时间动态微调。",
    board: "排行榜",
    boardLead: "按分享的体长排序，越大越靠前",
    boardEmpty: "还没有人分享带长度的渔获。",
    boardFailed: "暂时读不到排行榜。",
    boardYou: "你",
    ahead: (count: number) => (count === 0 ? "目前第 1 名" : `前面还有 ${count} 名`),
    back: "返回地图",
    goMap: "去地图记一笔",
    collection: "全鱼种图鉴",
    found: (found: number, total: number) => `已点亮 ${found} / ${total} 种`,
    count: (count: number) => `${count} 条`,
    longest: (cm: number) => `最长 ${cm} cm`,
    notYet: "待点亮",
    list: "渔获记录",
    filterAll: "全部",
    filterKept: "带走",
    filterReleased: "放生",
    empty: "还没有渔获记录。钓到鱼后，在地图页点「钓到鱼了」即可一键记下。",
    emptyFiltered: "当前筛选下没有记录。",
    loading: "正在读取…",
    failed: "这个浏览器无法读取本机记录。",
    kept: "带走",
    released: "放生",
    card: "渔获卡",
    remove: "删除",
    confirmRemove: "删除这条记录和照片？",
    share: "分享",
    download: "保存图片",
    close: "关闭",
    site: "BC 三文鱼地图 · DFO 规定查询",
  },
  en: {
    eyebrow: "Personal angling log",
    brand: "BC Fishing Map",
    title: "Catch log",
    lead: "Every trip, every salmon, and your BC species collection in one place.",
    local: "Records stay on this device until you sign in, then sync across devices. The board only shows catches you choose to share—never photos.",
    account: "Account sync",
    signIn: "Sign in to sync",
    signOut: "Sign out",
    deleteAccount: "Delete account",
    confirmDeleteAccount: "Delete this account and the records and photos stored with it?",
    deleteAccountFailed: "The account was not deleted. Try again shortly.",
    syncing: "Syncing…",
    synced: "Synced",
    syncLocal: "Saved locally",
    syncFailed: "Sync unavailable · local only",
    deleteFailed: "This catch is still on the account, so it was not deleted. Sign in and try again.",
    statYear: "Caught this year",
    statMonth: "This month",
    statCollection: "Species unlocked",
    statKept: "Kept this year",
    unitFish: "fish",
    unitDays: "days",
    year: "This year",
    yearEmpty: (year: string) => `Nothing logged in ${year} yet.`,
    yearCaught: (year: string, parts: string) => `${year}: ${parts}.`,
    yearSpecies: (name: string, count: number) => (count === 1 ? `1 ${name}` : `${count} ${name}`),
    yearMeta: (total: number, kept: number, days: number) =>
      `${total} fish · ${kept} kept · ${days} ${days === 1 ? "day" : "days"} out`,
    yearDetail: (kept: number, released: number, longest?: number) =>
      [`${kept} kept`, `${released} released`, longest !== undefined ? `longest ${longest} cm` : ""].filter(Boolean).join(" · "),
    yearNote: "Pacific calendar year. Once signed in, every device on this account counts together. The collection is all-time.",
    month: "This month",
    monthDays: (count: number) => (count === 1 ? "1 day" : `${count} days`),
    monthNote: "After a few trips, the best-hours bar on a reach adjusts to the times you actually catch fish.",
    board: "Leaderboard",
    boardLead: "Shared catches, longest first",
    boardEmpty: "Nobody has shared a fish with a length yet.",
    boardFailed: "The board is not available right now.",
    boardYou: "you",
    ahead: (count: number) => (count === 0 ? "#1 on the board" : `${count} ahead of you`),
    back: "Map",
    goMap: "Log a catch on the map",
    collection: "All-species collection",
    found: (found: number, total: number) => `${found} / ${total} species`,
    count: (count: number) => (count === 1 ? "1 fish" : `${count} fish`),
    longest: (cm: number) => `best ${cm} cm`,
    notYet: "Not yet",
    list: "Catches",
    filterAll: "All",
    filterKept: "Kept",
    filterReleased: "Released",
    empty: "Nothing logged yet. After a catch, tap “My catch” on the map to record it.",
    emptyFiltered: "No catches match this filter.",
    loading: "Loading…",
    failed: "This browser could not read the log.",
    kept: "Kept",
    released: "Released",
    card: "Catch card",
    remove: "Delete",
    confirmRemove: "Delete this record and its photo?",
    share: "Share",
    download: "Save image",
    close: "Close",
    site: "BC Salmon Map · DFO salmon rules",
  },
};

const whenFormat = (language: Language) =>
  new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-CA", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

function logSpeciesLabel(species: LoggableSpecies, language: Language): string {
  if (species in speciesName[language]) {
    return speciesName[language][species as Salmon];
  }
  return lakeSpeciesName[language][species as LakeSpecies] ?? species;
}

const waterOf = (record: CatchRecord, language: Language) => {
  const spot = fishingSpots.find((item) => item.id === record.spotId);
  if (spot) return spot.water[language];
  const lake = lakeSpots.find((item) => item.id === record.spotId);
  return lake ? lake.water[language] : record.spotId;
};

const waterName = (entry: { spotId: string; spotName: string }, language: Language) => {
  const spot = fishingSpots.find((item) => item.id === entry.spotId);
  if (spot) return spot.water[language];
  const lake = lakeSpots.find((item) => item.id === entry.spotId);
  return lake ? lake.water[language] : entry.spotName;
};

const defaultPhoto: Record<Salmon, string> = {
  Chinook: "/salmon/chinook.jpg",
  Coho: "/salmon/coho.jpg",
  Sockeye: "/salmon/sockeye.jpg",
  Pink: "/salmon/pink.jpg",
  Chum: "/salmon/chum.jpg",
};

function Thumbnail({ photo, species }: { photo?: Blob; species: LoggableSpecies }) {
  // The ref owns the object URL so it is released with the element.
  const attach = useCallback(
    (node: HTMLImageElement | null) => {
      if (!node || !photo) return;
      const url = URL.createObjectURL(photo);
      node.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [photo],
  );
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element -- a local blob
    return <img className="log-thumb" ref={attach} alt="" />;
  }
  const plate = species in defaultPhoto ? defaultPhoto[species as Salmon] : null;
  if (plate) {
    // eslint-disable-next-line @next/next/no-img-element -- a static species plate
    return <img className="log-thumb is-default" src={plate} alt="" />;
  }
  return (
    <span className="log-thumb is-freshwater" aria-hidden="true">
      <FreshwaterFigure species={species as FreshwaterSpecies} />
    </span>
  );
}

type Card = { url: string; file: File };

export default function CatchLog() {
  const [language, setLanguage] = useLanguage();
  const text = copy[language];
  const account = useAccount();
  const [records, setRecords] = useState<CatchRecord[] | null>(null);
  const [filter, setFilter] = useState<RecordFilter>("all");
  const [failed, setFailed] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  const [board, setBoard] = useState<{ entries: BoardEntry[]; ahead: number | null } | null | "failed">(null);
  const [sync, setSync] = useState<"syncing" | "ok" | "failed" | "local">("syncing");
  const [actor, setActor] = useState<string | null>(null);

  useEffect(() => {
    if (account === undefined) return;
    let cancelled = false;
    setActor(account?.id ?? deviceId());
    (async () => {
      try {
        if (!account) {
          const local = await listCatches();
          if (!cancelled) {
            setRecords(local);
            setSync("local");
          }
          return;
        }
        setSync("syncing");
        const plan = localLogPlan(storedAccountId(), account.id);
        if (plan === "replace") {
          clearOwnerCode();
          await clearCatches();
        } else if (plan === "upload") {
          const code = peekOwnerCode();
          if (code) {
            const imported = await importOwner(code);
            if (!imported) {
              if (!cancelled) {
                setRecords(await listCatches());
                setSync("failed");
              }
              return;
            }
            clearOwnerCode();
          }
        }
        setStoredAccountId(account.id);
        const local = plan === "replace" ? [] : await listCatches();
        if (cancelled) return;
        setRecords(local);
        const remote = await pullRecords();
        if (cancelled) return;
        if (!remote) {
          setSync("failed");
          return;
        }
        await reconcile(local, remote);
        if (cancelled) return;
        setRecords(await listCatches());
        setSync("ok");
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [account]);

  useEffect(() => {
    if (!actor) return;
    loadBoard(actor).then((result) => setBoard(result ?? "failed"));
  }, [actor]);

  const closeCard = useCallback(() => {
    setCard((current) => {
      if (current) URL.revokeObjectURL(current.url);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!card) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, closeCard]);

  const progress = useMemo(() => allSpeciesCollection(records ?? []), [records]);
  const summary = useMemo(() => yearSummary(records ?? [], new Date()), [records]);
  const monthDaysCount = useMemo(
    () => daysThisMonth((records ?? []).map((record) => record.createdAt), new Date()),
    [records],
  );
  const caught = loggableSpecies.filter((species) => summary.entries[species].count > 0);
  const yearSentence = caught.length
    ? text.yearCaught(
        summary.year,
        caught
          .map((species) => text.yearSpecies(logSpeciesLabel(species, language), summary.entries[species].count))
          .join(language === "zh" ? "、" : ", "),
      )
    : text.yearEmpty(summary.year);
  const when = whenFormat(language);

  const visibleRecords = useMemo(() => {
    if (!records) return null;
    if (filter === "kept") return records.filter((record) => record.kept);
    if (filter === "released") return records.filter((record) => !record.kept);
    return records;
  }, [records, filter]);

  const remove = async (record: CatchRecord) => {
    if (!window.confirm(text.confirmRemove)) return;
    if (storedAccountId()) {
      const removed = await removeRemote(record.id);
      if (!removed) {
        window.alert(text.deleteFailed);
        return;
      }
    }
    if (record.shared) {
      await unshareCatch(record.id, record.deviceId || actor || deviceId());
      if (actor) loadBoard(actor).then((result) => setBoard(result ?? "failed"));
    }
    await deleteCatch(record.id);
    setRecords((current) => current?.filter((item) => item.id !== record.id) ?? null);
  };

  const makeCard = async (record: CatchRecord) => {
    const blob = await drawCatchCard(record.photo, {
      species: logSpeciesLabel(record.species, language),
      speciesEn: logSpeciesLabel(record.species, "en"),
      length: record.lengthCm !== undefined ? `${record.lengthCm} cm` : undefined,
      water: waterOf(record, language),
      when: when.format(new Date(record.createdAt)),
      outcome: record.kept ? text.kept : text.released,
      site: text.site,
    });
    const file = new File([blob], `catch-${record.createdAt.slice(0, 10)}.jpg`, { type: "image/jpeg" });
    setCard({ url: URL.createObjectURL(blob), file });
  };

  const canShare = card && typeof navigator.canShare === "function" && navigator.canShare({ files: [card.file] });

  const signOut = async () => {
    await browserClient()?.auth.signOut();
  };

  const removeAccount = async () => {
    if (!window.confirm(text.confirmDeleteAccount)) return;
    const removed = await deleteAccount();
    if (!removed) {
      window.alert(text.deleteAccountFailed);
      return;
    }
    clearStoredAccountId();
    clearOwnerCode();
    await clearCatches();
    await browserClient()?.auth.signOut();
    setRecords([]);
  };

  const syncLabel =
    sync === "syncing" ? text.syncing : sync === "ok" ? text.synced : sync === "local" ? text.syncLocal : text.syncFailed;

  return (
    <main className="site-shell log-page">
      <header className="topbar log-topbar">
        <Link className="brand-lockup" href="/">
          <div className="brand-mark"><BrandLogo size={26} /></div>
          <div className="brand-copy">
            <span>{text.eyebrow}</span>
            <strong>{text.brand}</strong>
          </div>
        </Link>
        <div className="topbar-spacer" />
        <div className="log-account-bar" aria-label={text.account} data-account>
          {account ? (
            <details className="log-account-menu">
              <summary className="log-account-trigger">
                <span className={`log-sync-dot is-${sync}`} title={syncLabel} />
                <UserCheck size={14} />
                <span className="log-account-email">{account.email}</span>
              </summary>
              <div className="log-account-dropdown">
                <div className={`log-account-status is-${sync}`} aria-live="polite">
                  {sync === "failed" ? <CloudOff size={13} /> : <Cloud size={13} />}
                  <span>{syncLabel}</span>
                </div>
                <button type="button" onClick={signOut}>
                  <LogOut size={14} />{text.signOut}
                </button>
                <button type="button" className="is-danger" onClick={removeAccount}>
                  <Trash2 size={14} />{text.deleteAccount}
                </button>
              </div>
            </details>
          ) : (
            <>
              <span className={`log-sync-pill is-${sync}`} aria-live="polite">
                <CloudOff size={13} />{syncLabel}
              </span>
              <Link className="log-signin-btn" href="/login">
                <LogIn size={14} />{text.signIn}
              </Link>
            </>
          )}
        </div>
        <Link className="source-link log-back" href="/">
          <Compass size={15} />
          <span>{text.back}</span>
        </Link>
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

      <div className="log-shell">
        {/* Hero Dashboard */}
        <section className="log-hero">
          <div className="log-hero-copy">
            <p className="eyebrow"><Sparkles size={13} />{text.eyebrow}</p>
            <h1>{text.title}</h1>
            <p className="log-hero-lead">{text.lead}</p>
          </div>

          <div className="log-hero-stats">
            <div className="log-kpi is-primary">
              <span><Fish size={15} />{text.statYear}</span>
              <strong>{summary.total}<em>{text.unitFish}</em></strong>
            </div>
            <div className="log-kpi" data-month>
              <span><Calendar size={15} />{text.statMonth}</span>
              <strong>{monthDaysCount}<em>{text.unitDays}</em></strong>
            </div>
            <div className="log-kpi">
              <span><Award size={15} />{text.statCollection}</span>
              <strong>{progress.found}<em>/ {progress.total}</em></strong>
            </div>
            <div className="log-kpi">
              <span><Trophy size={15} />{text.statKept}</span>
              <strong>{summary.kept}<em>{text.unitFish}</em></strong>
            </div>
          </div>
        </section>

        {/* Two-Column Dashboard */}
        <div className="log-dashboard">
          {/* Primary Column: Catches & Collection */}
          <div className="log-main">
            <section className="log-panel" aria-label={text.list}>
              <div className="log-panel-head">
                <div className="log-panel-title">
                  <h2>{text.list}</h2>
                  {records && <span className="log-count-badge">{records.length}</span>}
                </div>
                {records && records.length > 0 && (
                  <div className="log-filter-pills" role="tablist" aria-label={text.list}>
                    {(["all", "kept", "released"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="tab"
                        aria-selected={filter === option}
                        className={filter === option ? "is-active" : ""}
                        onClick={() => setFilter(option)}
                      >
                        {option === "all" ? text.filterAll : option === "kept" ? text.filterKept : text.filterReleased}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Integrated yearly summary strip inside My Catches */}
              <div className="log-year-strip" aria-label={text.year} data-year>
                <div className="log-year-strip-head">
                  <span className="log-year-chip">{summary.year} · {text.year}</span>
                  {summary.total > 0 && (
                    <span className="log-year-meta">{text.yearMeta(summary.total, summary.kept, summary.days)}</span>
                  )}
                </div>
                <p className="log-year-sentence">{yearSentence}</p>
                {caught.length > 0 && (
                  <ul className="log-year">
                    {caught.map((species) => {
                      const entry = summary.entries[species];
                      return (
                        <li key={species}>
                          {salmonSpecies.includes(species as Salmon) ? (
                            <SalmonFigure species={species as Salmon} />
                          ) : (
                            <FreshwaterFigure species={species as FreshwaterSpecies} />
                          )}
                          <span>
                            <strong>{text.yearSpecies(logSpeciesLabel(species, language), entry.count)}</strong>
                            <small>{text.yearDetail(entry.kept, entry.count - entry.kept, entry.longestCm)}</small>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p className="log-footnote">{text.yearNote}</p>
              </div>

              {failed ? (
                <p className="log-empty">{text.failed}</p>
              ) : !visibleRecords ? (
                <p className="log-empty">{text.loading}</p>
              ) : !records?.length ? (
                <div className="log-empty-card">
                  <div className="log-empty-icon"><Fish size={26} /></div>
                  <p>{text.empty}</p>
                  <Link className="log-empty-cta" href="/">
                    <Compass size={15} />{text.goMap}
                  </Link>
                </div>
              ) : !visibleRecords.length ? (
                <p className="log-empty">{text.emptyFiltered}</p>
              ) : (
                <ul className="log-list">
                  {visibleRecords.map((record) => (
                    <li key={record.id} data-catch-record={record.id}>
                      <Thumbnail photo={record.photo} species={record.species} />
                      <div className="log-record">
                        <div className="log-record-top">
                          <strong>{logSpeciesLabel(record.species, language)}</strong>
                          {record.lengthCm !== undefined && <span className="log-length-pill">{record.lengthCm} cm</span>}
                          <em className={record.kept ? "is-kept" : "is-released"}>
                            {record.kept ? text.kept : text.released}
                          </em>
                        </div>
                        <span className="log-record-water">
                          <MapPin size={13} />{waterOf(record, language)}
                        </span>
                        <small className="log-record-date">
                          <Calendar size={12} />{when.format(new Date(record.createdAt))}
                        </small>
                      </div>
                      <div className="log-record-actions">
                        <button type="button" className="is-card" onClick={() => makeCard(record)} data-catch-card>
                          <Share2 size={14} /><span>{text.card}</span>
                        </button>
                        <button type="button" className="is-delete" onClick={() => remove(record)} aria-label={text.remove} title={text.remove}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Species Collection */}
            <section className="log-panel" aria-label={text.collection}>
              <div className="log-panel-head">
                <div className="log-panel-title">
                  <h2>{text.collection}</h2>
                </div>
                <span className="log-panel-meta">{text.found(progress.found, progress.total)}</span>
              </div>
              <div className="log-progress-track" aria-hidden="true">
                <div className="log-progress-fill" style={{ width: `${(progress.found / progress.total) * 100}%` }} />
              </div>
              <ul className="log-collection">
                {loggableSpecies.map((species) => {
                  const entry = progress.entries[species];
                  const isSalmon = salmonSpecies.includes(species as Salmon);
                  return (
                    <li key={species} className={entry.count ? "is-found" : ""} data-collection={species}>
                      {isSalmon ? (
                        <SalmonFigure species={species as Salmon} />
                      ) : (
                        <FreshwaterFigure species={species as FreshwaterSpecies} />
                      )}
                      <strong>{logSpeciesLabel(species, language)}</strong>
                      <small>
                        {entry.count
                          ? [text.count(entry.count), entry.longestCm !== undefined ? text.longest(entry.longestCm) : ""].filter(Boolean).join(" · ")
                          : text.notYet}
                      </small>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Sidebar Column: Year Summary & Leaderboard */}
          <aside className="log-aside">
            <section className="log-panel" aria-label={text.board} data-board>
              <div className="log-panel-head">
                <div className="log-panel-title">
                  <Trophy size={17} className="log-trophy-icon" />
                  <h2>{text.board}</h2>
                </div>
                {board && board !== "failed" && board.ahead !== null && (
                  <span className="log-ahead-pill">{text.ahead(board.ahead)}</span>
                )}
              </div>
              <p className="log-panel-sub">{text.boardLead}</p>
              {board === null ? (
                <p className="log-empty">{text.loading}</p>
              ) : board === "failed" ? (
                <p className="log-empty">{text.boardFailed}</p>
              ) : !board.entries.length ? (
                <p className="log-empty">{text.boardEmpty}</p>
              ) : (
                <ol className="log-board">
                  {board.entries.map((entry) => (
                    <li key={`${entry.rank}-${entry.createdAt}`} className={entry.mine ? "is-mine" : ""}>
                      <b className={entry.rank <= 3 ? `rank-${entry.rank}` : ""}>{entry.rank}</b>
                      <span>
                        <strong>
                          {entry.nickname}
                          {entry.mine && <i className="log-you-tag">{text.boardYou}</i>}
                        </strong>
                        <small>{speciesName[language][entry.species]} · {waterName(entry, language)}</small>
                      </span>
                      <em>{entry.lengthCm} cm</em>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <div className="log-notes-card">
              <p>{text.local}</p>
              <p>{text.monthNote}</p>
            </div>
          </aside>
        </div>
      </div>

      {card && (
        <div className="catch-backdrop" onClick={closeCard}>
          <section className="log-card-sheet" role="dialog" aria-modal="true" aria-label={text.card} onClick={(event) => event.stopPropagation()}>
            <header className="catch-head">
              <div><h2>{text.card}</h2></div>
              <button type="button" onClick={closeCard} aria-label={text.close}><X size={18} /></button>
            </header>
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn in this browser */}
            <img src={card.url} alt={text.card} />
            <div className="log-card-actions">
              {canShare && (
                <button type="button" onClick={() => navigator.share({ files: [card.file] }).catch(() => {})}>
                  <Share2 size={16} />{text.share}
                </button>
              )}
              <a href={card.url} download={card.file.name}>
                <Download size={16} />{text.download}
              </a>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
