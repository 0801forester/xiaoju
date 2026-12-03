import { forwardRef, useEffect, useState, type CSSProperties, type PointerEvent } from "react";
import {
  resolveAspectCss,
  type BgArtEffect,
  type HandwrittenStroke,
  type Quote,
  type StrokePoint,
} from "../data/quotes";
import Calligraphy from "./Calligraphy";
import HandwritingLayer from "./HandwritingLayer";
import { cn } from "../utils/cn";

interface QuoteArtworkProps {
  quote: Quote;
  onClick?: () => void;
  onTextPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  onTextPointerMove?: (event: PointerEvent<HTMLDivElement>) => void;
  onTextPointerUp?: (event: PointerEvent<HTMLDivElement>) => void;
  editable?: boolean;
  dragging?: boolean;
  exporting?: boolean;
  compact?: boolean;
  handwritingActive?: boolean;
  activeStroke?: HandwrittenStroke | null;
  onStrokeStart?: (point: StrokePoint) => void;
  onStrokeMove?: (point: StrokePoint) => void;
  onStrokeEnd?: () => void;
  className?: string;
}

const LAWN_LOCAL = "/images/lawn.jpg";

function PlantArt() {
  return (
    <svg
      viewBox="0 0 220 280"
      className="h-full w-auto"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="110" cy="252" rx="54" ry="7" fill="#1c1917" opacity="0.06" />
      <g stroke="#4B6149" strokeWidth="1.25" strokeLinecap="round">
        <path d="M110 214V82" />
        <path d="M110 178c-24-3-38-16-43-39 22 1 36 12 43 26" fill="#4B6149" fillOpacity="0.07" />
        <path d="M110 155c22-3 34-16 38-35-20 1-32 11-38 24" fill="#4B6149" fillOpacity="0.05" />
        <path d="M110 133c-17-6-25-20-24-39 17 5 24 17 24 30" fill="#4B6149" fillOpacity="0.06" />
        <path d="M110 111c15-5 22-16 23-31-14 3-21 12-23 22" fill="#4B6149" fillOpacity="0.04" />
        <path d="M110 196c-16-4-25-12-30-25 14 0 24 6 30 14" />
        <path d="M110 192c14-3 23-11 27-23-13 0-22 5-27 12" />
        <path d="M110 96c-3-16 2-27 12-36 4 15 0 26-12 36Z" fill="#4B6149" fillOpacity="0.08" />
        <path d="M110 84c-1-13-7-22-17-28-1 13 4 22 17 28Z" fill="#4B6149" fillOpacity="0.05" />
      </g>
      <g stroke="#3E4A3E" strokeWidth="1.15">
        <path d="M74 212h72v9H74z" fill="#FAF9F6" />
        <path d="M81 221h58l-7 45H88l-7-45Z" fill="#FAF9F6" />
        <path d="M86 232h48M88 242h44" opacity="0.28" />
      </g>
      <g fill="#4B6149" opacity="0.5">
        <circle cx="152" cy="93" r="1.5" />
        <circle cx="65" cy="153" r="1.2" />
        <circle cx="144" cy="150" r="1" />
      </g>
    </svg>
  );
}

function MoonArt() {
  return (
    <svg viewBox="0 0 220 220" className="h-[62%] w-auto" fill="none" aria-hidden="true">
      <circle cx="110" cy="104" r="66" stroke="#1D3587" strokeWidth="0.8" opacity="0.13" />
      <circle cx="110" cy="104" r="52" stroke="#1D3587" strokeWidth="0.7" opacity="0.09" strokeDasharray="1 5" />
      <path
        d="M126 66a40 40 0 1 0 25 68 34 34 0 0 1-25-68Z"
        fill="#1D3587"
        fillOpacity="0.045"
        stroke="#1D3587"
        strokeWidth="0.9"
        strokeOpacity="0.35"
      />
      <circle cx="72" cy="88" r="1.7" fill="#1D3587" opacity="0.4" />
      <circle cx="148" cy="142" r="1.1" fill="#1D3587" opacity="0.3" />
      <circle cx="160" cy="68" r="0.9" fill="#1D3587" opacity="0.3" />
      <path d="M46 160c18 7 42 6 62-2" stroke="#4B6149" strokeWidth="0.8" opacity="0.35" strokeLinecap="round" />
    </svg>
  );
}

function HillsArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 170"
      preserveAspectRatio="none"
      className={cn("w-full", className)}
      fill="none"
      aria-hidden="true"
    >
      <g stroke="#FAF9F6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 108c44-27 78-11 116-32 27-15 46 9 74 4 36-7 56-30 92-20 44 12 70 30 118 12" opacity="0.62" strokeWidth="1.1" />
        <path d="M0 127c40-22 80-4 118-25 30-17 52 6 78 2 38-6 58-26 96-16 42 11 66 25 108 10" opacity="0.4" strokeWidth="0.9" />
        <path d="M0 145c54-18 88 2 132-13 36-12 58 8 92 4 40-5 68-20 104-10 30 8 48 13 72 8" opacity="0.26" strokeWidth="0.8" />
        <path d="M0 160c58-11 104 4 156-6 48-9 82 7 124 2 44-5 72-9 120-2" opacity="0.16" strokeWidth="0.7" />
      </g>
      <g stroke="#FAF9F6" strokeWidth="0.9" opacity="0.46" strokeLinecap="round">
        <path d="M92 122v-19M92 112l-6-7M92 106l6-6M92 116l7-5" />
        <path d="M104 125v-12M104 119l-4-4M104 116l4-4" />
        <path d="M306 126v-16M306 118l-6-6M306 113l5-5" />
      </g>
      <circle cx="332" cy="63" r="13" stroke="#FAF9F6" strokeWidth="0.85" opacity="0.4" />
      <path d="M268 58c4-4 7-4 11 0M282 52c3-3 6-3 9 0" stroke="#FAF9F6" strokeWidth="0.9" opacity="0.42" strokeLinecap="round" />
    </svg>
  );
}

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return 220;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return 220;
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(245, 190, 201, ${alpha})`;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return `rgba(245, 190, 201, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function GradientBackdrop({ quote }: { quote: Quote }) {
  const type = quote.bgGradientType ?? "diffused";
  const c1 = quote.bgColor1 || "#F5BEC9";
  const c2 = quote.bgColor2 || "#BACDEB";
  const c3 = quote.bgColor3 || "#F3E4C9";
  const angle = quote.bgGradientAngle ?? 135;

  if (type === "linear") {
    return (
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 52%, ${c3} 100%)`,
        }}
      />
    );
  }

  if (type === "radial") {
    return (
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 44%, ${c1} 0%, ${c2} 54%, ${c3} 100%)`,
        }}
      />
    );
  }

  if (type === "conic") {
    return (
      <>
        <div
          className="absolute -inset-6 blur-xl"
          style={{
            background: `conic-gradient(from ${angle}deg at 50% 48%, ${c1}, ${c2}, ${c3}, ${c1})`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 48%, ${hexToRgba(c2, 0.25)} 0%, transparent 65%)`,
          }}
        />
      </>
    );
  }

  if (type === "horizon") {
    return (
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 34%, ${c3} 50%, ${c2} 66%, ${c1} 100%)`,
        }}
      />
    );
  }

  // Default: "diffused" mesh gradient
  return (
    <>
      <div className="absolute inset-0" style={{ backgroundColor: c3 }} />
      <div
        className="absolute -left-[22%] -top-[16%] h-[78%] w-[92%] opacity-95 blur-2xl"
        style={{
          background: `radial-gradient(ellipse at 46% 46%, ${hexToRgba(
            c1,
            0.96,
          )} 0%, ${hexToRgba(c1, 0.45)} 44%, ${hexToRgba(c1, 0)} 74%)`,
        }}
      />
      <div
        className="absolute -right-[24%] -top-[10%] h-[82%] w-[88%] opacity-90 blur-2xl"
        style={{
          background: `radial-gradient(ellipse at 50% 48%, ${hexToRgba(
            c2,
            0.96,
          )} 0%, ${hexToRgba(c2, 0.42)} 45%, ${hexToRgba(c2, 0)} 74%)`,
        }}
      />
      <div
        className="absolute -bottom-[28%] left-[8%] h-[78%] w-[96%] opacity-90 blur-3xl"
        style={{
          background: `radial-gradient(ellipse at 50% 50%, ${hexToRgba(
            c3,
            0.94,
          )} 0%, ${hexToRgba(c3, 0.4)} 48%, ${hexToRgba(c3, 0)} 76%)`,
        }}
      />
    </>
  );
}

