import { useId, useMemo, type PointerEvent } from "react";
import type { HandwrittenStroke, StrokePoint } from "../data/quotes";

export function parseAspectNumber(aspectCss: string): number {
  const parts = aspectCss.split("/").map((p) => Number.parseFloat(p.trim()));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[1] > 0) {
    return parts[0] / parts[1];
  }
  return 0.8;
}

export function getHandwritingViewBox(aspectCss: string): { vbW: number; vbH: number } {
  const ratio = parseAspectNumber(aspectCss);
  return {
    vbW: 1000,
    vbH: Math.max(250, Math.round(1000 / ratio)),
  };
}

function hashCode(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildSmoothPath(points: StrokePoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${(p.y + 0.1).toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

// Variable-width calligraphic ribbon polygon driven by stroke velocity
function buildCalligraphicRibbon(
  points: StrokePoint[],
  baseWidth: number,
  minFactor: number,
  maxFactor: number,
): string {
  if (points.length < 2) return "";

  const leftPts: { x: number; y: number }[] = [];
  const rightPts: { x: number; y: number }[] = [];
  let prevRadius = baseWidth * 0.45;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];

    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const segDist = Math.hypot(p.x - prev.x, p.y - prev.y);
    const dt = Math.max(4, p.t - prev.t);
    const speed = segDist / dt; // units per ms
    const speedNorm = Math.min(1, speed / 2.2);

    // Taper smoothly at start & end terminals
    const edgeTaper =
      i === 0
        ? 0.55
        : i === points.length - 1
          ? 0.25
          : i === points.length - 2
            ? 0.55
            : 1;

    const targetRadius =
      (baseWidth * 0.5) * (maxFactor - speedNorm * (maxFactor - minFactor)) * edgeTaper;
    const radius = prevRadius * 0.55 + targetRadius * 0.45;
    prevRadius = radius;

    leftPts.push({ x: p.x + nx * radius, y: p.y + ny * radius });
    rightPts.push({ x: p.x - nx * radius, y: p.y - ny * radius });
  }

  let d = `M ${leftPts[0].x.toFixed(1)} ${leftPts[0].y.toFixed(1)}`;
  for (let i = 1; i < leftPts.length; i++) {
    const prev = leftPts[i - 1];
    const cur = leftPts[i];
    const mx = (prev.x + cur.x) * 0.5;
    const my = (prev.y + cur.y) * 0.5;
    d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const lastL = leftPts[leftPts.length - 1];
  d += ` L ${lastL.x.toFixed(1)} ${lastL.y.toFixed(1)}`;

  for (let i = rightPts.length - 1; i >= 0; i--) {
    const cur = rightPts[i];
    if (i === rightPts.length - 1) {
      d += ` L ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    } else {
      const next = rightPts[i + 1];
      const mx = (cur.x + next.x) * 0.5;
      const my = (cur.y + next.y) * 0.5;
      d += ` Q ${next.x.toFixed(1)} ${next.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
  }
  d += ` Z`;
  return d;
}

function simplifyGeometric(points: StrokePoint[], minStep = 26): StrokePoint[] {
  if (points.length <= 2) return points;
  const out: StrokePoint[] = [points[0]];
  let last = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const cur = points[i];
    const d = Math.hypot(cur.x - last.x, cur.y - last.y);
    if (d >= minStep) {
      out.push(cur);
      last = cur;
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function buildThreadHelix(points: StrokePoint[], baseWidth: number): string {
  if (points.length < 2) return "";
  const amp = Math.max(4.5, baseWidth * 0.85);
  const helix: StrokePoint[] = [];
  let accum = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    accum += Math.hypot(p.x - prev.x, p.y - prev.y);
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const wave = Math.sin(accum * 0.14) * amp;
    helix.push({ x: p.x + nx * wave, y: p.y + ny * wave, t: p.t });
  }
  return buildSmoothPath(helix);
}

function samplePointsAlongStroke(points: StrokePoint[], step: number): StrokePoint[] {
  if (points.length === 0) return [];
  const sampled: StrokePoint[] = [points[0]];
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const d = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    acc += d;
    if (acc >= step) {
      sampled.push(cur);
      acc = 0;
    }
  }
  return sampled;
}

function StrokePath({
  stroke,
  sealFilterId,
  neonFilterId,
}: {
  stroke: HandwrittenStroke;
  sealFilterId: string;
  neonFilterId: string;
}) {
  const { points, brush, color, width, id } = stroke;
  if (points.length === 0) return null;

  if (points.length === 1) {
    const p = points[0];
    return (
      <circle
        cx={p.x}
        cy={p.y}
        r={Math.max(2, width * 0.5)}
        fill={color}
        filter={brush === "neon" ? `url(#${neonFilterId})` : undefined}
      />
    );
  }

  const smoothD = buildSmoothPath(points);

  if (brush === "running") {
    const ribbon = buildCalligraphicRibbon(points, width, 0.32, 1.48);
    return (
      <>
        <path d={ribbon} fill={color} opacity={0.96} />
        <path
          d={smoothD}
          fill="none"
          stroke={color}
          strokeWidth={width * 0.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.28}
        />
      </>
    );
  }

  if (brush === "wild") {
    const ribbon = buildCalligraphicRibbon(points, width * 1.1, 0.22, 1.72);
    const seed = hashCode(id);
    const splatters = samplePointsAlongStroke(points, 36)
      .filter((_, idx) => idx % 2 === 1)
      .map((pt, idx) => {
        const angle = ((seed + idx * 97) % 360) * (Math.PI / 180);
        const dist = width * (0.7 + ((seed + idx * 31) % 10) * 0.14);
        const r = Math.max(1.2, width * (0.1 + ((idx * 3) % 4) * 0.04));
        return {
          x: pt.x + Math.cos(angle) * dist,
          y: pt.y + Math.sin(angle) * dist,
          r,
        };
      });

    return (
      <>
        <path d={ribbon} fill={color} />
        {splatters.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={color}
            opacity={0.68}
          />
        ))}
      </>
    );
  }

  if (brush === "dry") {
    const offsets = [-0.46, -0.16, 0.16, 0.46];
    const bristlePaths = offsets.map((off, idx) => {
      const shifted = points.map((p, pi) => {
        const prev = points[Math.max(0, pi - 1)];
        const next = points[Math.min(points.length - 1, pi + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;
        return { x: p.x + nx * width * off, y: p.y + ny * width * off, t: p.t };
      });
      return {
        d: buildSmoothPath(shifted),
        dash: idx === 1 || idx === 2 ? `${width * 2.8} ${width * 0.65}` : `${width * 1.4} ${width * 1.15}`,
        opacity: idx === 1 || idx === 2 ? 0.88 : 0.56,
        strokeWidth: Math.max(1.2, width * 0.24),
      };
    });

    return (
      <g>
        {bristlePaths.map((b, idx) => (
          <path
            key={idx}
            d={b.d}
            fill="none"
            stroke={color}
            strokeWidth={b.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={b.dash}
            opacity={b.opacity}
          />
        ))}
      </g>
    );
  }

  if (brush === "geometric") {
    const geoPts = simplifyGeometric(points);
    const polyD = geoPts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    return (
      <g>
        <path
          d={polyD}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(2, width * 0.68)}
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {geoPts.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r={Math.max(1.5, width * 0.28)}
            fill={color}
            opacity={0.7}
          />
        ))}
      </g>
    );
  }

  if (brush === "thread") {
    const helixD = buildThreadHelix(points, width);
    return (
      <g>
        <path
          d={smoothD}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(1.5, width * 0.42)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        />
        <path
          d={helixD}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(1.2, width * 0.28)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.72}
        />
      </g>
    );
  }

  if (brush === "typewriter") {
    const dots = samplePointsAlongStroke(points, Math.max(6, width * 0.72));
    const seed = hashCode(id);
    const boxSize = Math.max(3, width * 0.68);
    return (
      <g>
        {dots.map((pt, idx) => {
          const rot = (((seed + idx * 17) % 16) - 8) * 1.4;
          return (
            <rect
              key={idx}
              x={pt.x - boxSize * 0.5}
              y={pt.y - boxSize * 0.5}
              width={boxSize}
              height={boxSize * 0.82}
              rx={0.8}
              fill={color}
              opacity={idx % 3 === 0 ? 0.92 : 0.72}
              transform={`rotate(${rot.toFixed(1)} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`}
            />
          );
        })}
      </g>
    );
  }

  if (brush === "seal") {
    return (
      <path
        d={smoothD}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(3, width * 0.92)}
        strokeLinecap="square"
        strokeLinejoin="miter"
        filter={`url(#${sealFilterId})`}
      />
    );
  }

  if (brush === "neon") {
    return (
      <g>
        <path
          d={smoothD}
          fill="none"
          stroke={color}
          strokeWidth={width * 1.45}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.48}
          filter={`url(#${neonFilterId})`}
        />
        <path
          d={smoothD}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(2, width * 0.62)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={smoothD}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={Math.max(1, width * 0.22)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.75}
        />
      </g>
    );
  }

  if (brush === "cutout") {
    return (
      <g>
        <path
          d={smoothD}
          fill="none"
          stroke="#FAF9F6"
          strokeWidth={width * 1.42}
          strokeLinecap="square"
          strokeLinejoin="miter"
          opacity={0.92}
        />
        <path
          d={smoothD}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(2.5, width * 0.85)}
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </g>
    );
  }

  // Default: "cursive" (smooth tapered pen)
  const cursiveRibbon = buildCalligraphicRibbon(points, width, 0.52, 1.16);
  return <path d={cursiveRibbon} fill={color} />;
}

