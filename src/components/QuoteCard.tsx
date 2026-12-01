import type { Quote } from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import { ArrowUpRightIcon, StarIcon } from "./icons";
import { cn } from "../utils/cn";

const ASPECTS: Record<string, string> = {
  bionic: "4 / 5",
  river: "5 / 6.1",
  sunrain: "5 / 4",
  truth: "4 / 5.55",
  moon: "1 / 1.08",
  sugar: "1 / 1.04",
};

interface QuoteCardProps {
  quote: Quote;
  index: number;
  onOpen: (quote: Quote) => void;
  onStar: (quote: Quote) => void;
  delay?: number;
}

export default function QuoteCard({ quote, index, onOpen, onStar, delay = 0 }: QuoteCardProps) {
  const aspect = ASPECTS[quote.id] ?? "4 / 5";

  return (
    <article
      className="group mb-6 break-inside-avoid xj-anim-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`打开「${quote.text}」的句子工作室`}
        onClick={() => onOpen(quote)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen(quote);
          }
        }}
        className="relative block w-full overflow-hidden rounded-[4px] bg-paper text-left shadow-[0_1px_2px_rgba(28,25,23,0.05)] outline-none transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-[3px] group-hover:shadow-[0_14px_34px_-18px_rgba(28,25,23,0.3)] focus-visible:ring-2 focus-visible:ring-klein focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        style={{ aspectRatio: aspect }}
      >
        <QuoteArtwork quote={quote} />

        <div className="absolute inset-x-0 top-0 z-40 flex items-start justify-between p-[4.5%]">
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/35 bg-[#FAF9F6]/80 px-2 py-[5px] text-[9.5px] leading-none tracking-[0.08em] text-ink/65 backdrop-blur-[6px] transition-colors group-hover:bg-[#FAF9F6]/92">
            <span className="text-klein/70">#</span>
            {quote.tag}
          </span>
          <span className="rounded-[4px] border border-white/30 bg-[#FAF9F6]/80 font-display text-[9px] leading-none tracking-[0.14em] text-ink/50 backdrop-blur-[6px]">
            <span className="flex h-[25px] items-center px-1.5">
              0{index + 1}
            </span>
          </span>
        </div>

        <button
          type="button"
          aria-label={quote.favorite ? "取消星标" : "加入星标"}
          aria-pressed={quote.favorite}
          onClick={(event) => {
            event.stopPropagation();
            onStar(quote);
          }}
          className={cn(
            "absolute right-[4.5%] top-[12.5%] z-40 flex h-[27px] w-[27px] items-center justify-center rounded-[4px] border border-white/35 bg-[#FAF9F6]/82 backdrop-blur-[6px] transition-all duration-200 hover:bg-paper active:scale-95",
            quote.favorite
              ? "text-klein opacity-100"
              : "text-ink/45 opacity-100 group-hover:opacity-100 focus-visible:opacity-100 sm:opacity-0",
          )}
        >
          <StarIcon size={13} filled={quote.favorite} />
        </button>

        <div className="pointer-events-none absolute inset-0 z-20 rounded-[4px] ring-1 ring-inset ring-ink/[0.06]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex translate-y-1 items-center justify-end px-[4.5%] pb-[16%] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#FAF9F6]/90 px-2 py-[5px] text-[9px] tracking-[0.1em] text-ink/70 backdrop-blur-sm">
            打开工作室
            <ArrowUpRightIcon size={10} />
          </span>
        </div>
      </div>

      <div className="mt-[9px] flex items-center justify-between px-[2px]">
        <div className="flex min-w-0 items-center gap-[7px] text-[10px] text-ink/42">
          <span className="font-display tracking-[0.16em] text-ink/32">NO.0{index + 1}</span>
          <span className="h-[8px] w-px bg-ink/15" />
          <span className="truncate font-serif tracking-[0.04em]">{quote.source || "未署名"}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-[10px] text-ink/35">
          {quote.favorite && <StarIcon size={10} filled className="text-klein/55" />}
          <span className="font-display tracking-[0.14em]">{quote.date}</span>
        </div>
      </div>
    </article>
  );
}