function CustomPhotoBackdrop({ url }: { url?: string }) {
  const [phase, setPhase] = useState<"cors" | "plain" | "failed">("cors");

  useEffect(() => {
    setPhase("cors");
  }, [url]);

  if (!url || phase === "failed") {
    return (
      <div
        className="absolute inset-0 flex flex-col items-center justify-center bg-[#EFECE5]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 30% 25%, rgba(29,53,135,0.08), transparent 55%), radial-gradient(circle at 75% 75%, rgba(75,97,73,0.08), transparent 55%)",
        }}
      >
        <div className="rounded-[4px] border border-dashed border-ink/15 px-4 py-2.5 text-center">
          <p className="font-serif text-[10px] tracking-[0.12em] text-ink/45">
            {phase === "failed" ? "图片链接暂时无法加载" : "在右侧上传、拖拽或粘贴图片"}
          </p>
        </div>
      </div>
    );
  }

  const isDataUrl = url.startsWith("data:") || url.startsWith("blob:");

  return (
    <div className="absolute inset-0 bg-[#1C1917]">
      <img
        key={`${url}-${phase}`}
        src={url}
        crossOrigin={!isDataUrl && phase === "cors" ? "anonymous" : undefined}
        referrerPolicy="no-referrer"
        alt="自定义背景图片"
        className="h-full w-full object-cover"
        draggable={false}
        onError={() => {
          if (!isDataUrl && phase === "cors") {
            setPhase("plain");
          } else {
            setPhase("failed");
          }
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/30" />
    </div>
  );
}

function FilmLawnPhoto() {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className="absolute inset-x-0 bottom-0 h-[56%] overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 22% 24%, rgba(164,191,134,0.55) 0%, transparent 56%), radial-gradient(ellipse at 82% 78%, rgba(34,49,29,0.72) 0%, transparent 62%), linear-gradient(152deg, #6e8a60 0%, #4b6543 52%, #2f4329 100%)",
      }}
    >
      {!failed && (
        <img
          src={LAWN_LOCAL}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          alt="阳光下带长影的绿色草坪，胶片质感"
          className="h-full w-full object-cover"
          style={{ filter: "saturate(0.88) contrast(1.03) sepia(0.09)" }}
          draggable={false}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1C1917]/10 via-transparent to-[#1C1917]/35" />
      <div className="absolute left-[6%] top-[8%] flex items-center gap-1.5 text-[6.5px] tracking-[0.28em] text-white/60">
        <span className="inline-block h-[5px] w-[5px] border border-white/60" />
        <span>FILM 04</span>
      </div>
    </div>
  );
}

function BackgroundArtOverlay({ effect }: { effect: BgArtEffect }) {
  if (effect === "engraving") {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.28]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(28,25,23,0.45) 0px, rgba(28,25,23,0.45) 0.7px, transparent 0.7px, transparent 3.2px), repeating-linear-gradient(-45deg, rgba(28,25,23,0.22) 0px, rgba(28,25,23,0.22) 0.6px, transparent 0.6px, transparent 4.8px)",
            mixBlendMode: "multiply",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(250,249,246,0.5) 0px, rgba(250,249,246,0.5) 0.5px, transparent 0.5px, transparent 3px)",
          }}
        />
      </>
    );
  }
  if (effect === "halftone") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.34]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(28,25,23,0.48) 1px, transparent 1.1px)",
          backgroundSize: "4.5px 4.5px",
          mixBlendMode: "multiply",
        }}
      />
    );
  }
  if (effect === "duotone") {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "linear-gradient(145deg, #1D3587 0%, #2C4BA5 100%)",
            mixBlendMode: "screen",
            opacity: 0.42,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "#1D3587",
            mixBlendMode: "color",
            opacity: 0.55,
          }}
        />
      </>
    );
  }
  if (effect === "film-fade") {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(245,236,216,0.18) 0%, rgba(28,25,23,0.08) 100%)",
        }}
      />
    );
  }
  if (effect === "vignette") {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 48%, transparent 38%, rgba(28,25,23,0.52) 100%)",
        }}
      />
    );
  }
  return null;
}

