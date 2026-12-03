import { useId, type CSSProperties } from "react";
import {
  FONT_FAMILIES,
  type BrushKind,
  type CardAspectRatio,
  type FontFamilyKind,
  type TextAlignKind,
  type TextFinishKind,
} from "../data/quotes";
import { cn } from "../utils/cn";

interface CalligraphyProps {
  text: string;
  brush: BrushKind;
  wander: number;
  density: number;
  thickness: number;
  color: string;
  aspectRatio?: CardAspectRatio;
  fontFamily?: FontFamilyKind;
  fontSize?: number;
  letterSpacing?: number;
  lineHeight?: number;
  fontWeight?: number;
  textAlign?: TextAlignKind;
  scatter?: number;
  textFinish?: TextFinishKind;
  effectTextShimmer?: number;
  effectFeibai?: number;
  effectRoughness?: number;
  effectInkBleed?: number;
  effectGlow?: number;
  effectGhost?: number;
  effectMisprint?: number;
  effectStroke?: number;
  placeholder?: string;
  className?: string;
}

function buildTextFinishStyle(
  finish: TextFinishKind | undefined,
  shimmer: number,
): CSSProperties | undefined {
  if (!finish || finish === "none") return undefined;
  const sat = (0.75 + (Math.max(0, Math.min(100, shimmer)) / 100) * 0.55).toFixed(2);
  let backgroundImage = "";
  let backgroundSize = "240% 240%";

  switch (finish) {
    case "holo-prism":
      backgroundImage =
        "linear-gradient(var(--angle, 128deg), #38bdf8 0%, #f472b6 22%, #fde047 44%, #34d399 66%, #a78bfa 86%, #38bdf8 100%)";
      backgroundSize = "280% 280%";
      break;
    case "gradient-aurora":
      backgroundImage =
        "linear-gradient(var(--angle, 128deg), #22d3ee 0%, #34d399 36%, #60a5fa 68%, #c084fc 100%)";
      backgroundSize = "240% 240%";
      break;
    case "gradient-sunset":
      backgroundImage =
        "linear-gradient(var(--angle, 128deg), #f43f5e 0%, #fb923c 35%, #fbbf24 68%, #ec4899 100%)";
      backgroundSize = "240% 240%";
      break;
    case "whitegold":
      backgroundImage =
        "linear-gradient(var(--angle, 128deg), #b88c38 0%, #f8e5b2 28%, #fffdf5 48%, #d6b15c 68%, #fff7df 100%)";
      backgroundSize = "250% 250%";
      break;
    case "platinum":
      backgroundImage =
        "linear-gradient(var(--angle, 128deg), #64748b 0%, #e2e8f0 26%, #ffffff 48%, #94a3b8 66%, #f8fafc 100%)";
      backgroundSize = "250% 250%";
      break;
    case "diamond":
      backgroundImage =
        "linear-gradient(var(--angle, 128deg), #bae6fd 0%, #ffffff 24%, #f5d0fe 48%, #e0f2fe 68%, #ffffff 88%, #bae6fd 100%)";
      backgroundSize = "260% 260%";
      break;
    default:
      return undefined;
  }

  return {
    backgroundImage,
    backgroundSize,
    backgroundPosition: "var(--bgx, 50%) var(--bgy, 50%)",
    backgroundClip: "text",
    WebkitBackgroundClip: "text",
    color: "transparent",
    WebkitTextFillColor: "transparent",
    filter: `saturate(${sat})`,
  };
}

function autoFontSize(text: string, brush: BrushKind, aspectRatio?: CardAspectRatio) {
  const length = Math.max(text.replace(/\s/g, "").length, 1);
  let unit = 9.4;
  if (length > 6) unit = 8.1;
  if (length > 10) unit = 6.35;
  if (length > 16) unit = 5.6;
  if (length > 28) unit = 4.65;
  if (length > 44) unit = 4;
  if (brush === "geometric" || brush === "typewriter" || brush === "seal") {
    unit *= 0.9;
  }
  if (aspectRatio === "16:9") unit *= 0.68;
  else if (aspectRatio === "3:2") unit *= 0.8;
  else if (aspectRatio === "1:1") unit *= 0.9;
  else if (aspectRatio === "9:16") unit *= 1.06;
  return `clamp(4px, ${unit.toFixed(2)}cqw, 58px)`;
}

