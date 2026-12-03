import { useEffect, useState } from "react";
import {
  CLIP_TAGS,
  detectMediaTypeFromUrl,
  type ImageClip,
} from "../data/imageClips";
import ClipMedia from "./ClipMedia";
import HoloCard from "./HoloCard";
import HoloPresetBar from "./HoloPresetBar";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  StarIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface PostcardClipModalProps {
  clips: ImageClip[];
  currentId: string;
  brokenIds: Record<string, true>;
  onMarkBroken: (id: string) => void;
  onSelectId: (id: string) => void;
  onClose: () => void;
  onUpdateClip: (clip: ImageClip) => void;
  onDeleteClip: (id: string) => void;
  onToggleStar: (clip: ImageClip) => void;
  onDownloadClip: (clip: ImageClip) => void;
}

export default function PostcardClipModal({
  clips,
  currentId,
  brokenIds,
  onMarkBroken,
  onSelectId,
  onClose,
  onUpdateClip,
  onDeleteClip,
  onToggleStar,
  onDownloadClip,
}: PostcardClipModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const index = Math.max(
    clips.findIndex((c) => c.id === currentId),
    0,
  );
  const clip = clips[index];

  useEffect(() => {
    setConfirmDelete(false);
  }, [currentId]);

  useEffect(() => {
    if (!clip) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (typing || clips.length <= 1) return;
      if (event.key === "ArrowLeft") {
        const prev = clips[(index - 1 + clips.length) % clips.length];
        onSelectId(prev.id);
      }
      if (event.key === "ArrowRight") {
        const next = clips[(index + 1) % clips.length];
        onSelectId(next.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [clip, clips, index, onClose, onSelectId]);

  if (!clip) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="明信片查看手写图摘"
      className="fixed inset-0 z-[75] flex flex-col bg-[#161715]/90 text-paper backdrop-blur-md xj-anim-fade"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {/* Top bar */}
      <header className="flex shrink-0 items-center justify-between px-4 py-3.5 sm:px-8">
        <div className="flex items-center gap-3 text-[13px] tracking-[0.1em] text-paper/75">
          <span className="font-display tabular-nums text-paper">
            ({index + 1}) / ({clips.length})
          </span>
          <span aria-hidden="true" className="text-paper/35">
            ·
          </span>
          <span>{clip.tag}</span>
          <span aria-hidden="true" className="hidden text-paper/35 sm:inline">
            ·
          </span>
          <span className="hidden font-display tabular-nums text-paper/60 sm:inline">
            {clip.capturedAt || clip.date}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭明信片查看"
          className="flex h-9 items-center gap-2 rounded-[4px] border border-paper/20 px-3.5 text-[12.5px] tracking-[0.06em] text-paper/85 transition-colors hover:border-paper/45 hover:bg-paper/10 hover:text-paper"
        >
          <span className="hidden sm:inline">ESC</span>
          <CloseIcon size={14} />
        </button>
      </header>

      {/* Main postcard stage */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 pb-10 pt-2 sm:px-10"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        {clips.length > 1 && (
          <button
            type="button"
            aria-label="上一张"
            onClick={() => onSelectId(clips[(index - 1 + clips.length) % clips.length].id)}
            className="fixed left-3 top-1/2 z-30 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[4px] border border-paper/18 bg-black/35 text-paper/75 backdrop-blur-sm transition-colors hover:border-paper/45 hover:text-paper sm:flex lg:left-7"
          >
            <ChevronLeftIcon size={16} />
          </button>
        )}

        {/* Two-layer editorial postcard composition inspired by tactile paper correspondence */}
        <div
          className="relative mx-auto w-full max-w-[820px] py-2"
          onMouseDown={(event) => event.stopPropagation()}
        >
          {/* Layer 1: Main Horizontal Cream Postcard */}
          <div className="relative z-10 overflow-visible rounded-[2px] bg-[#F7F4EC] text-ink shadow-[0_32px_70px_-24px_rgba(0,0,0,0.65)] ring-1 ring-black/10">
            <div className="pointer-events-none absolute inset-0 opacity-[0.35] grain-layer" />

            <div className="relative z-10 p-5 sm:p-8 lg:p-9">
              {/* Postcard header row: title + SVG postal cancellation stamp */}
              <div className="flex items-start justify-between gap-4 pb-5 sm:pb-6">
                <div className="min-w-0 pt-1">
                  <p className="font-display text-[18px] font-medium uppercase tracking-[0.16em] text-ink/85 sm:text-[22px]">
                    XIAOJU ARCHIVE
                  </p>
                  <p className="mt-1 font-serif text-[13px] tracking-[0.06em] text-ink/55">
                    手写图摘 · 私人明信片
                  </p>
                </div>

                {/* Circular Postmark + Postage Stamp Frame (SVG) */}
                <div className="flex shrink-0 items-center gap-2.5 select-none">
                  <svg
                    viewBox="0 0 116 62"
                    className="h-[46px] w-[86px] text-ink/50 sm:h-[54px] sm:w-[102px]"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 22c10-5 20 5 30 0s20 5 30 0M4 31c10-5 20 5 30 0s20 5 30 0M4 40c10-5 20 5 30 0s20 5 30 0"
                      stroke="currentColor"
                      strokeWidth="0.9"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="64"
                      cy="31"
                      r="23"
                      stroke="currentColor"
                      strokeWidth="1.1"
                    />
                    <circle
                      cx="64"
                      cy="31"
                      r="17"
                      stroke="currentColor"
                      strokeWidth="0.7"
                      strokeDasharray="2 2"
                    />
                    <text
                      x="64"
                      y="24"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="5.2"
                      letterSpacing="1.1"
                      fontFamily="serif"
                    >
                      POSTAL ARCHIVE
                    </text>
                    <text
                      x="64"
                      y="33.5"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="6.5"
                      letterSpacing="0.8"
                      fontFamily="serif"
                    >
                      {clip.date}
                    </text>
                    <text
                      x="64"
                      y="42"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="5"
                      letterSpacing="1"
                      fontFamily="serif"
                    >
                      XIAOJU
                    </text>
                    <rect
                      x="89"
                      y="10"
                      width="24"
                      height="32"
                      stroke="currentColor"
                      strokeWidth="0.9"
                      strokeDasharray="2.2 2.2"
                    />
                    <text
                      x="101"
                      y="28"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="9"
                      fontFamily="serif"
                    >
                      句
                    </text>
                  </svg>
                </div>
              </div>

              {/* Split interior: Left Clipped Photo + Center Hairline + Right Ruled Correspondence */}
              <div className="grid gap-7 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.04fr)] md:items-start md:gap-7">
                {/* Left Zone: Polaroid Print held by Paperclip with Holo Foil */}
                <div className="relative flex justify-center pt-3 md:justify-start">
                  <div className="group relative w-full max-w-[330px] -rotate-[2.2deg] transition-transform duration-300 hover:rotate-0">
                    {/* Realistic metallic silver paperclip */}
                    <svg
                      viewBox="0 0 36 74"
                      className="pointer-events-none absolute -top-7 left-5 z-40 h-[56px] w-[28px] text-[#7A7D82] drop-shadow-[0_3px_4px_rgba(0,0,0,0.22)]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M11 54V17a7 7 0 0 1 14 0v39a10.5 10.5 0 0 1-21 0V14"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                      />
                      <path
                        d="M11 54V17a7 7 0 0 1 14 0v39a10.5 10.5 0 0 1-21 0V14"
                        stroke="rgba(255,255,255,0.55)"
                        strokeWidth="0.8"
                        strokeLinecap="round"
                      />
                    </svg>

                    <HoloCard
                      tiltMax={9}
                      innerClassName="overflow-hidden rounded-[2px] bg-white p-2.5 pb-4 shadow-[0_14px_32px_-12px_rgba(28,25,23,0.3)] ring-1 ring-black/[0.06]"
                    >
                      <div className="overflow-hidden bg-stone-warm/40">
                        <ClipMedia
                          clip={clip}
                          controls
                          autoPlay
                          muted={false}
                          loop
                          broken={Boolean(brokenIds[clip.id])}
                          onBroken={() => onMarkBroken(clip.id)}
                          className="mx-auto max-h-[340px] w-full object-contain"
                        />
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5 text-[12px] tracking-[0.04em] text-ink/55">
                        <span className="truncate font-serif">
                          {clip.source || "手写印片"}
                        </span>
                        <span className="shrink-0 font-display tabular-nums">{clip.date}</span>
                      </div>
                    </HoloCard>
                  </div>
                </div>

                {/* Vertical postcard center divider */}
                <div className="hidden h-full min-h-[260px] w-px bg-ink/15 md:block" />

                {/* Right Zone: Ruled Correspondence Lines */}
                <div className="flex min-w-0 flex-col justify-between pt-2 md:pt-5">
                  <div>
                    <p className="mb-2 text-[11.5px] uppercase tracking-[0.16em] text-ink/50">
                      Handwritten note · 摘录与手记
                    </p>
                    <textarea
                      id="postcard-clip-caption"
                      aria-label="摘录文字或备注"
                      rows={5}
                      value={clip.caption}
                      onChange={(event) =>
                        onUpdateClip({ ...clip, caption: event.target.value })
                      }
                      placeholder="在这里记下图片里的手写句子，或留一段自己的读后感…"
                      className="xj-postcard-lines w-full resize-none border-0 bg-transparent px-0.5 py-0 font-['Long_Cang',_'Noto_Serif_SC',_serif] text-[19px] leading-[2rem] tracking-[0.04em] text-ink/90 outline-none placeholder:font-serif placeholder:text-[14px] placeholder:text-ink/35"
                    />
                  </div>

                  <div className="mt-5 space-y-3 border-t border-ink/12 pt-4">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 font-serif text-[13px] text-ink/60">
                        出处 / 博主
                      </span>
                      <input
                        type="text"
                        aria-label="出处或手写博主"
                        value={clip.source}
                        onChange={(event) =>
                          onUpdateClip({ ...clip, source: event.target.value })
                        }
                        placeholder="写下博主名、书名或电影出处…"
                        className="h-[36px] min-w-0 flex-1 border-b border-ink/18 bg-transparent px-1 font-serif text-[14px] text-ink/90 outline-none transition-colors placeholder:text-ink/32 focus:border-klein"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {CLIP_TAGS.map((tag) => {
                        const selected = clip.tag === tag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onUpdateClip({ ...clip, tag })}
                            className={cn(
                              "rounded-[3px] border px-3 py-1 text-[12.5px] tracking-[0.04em] transition-colors",
                              selected
                                ? "border-klein bg-klein text-paper"
                                : "border-ink/15 bg-white/55 text-ink/70 hover:border-ink/30 hover:text-ink",
                            )}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Layer 2: Serrated Postage-Stamp Edge Sheet tucked below bottom-right */}
          <div className="relative z-0 mx-auto mt-4 w-[94%] md:ml-auto md:mr-4 md:-mt-3 md:w-[74%]">
            <div className="xj-stamp-perforated px-5 pb-4 pt-5 text-ink sm:px-7 sm:pt-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] tracking-[0.04em] text-ink/60">
                  <span className="font-display text-[12px] uppercase tracking-[0.14em] text-ink/80">
                    Edition · {String(index + 1).padStart(2, "0")}
                  </span>
                  {detectMediaTypeFromUrl(clip.src, clip.mediaType) !== "image" && (
                    <span className="rounded-[2px] bg-klein/12 px-1.5 py-0.5 font-display text-[11px] uppercase text-klein">
                      {detectMediaTypeFromUrl(clip.src, clip.mediaType)}
                    </span>
                  )}
                  {clip.dimensions && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-display tabular-nums">{clip.dimensions}</span>
                    </>
                  )}
                  {clip.duration !== undefined && clip.duration > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-display tabular-nums">{clip.duration}s</span>
                    </>
                  )}
                  {clip.fileSizeLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-display tabular-nums">{clip.fileSizeLabel}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{clip.capturedAt || clip.date}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleStar(clip)}
                    className={cn(
                      "flex h-9 items-center gap-1.5 rounded-[3px] border px-3 text-[12.5px] tracking-[0.04em] transition-colors",
                      clip.favorite
                        ? "border-klein bg-klein text-paper"
                        : "border-ink/15 bg-white/75 text-ink/75 hover:border-klein/40 hover:text-klein",
                    )}
                  >
                    <StarIcon size={13} filled={clip.favorite} />
                    {clip.favorite ? "已星标" : "星标"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownloadClip(clip)}
                    className="flex h-9 items-center gap-1.5 rounded-[3px] border border-ink/15 bg-white/75 px-3 text-[12.5px] tracking-[0.04em] text-ink/80 transition-colors hover:border-klein/40 hover:text-klein"
                  >
                    <DownloadIcon size={13} />
                    保存原件
                  </button>

                  {confirmDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const nextId =
                            clips.length > 1
                              ? clips[(index + 1) % clips.length].id
                              : null;
                          onDeleteClip(clip.id);
                          setConfirmDelete(false);
                          if (nextId && nextId !== clip.id) {
                            onSelectId(nextId);
                          } else {
                            onClose();
                          }
                        }}
                        className="flex h-9 items-center rounded-[3px] bg-rose-700 px-3 text-[12.5px] tracking-[0.04em] text-paper hover:bg-rose-800"
                      >
                        确认移除
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex h-9 items-center rounded-[3px] border border-ink/15 px-3 text-[12.5px] text-ink/70 hover:text-ink"
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="flex h-9 items-center rounded-[3px] border border-ink/12 px-3 text-[12.5px] tracking-[0.04em] text-ink/55 transition-colors hover:border-rose-600/40 hover:text-rose-700"
                    >
                      移除
                    </button>
                  )}
                </div>
              </div>

              {clips.length > 1 && (
                <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2.5 sm:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectId(clips[(index - 1 + clips.length) % clips.length].id)
                    }
                    className="flex h-9 items-center gap-1 text-[13px] text-ink/75"
                  >
                    <ChevronLeftIcon size={14} />
                    上一张
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectId(clips[(index + 1) % clips.length].id)}
                    className="flex h-9 items-center gap-1 text-[13px] text-ink/75"
                  >
                    下一张
                    <ChevronRightIcon size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
          <HoloPresetBar variant="dark" className="mt-4" />
        </div>

        {clips.length > 1 && (
          <button
            type="button"
            aria-label="下一张"
            onClick={() => onSelectId(clips[(index + 1) % clips.length].id)}
            className="fixed right-3 top-1/2 z-30 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[4px] border border-paper/18 bg-black/35 text-paper/75 backdrop-blur-sm transition-colors hover:border-paper/45 hover:text-paper sm:flex lg:right-7"
          >
            <ChevronRightIcon size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
