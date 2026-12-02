import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { BRUSHES, resolveAspectCss, type Quote } from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import {
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  StarIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface QuoteLightboxProps {
  quotes: Quote[];
  currentId: string;
  onSelectId: (id: string) => void;
  onClose: () => void;
  onEdit: (quote: Quote) => void;
  onStar: (quote: Quote) => void;
  onCopy: (quote: Quote) => void;
  onToast: (message: string) => void;
}

export default function QuoteLightbox({
  quotes,
  currentId,
  onSelectId,
  onClose,
  onEdit,
  onStar,
  onCopy,
  onToast,
}: QuoteLightboxProps) {
  const index = Math.max(
    quotes.findIndex((q) => q.id === currentId),
    0,
  );
  const quote = quotes[index];
  const artworkRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && quotes.length > 1) {
        const prev = quotes[(index - 1 + quotes.length) % quotes.length];
        onSelectId(prev.id);
      }
      if (event.key === "ArrowRight" && quotes.length > 1) {
        const next = quotes[(index + 1) % quotes.length];
        onSelectId(next.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [index, onClose, onSelectId, quotes]);

  if (!quote) return null;

  const brushLabel = BRUSHES.find((b) => b.id === quote.brush)?.label ?? quote.brush;

  const handleExport = async () => {
    if (!artworkRef.current || exporting) return;
    setExporting(true);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => window.setTimeout(resolve, 100));
      const dataUrl = await toPng(artworkRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: quote.background === "klein" ? "#1D3587" : "#FAF9F6",
      });
      const link = document.createElement("a");
      const name = quote.text.trim().slice(0, 12) || "未命名的一句";
      link.download = `小句-${name}.png`;
      link.href = dataUrl;
      link.click();
      onToast("高清剧照已导出 · 3× PNG");
    } catch {
      onToast("导出没有成功，可尝试进入工作室导出");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`查看「${quote.text}」`}
      className="fixed inset-0 z-[65] flex flex-col bg-[#141312]/88 text-paper backdrop-blur-md xj-anim-fade"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {/* Top viewer bar */}
      <header className="flex shrink-0 items-center justify-between px-4 py-3.5 sm:px-8">
        <div className="flex items-center gap-3 text-[11px] tracking-[0.14em] text-paper/65">
          <span className="font-display tabular-nums text-paper">
            ({index + 1}) / ({quotes.length})
          </span>
          <span className="h-3 w-px bg-paper/20" />
          <span className="text-paper/60"># {quote.tag}</span>
          <span className="hidden font-display tabular-nums text-paper/45 sm:inline">
            {quote.date}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭大图查看"
          className="flex h-9 items-center gap-2 rounded-[4px] border border-paper/18 px-3 text-[11px] tracking-[0.08em] text-paper/80 transition-colors hover:border-paper/40 hover:bg-paper/10 hover:text-paper"
        >
          <span className="hidden sm:inline">ESC</span>
          <CloseIcon size={14} />
        </button>
      </header>

      {/* Main viewer stage */}
      <div
        className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-4 pb-8 pt-2 lg:flex-row lg:gap-12 lg:px-14"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        {quotes.length > 1 && (
          <button
            type="button"
            aria-label="上一张"
            onClick={() => onSelectId(quotes[(index - 1 + quotes.length) % quotes.length].id)}
            className="fixed left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[4px] border border-paper/15 bg-black/30 text-paper/70 backdrop-blur-sm transition-colors hover:border-paper/40 hover:text-paper sm:flex lg:left-7"
          >
            <ChevronLeftIcon size={16} />
          </button>
        )}

        {/* Artwork canvas with subtle pointer tilt */}
        <div
          className={cn(
            "relative w-full shrink-0",
            quote.aspectRatio === "9:16"
              ? "max-w-[270px] sm:max-w-[300px]"
              : quote.aspectRatio === "16:9" || quote.aspectRatio === "3:2"
                ? "max-w-[440px] sm:max-w-[540px] lg:max-w-[580px]"
                : "max-w-[340px] sm:max-w-[400px] lg:max-w-[430px]",
          )}
          style={{ aspectRatio: resolveAspectCss(quote), perspective: "1200px" }}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
            setTilt({ x: nx, y: ny });
          }}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <div
            className="h-full w-full overflow-hidden rounded-[3px] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.75)] ring-1 ring-white/10 transition-transform duration-200 ease-out"
            style={{
              transform: `rotateY(${(tilt.x * 3.5).toFixed(2)}deg) rotateX(${(
                -tilt.y * 3.5
              ).toFixed(2)}deg)`,
            }}
          >
            <QuoteArtwork ref={artworkRef} quote={quote} exporting={exporting} />
          </div>
        </div>

        {/* Clean side caption & actions */}
        <aside className="flex w-full max-w-[360px] flex-col justify-between gap-6 lg:w-[300px]">
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.26em] text-paper/45">
              Archive inspection
            </p>
            <p className="mt-3 font-serif text-[18px] leading-[1.8] tracking-[0.03em] text-paper/95">
              「{quote.text || (quote.handwritingStrokes?.length ? "（手写一句）" : "（空白的一句）")}」
            </p>
            <p className="mt-3 font-serif text-[12px] tracking-[0.06em] text-paper/60">
              —— {quote.source || "一句私藏"}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tracking-[0.06em] text-paper/45">
              <span>{brushLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-display tabular-nums">{quote.date}</span>
              {quote.scatter ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>字散 {quote.scatter}%</span>
                </>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onEdit(quote)}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-paper text-[12px] font-medium tracking-[0.06em] text-ink transition-colors hover:bg-paper/90"
            >
              进入工作室编辑
              <ArrowUpRightIcon size={13} />
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onStar(quote)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-[4px] border text-[11px] tracking-[0.04em] transition-colors",
                  quote.favorite
                    ? "border-paper/45 bg-paper/15 text-paper"
                    : "border-paper/18 text-paper/70 hover:border-paper/35 hover:text-paper",
                )}
              >
                <StarIcon size={12} filled={quote.favorite} />
                {quote.favorite ? "已星标" : "星标"}
              </button>
              <button
                type="button"
                onClick={() => onCopy(quote)}
                className="flex h-9 items-center justify-center gap-1.5 rounded-[4px] border border-paper/18 text-[11px] tracking-[0.04em] text-paper/70 transition-colors hover:border-paper/35 hover:text-paper"
              >
                <CopyIcon size={12} />
                复制
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="flex h-9 items-center justify-center gap-1.5 rounded-[4px] border border-paper/18 text-[11px] tracking-[0.04em] text-paper/70 transition-colors hover:border-paper/35 hover:text-paper disabled:opacity-50"
              >
                <DownloadIcon size={12} />
                {exporting ? "导出中" : "导出"}
              </button>
            </div>

            {quotes.length > 1 && (
              <div className="mt-1 flex items-center justify-between pt-2 sm:hidden">
                <button
                  type="button"
                  onClick={() =>
                    onSelectId(quotes[(index - 1 + quotes.length) % quotes.length].id)
                  }
                  className="flex h-10 items-center gap-1.5 rounded-[4px] border border-paper/18 px-4 text-[11px] text-paper/80"
                >
                  <ChevronLeftIcon size={13} />
                  上一张
                </button>
                <button
                  type="button"
                  onClick={() => onSelectId(quotes[(index + 1) % quotes.length].id)}
                  className="flex h-10 items-center gap-1.5 rounded-[4px] border border-paper/18 px-4 text-[11px] text-paper/80"
                >
                  下一张
                  <ChevronRightIcon size={13} />
                </button>
              </div>
            )}
          </div>
        </aside>

        {quotes.length > 1 && (
          <button
            type="button"
            aria-label="下一张"
            onClick={() => onSelectId(quotes[(index + 1) % quotes.length].id)}
            className="fixed right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[4px] border border-paper/15 bg-black/30 text-paper/70 backdrop-blur-sm transition-colors hover:border-paper/40 hover:text-paper sm:flex lg:right-7"
          >
            <ChevronRightIcon size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
