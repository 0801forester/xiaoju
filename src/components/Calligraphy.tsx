import type { CSSProperties } from "react";
import type { BrushKind } from "../data/quotes";
import { cn } from "../utils/cn";

interface CalligraphyProps {
  text: string;
  brush: BrushKind;
  wander: number;
  density: number;
  thickness: number;
  color: string;
  placeholder?: string;
  className?: string;
}

function fontSizeFor(text: string, brush: BrushKind) {
  const length = Math.max(text.replace(/\s/g, "").length, 1);
  let unit = 9.4;
  if (length > 6) unit = 8.1;
  if (length > 10) unit = 6.35;
  if (length > 16) unit = 5.6;
  if (length > 28) unit = 4.65;
  if (length > 44) unit = 4;
  if (brush === "geometric") unit *= 0.92;
  return `clamp(16px, ${unit}cqw, 58px)`;
}

function CursiveText({
  text,
  wander,
  thickness,
}: {
  text: string;
  wander: number;
  thickness: number;
}) {
  let index = 0;
  return (
    <p
      className="whitespace-pre-wrap"
      style={{
        fontFamily: '"Ma Shan Zheng", "STKaiti", "KaiTi", cursive',
        lineHeight: 1.42,
        letterSpacing: "0.015em",
        WebkitTextStroke: `${Math.max(thickness - 2, 0) * 0.06}px currentColor`,
      }}
    >
      {text.split("").map((char, i) => {
        if (char === "\n") return <br key={`br-${i}`} />;
        index += 1;
        const offset = Math.sin(index * 1.55) * wander * 0.0025;
        const tilt = Math.cos(index * 1.22) * wander * 0.006;
        return (
          <span
            key={`${char}-${i}`}
            aria-hidden="true"
            style={{
              display: "inline-block",
              transform: `translateY(${offset}em) rotate(${tilt}deg)`,
            }}
          >
            {char === " " ? "\u00a0" : char}
          </span>
        );
      })}
    </p>
  );
}

function ThreadText({
  text,
  wander,
  density,
  thickness,
  color,
}: {
  text: string;
  wander: number;
  density: number;
  thickness: number;
  color: string;
}) {
  const loops = 2 + Math.round(density / 13);
  const amp = 2 + wander / 22;
  const segment = 100 / loops;
  let path = `M 0 13`;
  for (let i = 0; i < loops; i += 1) {
    const x = i * segment;
    path += ` C ${x + segment * 0.28} ${13 - amp}, ${x + segment * 0.58} ${13 + amp}, ${
      x + segment
    } 13`;
  }
  let pathTwo = `M 0 18`;
  for (let i = 0; i < Math.max(loops - 1, 2); i += 1) {
    const x = i * (100 / Math.max(loops - 1, 2));
    pathTwo += ` C ${x + 6} ${18 - amp * 0.7}, ${x + 12} ${18 + amp * 0.7}, ${x + 16} 18`;
  }

  return (
    <div className="relative">
      <svg
        className="pointer-events-none absolute -bottom-[0.42em] left-[-2%] h-[0.36em] w-[104%] overflow-visible"
        viewBox="0 0 100 26"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeOpacity={0.42}
          strokeWidth={Math.max(thickness * 0.28, 0.6)}
          strokeLinecap="round"
        />
        <path
          d={pathTwo}
          fill="none"
          stroke={color}
          strokeOpacity={0.2}
          strokeWidth={Math.max(thickness * 0.2, 0.5)}
          strokeLinecap="round"
        />
      </svg>
      <p
        className="whitespace-pre-wrap"
        style={{
          fontFamily: '"Noto Serif SC", "Songti SC", serif',
          lineHeight: 1.65,
          letterSpacing: `${0.04 + density * 0.0009}em`,
          fontWeight: thickness >= 4 ? 500 : 400,
        }}
      >
        {text}
      </p>
    </div>
  );
}

