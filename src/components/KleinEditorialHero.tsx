import { useState } from "react";
import { SCRAPBOOK_CONFIG } from "../data/scrapbookHome";
import { useLiveDate } from "../utils/date";
import { ArrowUpRightIcon, ImageIcon } from "./icons";

interface KleinEditorialHeroProps {
  quoteCount: number;
  clipCount: number;
  onOpenQuotes: () => void;
  onOpenClips: () => void;
}

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function KleinEditorialHero({
  quoteCount,
  clipCount,
  onOpenQuotes,
  onOpenClips,
}: KleinEditorialHeroProps) {
  const now = useLiveDate();
  const [bgFailed, setBgFailed] = useState(false);
  const banner = SCRAPBOOK_CONFIG.editorialBanner;

  const dayLabel = String(now.getDate()).padStart(2, "0");
  const monthLabel = MONTH_SHORT_NAMES[now.getMonth()] ?? "Dec";

  return (
    <section
      aria-label="手账封面卷首"
      className="relative flex min-h-[430px] w-full flex-col items-center justify-between overflow-hidden rounded-[4px] border border-ink/10 bg-[#173137] px-6 py-8 text-center text-[#FAF9F6] shadow-[0_26px_64px_-34px_rgba(20,34,36,0.42)] sm:min-h-[500px] sm:px-10 sm:py-10 lg:min-h-[545px] lg:py-12"
    >
      {/* Background artwork (Image 1) with single-shot safe fallback */}
      {!bgFailed && (
        <img
          src={banner.backgroundImage}
          alt="林间山丘手账风景版画背景"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_56%]"
        />
      )}

      {/* Measured contrast scrim so crisp white editorial serif type stays legible over bright celadon grass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E2228]/52 via-[#11282F]/42 to-[#0A1A20]/58"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,30,36,0.38)_0%,rgba(12,30,36,0.08)_72%)]"
      />

      {/* Top centered parenthesized date marker matching reference */}
      <div className="relative z-10 pt-1">
        <p className="font-sans text-[13px] tracking-[0.14em] text-[#FAF9F6]/90 drop-shadow-[0_1px_10px_rgba(8,20,24,0.45)] sm:text-[14px]">
          ( {dayLabel} {monthLabel} )
        </p>
      </div>

      {/* Center editorial serif headline with hand-drawn oval, sparkles & underline */}
      <div className="relative z-10 my-auto flex max-w-[780px] flex-col items-center py-6">
        <h1 className="font-display text-[clamp(2.35rem,5.4vw,4.35rem)] font-normal leading-[1.06] tracking-[-0.015em] text-[#FAF9F6] drop-shadow-[0_3px_22px_rgba(8,20,24,0.5)]">
          <span className="relative inline-flex flex-wrap items-baseline justify-center gap-x-[0.26em]">
            {/* Left tiny 4-point sparkle doodles */}
            <svg
              viewBox="0 0 36 38"
              className="pointer-events-none -left-8 -top-1 hidden h-8 w-8 text-[#FAF9F6]/90 sm:absolute sm:block"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M17 5c.6 5.2 1.8 6.4 7 7-5.2.6-6.4 1.8-7 7-.6-5.2-1.8-6.4-7-7 5.2-.6 6.4-1.8 7-7Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M9 24c.4 3 1.1 3.7 4 4-2.9.3-3.6 1-4 4-.4-3-1.1-3.7-4-4 2.9-.3 3.6-1 4-4Z"
                stroke="currentColor"
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
            </svg>

            <span>{banner.line1Prefix}</span>

            <span className="relative inline-block px-2 italic">
              {banner.line1Circled}
              {/* Hand-drawn oval loop around "thoughts" */}
              <svg
                viewBox="0 0 260 88"
                preserveAspectRatio="none"
                className="pointer-events-none -inset-x-2 -inset-y-1.5 absolute h-[calc(100%+12px)] w-[calc(100%+16px)] text-[#FAF9F6]/88"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M19 52C10 24 68 9 144 10c78 1 108 18 104 38-4 20-58 30-132 28C54 74 16 61 24 38"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </span>

          <span className="mt-1 block">
            <span>{banner.line2Prefix} </span>
            <span className="relative inline-block italic">
              {banner.line2Underlined}
              {/* Delicate double horizontal line + small sparkles beneath "reality." */}
              <svg
                viewBox="0 0 220 26"
                preserveAspectRatio="none"
                className="pointer-events-none -bottom-3.5 left-0 absolute h-5 w-full text-[#FAF9F6]/90"
                fill="none"
                aria-hidden="true"
              >
                <path d="M4 8h206" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
                <path
                  d="M36 16h148"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  strokeOpacity="0.85"
                  strokeLinecap="round"
                />
                <path
                  d="M16 4c.4 2.8 1 3.4 3.6 3.8-2.6.4-3.2 1-3.6 3.8-.4-2.8-1-3.4-3.6-3.8 2.6-.4 3.2-1 3.6-3.8Z"
                  fill="currentColor"
                />
                <path
                  d="M72 13c.3 2 .7 2.4 2.6 2.7-1.9.3-2.3.7-2.6 2.7-.3-2-.7-2.4-2.6-2.7 1.9-.3 2.3-.7 2.6-2.7Z"
                  fill="currentColor"
                />
              </svg>
            </span>
          </span>
        </h1>

        <p className="mt-8 max-w-[540px] font-serif text-[13.5px] leading-[1.9] tracking-[0.03em] text-[#FAF9F6]/90 drop-shadow-[0_1px_12px_rgba(8,20,24,0.55)] sm:text-[14.5px]">
          {banner.descriptionZh}
        </p>

        {/* Quiet clean primary navigation actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenQuotes}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-[4px] bg-[#FAF9F6] px-5 text-[13.5px] font-medium tracking-[0.04em] text-[#173137] shadow-sm transition-colors hover:bg-[#F1EFE9]"
          >
            翻开私人句集
            <ArrowUpRightIcon size={14} />
          </button>
          <button
            type="button"
            onClick={onOpenClips}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-[#FAF9F6]/45 bg-[#0F2329]/35 px-4 text-[13.5px] tracking-[0.04em] text-[#FAF9F6] backdrop-blur-[2px] transition-colors hover:border-[#FAF9F6]/80 hover:bg-[#0F2329]/55"
          >
            <ImageIcon size={14} />
            进入手写图摘
          </button>
        </div>
      </div>

      {/* Bottom centered archival signature matching reference */}
      <div className="relative z-10 pb-0.5">
        <p className="font-sans text-[12px] tracking-[0.14em] text-[#FAF9F6]/82 drop-shadow-[0_1px_8px_rgba(8,20,24,0.5)] sm:text-[12.5px]">
          ( {banner.signature} · {quoteCount} 句 · {clipCount} 图 )
        </p>
      </div>
    </section>
  );
}