function resolveFontFamily(brush: BrushKind, fontFamily?: FontFamilyKind): string {
  if (fontFamily && fontFamily !== "auto") {
    const found = FONT_FAMILIES.find((item) => item.id === fontFamily);
    if (found?.stack) return found.stack;
  }
  switch (brush) {
    case "cursive":
    case "dry":
      return '"Ma Shan Zheng", "STKaiti", "KaiTi", cursive';
    case "running":
      return '"Zhi Mang Xing", "Ma Shan Zheng", "STKaiti", cursive';
    case "wild":
      return '"Long Cang", "Liu Jian Mao Cao", "Ma Shan Zheng", cursive';
    case "typewriter":
      return '"ZCOOL XiaoWei", "Noto Serif SC", "Songti SC", serif';
    case "neon":
      return '"Noto Sans SC", "Plus Jakarta Sans", sans-serif';
    case "seal":
    case "cutout":
    case "thread":
    case "geometric":
    default:
      return '"Noto Serif SC", "Songti SC", "STSong", serif';
  }
}

function resolveLineHeight(brush: BrushKind, lineHeight?: number): number {
  if (lineHeight && lineHeight > 0) {
    return Number((lineHeight * 0.1).toFixed(2));
  }
  switch (brush) {
    case "cursive":
      return 1.42;
    case "dry":
      return 1.48;
    case "running":
    case "wild":
      return 1.5;
    case "typewriter":
    case "seal":
      return 1.72;
    case "cutout":
      return 1.85;
    default:
      return 1.68;
  }
}

function resolveLetterSpacing(
  brush: BrushKind,
  density: number,
  letterSpacing?: number,
): string {
  if (letterSpacing !== undefined && letterSpacing !== 0) {
    return `${(letterSpacing * 0.01).toFixed(3)}em`;
  }
  switch (brush) {
    case "cursive":
      return "0.015em";
    case "dry":
    case "running":
    case "wild":
      return "0.03em";
    case "thread":
      return `${(0.04 + density * 0.0009).toFixed(4)}em`;
    case "geometric":
      return `${(0.1 + density * 0.0012).toFixed(4)}em`;
    case "typewriter":
      return `${(0.12 + density * 0.001).toFixed(4)}em`;
    case "seal":
      return "0.14em";
    case "cutout":
      return "0.08em";
    case "neon":
      return "0.06em";
    default:
      return "0.04em";
  }
}

function resolveFontWeight(
  brush: BrushKind,
  thickness: number,
  fontWeight?: number,
): number {
  if (fontWeight && fontWeight > 0) return fontWeight;
  if (brush === "seal") return thickness >= 4 ? 700 : 600;
  if (brush === "neon") return thickness >= 5 ? 500 : 300;
  return thickness >= 4 ? 500 : 400;
}

function pseudoHash(index: number, code: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + code * 78.233 + salt * 37.719) * 43758.5453;
  return x - Math.floor(x);
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