function GeometricText({
  text,
  wander,
  density,
  thickness,
  color,
}: {
  text: string;
  wander: number;
  density: number;
  thickness: number;
  color: string;
}) {
  const points = 3 + Math.round(density / 12);
  const amp = 0.6 + wander / 45;
  const step = 100 / points;
  let polyline = `0 ${6 + amp}`;
  for (let i = 1; i <= points; i += 1) {
    const y = i % 2 === 0 ? 6 + amp : 6 - amp;
    polyline += ` ${(i * step).toFixed(1)} ${y.toFixed(1)}`;
  }

  return (
    <div className="relative">
      <p
        className="whitespace-pre-wrap"
        style={{
          fontFamily: '"Noto Serif SC", "Songti SC", serif',
          lineHeight: 1.72,
          letterSpacing: `${0.1 + density * 0.0012}em`,
          fontWeight: thickness >= 4 ? 500 : 400,
        }}
      >
        {text}
      </p>
      <svg
        className="pointer-events-none absolute -bottom-4 left-0 h-[9px] w-full overflow-visible"
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polyline
          points={polyline}
          fill="none"
          stroke={color}
          strokeOpacity={0.45}
          strokeWidth={Math.max(thickness * 0.24, 0.55)}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="miter"
        />
        <rect
          x="0.2"
          y="10.5"
          width="14"
          height={Math.max(thickness * 0.16, 0.4)}
          fill={color}
          opacity={0.55}
        />
      </svg>
    </div>
  );
}

export default function Calligraphy({
  text,
  brush,
  wander,
  density,
  thickness,
  color,
  placeholder = "写下一句，想记住的话",
  className,
}: CalligraphyProps) {
  const empty = text.trim().length === 0;
  const shown = empty ? placeholder : text;

  const wrapperStyle: CSSProperties = {
    color,
    fontSize: fontSizeFor(shown, brush),
    textAlign: "center",
    opacity: empty ? 0.42 : 1,
  };

  if (brush === "cursive") {
    return (
      <div className={cn("w-full", className)} style={wrapperStyle}>
        {empty ? (
          <p style={{ fontFamily: '"Ma Shan Zheng", cursive', lineHeight: 1.5 }}>{shown}</p>
        ) : (
          <CursiveText text={text} wander={wander} thickness={thickness} />
        )}
      </div>
    );
  }

  if (brush === "dry") {
    const gap = Math.max(1.6, 8 - density * 0.062);
    return (
      <div
        className={cn("w-full", className)}
        style={{
          ...wrapperStyle,
          WebkitMaskImage: `repeating-linear-gradient(93deg, #000 0px, #000 ${gap.toFixed(
            2,
          )}px, rgba(0,0,0,0.22) ${gap.toFixed(2)}px, rgba(0,0,0,0.22) ${(
            gap * 1.9
          ).toFixed(2)}px)`,
          maskImage: `repeating-linear-gradient(93deg, #000 0px, #000 ${gap.toFixed(
            2,
          )}px, rgba(0,0,0,0.22) ${gap.toFixed(2)}px, rgba(0,0,0,0.22) ${(
            gap * 1.9
          ).toFixed(2)}px)`,
          filter: `contrast(${1 + wander * 0.002})`,
        }}
      >
        <p
          className="whitespace-pre-wrap"
          style={{
            fontFamily: '"Ma Shan Zheng", "STKaiti", "KaiTi", cursive',
            lineHeight: 1.48,
            letterSpacing: "0.03em",
            transform: `rotate(${(density - 50) * 0.012}deg)`,
            WebkitTextStroke: `${Math.max(thickness - 3, 0) * 0.05}px currentColor`,
          }}
        >
          {shown}
        </p>
      </div>
    );
  }

  if (brush === "thread") {
    return (
      <div className={cn("relative w-full", className)} style={wrapperStyle}>
        {empty ? (
          <p style={{ fontFamily: '"Noto Serif SC", serif', lineHeight: 1.7 }}>{shown}</p>
        ) : (
          <ThreadText
            text={text}
            wander={wander}
            density={density}
            thickness={thickness}
            color={color}
          />
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative w-full", className)} style={wrapperStyle}>
      {empty ? (
        <p style={{ fontFamily: '"Noto Serif SC", serif', lineHeight: 1.7 }}>{shown}</p>
      ) : (
        <GeometricText
          text={text}
          wander={wander}
          density={density}
          thickness={thickness}
          color={color}
        />
      )}
    </div>
  );
}