interface HandwritingLayerProps {
  strokes: HandwrittenStroke[];
  activeStroke?: HandwrittenStroke | null;
  aspectCss: string;
  interactive?: boolean;
  onStrokeStart?: (point: StrokePoint) => void;
  onStrokeMove?: (point: StrokePoint) => void;
  onStrokeEnd?: () => void;
}

export default function HandwritingLayer({
  strokes,
  activeStroke,
  aspectCss,
  interactive = false,
  onStrokeStart,
  onStrokeMove,
  onStrokeEnd,
}: HandwritingLayerProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const sealFilterId = `xj-hw-seal-${uid}`;
  const neonFilterId = `xj-hw-neon-${uid}`;
  const { vbW, vbH } = useMemo(() => getHandwritingViewBox(aspectCss), [aspectCss]);

  const toStrokePoint = (event: PointerEvent<SVGSVGElement>): StrokePoint => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * vbW;
    const y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * vbH;
    return {
      x: Math.max(0, Math.min(vbW, Number(x.toFixed(1)))),
      y: Math.max(0, Math.min(vbH, Number(y.toFixed(1)))),
      t: Math.round(event.timeStamp),
    };
  };

  if (strokes.length === 0 && !activeStroke && !interactive) {
    return null;
  }

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      preserveAspectRatio="none"
      onPointerDown={
        interactive
          ? (event) => {
              if (event.button !== 0) return;
              event.stopPropagation();
              event.currentTarget.setPointerCapture(event.pointerId);
              onStrokeStart?.(toStrokePoint(event));
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              event.stopPropagation();
              onStrokeMove?.(toStrokePoint(event));
            }
          : undefined
      }
      onPointerUp={
        interactive
          ? (event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
              event.stopPropagation();
              onStrokeEnd?.();
            }
          : undefined
      }
      onPointerCancel={
        interactive
          ? (event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
              onStrokeEnd?.();
            }
          : undefined
      }
      className={
        interactive
          ? "absolute inset-0 z-[45] h-full w-full touch-none cursor-crosshair select-none"
          : "pointer-events-none absolute inset-0 z-[16] h-full w-full select-none"
      }
    >
      <defs>
        <filter id={sealFilterId} x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.09"
            numOctaves="2"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="3.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id={neonFilterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>
      </defs>

      {strokes.map((stroke) => (
        <StrokePath
          key={stroke.id}
          stroke={stroke}
          sealFilterId={sealFilterId}
          neonFilterId={neonFilterId}
        />
      ))}

      {activeStroke && (
        <StrokePath
          stroke={activeStroke}
          sealFilterId={sealFilterId}
          neonFilterId={neonFilterId}
        />
      )}
    </svg>
  );
}
