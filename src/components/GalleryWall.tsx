import { useCallback, useEffect, useRef, useState } from "react";
import { resolveAspectCss, type Quote } from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import { ArrowUpRightIcon, EyeIcon, StarIcon } from "./icons";
import { cn } from "../utils/cn";

interface GalleryWallProps {
  quotes: Quote[];
  onView: (quote: Quote) => void;
  onEdit: (quote: Quote) => void;
  onStar: (quote: Quote) => void;
}

function shortLabel(quote: Quote): string {
  const clean = quote.text.replace(/[，。！？、；：“”‘’\s]/g, "").trim();
  if (clean.length > 0) {
    return clean.length > 10 ? `${clean.slice(0, 10)}…` : clean;
  }
  if (quote.handwritingStrokes && quote.handwritingStrokes.length > 0) {
    return quote.source || "手写一句";
  }
  return quote.source || "未命名句";
}

export default function GalleryWall({
  quotes,
  onView,
  onEdit,
  onStar,
}: GalleryWallProps) {
  const [subMode, setSubMode] = useState<"gallery" | "list">("gallery");
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [scrollFactors, setScrollFactors] = useState<number[]>(() =>
    quotes.map((_, idx) => (idx === 0 ? 1 : 0.86)),
  );
  const [mouseNorm, setMouseNorm] = useState({ x: 0, y: 0 });
  const [wheelImpulse, setWheelImpulse] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wheelDecayRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const updateScrollFocus = useCallback(() => {
    const vh = window.innerHeight || 900;
    const centerY = vh * 0.5;
    let bestIdx = 0;
    let bestDist = Infinity;

    const nextFactors = quotes.map((_, idx) => {
      const el = cardRefs.current[idx];
      if (!el) return idx === 0 ? 1 : 0.86;
      const rect = el.getBoundingClientRect();
      const cardCenter = rect.top + rect.height * 0.5;
      const normalizedDist = Math.abs(cardCenter - centerY) / (vh * 0.58);
      if (normalizedDist < bestDist) {
        bestDist = normalizedDist;
        bestIdx = idx;
      }
      return Math.max(0.76, Math.min(1, 1 - normalizedDist * 0.19));
    });

    setActiveIndex(bestIdx);
    setScrollFactors(nextFactors);
  }, [quotes]);

  useEffect(() => {
    if (subMode !== "gallery") return;
    const scheduleUpdate = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateScrollFocus();
      });
    };

    updateScrollFocus();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    const onWheel = (event: WheelEvent) => {
      const clamped = Math.max(-24, Math.min(24, event.deltaY * 0.14));
      setWheelImpulse(clamped);
      if (wheelDecayRef.current) window.clearTimeout(wheelDecayRef.current);
      wheelDecayRef.current = window.setTimeout(() => setWheelImpulse(0), 140);
    };
    window.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("wheel", onWheel);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (wheelDecayRef.current) window.clearTimeout(wheelDecayRef.current);
    };
  }, [subMode, updateScrollFocus]);

  const scrollToCard = (idx: number) => {
    setActiveIndex(idx);
    const el = cardRefs.current[idx];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const activeQuote = quotes[Math.min(activeIndex, quotes.length - 1)] ?? quotes[0];

  return (
    <div
      ref={stageRef}
      onPointerMove={(event) => {
        if (!stageRef.current) return;
        const rect = stageRef.current.getBoundingClientRect();
        const nx = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
        const ny = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
        setMouseNorm({
          x: Math.max(-1, Math.min(1, nx)),
          y: Math.max(-1, Math.min(1, ny)),
        });
      }}
      onPointerLeave={() => setMouseNorm({ x: 0, y: 0 })}
      className="relative"
    >
      {/* Mobile index & mode bar */}
      <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
        <div className="no-scrollbar flex flex-1 items-center gap-3 overflow-x-auto py-1">
          {quotes.map((q, idx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => scrollToCard(idx)}
              className={cn(
                "shrink-0 whitespace-nowrap text-[11px] tracking-[0.04em] transition-colors",
                idx === activeIndex
                  ? "font-semibold text-ink underline decoration-klein/60 underline-offset-4"
                  : "text-ink/38 hover:text-ink/70",
              )}
            >
              ({idx + 1}) {shortLabel(q)}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2 text-[10px] tracking-[0.14em] uppercase">
          <button
            type="button"
            onClick={() => setSubMode("list")}
            className={cn(
              "transition-colors",
              subMode === "list"
                ? "font-semibold text-ink underline underline-offset-4"
                : "text-ink/35",
            )}
          >
            LIST
          </button>
          <button
            type="button"
            onClick={() => setSubMode("gallery")}
            className={cn(
              "transition-colors",
              subMode === "gallery"
                ? "font-semibold text-ink underline underline-offset-4"
                : "text-ink/35",
            )}
          >
            GALLERY
          </button>
        </div>
      </div>

      {/* Editorial 3-column layout matching reference gallery aesthetic */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[190px_minmax(0,1fr)_136px] xl:grid-cols-[215px_minmax(0,1fr)_150px]">
        {/* Left index rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-16 pt-2">
            <p className="mb-3 text-[9.5px] uppercase tracking-[0.2em] text-ink/32">
              Archive · {String(quotes.length).padStart(2, "0")}
            </p>
            <ul className="space-y-1.5">
              {quotes.map((quote, idx) => {
                const isActive =
                  hoveredId !== null ? hoveredId === quote.id : idx === activeIndex;
                return (
                  <li key={quote.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (subMode === "list") {
                          onView(quote);
                        } else {
                          scrollToCard(idx);
                        }
                      }}
                      onMouseEnter={() => setHoveredId(quote.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={cn(
                        "block w-full truncate text-left transition-all duration-200",
                        isActive
                          ? "py-0.5 font-serif text-[16px] font-semibold tracking-[-0.01em] text-ink xl:text-[17px]"
                          : "text-[11px] tracking-[0.04em] text-ink/34 hover:text-ink/75",
                      )}
                    >
                      {shortLabel(quote)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Center artwork stage */}
        <div className="min-w-0">
          {subMode === "gallery" ? (
            <div className="flex flex-col items-center gap-10 py-2 sm:gap-14 sm:py-4">
              {quotes.map((quote, idx) => {
                const aspect = resolveAspectCss(quote);
                const maxWClass =
                  quote.aspectRatio === "9:16"
                    ? "max-w-[320px] sm:max-w-[360px]"
                    : quote.aspectRatio === "16:9" || quote.aspectRatio === "3:2"
                      ? "max-w-[520px] sm:max-w-[600px]"
                      : "max-w-[460px] sm:max-w-[520px]";
                const factor = scrollFactors[idx] ?? 0.88;
                const isHovered = hoveredId === quote.id;
                const isFocused = idx === activeIndex;
                const labelLeft = idx % 2 === 0;

                // Subtle interactive mouse parallax + wheel velocity shift
                const parallaxX = mouseNorm.x * (isHovered ? 10 : isFocused ? 5 : 2.5);
                const parallaxY =
                  mouseNorm.y * (isHovered ? 8 : isFocused ? 4 : 2) +
                  wheelImpulse * (idx % 2 === 0 ? -0.35 : 0.25);
                const rotY = isHovered ? mouseNorm.x * 4.2 : mouseNorm.x * 1.4;
                const rotX = isHovered ? -mouseNorm.y * 4.2 : -mouseNorm.y * 1.2;
                const finalScale = isHovered ? Math.min(factor + 0.04, 1.03) : factor;

                return (
                  <div
                    key={quote.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    className="relative flex w-full justify-center"
                    style={{ perspective: "1100px" }}
                  >
                    <div
                      className={cn(
                        "relative w-full transition-[transform,opacity] duration-300 ease-out will-change-transform",
                        maxWClass,
                      )}
                      style={{
                        transform: `translate3d(${parallaxX.toFixed(1)}px, ${parallaxY.toFixed(
                          1,
                        )}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(
                          2,
                        )}deg) scale(${finalScale.toFixed(3)})`,
                        opacity: Math.max(0.74, factor),
                      }}
                      onMouseEnter={() => setHoveredId(quote.id)}
                      onMouseLeave={() => setHoveredId(null)}
                    >
                      {/* Parenthesized gallery index like reference screenshot (1), (2), (3) */}
                      <span
                        className={cn(
                          "pointer-events-none absolute z-20 font-display text-[11px] tracking-[0.06em] tabular-nums transition-colors duration-200",
                          isFocused || isHovered ? "text-ink/75" : "text-ink/38",
                          labelLeft
                            ? "bottom-1.5 left-1.5 sm:-left-8 sm:bottom-1"
                            : "bottom-1.5 right-1.5 sm:-right-8 sm:bottom-1",
                        )}
                      >
                        ({idx + 1})
                      </span>

                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`查看「${quote.text}」`}
                        onClick={() => onView(quote)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onView(quote);
                          }
                        }}
                        className={cn(
                          "group relative w-full overflow-hidden rounded-[2px] bg-paper shadow-[0_20px_50px_-28px_rgba(28,25,23,0.38)] ring-1 transition-shadow duration-300",
                          isFocused || isHovered
                            ? "ring-ink/15 shadow-[0_28px_70px_-30px_rgba(28,25,23,0.48)]"
                            : "ring-ink/[0.07]",
                        )}
                        style={{ aspectRatio: aspect }}
                      >
                        <QuoteArtwork quote={quote} />

                        {/* Quiet hover/focus actions */}
                        <div className="absolute right-3 top-3 z-40 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                          <button
                            type="button"
                            aria-label={quote.favorite ? "取消星标" : "加入星标"}
                            onClick={(event) => {
                              event.stopPropagation();
                              onStar(quote);
                            }}
                            className={cn(
                              "flex h-7 w-7 items-center justify-center rounded-[3px] border border-white/35 bg-paper/85 backdrop-blur-sm transition-colors hover:bg-paper",
                              quote.favorite ? "text-klein" : "text-ink/55 hover:text-klein",
                            )}
                          >
                            <StarIcon size={12} filled={quote.favorite} />
                          </button>
                          <button
                            type="button"
                            aria-label="进入工作室编辑"
                            onClick={(event) => {
                              event.stopPropagation();
                              onEdit(quote);
                            }}
                            className="flex h-7 items-center gap-1 rounded-[3px] border border-white/35 bg-paper/88 px-2 text-[9.5px] tracking-[0.06em] text-ink/75 backdrop-blur-sm transition-colors hover:bg-paper hover:text-klein"
                          >
                            编辑
                            <ArrowUpRightIcon size={9} />
                          </button>
                        </div>

                        <div className="pointer-events-none absolute bottom-[15%] right-3 z-40 translate-y-1 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                          <span className="inline-flex items-center gap-1 rounded-[3px] bg-paper/90 px-2.5 py-1 text-[9.5px] tracking-[0.08em] text-ink/75 backdrop-blur-sm">
                            <EyeIcon size={10} />
                            点击查看
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Editorial LIST mode */
            <div className="divide-y divide-ink/[0.08] border-y border-ink/[0.08] xj-anim-fade">
              {quotes.map((quote, idx) => (
                <div
                  key={quote.id}
                  onMouseEnter={() => setHoveredId(quote.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="group flex items-center gap-4 py-4 transition-colors hover:bg-white/40 sm:gap-6 sm:px-2"
                >
                  <span className="w-8 shrink-0 font-display text-[11px] tracking-[0.08em] text-ink/40 tabular-nums">
                    ({idx + 1})
                  </span>
                  <button
                    type="button"
                    onClick={() => onView(quote)}
                    className="relative h-14 w-11 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-ink/10 transition-transform duration-200 group-hover:scale-105"
                  >
                    <QuoteArtwork quote={quote} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onView(quote)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-serif text-[14px] text-ink/85 group-hover:text-klein">
                      {quote.text ||
                        (quote.handwritingStrokes?.length ? "（手写一句）" : "（空白的一句）")}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-[10.5px] text-ink/42">
                      <span className="truncate">{quote.source || "未署名"}</span>
                      <span aria-hidden="true">·</span>
                      <span># {quote.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-display tabular-nums">{quote.date}</span>
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={quote.favorite ? "取消星标" : "加入星标"}
                      onClick={() => onStar(quote)}
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-[4px] border border-ink/10 transition-colors",
                        quote.favorite
                          ? "border-klein/35 text-klein"
                          : "text-ink/35 hover:text-klein",
                      )}
                    >
                      <StarIcon size={12} filled={quote.favorite} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(quote)}
                      className="hidden h-8 items-center gap-1 rounded-[4px] border border-ink/12 px-2.5 text-[10px] tracking-[0.06em] text-ink/55 transition-colors hover:border-klein/40 hover:text-klein sm:flex"
                    >
                      编辑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right mode & focused-card rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-16 flex flex-col items-end pt-2 text-right">
            <div className="flex items-center gap-3 text-[10.5px] uppercase tracking-[0.14em]">
              <button
                type="button"
                onClick={() => setSubMode("list")}
                className={cn(
                  "transition-colors",
                  subMode === "list"
                    ? "font-semibold text-ink underline decoration-ink underline-offset-4"
                    : "text-ink/32 hover:text-ink/70",
                )}
              >
                LIST
              </button>
              <button
                type="button"
                onClick={() => setSubMode("gallery")}
                className={cn(
                  "transition-colors",
                  subMode === "gallery"
                    ? "font-semibold text-ink underline decoration-ink underline-offset-4"
                    : "text-ink/32 hover:text-ink/70",
                )}
              >
                GALLERY
              </button>
            </div>

            {activeQuote && (
              <div className="mt-10 w-full space-y-2 border-t border-ink/[0.08] pt-4 text-right">
                <p className="font-display text-[11px] tracking-[0.14em] text-ink/40 tabular-nums">
                  ({activeIndex + 1}) / ({quotes.length})
                </p>
                <p className="truncate font-serif text-[11px] text-ink/65">
                  {activeQuote.source || "未署名"}
                </p>
                <p className="text-[10px] tracking-[0.06em] text-ink/35">
                  # {activeQuote.tag} · {activeQuote.date}
                </p>
                <button
                  type="button"
                  onClick={() => onView(activeQuote)}
                  className="mt-2 inline-flex items-center gap-1 text-[10px] tracking-[0.08em] text-klein underline decoration-klein/30 underline-offset-4 hover:decoration-klein"
                >
                  查看这张
                  <ArrowUpRightIcon size={10} />
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
