"use client";

import { Check, CreditCard, RotateCcw, Ruler, Undo2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import type { Language } from "./fishing-data";
import { CARD_CM, measureLength, type Point } from "./measure";

const copy = {
  en: {
    eyebrow: "Length",
    title: "Measure on the photo",
    close: "Close",
    reference: "Something of known length in the photo",
    card: "Bank card",
    custom: "Ruler / other",
    customCm: "Its length in cm",
    steps: [
      "Tap one end of the reference",
      "Tap the other end of the reference",
      "Tap the tip of the fish's nose",
      "Tap the fork of the tail",
      "Drag any dot to fine-tune",
    ],
    undo: "Undo",
    restart: "Start over",
    result: "About",
    use: "Use this length",
    tip: "Lay the reference against the fish, on the same level, and shoot from straight above. A photo measurement is approximate.",
  },
  zh: {
    eyebrow: "体长",
    title: "在照片上量",
    close: "关闭",
    reference: "照片里已知长度的东西",
    card: "银行卡",
    custom: "尺子 / 其他",
    customCm: "它的长度（厘米）",
    steps: [
      "点参照物的一端",
      "点参照物的另一端",
      "点鱼的鼻尖",
      "点尾鳍分叉处",
      "可以拖动圆点微调",
    ],
    undo: "撤销",
    restart: "重来",
    result: "约",
    use: "使用这个长度",
    tip: "参照物紧贴鱼身、和鱼在同一高度，手机从正上方拍，误差最小。照片量出的长度只是近似值。",
  },
};

const REFERENCE_COLOR = "#2b7180";
const FISH_COLOR = "#f0a020";
// Comfortable for a fingertip, in screen pixels.
const GRAB_RADIUS = 26;

export default function PhotoMeasure({
  photo,
  language,
  onUse,
  onClose,
}: {
  photo: string;
  language: Language;
  onUse: (cm: number) => void;
  onClose: () => void;
}) {
  const text = copy[language];
  const titleId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  // Photo pixels per screen pixel, so dots stay finger-sized on any photo.
  const [scale, setScale] = useState(1);
  const [points, setPoints] = useState<Point[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [reference, setReference] = useState<"card" | "custom">("card");
  const [customCm, setCustomCm] = useState("30");
  const closeRef = useRef<HTMLButtonElement>(null);

  // Captured on the way down so Escape closes this overlay, not the checker
  // underneath it.
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !size) return;
    const observer = new ResizeObserver(() => {
      const width = svg.getBoundingClientRect().width;
      if (width) setScale(size.width / width);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [size]);

  const toPhoto = (event: PointerEvent<SVGSVGElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = size!.width / rect.width;
    return [
      Math.min(Math.max((event.clientX - rect.left) * ratio, 0), size!.width),
      Math.min(Math.max((event.clientY - rect.top) * ratio, 0), size!.height),
    ];
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!size) return;
    const at = toPhoto(event);
    const grab = points.findIndex(([x, y]) => Math.hypot(x - at[0], y - at[1]) <= GRAB_RADIUS * scale);
    if (grab >= 0) {
      setDragging(grab);
    } else if (points.length < 4) {
      setPoints([...points, at]);
      setDragging(points.length);
    } else {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (dragging === null || !size) return;
    const at = toPhoto(event);
    setPoints((current) => current.map((point, index) => (index === dragging ? at : point)));
  };

  const referenceCm = reference === "card" ? CARD_CM : Number(customCm);
  const cm =
    points.length === 4 ? measureLength([points[0], points[1]], referenceCm, [points[2], points[3]]) : null;

  const segment = (from: number, color: string) =>
    points[from + 1] && (
      <line
        x1={points[from][0]}
        y1={points[from][1]}
        x2={points[from + 1][0]}
        y2={points[from + 1][1]}
        stroke={color}
        strokeWidth={3 * scale}
        strokeDasharray={from === 0 ? `${8 * scale} ${5 * scale}` : undefined}
      />
    );

  return (
    <div className="measure-backdrop" onClick={(event) => event.stopPropagation()}>
      <section className="measure-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="catch-head">
          <div>
            <span><Ruler size={14} />{text.eyebrow}</span>
            <h2 id={titleId}>{text.title}</h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={text.close}><X size={18} /></button>
        </header>

        <div className="measure-body">
          <div className="measure-reference" role="group" aria-label={text.reference}>
            <span>{text.reference}</span>
            <div className="choice-row measure-choices">
              <button type="button" className={reference === "card" ? "is-active" : ""} aria-pressed={reference === "card"} onClick={() => setReference("card")}>
                <CreditCard size={15} />{text.card} · {CARD_CM} cm
              </button>
              <button type="button" className={reference === "custom" ? "is-active" : ""} aria-pressed={reference === "custom"} onClick={() => setReference("custom")}>
                <Ruler size={15} />{text.custom}
              </button>
            </div>
            {reference === "custom" && (
              <label className="catch-length">
                <span>{text.customCm}</span>
                <input type="number" inputMode="decimal" min="1" max="200" step="0.5" value={customCm} onChange={(event) => setCustomCm(event.target.value)} />
              </label>
            )}
          </div>

          <p className="measure-step" aria-live="polite">
            <b>{Math.min(points.length + 1, 4)}</b>
            {text.steps[points.length]}
          </p>

          <div className="measure-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL, never uploaded */}
            <img
              src={photo}
              alt=""
              onLoad={(event) => setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
            />
            {size && (
              <svg
                ref={svgRef}
                viewBox={`0 0 ${size.width} ${size.height}`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={() => setDragging(null)}
                onPointerCancel={() => setDragging(null)}
                data-measure-canvas
              >
                {segment(0, REFERENCE_COLOR)}
                {segment(2, FISH_COLOR)}
                {points.map(([x, y], index) => (
                  <circle
                    key={index}
                    cx={x}
                    cy={y}
                    r={9 * scale}
                    fill={index < 2 ? REFERENCE_COLOR : FISH_COLOR}
                    stroke="#fff"
                    strokeWidth={3 * scale}
                  />
                ))}
              </svg>
            )}
          </div>

          <div className="measure-actions">
            <button type="button" onClick={() => setPoints(points.slice(0, -1))} disabled={!points.length}>
              <Undo2 size={15} />{text.undo}
            </button>
            <button type="button" onClick={() => setPoints([])} disabled={!points.length}>
              <RotateCcw size={15} />{text.restart}
            </button>
          </div>

          <div className="measure-result">
            <strong>{cm === null ? "—" : `${text.result} ${cm} cm`}</strong>
            <button type="button" className="measure-use" disabled={cm === null} onClick={() => cm !== null && onUse(cm)} data-measure-use>
              <Check size={16} />{text.use}
            </button>
          </div>
          <p className="catch-note">{text.tip}</p>
        </div>
      </section>
    </div>
  );
}
