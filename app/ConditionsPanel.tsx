"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Compass,
  Droplets,
  ExternalLink,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Waves,
} from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { listCatches } from "./catch-log";
import {
  bestWindow,
  dayWeather,
  fishingWindows,
  gaugePage,
  hourBands,
  riverGauges,
  sourceCredits,
  tidePage,
  tideStations,
  waterRising,
  weatherKind,
  type Conditions,
  type WaterReading,
  type WeatherKind,
  type WindowFlag,
} from "./conditions";
import { getBoundaryStart, speciesName, type FishingSpot, type Language } from "./fishing-data";
import { loadNearby } from "./share-catch";
import type { NearbySpecies } from "./shared-catches";
import { pacificDayKey, pacificNoon, skyFor, type MoonPhase } from "./sky";

const copy = {
  en: {
    title: "Before you go",
    windows: "Low-light windows",
    windowsNote: "Salmon tend to be more active in low light at either end of the day. This is worked out from sunrise, sunset and the forecast—a guide, not a promise.",
    score: "Next 24 hours",
    good: "Better",
    ok: "Fair",
    poor: "Poor",
    scoreNote: "Better is a dawn or dusk window, fair is the rest of the day, poor is dark or rough weather. A guide, not a promise.",
    tuned: (used: number, total: number) => `Some hours are raised from your own log: ${used} of your ${total} fish.`,
    week: "Next 7 days",
    weekEmpty: "No window",
    nearby: "Nearby catches",
    nearbyLead: "This region · last two weeks",
    people: (count: number) => (count === 1 ? "1 person" : `${count} people`),
    nearbyEmpty: "No species has been shared by three different people in the last two weeks.",
    nearbyFailed: "Shared catches are not available right now.",
    nearbyNote: "Only catches someone chose to share. A species stays hidden until three people have caught it. Photos are never uploaded.",
    away: (minutes: number) => (minutes < 60 ? `in ${minutes} min` : `in ${Math.round(minutes / 60)} h`),
    dawn: "Dawn",
    dusk: "Dusk",
    yesterday: "Yesterday",
    today: "Today",
    tomorrow: "Tomorrow",
    waterSameHours: "River level for these hours, the day before.",
    calm: "Settled forecast",
    rain: "Rain likely",
    wind: "Windy",
    storm: "Thunderstorms",
    noWeather: "No forecast",
    water: "River level",
    level: "Level",
    discharge: "Flow",
    change: "Past 24 h",
    rising: "rising",
    falling: "falling",
    steady: "about steady",
    risingWarning: "The river is up more than 30 cm in a day—expect it to colour up.",
    gauge: "Gauge",
    upstream: "above this reach; tributaries may join in between",
    reading: "Reading at",
    gaugePage: "Gauge page",
    tides: "Tides",
    high: "High",
    low: "Low",
    tideNote: "Predicted at the station named; the tide turns later further upstream.",
    tidePage: "Station page",
    weather: "Next 12 hours",
    sky: "Sun and moon",
    sunrise: "Sunrise",
    sunset: "Sunset",
    moonrise: "Moonrise",
    moonset: "Moonset",
    lit: "lit",
    toFull: (days: number) => (days === 0 ? "Full moon today" : `${days} days to full moon`),
    toNew: (days: number) => (days === 0 ? "New moon today" : `${days} days to new moon`),
    loading: "Loading…",
    failed: "Not available right now.",
  },
  zh: {
    title: "出发前看一眼",
    windows: "晨昏时段",
    windowsNote: "晨昏光线弱时鲑鱼通常更活跃。这是按日出日落和天气预报估算的参考，不是保证。",
    score: "未来 24 小时",
    good: "较好",
    ok: "一般",
    poor: "较差",
    scoreNote: "较好是晨昏窗口，一般是白天其余时间，较差是天黑或天气差。参考，不是保证。",
    tuned: (used: number, total: number) => `这些时段已根据你自己的记录上调。来自你 ${total} 条渔获中的 ${used} 条。`,
    week: "未来 7 天",
    weekEmpty: "没有窗口",
    nearby: "附近鱼情",
    nearbyLead: "本区 · 近两周",
    people: (count: number) => `${count} 人钓到`,
    nearbyEmpty: "近两周还没有至少 3 位钓友分享同一种鱼。",
    nearbyFailed: "暂时读不到分享的渔获。",
    nearbyNote: "只统计选择分享的钓友。不到 3 人钓到的鱼不显示。照片不上传。",
    away: (minutes: number) => (minutes < 60 ? `还有 ${minutes} 分钟` : `还有 ${Math.round(minutes / 60)} 小时`),
    dawn: "黎明",
    dusk: "黄昏",
    yesterday: "昨天",
    today: "今天",
    tomorrow: "明天",
    waterSameHours: "水位是上一天的同时刻。",
    calm: "天气平稳",
    rain: "可能下雨",
    wind: "风大",
    storm: "雷暴",
    noWeather: "暂无预报",
    water: "河流水位",
    level: "水位",
    discharge: "流量",
    change: "过去 24 小时",
    rising: "上涨",
    falling: "回落",
    steady: "基本持平",
    risingWarning: "一天内水位涨了 30 厘米以上，河水可能变浑。",
    gauge: "水文站",
    upstream: "在本河段上游，中间可能有支流汇入",
    reading: "读数时间",
    gaugePage: "水文站页面",
    tides: "潮汐",
    high: "高潮",
    low: "低潮",
    tideNote: "潮时为下面预报站的数据；越往上游，涨落越晚。",
    tidePage: "预报站页面",
    weather: "未来 12 小时",
    sky: "日月",
    sunrise: "日出",
    sunset: "日落",
    moonrise: "月出",
    moonset: "月落",
    lit: "亮面",
    toFull: (days: number) => (days === 0 ? "今天满月" : `距满月 ${days} 天`),
    toNew: (days: number) => (days === 0 ? "今天新月" : `距新月 ${days} 天`),
    loading: "正在读取…",
    failed: "暂时取不到。",
  },
};

