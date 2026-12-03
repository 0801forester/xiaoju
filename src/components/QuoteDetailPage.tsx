import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toPng } from "html-to-image";
import { BRUSHES, resolveAspectCss, type Quote } from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import HoloCard from "./HoloCard";
import HoloPresetBar from "./HoloPresetBar";
import {
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  StarIcon,
  TrashIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface QuoteDetailPageProps {
  quotes: Quote[];
  quoteId: string;
  onEdit: (quote: Quote) => void;
  onStar: (quote: Quote) => void;
  onCopy: (quote: Quote) => void;
  onDelete: (id: string) => void;
  onToast: (message: string) => void;
}

export default function QuoteDetailPage({
  quotes,
  quoteId,
  onEdit,
  onStar,
  onCopy,
  onDelete,
  onToast,
}: QuoteDetailPageProps) {
  const navigate = useNavigate();
  const artworkRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const index = quotes.findIndex((q) => q.id === quoteId);
  const quote = index >= 0 ? quotes[index] : null;

  if (!quote) {
    return (
      <div className="mx-auto max-w-[520px] py-20 text-center xj-anim-fade">
        <p className="font-serif text-[20px] text-ink/80">没有找到这条句子记录</p>
        <p className="mt-2 text-[14px] text-ink/50">它可能已被删除或移出了当前收藏。</p>
        <button
          type="button"
          onClick={() => navigate("/quotes")}
          className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-klein px-4 text-[13.5px] text-paper hover:bg-klein-deep"
        >
          <ChevronLeftIcon size={14} />
          返回私人句集
        </button>
      </div>
    );
  }

  const prevQuote = quotes.length > 1 ? quotes[(index - 1 + quotes.length) % quotes.length] : null;
  const nextQuote = quotes.length > 1 ? quotes[(index + 1) % quotes.length] : null;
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
      const name = quote.text.trim().slice(0, 12) || "手写一句";
      link.download = `小句-${name}.png`;
      link.href = dataUrl;
      link.click();
      onToast("高清剧照已导出 · 3× PNG");
    } catch {
      onToast("导出没有成功，可进入工作室再试");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="py-7 xj-anim-fade sm:py-9">
      {/* Sub-route top navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.08] pb-4">
        <button
          type="button"
          onClick={() => navigate("/quotes")}
          className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/12 bg-white/50 px-3 text-[13.5px] text-ink/75 transition-colors hover:border-klein/40 hover:text-klein"
        >
          <ChevronLeftIcon size={14} />
          返回私人句集
        </button>

        <div className="flex items-center gap-2 text-[13px] text-ink/55">
          <span className="font-display tabular-nums">
            第 {String(index + 1).padStart(2, "0")} / {String(quotes.length).padStart(2, "0")} 句
          </span>
          {prevQuote && nextQuote && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="上一句"
                onClick={() => {
                  setConfirmDelete(false);
                  navigate(`/quotes/${prevQuote.id}`);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-ink/12 bg-white/50 text-ink/65 hover:border-klein/40 hover:text-klein"
              >
                <ChevronLeftIcon size={15} />
              </button>
              <button
                type="button"
                aria-label="下一句"
                onClick={() => {
                  setConfirmDelete(false);
                  navigate(`/quotes/${nextQuote.id}`);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-ink/12 bg-white/50 text-ink/65 hover:border-klein/40 hover:text-klein"
              >
                <ChevronRightIcon size={15} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main detail stage */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
        <div className="flex flex-col items-center gap-5 rounded-[4px] border border-ink/[0.08] bg-stone-warm/55 p-6 sm:p-10">
          <div
            className={cn(
              "w-full",
              quote.aspectRatio === "9:16"
                ? "max-w-[300px]"
                : quote.aspectRatio === "16:9" || quote.aspectRatio === "3:2"
                  ? "max-w-[560px]"
                  : "max-w-[430px]",
            )}
            style={{ aspectRatio: resolveAspectCss(quote) }}
          >
            <HoloCard
              tiltMax={10}
              disabled={exporting}
              innerClassName="overflow-hidden rounded-[3px] shadow-[0_26px_64px_-24px_rgba(28,25,23,0.42)] ring-1 ring-ink/[0.08]"
            >
              <QuoteArtwork ref={artworkRef} quote={quote} exporting={exporting} />
            </HoloCard>
          </div>
          <HoloPresetBar variant="dock" className="w-full max-w-[560px]" />
        </div>

        <aside className="flex flex-col justify-between gap-6 rounded-[4px] border border-ink/[0.08] bg-white/45 p-6 sm:p-8">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-klein/75">
              Quote detail · 单句档案
            </p>
            <h1 className="mt-4 font-serif text-[22px] font-normal leading-[1.85] tracking-[0.02em] text-ink sm:text-[26px]">
              「{quote.text || (quote.handwritingStrokes?.length ? "（纯手写作品）" : "（空白的一句）")}」
            </h1>
            <p className="mt-4 font-serif text-[15px] tracking-[0.04em] text-ink/65">
              —— {quote.source || "一句私藏"}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink/[0.08] pt-5 text-[13px] text-ink/55">
              <span>{quote.tag}</span>
              <span aria-hidden="true">·</span>
              <span>{brushLabel}</span>
              <span aria-hidden="true">·</span>
              <span>比例 {quote.aspectRatio || "4:5"}</span>
              <span aria-hidden="true">·</span>
              <span className="font-display tabular-nums">{quote.date}</span>
              {quote.handwritingStrokes && quote.handwritingStrokes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-klein">手写 {quote.handwritingStrokes.length} 笔</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-ink/[0.08] pt-5">
            <button
              type="button"
              onClick={() => onEdit(quote)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-klein text-[14px] tracking-[0.05em] text-paper transition-colors hover:bg-klein-deep"
            >
              进入工作室编辑与手写
              <ArrowUpRightIcon size={14} />
            </button>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onStar(quote)}
                className={cn(
                  "flex h-10 items-center justify-center gap-1.5 rounded-[4px] border text-[13px] transition-colors",
                  quote.favorite
                    ? "border-klein bg-klein/[0.08] text-klein"
                    : "border-ink/15 bg-paper text-ink/75 hover:border-klein/40 hover:text-klein",
                )}
              >
                <StarIcon size={13} filled={quote.favorite} />
                {quote.favorite ? "已星标" : "星标"}
              </button>
              <button
                type="button"
                onClick={() => onCopy(quote)}
                className="flex h-10 items-center justify-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper text-[13px] text-ink/75 transition-colors hover:border-klein/40 hover:text-klein"
              >
                <CopyIcon size={13} />
                复制
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="flex h-10 items-center justify-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper text-[13px] text-ink/75 transition-colors hover:border-klein/40 hover:text-klein disabled:opacity-50"
              >
                <DownloadIcon size={13} />
                {exporting ? "导出中" : "导出PNG"}
              </button>
            </div>

            {confirmDelete ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(quote.id);
                    navigate("/quotes");
                  }}
                  className="flex h-10 flex-1 items-center justify-center rounded-[4px] bg-rose-700 text-[13px] text-paper hover:bg-rose-800"
                >
                  确认删除这句话
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex h-10 items-center justify-center rounded-[4px] border border-ink/15 px-4 text-[13px] text-ink/65"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[4px] border border-ink/12 text-[13px] text-ink/45 transition-colors hover:border-rose-500/40 hover:text-rose-700"
              >
                <TrashIcon size={13} />
                删除这句话
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