function buildBgFilter(quote: Quote): string | undefined {
  const brightness = (quote.bgBrightness ?? 100) / 100;
  const contrast = (quote.bgContrast ?? 100) / 100;
  const blur = quote.bgBlur ?? 0;
  const art = quote.bgArtEffect ?? "none";

  const parts: string[] = [];
  if (brightness !== 1) parts.push(`brightness(${brightness.toFixed(2)})`);
  if (contrast !== 1) parts.push(`contrast(${contrast.toFixed(2)})`);
  if (blur > 0) parts.push(`blur(${blur}px)`);

  if (art === "engraving") {
    parts.push("grayscale(100%)", "contrast(1.42)");
  } else if (art === "halftone") {
    parts.push("grayscale(28%)", "contrast(1.22)");
  } else if (art === "duotone") {
    parts.push("grayscale(100%)", "contrast(1.15)");
  } else if (art === "film-fade") {
    parts.push("sepia(0.28)", "saturate(0.84)", "contrast(0.92)");
  }

  return parts.length > 0 ? parts.join(" ") : undefined;
}

function SourceRow({
  quote,
  color,
  light,
  film,
}: {
  quote: Quote;
  color: string;
  light: boolean;
  film?: boolean;
}) {
  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 px-[7%] pb-[5.5%] pt-10",
        film && "bg-gradient-to-t from-black/35 via-black/10 to-transparent",
      )}
      style={{ color: light ? "rgba(250,249,246,0.94)" : color || "rgba(28,25,23,0.72)" }}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block h-[3px] w-[3px]"
            style={{ background: light ? "rgba(250,249,246,0.8)" : "#1D3587" }}
          />
          <p className="truncate font-serif text-[10px] tracking-[0.08em] opacity-90 sm:text-[11px]">
            {quote.source || "未署名 · 一句私藏"}
          </p>
        </div>
        <p className="mt-1 text-[7.5px] uppercase tracking-[0.24em] opacity-55">
          XiaoJu · private collection
        </p>
      </div>
      <span className="shrink-0 font-display text-[11px] tracking-[0.16em] opacity-65 tabular-nums">
        {quote.date}
      </span>
    </div>
  );
}