const phaseName: Record<Language, Record<MoonPhase, string>> = {
  en: {
    new: "New moon",
    "waxing-crescent": "Waxing crescent",
    "first-quarter": "First quarter",
    "waxing-gibbous": "Waxing gibbous",
    full: "Full moon",
    "waning-gibbous": "Waning gibbous",
    "last-quarter": "Last quarter",
    "waning-crescent": "Waning crescent",
  },
  zh: {
    new: "新月",
    "waxing-crescent": "娥眉月",
    "first-quarter": "上弦月",
    "waxing-gibbous": "盈凸月",
    full: "满月",
    "waning-gibbous": "亏凸月",
    "last-quarter": "下弦月",
    "waning-crescent": "残月",
  },
};

const weatherIcon: Record<WeatherKind, typeof Sun> = {
  clear: Sun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

const timeFormat = (language: Language) =>
  new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-CA", {
    timeZone: "America/Vancouver",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

const clockFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Vancouver",
  hour: "2-digit",
  hourCycle: "h23",
});

function goodSpans(hours: Array<{ at: string; band: string }>) {
  const spans: Array<{ start: string; end: string }> = [];
  let start: string | null = null;
  let end: string | null = null;
  for (const hour of hours) {
    if (hour.band === "good") {
      if (!start) start = hour.at;
      end = hour.at;
    } else if (start && end) {
      spans.push({ start, end });
      start = null;
      end = null;
    }
  }
  if (start && end) spans.push({ start, end });
  return spans;
}

const signed = (value: number, digits = 2) => `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(value).toFixed(digits)}`;

const HOUR_MS = 3_600_000;

