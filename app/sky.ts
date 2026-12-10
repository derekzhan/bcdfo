import SunCalc from "suncalc";

export type MoonPhase =
  | "new"
  | "waxing-crescent"
  | "first-quarter"
  | "waxing-gibbous"
  | "full"
  | "waning-gibbous"
  | "last-quarter"
  | "waning-crescent";

export type Sky = {
  sunrise: Date | null;
  sunset: Date | null;
  moon: {
    phase: MoonPhase;
    // 0 dark to 1 fully lit.
    illumination: number;
    rise: Date | null;
    set: Date | null;
    daysToFull: number;
    daysToNew: number;
  };
};

const SYNODIC_DAYS = 29.530588;

// suncalc's phase runs 0 (new) → 0.5 (full) → 1 (new). The named quarters are
// instants, so each gets a day either side before the in-between names apply.
export function moonPhaseName(phase: number): MoonPhase {
  const day = phase * SYNODIC_DAYS;
  if (day < 1 || day > SYNODIC_DAYS - 1) return "new";
  if (Math.abs(day - SYNODIC_DAYS / 4) < 1) return "first-quarter";
  if (Math.abs(day - SYNODIC_DAYS / 2) < 1) return "full";
  if (Math.abs(day - (3 * SYNODIC_DAYS) / 4) < 1) return "last-quarter";
  if (day < SYNODIC_DAYS / 4) return "waxing-crescent";
  if (day < SYNODIC_DAYS / 2) return "waxing-gibbous";
  if (day < (3 * SYNODIC_DAYS) / 4) return "waning-gibbous";
  return "waning-crescent";
}

const validDate = (value: Date | undefined) => (value && !Number.isNaN(value.getTime()) ? value : null);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const litAt = (time: number) => SunCalc.getMoonIllumination(new Date(time)).fraction;

// The moon's speed varies along its orbit, so counting days from the mean
// cycle can be a day out. Walk the hours to the turn in brightness instead,
// starting half a day back so a full moon this morning still counts as today.
function daysToTurn(date: Date, turn: "brightest" | "darkest") {
  const start = date.getTime() - DAY / 2;
  let previous = litAt(start);
  let brightening = litAt(start + HOUR) > previous;
  for (let hour = 1; hour <= 31 * 24; hour++) {
    const time = start + hour * HOUR;
    const lit = litAt(time);
    const nowBrightening = lit > previous;
    if (brightening !== nowBrightening && (turn === "brightest") === brightening) {
      return Math.max(0, Math.round((time - HOUR - date.getTime()) / DAY));
    }
    brightening = nowBrightening;
    previous = lit;
  }
  return Math.round(SYNODIC_DAYS);
}

// suncalc works from the UTC day that contains `date`; the caller passes the
// Pacific noon so sunrise and sunset belong to the BC calendar day.
export function skyFor(date: Date, [lat, lng]: [number, number]): Sky {
  const times = SunCalc.getTimes(date, lat, lng);
  const illumination = SunCalc.getMoonIllumination(date);
  const moonTimes = SunCalc.getMoonTimes(pacificMidnight(date), lat, lng, true);
  const phase = illumination.phase;
  return {
    sunrise: validDate(times.sunrise),
    sunset: validDate(times.sunset),
    moon: {
      phase: moonPhaseName(phase),
      illumination: illumination.fraction,
      rise: validDate(moonTimes.rise),
      set: validDate(moonTimes.set),
      daysToFull: daysToTurn(date, "brightest"),
      daysToNew: daysToTurn(date, "darkest"),
    },
  };
}

const pacificParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Vancouver",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
});

function partsOf(date: Date) {
  const parts = Object.fromEntries(pacificParts.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

// The instant the Pacific calendar day containing `date` began, found by
// stepping back the Pacific clock reading. On the two clock-change days it is
// an hour out, which only moves where the moonrise search starts.
export function pacificMidnight(date: Date) {
  const { hour, minute } = partsOf(date);
  const start = new Date(date.getTime() - (hour * 60 + minute) * 60_000);
  start.setUTCSeconds(0, 0);
  return start;
}

export function pacificNoon(date: Date) {
  return new Date(pacificMidnight(date).getTime() + 12 * 3_600_000);
}

export function pacificDayKey(date: Date) {
  const { year, month, day } = partsOf(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function pacificHour(date: Date) {
  return partsOf(date).hour;
}