function GlyphRun({
  text,
  brush,
  wander,
  scatter,
  color,
  textFinishStyle,
  isOverlay = false,
}: {
  text: string;
  brush: BrushKind;
  wander: number;
  scatter: number;
  color: string;
  textFinishStyle?: CSSProperties;
  isOverlay?: boolean;
}) {
  const needsPerChar =
    scatter > 0 ||
    brush === "cursive" ||
    brush === "wild" ||
    brush === "cutout" ||
    brush === "typewriter" ||
    brush === "running";

  if (!needsPerChar) {
    return (
      <span
        className={cn("whitespace-pre-wrap", textFinishStyle && "xj-text-fx")}
        style={textFinishStyle}
      >
        {text}
      </span>
    );
  }

  let charIdx = 0;
  const scatterRatio = scatter / 100;
  const darkText = !isLightHex(color);

  return (
    <>
      {text.split("").map((char, i) => {
        if (char === "\n") return <br key={`br-${i}`} />;
        charIdx += 1;
        const code = char.charCodeAt(0);
        const h1 = pseudoHash(charIdx, code, 1);
        const h2 = pseudoHash(charIdx, code, 2);
        const h3 = pseudoHash(charIdx, code, 3);
        const h4 = pseudoHash(charIdx, code, 4);

        let tx = 0;
        let ty = 0;
        let rot = 0;
        let scale = 1;

        if (brush === "cursive") {
          ty += Math.sin(charIdx * 1.55) * wander * 0.0025;
          rot += Math.cos(charIdx * 1.22) * wander * 0.006;
        } else if (brush === "running") {
          ty += Math.sin(charIdx * 1.15) * wander * 0.0018;
          rot += -1.5 + Math.cos(charIdx * 0.9) * wander * 0.004;
        } else if (brush === "wild") {
          ty += (h1 - 0.5) * (0.04 + wander * 0.0022);
          rot += (h2 - 0.5) * (4 + wander * 0.14);
          scale *= 0.92 + h3 * 0.18;
        } else if (brush === "typewriter") {
          ty += (h1 - 0.5) * (0.015 + wander * 0.0012);
          rot += (h2 - 0.5) * (0.6 + wander * 0.03);
        } else if (brush === "cutout") {
          ty += (h1 - 0.5) * (0.04 + wander * 0.0015);
          rot += (h2 - 0.5) * (7 + wander * 0.12);
        }

        if (scatter > 0) {
          tx += (h1 - 0.5) * scatterRatio * 1.9;
          ty += (h2 - 0.5) * scatterRatio * 2.4;
          rot += (h3 - 0.5) * scatterRatio * 42;
          scale *= 1 + (h4 - 0.5) * scatterRatio * 0.36;
        }

        const isCutoutChip = brush === "cutout" && !isOverlay && char.trim().length > 0;

        return (
          <span
            key={`${char}-${i}`}
            className={!isCutoutChip && textFinishStyle ? "xj-text-fx" : undefined}
            style={{
              display: "inline-block",
              transform: `translate(${tx.toFixed(3)}em, ${ty.toFixed(3)}em) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
              marginInline: scatter > 0 ? `${(scatterRatio * 0.1).toFixed(3)}em` : isCutoutChip ? "0.06em" : undefined,
              ...(isCutoutChip
                ? {
                    backgroundColor: darkText ? "rgba(250,249,246,0.92)" : "rgba(28,25,23,0.72)",
                    padding: "0.04em 0.12em",
                    borderRadius: "2px",
                    boxShadow: "0 2px 5px -2px rgba(28,25,23,0.22)",
                  }
                : textFinishStyle || {}),
            }}
          >
            {isCutoutChip && textFinishStyle ? (
              <span className="xj-text-fx" style={textFinishStyle}>
                {char === " " ? "\u00a0" : char}
              </span>
            ) : char === " " ? (
              "\u00a0"
            ) : (
              char
            )}
          </span>
        );
      })}
    </>
  );
}

function BrushOrnament({
  brush,
  wander,
  density,
  thickness,
  color,
}: {
  brush: BrushKind;
  wander: number;
  density: number;
  thickness: number;
  color: string;
}) {
  if (brush === "thread") {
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
      <svg
        className="pointer-events-none absolute -bottom-[0.44em] left-[-2%] h-[0.36em] w-[104%] overflow-visible"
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
    );
  }

  if (brush === "geometric") {
    const points = 3 + Math.round(density / 12);
    const amp = 0.6 + wander / 45;
    const step = 100 / points;
    let polyline = `0 ${6 + amp}`;
    for (let i = 1; i <= points; i += 1) {
      const y = i % 2 === 0 ? 6 + amp : 6 - amp;
      polyline += ` ${(i * step).toFixed(1)} ${y.toFixed(1)}`;
    }
    return (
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
    );
  }

  if (brush === "running") {
    return (
      <svg
        className="pointer-events-none absolute -bottom-3.5 left-[10%] h-[8px] w-[80%] overflow-visible"
        viewBox="0 0 120 10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M2 6c28-5 56 3 90-2 10-1.5 18-1 26 1"
          fill="none"
          stroke={color}
          strokeOpacity={0.35}
          strokeWidth={Math.max(thickness * 0.24, 0.65)}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (brush === "wild") {
    return (
      <svg
        className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)] overflow-visible"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <circle cx="8" cy="14" r="1.2" fill={color} opacity={0.35} />
        <circle cx="92" cy="82" r="1.6" fill={color} opacity={0.32} />
        <circle cx="86" cy="76" r="0.7" fill={color} opacity={0.28} />
        <circle cx="14" cy="88" r="0.8" fill={color} opacity={0.22} />
      </svg>
    );
  }

  if (brush === "typewriter") {
    return (
      <div
        className="pointer-events-none absolute -inset-x-2 -inset-y-2.5 flex justify-between"
        aria-hidden="true"
      >
        <span
          className="h-2.5 w-2.5 border-l border-t"
          style={{ borderColor: color, opacity: 0.28 }}
        />
        <span
          className="h-2.5 w-2.5 self-end border-b border-r"
          style={{ borderColor: color, opacity: 0.28 }}
        />
      </div>
    );
  }

  if (brush === "seal") {
    return (
      <div
        className="pointer-events-none absolute -inset-3 rounded-[2px] border"
        style={{ borderColor: color, opacity: 0.34 }}
        aria-hidden="true"
      >
        <span
          className="absolute inset-[2px] border border-dashed"
          style={{ borderColor: color, opacity: 0.25 }}
        />
        <span
          className="absolute -bottom-[6px] right-2 bg-paper/90 px-1 font-serif text-[7px] tracking-[0.2em] text-[#9B2C2C]"
        >
          印
        </span>
      </div>
    );
  }

  if (brush === "neon") {
    return (
      <div
        className="pointer-events-none mx-auto mt-2.5 h-[1.5px] w-[36%]"
        style={{
          backgroundColor: color,
          opacity: 0.72,
          boxShadow: `0 0 10px ${color}, 0 0 22px ${color}`,
        }}
        aria-hidden="true"
      />
    );
  }

  return null;
}

export default function Calligraphy({
  text,
  brush,
  wander,
  density,
  thickness,
  color,
  aspectRatio,
  fontFamily = "auto",
  fontSize = 0,
  letterSpacing = 0,
  lineHeight = 0,
  fontWeight = 0,
  textAlign = "center",
  scatter = 0,
  textFinish = "none",
  effectTextShimmer = 80,
  effectFeibai = 0,
  effectRoughness = 0,
  effectInkBleed = 0,
  effectGlow = 0,
  effectGhost = 0,
  effectMisprint = 0,
  effectStroke = 0,
  placeholder = "写下一句，想记住的话",
  className,
}: CalligraphyProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const roughFilterId = `xj-rough-${safeId}`;
  const bleedFilterId = `xj-bleed-${safeId}`;

  const empty = text.trim().length === 0;
  const shown = empty ? placeholder : text;

  const computedFontSize =
    fontSize && fontSize > 0
      ? `${(fontSize * 0.25).toFixed(2)}cqw`
      : autoFontSize(shown, brush, aspectRatio);

  const resolvedFont = resolveFontFamily(brush, fontFamily);
  const resolvedLineHeight = resolveLineHeight(brush, lineHeight);
  const resolvedLetterSpacing = resolveLetterSpacing(brush, density, letterSpacing);
  const resolvedWeight = resolveFontWeight(brush, thickness, fontWeight);

  // Feibai mask (dry brush inherent + explicit effectFeibai)
  const feibaiStrength =
    brush === "dry" ? Math.max(effectFeibai, 58) : effectFeibai;
  const feibaiMask =
    feibaiStrength > 0
      ? (() => {
          const solidGap = Math.max(1.2, 7.6 - (feibaiStrength * 0.055 + density * 0.01));
          const fadeAlpha = Math.max(0.08, 0.42 - feibaiStrength * 0.0032);
          return `repeating-linear-gradient(93deg, #000 0px, #000 ${solidGap.toFixed(
            2,
          )}px, rgba(0,0,0,${fadeAlpha.toFixed(2)}) ${solidGap.toFixed(2)}px, rgba(0,0,0,${fadeAlpha.toFixed(
            2,
          )}) ${(solidGap * 1.85).toFixed(2)}px)`;
        })()
      : undefined;

  // Glow shadow (neon inherent + explicit effectGlow)
  const glowStrength = brush === "neon" ? Math.max(effectGlow, 52) : effectGlow;
  const glowShadow =
    glowStrength > 0
      ? `0 0 ${(glowStrength * 0.14).toFixed(1)}px ${color}, 0 0 ${(
          glowStrength * 0.34
        ).toFixed(1)}px ${color}aa, 0 0 ${(glowStrength * 0.65).toFixed(1)}px ${color}55`
      : undefined;

  // Stroke
  const baseBrushStroke =
    brush === "cursive"
      ? Math.max(thickness - 2, 0) * 0.06
      : brush === "dry"
        ? Math.max(thickness - 3, 0) * 0.05
        : 0;
  const totalStrokePx =
    effectStroke > 0 ? effectStroke * 0.045 + baseBrushStroke : baseBrushStroke;
  const strokeIsHollow = effectStroke >= 68;
  const contrastStrokeColor = isLightHex(color)
    ? "rgba(28, 25, 23, 0.86)"
    : "rgba(250, 249, 246, 0.92)";

  const textBaseStyle: CSSProperties = {
    fontFamily: resolvedFont,
    lineHeight: resolvedLineHeight,
    letterSpacing: resolvedLetterSpacing,
    fontWeight: resolvedWeight,
    textAlign,
  };

  const wrapperStyle: CSSProperties = {
    color,
    fontSize: computedFontSize,
    textAlign,
    opacity: empty ? 0.42 : 1,
  };

  const ghostOffset = 1.2 + (effectGhost / 100) * 6.5;
  const misprintOffset = 1 + (effectMisprint / 100) * 5.2;

  const textFinishStyle =
    !empty && !strokeIsHollow ? buildTextFinishStyle(textFinish, effectTextShimmer) : undefined;

  const mainTextStyle: CSSProperties = {
    ...textBaseStyle,
    transform:
      brush === "dry" ? `rotate(${((density - 50) * 0.012).toFixed(3)}deg)` : undefined,
    filter: [
      effectRoughness > 0 ? `url(#${roughFilterId})` : "",
      brush === "dry" ? `contrast(${(1 + wander * 0.002).toFixed(3)})` : "",
      textFinishStyle?.filter ?? "",
    ]
      .filter(Boolean)
      .join(" ") || undefined,
    WebkitMaskImage: feibaiMask,
    maskImage: feibaiMask,
    textShadow: glowShadow,
    ...(totalStrokePx > 0
      ? strokeIsHollow
        ? {
            WebkitTextStroke: `${Math.max(totalStrokePx * 0.72, 1.1).toFixed(2)}px ${color}`,
            color: "transparent",
          }
        : effectStroke > 0
          ? {
              WebkitTextStroke: `${totalStrokePx.toFixed(2)}px ${contrastStrokeColor}`,
              paintOrder: "stroke fill",
            }
          : {
              WebkitTextStroke: `${totalStrokePx.toFixed(2)}px currentColor`,
            }
      : {}),
  };

  return (
    <div className={cn("relative w-full", className)} style={wrapperStyle}>
      {(effectRoughness > 0 || effectInkBleed > 0) && (
        <svg
          className="pointer-events-none absolute h-0 w-0 overflow-hidden"
          aria-hidden="true"
        >
          <defs>
            {effectRoughness > 0 && (
              <filter id={roughFilterId} x="-15%" y="-15%" width="130%" height="130%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.065"
                  numOctaves="3"
                  seed="7"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale={((effectRoughness / 100) * 5.2).toFixed(2)}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            )}
            {effectInkBleed > 0 && (
              <filter id={bleedFilterId} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur
                  stdDeviation={((effectInkBleed / 100) * 3.6).toFixed(2)}
                />
              </filter>
            )}
          </defs>
        </svg>
      )}

      <div className="relative w-full">
        {/* Ink Bleed Layer */}
        {!empty && effectInkBleed > 0 && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none whitespace-pre-wrap"
            style={{
              ...textBaseStyle,
              color,
              filter: `url(#${bleedFilterId})`,
              opacity: Math.min(0.24 + effectInkBleed * 0.005, 0.75),
              transform: `scale(${(1 + effectInkBleed * 0.0007).toFixed(4)})`,
            }}
          >
            <GlyphRun
              text={shown}
              brush={brush}
              wander={wander}
              scatter={scatter}
              color={color}
              isOverlay
            />
          </p>
        )}

        {/* Risograph / Print Misregistration Layers */}
        {!empty && effectMisprint > 0 && (
          <>
            <p
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none whitespace-pre-wrap"
              style={{
                ...textBaseStyle,
                color: "#0EA5E9",
                opacity: 0.36 + effectMisprint * 0.003,
                transform: `translate(${-misprintOffset.toFixed(2)}px, ${(-misprintOffset * 0.45).toFixed(2)}px)`,
              }}
            >
              <GlyphRun
                text={shown}
                brush={brush}
                wander={wander}
                scatter={scatter}
                color="#0EA5E9"
                isOverlay
              />
            </p>
            <p
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none whitespace-pre-wrap"
              style={{
                ...textBaseStyle,
                color: "#E11D48",
                opacity: 0.36 + effectMisprint * 0.003,
                transform: `translate(${misprintOffset.toFixed(2)}px, ${(misprintOffset * 0.55).toFixed(2)}px)`,
              }}
            >
              <GlyphRun
                text={shown}
                brush={brush}
                wander={wander}
                scatter={scatter}
                color="#E11D48"
                isOverlay
              />
            </p>
          </>
        )}

        {/* Double-Exposure Ghost Layers */}
        {!empty && effectGhost > 0 && (
          <>
            <p
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none whitespace-pre-wrap"
              style={{
                ...textBaseStyle,
                color,
                opacity: 0.16 + effectGhost * 0.0028,
                transform: `translate(${ghostOffset.toFixed(2)}px, ${(ghostOffset * 0.65).toFixed(2)}px)`,
              }}
            >
              <GlyphRun
                text={shown}
                brush={brush}
                wander={wander}
                scatter={scatter}
                color={color}
                isOverlay
              />
            </p>
            <p
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none whitespace-pre-wrap"
              style={{
                ...textBaseStyle,
                color,
                opacity: 0.08 + effectGhost * 0.0018,
                transform: `translate(${(ghostOffset * 1.9).toFixed(2)}px, ${(ghostOffset * 1.3).toFixed(2)}px)`,
              }}
            >
              <GlyphRun
                text={shown}
                brush={brush}
                wander={wander}
                scatter={scatter}
                color={color}
                isOverlay
              />
            </p>
          </>
        )}

        {/* Primary Ink Layer */}
        <p className="relative whitespace-pre-wrap" style={mainTextStyle}>
          {empty ? (
            shown
          ) : (
            <GlyphRun
              text={shown}
              brush={brush}
              wander={wander}
              scatter={scatter}
              color={color}
              textFinishStyle={textFinishStyle}
            />
          )}
        </p>

        {/* Brush Structural Ornament */}
        {!empty && (
          <BrushOrnament
            brush={brush}
            wander={wander}
            density={density}
            thickness={thickness}
            color={color}
          />
        )}
      </div>
    </div>
  );
}