function waterPoints(reading: WaterReading, windowStart: number) {
  const windowEnd = windowStart + 24 * HOUR_MS;
  const points = reading.series.filter(([at]) => {
    const time = Date.parse(at);
    return time >= windowStart && time <= windowEnd;
  });
  if (reading.level !== null) {
    const time = Date.parse(reading.at);
    const last = points.at(-1);
    if (time >= windowStart && time <= windowEnd && (!last || time > Date.parse(last[0]))) {
      points.push([reading.at, reading.level]);
    }
  }
  return points;
}

function Sparkline({ series, windowStart }: { series: Array<[string, number]>; windowStart: number }) {
  if (series.length < 2) return null;
  const windowEnd = windowStart + 24 * HOUR_MS;
  const values = series.map(([, level]) => level);
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const yOf = (level: number) => 4 + (1 - (level - min) / span) * 32;
  const coords = series.map(([at, level]) => {
    const x = ((Date.parse(at) - windowStart) / (windowEnd - windowStart)) * 100;
    return { x, y: yOf(level) };
  });
  const points = coords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`);
  const startY = coords[0].y.toFixed(1);
  const firstX = coords[0].x.toFixed(1);
  const lastX = coords[coords.length - 1].x.toFixed(1);
  return (
    <svg className="conditions-sparkline" viewBox="0 0 100 40" preserveAspectRatio="none" role="img">
      <polygon className="conditions-sparkline-fill" points={`${firstX},40 ${points.join(" ")} ${lastX},40`} />
      <line className="conditions-sparkline-base" x1={firstX} y1={startY} x2={lastX} y2={startY} vectorEffect="non-scaling-stroke" />
      <polyline className="conditions-sparkline-line" points={points.join(" ")} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function HourAxis({ start, dayLabel }: { start: Date; dayLabel: (date: Date) => string }) {
  return (
    <div className="conditions-band-axis" aria-hidden="true">
      {[0, 6, 12, 18, 24].map((hour) => {
        const date = new Date(start.getTime() + hour * HOUR_MS);
        const clock = clockFormat.format(date);
        const edge = hour === 0 || hour === 24;
        return (
          <span key={hour} style={{ left: `${(hour / 24) * 100}%` }}>
            {edge ? `${dayLabel(date)} ${clock}` : clock}
          </span>
        );
      })}
    </div>
  );
}

function WaterBlock({ reading, language, time }: { reading: WaterReading; language: Language; time: Intl.DateTimeFormat }) {
  const text = copy[language];
  const change = reading.levelChange24h;
  const direction = change === null ? null : Math.abs(change) < 0.02 ? "steady" : change > 0 ? "rising" : "falling";
  const TrendIcon = direction === "rising" ? TrendingUp : direction === "falling" ? TrendingDown : null;
  return (
    <>
      <div className="conditions-figures">
        {reading.level !== null && <span><small>{text.level}</small><strong>{reading.level.toFixed(2)} m</strong></span>}
        {reading.discharge !== null && <span><small>{text.discharge}</small><strong>{reading.discharge} m³/s</strong></span>}
        {direction && change !== null && (
          <span className={`trend-${direction}`}>
            <small>{text.change}</small>
            <strong>{TrendIcon && <TrendIcon size={14} />}{signed(change)} m · {text[direction]}</strong>
          </span>
        )}
      </div>
      {waterRising(reading) && <p className="conditions-warning"><TriangleAlert size={14} />{text.risingWarning}</p>}
      <p className="conditions-meta">
        {`${text.gauge}${language === "zh" ? "：" : ": "}${reading.station.name}`}
        {reading.station.relation === "upstream" && (language === "zh" ? `（${text.upstream}）` : ` (${text.upstream})`)}
        {" · "}{text.reading} {time.format(new Date(reading.at))}
        {" · "}<a href={gaugePage(reading.station.id)} target="_blank" rel="noreferrer">{text.gaugePage}<ExternalLink size={11} /></a>
      </p>
    </>
  );
}

type Load = { spotId: string } & ({ status: "failed" } | { status: "ready"; data: Conditions });

// Everything here depends on the clock, so the server renders nothing and the
// browser fills it in, stepping every five minutes.
const CLOCK_STEP = 300_000;
const subscribeClock = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
};
const clockStep = () => Math.floor(Date.now() / CLOCK_STEP);
const serverClock = () => null;

export default function ConditionsPanel({ spot, language }: { spot: FishingSpot; language: Language }) {
  const text = copy[language];
  const point = useMemo(() => getBoundaryStart(spot), [spot]);
  const gauge = riverGauges[spot.id];
  const tideStation = tideStations[spot.id];
  const step = useSyncExternalStore(subscribeClock, clockStep, serverClock);
  const now = useMemo(() => (step === null ? null : new Date(step * CLOCK_STEP)), [step]);
  // Tagged with its reach, so a load for the previous reach reads as loading.
  const [loaded, setLoaded] = useState<Load | null>(null);
  const load = loaded?.spotId === spot.id ? loaded : { status: "loading" as const };
  const [catches, setCatches] = useState<{ createdAt: string }[]>([]);
  const [nearbyLoad, setNearbyLoad] = useState<{ region: string; species: NearbySpecies[] | null } | null>(null);
  const nearby = nearbyLoad?.region === spot.region ? nearbyLoad.species : undefined;

  useEffect(() => {
    if (!point) return;
    const controller = new AbortController();
    const spotId = spot.id;
    fetch(`/api/conditions?spot=${encodeURIComponent(spotId)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: Conditions) => setLoaded({ spotId, status: "ready", data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ spotId, status: "failed" });
      });
    return () => controller.abort();
  }, [spot.id, point]);

  useEffect(() => {
    let cancelled = false;
    listCatches()
      .then((records) => {
        if (!cancelled) setCatches(records.map((record) => ({ createdAt: record.createdAt })));
      })
      .catch(() => {
        if (!cancelled) setCatches([]);
      });
    return () => {
      cancelled = true;
    };
  }, [spot.id]);

  useEffect(() => {
    const region = spot.region;
    let cancelled = false;
    loadNearby(region).then((species) => {
      if (!cancelled) setNearbyLoad({ region, species });
    });
    return () => {
      cancelled = true;
    };
  }, [spot.region]);

  const coordinates = point?.coordinates;
  const days = useMemo(() => {
    if (!now || !coordinates) return [];
    return [0, 1, 2, 3, 4, 5, 6].map((offset) => {
      const noon = pacificNoon(new Date(now.getTime() + offset * 86_400_000));
      return { key: pacificDayKey(noon), noon, ...skyFor(noon, coordinates) };
    });
  }, [now, coordinates]);

  if (!point || !now || !days.length) return null;

  const time = timeFormat(language);
  const todayKey = days[0].key;
  const dayLabel = (date: Date) => {
    const key = pacificDayKey(date);
    if (key === todayKey) return text.today;
    if (key < todayKey) return text.yesterday;
    return text.tomorrow;
  };
  const data = load.status === "ready" ? load.data : null;
  const weather = data?.weather ?? null;
  const windows = fishingWindows(days, weather, now);
  const bands = hourBands(now, days, windows, weather, catches);
  const bandStart = Date.parse(bands.hours[0].at);
  const levelLine = data?.water ? waterPoints(data.water, bandStart - 24 * HOUR_MS) : [];
  const bestSpans = goodSpans(bands.hours);
  const weekday = new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-CA", { timeZone: "America/Vancouver", weekday: "short" });
  const upcomingHours = (weather ?? []).filter((hour) => Date.parse(hour.at) >= now.getTime() - 3_600_000).filter((_, index) => index % 2 === 0).slice(0, 6);
  const tides = data?.tides?.events.filter((event) => Date.parse(event.at) > now.getTime()).slice(0, 4) ?? [];
  const today = days[0];
  const pending = <p className="conditions-meta">{load.status === "loading" ? text.loading : text.failed}</p>;
  const flagText = (flag: WindowFlag) => text[flag];

  return (
    <section className="conditions" aria-label={text.title} data-conditions={spot.id}>
      <div className="conditions-heading">
        <strong><Compass size={15} />{text.title}</strong>
      </div>

      <div className="conditions-block">
        <span className="conditions-label"><Sunrise size={13} />{text.windows}</span>
        <ul className="conditions-windows">
          {windows.map((window) => (
            <li key={window.start.toISOString()}>
              <strong>
                {language === "zh"
                  ? `${dayLabel(window.start)}${text[window.kind]} ${time.format(window.start)}–${time.format(window.end)}`
                  : `${text[window.kind]}, ${dayLabel(window.start).toLowerCase()} ${time.format(window.start)}–${time.format(window.end)}`}
              </strong>
              <span className="conditions-flags">
                {load.status === "loading" ? null : !window.weatherKnown ? (
                  <em>{text.noWeather}</em>
                ) : window.flags.length ? (
                  window.flags.map((flag) => <em key={flag} className="is-flag">{flagText(flag)}</em>)
                ) : (
                  <em className="is-calm">{text.calm}</em>
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="conditions-meta">{text.windowsNote}</p>
        <span className="conditions-label">{text.score}</span>
        {bestSpans.length > 0 && (
          <p className="conditions-best">
            {text.good}
            {language === "zh" ? "：" : ": "}
            {bestSpans.reduce<string[]>((lines, span) => {
              const start = new Date(span.start);
              const end = new Date(Date.parse(span.end) + 3_600_000);
              const day = dayLabel(start);
              const range = `${time.format(start)}–${time.format(end)}`;
              const last = lines.at(-1);
              if (last?.startsWith(day)) lines[lines.length - 1] = `${last}${language === "zh" ? "、" : ", "}${range}`;
              else lines.push(`${day} ${range}`);
              return lines;
            }, []).join(language === "zh" ? "，" : ", ")}
          </p>
        )}
        <ol className="conditions-bands" data-hour-bands>
          {bands.hours.map((hour) => (
            <li
              key={hour.at}
              className={`is-${hour.band}${hour.boosted ? " is-boosted" : ""}`}
              title={`${time.format(new Date(hour.at))} ${text[hour.band]}`}
              aria-label={`${time.format(new Date(hour.at))} ${text[hour.band]}`}
            />
          ))}
        </ol>
        <HourAxis start={new Date(bandStart)} dayLabel={dayLabel} />
        <p className="conditions-legend">
          <i className="is-good" />{text.good}
          <i className="is-ok" />{text.ok}
          <i className="is-poor" />{text.poor}
        </p>
        {levelLine.length >= 2 && (
          <>
            <Sparkline series={levelLine} windowStart={bandStart - 24 * HOUR_MS} />
            <HourAxis start={new Date(bandStart - 24 * HOUR_MS)} dayLabel={dayLabel} />
            <p className="conditions-meta">{text.waterSameHours}</p>
          </>
        )}
        <p className="conditions-meta">{bands.used > 0 ? text.tuned(bands.used, bands.total) : text.scoreNote}</p>
      </div>

      {gauge && (
        <div className="conditions-block">
          <span className="conditions-label"><Droplets size={13} />{text.water}</span>
          {data?.water ? <WaterBlock reading={data.water} language={language} time={time} /> : pending}
        </div>
      )}

      {tideStation && (
        <div className="conditions-block">
          <span className="conditions-label"><Waves size={13} />{text.tides}</span>
          {tides.length ? (
            <ul className="conditions-tides">
              {tides.map((event, index) => (
                <li key={event.at} className={`tide-${event.kind}`}>
                  <span>
                    {dayLabel(new Date(event.at))} {time.format(new Date(event.at))}
                    {index === 0 && <em>{text.away(Math.max(1, Math.round((Date.parse(event.at) - now.getTime()) / 60_000)))}</em>}
                  </span>
                  <strong>{event.kind === "high" ? text.high : text.low}</strong>
                  <span>{event.height.toFixed(2)} m</span>
                </li>
              ))}
            </ul>
          ) : pending}
          <p className="conditions-meta">
            {text.tideNote} {tideStation.name}{" · "}
            <a href={tidePage(tideStation.code)} target="_blank" rel="noreferrer">{text.tidePage}<ExternalLink size={11} /></a>
          </p>
        </div>
      )}

      <div className="conditions-block">
        <span className="conditions-label"><Cloud size={13} />{text.weather}</span>
        {upcomingHours.length ? (
          <ol className="conditions-hours">
            {upcomingHours.map((hour) => {
              const Icon = weatherIcon[weatherKind(hour.code)];
              return (
                <li key={hour.at}>
                  <span>{time.format(new Date(hour.at))}</span>
                  <Icon size={18} />
                  <strong>{Math.round(hour.temperature)}°</strong>
                  <small>{hour.precipitation}%</small>
                  <small>{Math.round(hour.wind)} km/h</small>
                </li>
              );
            })}
          </ol>
        ) : pending}
      </div>

      <div className="conditions-block">
        <span className="conditions-label"><Moon size={13} />{text.sky}</span>
        <div className="conditions-figures">
          {today.sunrise && <span><small><Sunrise size={12} />{text.sunrise}</small><strong>{time.format(today.sunrise)}</strong></span>}
          {today.sunset && <span><small><Sunset size={12} />{text.sunset}</small><strong>{time.format(today.sunset)}</strong></span>}
          <span>
            <small><Moon size={12} />{phaseName[language][today.moon.phase]}</small>
            <strong>{`${text.lit} ${Math.round(today.moon.illumination * 100)}%`}</strong>
          </span>
          {today.moon.rise && <span><small>{text.moonrise}</small><strong>{time.format(today.moon.rise)}</strong></span>}
          {today.moon.set && <span><small>{text.moonset}</small><strong>{time.format(today.moon.set)}</strong></span>}
        </div>
        <p className="conditions-meta">
          {today.moon.daysToFull <= today.moon.daysToNew ? text.toFull(today.moon.daysToFull) : text.toNew(today.moon.daysToNew)}
        </p>
        <span className="conditions-label">{text.week}</span>
        <ul className="conditions-week" data-week>
          {days.map((day) => {
            const window = bestWindow(day, weather, now);
            const summary = dayWeather(day.key, weather);
            const Icon = summary.code === null ? null : weatherIcon[weatherKind(summary.code)];
            return (
              <li key={day.key}>
                <strong>{day.key === todayKey ? text.today : weekday.format(day.noon)}</strong>
                <span>{phaseName[language][day.moon.phase]} {Math.round(day.moon.illumination * 100)}%</span>
                <span>
                  {window
                    ? `${time.format(window.start)}–${time.format(window.end)}`
                    : text.weekEmpty}
                </span>
                <span>
                  {Icon && <Icon size={14} />}
                  {summary.tempMin !== null && summary.tempMax !== null ? `${Math.round(summary.tempMin)}°–${Math.round(summary.tempMax)}°` : ""}
                  {summary.precipitation !== null ? ` ${summary.precipitation}%` : ""}
                  {summary.wind !== null ? ` ${Math.round(summary.wind)} km/h` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="conditions-block">
        <span className="conditions-label">{text.nearby}</span>
        <p className="conditions-meta">{text.nearbyLead}</p>
        {nearby === undefined ? (
          <p className="conditions-meta">{text.loading}</p>
        ) : nearby === null ? (
          <p className="conditions-meta">{text.nearbyFailed}</p>
        ) : nearby.length ? (
          <ul className="conditions-nearby" data-nearby>
            {nearby.map((item) => (
              <li key={item.species}>
                <strong>{speciesName[language][item.species]}</strong>
                <span>{text.people(item.people)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="conditions-meta">{text.nearbyEmpty}</p>
        )}
        <p className="conditions-meta">{text.nearbyNote}</p>
      </div>

      <p className="conditions-credits">{sourceCredits[language]}</p>
    </section>
  );
}