const QuoteArtwork = forwardRef<HTMLDivElement, QuoteArtworkProps>(function QuoteArtwork(
  {
    quote,
    onClick,
    onTextPointerDown,
    onTextPointerMove,
    onTextPointerUp,
    editable = false,
    dragging = false,
    exporting = false,
    compact = false,
    handwritingActive = false,
    activeStroke = null,
    onStrokeStart,
    onStrokeMove,
    onStrokeEnd,
    className,
  },
  ref,
) {
  const onFilm = quote.background === "film";
  const isCustom = quote.background === "custom";
  const isSolid = quote.background === "solid";
  const isGradient = quote.background === "gradient";

  const solidHex = quote.bgColor1 || "#FAF9F6";
  const gradAvgLum =
    (hexLuminance(quote.bgColor1 || "#F5BEC9") +
      hexLuminance(quote.bgColor2 || "#BACDEB") +
      hexLuminance(quote.bgColor3 || "#F3E4C9")) /
    3;
  const isDarkSolid = isSolid && hexLuminance(solidHex) < 140;
  const isDarkGradient = isGradient && gradAvgLum < 135;
  const isDarkCustom = isCustom && Boolean(quote.customBgUrl) && (quote.bgBrightness ?? 100) < 115;

  const autoLightText =
    quote.background === "klein" ||
    (onFilm && quote.y >= 47) ||
    isDarkCustom ||
    isDarkSolid ||
    isDarkGradient ||
    quote.bgArtEffect === "duotone";

  const customColor = quote.textColor?.trim();
  const color = customColor || (autoLightText ? "#FAF9F6" : "#1C1917");
  const lightChrome =
    quote.background === "klein" ||
    (onFilm && quote.y >= 47) ||
    (isCustom && Boolean(quote.customBgUrl)) ||
    isDarkSolid ||
    isDarkGradient;

  const align = quote.textAlign ?? "center";
  const alignItemsClass =
    align === "left" ? "items-start" : align === "right" ? "items-end" : "items-center";

  const textStyle: CSSProperties = {
    left: `${quote.x}%`,
    top: `${quote.y}%`,
    width: "80%",
    transform: "translate(-50%, -50%)",
    color,
    touchAction: editable ? "none" : undefined,
    zIndex: 15,
    textShadow:
      quote.background === "paper" && !(quote.effectGlow && quote.effectGlow > 0)
        ? "0 0 12px rgba(250,249,246,0.95), 0 0 4px rgba(250,249,246,0.9)"
        : undefined,
  };

  const bgFilter = buildBgFilter(quote);
  const bgBlurPad = (quote.bgBlur ?? 0) > 0 ? "-inset-4" : "inset-0";

  return (
    <div
      ref={ref}
      onClick={onClick}
      className={cn(
        "relative isolate h-full w-full select-none overflow-hidden",
        onClick && "cursor-pointer",
        className,
      )}
      style={
        {
          containerType: "inline-size",
          backgroundColor:
            quote.background === "klein"
              ? "#1D3587"
              : isSolid
                ? solidHex
                : "#FAF9F6",
        } as CSSProperties
      }
    >
      {/* Filtered Background Canvas */}
      <div
        className={cn("pointer-events-none absolute overflow-hidden", bgBlurPad)}
        style={{ filter: bgFilter }}
      >
        {isGradient && <GradientBackdrop quote={quote} />}

        {isSolid && (
          <div className="absolute inset-0" style={{ backgroundColor: solidHex }} />
        )}

        {quote.background === "paper" && (
          <div className="absolute inset-0 overflow-hidden bg-[#FAF9F6]">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 48%, rgba(255,255,255,0.9) 0%, rgba(244,243,238,0.5) 56%, rgba(240,239,234,0.35) 100%)",
              }}
            />
            {quote.paperArt === "moon" ? (
              <div className="absolute inset-0 flex items-center justify-center opacity-95">
                <MoonArt />
              </div>
            ) : (
              <div className="absolute inset-x-0 bottom-[15%] flex h-[60%] justify-center opacity-95">
                <PlantArt />
              </div>
            )}
            <p className="absolute left-[7%] top-[7%] font-serif text-[7px] tracking-[0.24em] text-ink/30">
              BOTANY · 沿河
            </p>
            <p className="absolute bottom-[17%] left-[7%] font-display text-[7px] tracking-[0.22em] text-ink/25">
              NO. 02
            </p>
            <span className="absolute left-[7%] top-[7%] h-[14px] w-[1px] bg-[#1D3587]/25" />
            <span className="absolute left-[7%] top-[7%] h-[1px] w-[14px] bg-[#1D3587]/25" />
            <span className="absolute bottom-[16%] right-[7%] h-[10px] w-[10px] border-b border-r border-[#4B6149]/30" />
          </div>
        )}

        {quote.background === "klein" && (
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(115% 90% at 18% 4%, rgba(72,104,190,0.55) 0%, rgba(29,53,135,0) 58%), radial-gradient(100% 80% at 95% 100%, rgba(11,25,72,0.65) 0%, rgba(29,53,135,0) 64%), linear-gradient(160deg, #203a90 0%, #1D3587 55%, #182d74 100%)",
              }}
            />
            <div
              className="absolute inset-0 opacity-[0.14]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(250,249,246,0.35) 0px, rgba(250,249,246,0.35) 0.5px, transparent 0.5px, transparent 4px)",
              }}
            />
            <HillsArt className="absolute inset-x-0 bottom-0 h-[38%] opacity-90" />
            <span className="absolute right-[7%] top-[8%] h-[26px] w-[1px] bg-[#FAF9F6]/25" />
          </div>
        )}

        {onFilm && (
          <div className="absolute inset-0 overflow-hidden bg-[#FAF9F6]">
            <div className="absolute inset-x-0 top-0 h-[46%]">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse at 30% 20%, rgba(240,236,226,0.6) 0%, transparent 65%), #FAF9F6",
                }}
              />
              <div className="absolute inset-x-[7%] top-[24%] flex items-center justify-between text-[7px] uppercase tracking-[0.3em] text-ink/40">
                <span>Field note</span>
                <span>35mm · 04</span>
              </div>
              <p className="absolute inset-x-[7%] top-[38%] font-serif text-[12px] tracking-[0.22em] text-ink/45">
                夏天，有两种说法。
              </p>
              <div className="absolute inset-x-[7%] top-[58%] h-px bg-ink/10" />
            </div>
            <FilmLawnPhoto />
          </div>
        )}

        {isCustom && <CustomPhotoBackdrop url={quote.customBgUrl} />}
      </div>

      {/* Background Art Overlay (Engraving / Halftone / Duotone / Fade / Vignette) */}
      <BackgroundArtOverlay effect={quote.bgArtEffect ?? "none"} />

      {!quote.hideTypedText &&
        !(quote.text.trim().length === 0 && ((quote.handwritingStrokes?.length ?? 0) > 0 || Boolean(activeStroke) || handwritingActive)) && (
          <div
            onPointerDown={onTextPointerDown}
            onPointerMove={onTextPointerMove}
            onPointerUp={onTextPointerUp}
            onPointerCancel={onTextPointerUp}
            className={cn(
              "absolute flex flex-col justify-center",
              alignItemsClass,
              editable && !handwritingActive && "group/text cursor-grab active:cursor-grabbing",
              editable && !handwritingActive && dragging && "cursor-grabbing",
            )}
            style={textStyle}
          >
            {editable && dragging && !exporting && (
              <span className="pointer-events-none absolute -inset-3 border border-dashed border-[#1D3587]/55">
                <span className="absolute -left-[2.5px] -top-[2.5px] h-[4px] w-[4px] bg-[#1D3587]" />
                <span className="absolute -right-[2.5px] -top-[2.5px] h-[4px] w-[4px] bg-[#1D3587]" />
                <span className="absolute -bottom-[2.5px] -left-[2.5px] h-[4px] w-[4px] bg-[#1D3587]" />
                <span className="absolute -bottom-[2.5px] -right-[2.5px] h-[4px] w-[4px] bg-[#1D3587]" />
              </span>
            )}
            <Calligraphy
              text={quote.text}
              brush={quote.brush}
              wander={quote.wander}
              density={quote.density}
              thickness={quote.thickness}
              color={color}
              aspectRatio={quote.aspectRatio}
              fontFamily={quote.fontFamily}
              fontSize={quote.fontSize}
              letterSpacing={quote.letterSpacing}
              lineHeight={quote.lineHeight}
              fontWeight={quote.fontWeight}
              textAlign={quote.textAlign}
              scatter={quote.scatter}
              textFinish={quote.textFinish}
              effectTextShimmer={quote.effectTextShimmer}
              effectFeibai={quote.effectFeibai}
              effectRoughness={quote.effectRoughness}
              effectInkBleed={quote.effectInkBleed}
              effectGlow={quote.effectGlow}
              effectGhost={quote.effectGhost}
              effectMisprint={quote.effectMisprint}
              effectStroke={quote.effectStroke}
              placeholder={editable ? "写下一句，想记住的话" : "（空白的一句）"}
            />
          </div>
        )}

      <HandwritingLayer
        strokes={quote.handwritingStrokes ?? []}
        activeStroke={activeStroke}
        aspectCss={resolveAspectCss(quote)}
        interactive={handwritingActive}
        onStrokeStart={onStrokeStart}
        onStrokeMove={onStrokeMove}
        onStrokeEnd={onStrokeEnd}
      />

      {quote.text.trim().length === 0 &&
        (quote.handwritingStrokes?.length ?? 0) === 0 &&
        !editable && <div className="absolute inset-0 z-10" />}

      {!compact && (
        <>
          <SourceRow
            quote={quote}
            color={lightChrome ? "#FAF9F6" : "rgba(28,25,23,0.72)"}
            light={lightChrome}
            film={onFilm || (isCustom && Boolean(quote.customBgUrl))}
          />

          <div className="absolute inset-x-0 top-0 z-20 flex justify-center pt-[4.5%] text-[6.5px] uppercase tracking-[0.34em] opacity-40">
            <span style={{ color: lightChrome ? "#FAF9F6" : "#1C1917" }}>
              Xiao Ju · 私人句集
            </span>
          </div>
        </>
      )}

      <div
        className={cn(
          "pointer-events-none absolute inset-0 z-30",
          lightChrome ? "grain-light" : "grain-layer",
        )}
        style={{ opacity: Math.min(0.14 + quote.grain * 0.0042, 0.58) }}
      />

      {quote.background === "gradient" && !compact && (
        <div className="pointer-events-none absolute inset-[4%] z-10 border border-[#1C1917]/[0.07]">
          <span className="absolute -left-[2px] -top-[2px] h-[7px] w-[7px] border-l border-t border-[#1D3587]/40" />
          <span className="absolute -bottom-[2px] -right-[2px] h-[7px] w-[7px] border-b border-r border-[#1D3587]/40" />
        </div>
      )}
    </div>
  );
});

export default QuoteArtwork;
