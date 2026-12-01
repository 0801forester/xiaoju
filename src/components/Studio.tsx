import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { toPng } from "html-to-image";
import {
  BACKGROUNDS,
  BRUSHES,
  TAGS,
  type BrushKind,
  type Quote,
  type QuoteTag,
} from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  MouseMoveIcon,
  QuoteMarkIcon,
  SlidersIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface StudioProps {
  initial: Quote;
  editing: boolean;
  onClose: () => void;
  onSave: (quote: Quote) => void;
  onToast: (message: string) => void;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function SectionLabel({
  index,
  title,
  en,
  right,
}: {
  index: string;
  title: string;
  en: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-end justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[9px] tracking-[0.16em] text-klein/55">{index}</span>
        <h3 className="text-[11.5px] tracking-[0.1em] text-ink/75">{title}</h3>
        <span className="text-[7.5px] uppercase tracking-[0.18em] text-ink/28">{en}</span>
      </div>
      {right}
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  display,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  onChange: (value: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-[10.5px] tracking-[0.06em] text-ink/58">
          {label}
        </label>
        <span className="font-display text-[10px] tracking-[0.08em] text-klein/80">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="xj-range"
        style={{ "--pct": `${pct}%` } as CSSProperties}
      />
    </div>
  );
}

function BrushSample({ brush }: { brush: BrushKind }) {
  const base: CSSProperties = {
    fontSize: 25,
    lineHeight: 1,
    display: "inline-block",
    color: "#1C1917",
  };
  if (brush === "cursive") {
    return <span style={{ ...base, fontFamily: '"Ma Shan Zheng", cursive' }}>春</span>;
  }
  if (brush === "dry") {
    return (
      <span
        style={{
          ...base,
          fontFamily: '"Ma Shan Zheng", cursive',
          WebkitMaskImage:
            "repeating-linear-gradient(93deg, #000 0 2.5px, rgba(0,0,0,0.18) 2.5px 4.5px)",
          maskImage:
            "repeating-linear-gradient(93deg, #000 0 2.5px, rgba(0,0,0,0.18) 2.5px 4.5px)",
        }}
      >
        风
      </span>
    );
  }
  if (brush === "thread") {
    return (
      <span className="relative inline-flex flex-col items-center" style={base}>
        <span style={{ fontFamily: '"Noto Serif SC", serif' }}>念</span>
        <svg width="34" height="8" viewBox="0 0 34 8" fill="none" aria-hidden="true">
          <path
            d="M1 4c2-5 5 5 7 0s4 5 6 0 4 5 6 0 4 5 6 0"
            stroke="#1D3587"
            strokeOpacity="0.45"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }
  return (
    <span className="relative inline-flex flex-col items-center" style={base}>
      <span style={{ fontFamily: '"Noto Serif SC", serif', letterSpacing: "0.1em" }}>山</span>
      <svg width="26" height="6" viewBox="0 0 26 6" fill="none" aria-hidden="true">
        <path d="M0 4 5 1l5 3 5-3 5 3 5-2" stroke="#1D3587" strokeOpacity="0.5" strokeWidth="0.8" />
      </svg>
    </span>
  );
}

export default function Studio({ initial, editing, onClose, onSave, onToast }: StudioProps) {
  const [draft, setDraft] = useState<Quote>(initial);
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  const patch = (value: Partial<Quote>) => setDraft((current) => ({ ...current, ...value }));

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!previewRef.current) return;
    event.preventDefault();
    const rect = previewRef.current.getBoundingClientRect();
    offsetRef.current = {
      x: event.clientX - (rect.left + (draft.x / 100) * rect.width),
      y: event.clientY - (rect.top + (draft.y / 100) * rect.height),
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const nextX = ((event.clientX - offsetRef.current.x - rect.left) / rect.width) * 100;
    const nextY = ((event.clientY - offsetRef.current.y - rect.top) / rect.height) * 100;
    patch({
      x: clamp(nextX, 12, 88),
      y: clamp(nextY, 12, 88),
    });
  };

  const handleTextChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    patch({ text: event.target.value });
  };

  const handleExport = async () => {
    if (!previewRef.current || exporting) return;
    setExporting(true);
    setDragging(false);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => window.setTimeout(resolve, 120));
      const dataUrl = await toPng(previewRef.current, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: draft.background === "klein" ? "#1D3587" : "#FAF9F6",
      });
      const link = document.createElement("a");
      const name = draft.text.trim().slice(0, 12) || "未命名的一句";
      link.download = `小句-${name}.png`;
      link.href = dataUrl;
      link.click();
      onToast("高清剧照已导出 · 3× PNG");
    } catch (error) {
      console.error(error);
      onToast("导出没有成功，请再试一次");
    } finally {
      setExporting(false);
    }
  };

  const handleSave = () => {
    if (!draft.text.trim()) {
      textRef.current?.focus();
      return;
    }
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
    onSave({
      ...draft,
      text: draft.text.trim(),
      source: draft.source.trim() || "一句私藏",
    });
  };

  const backgroundIsKlein = draft.background === "klein";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 backdrop-blur-[3px] sm:items-center sm:p-5 xj-anim-fade"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-title"
        className="relative flex h-[96dvh] w-full flex-col overflow-hidden rounded-t-[6px] border border-ink/10 bg-paper shadow-[0_30px_90px_-20px_rgba(28,25,23,0.45)] sm:h-auto sm:max-h-[94vh] sm:max-w-[1120px] sm:rounded-[6px] xj-anim-modal"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-ink/10 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[4px] bg-klein text-paper">
              <QuoteMarkIcon size={17} />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h2 id="studio-title" className="font-serif text-[15px] tracking-[0.08em] text-ink">
                  {editing ? "修改这一句" : "句子工作室"}
                </h2>
                <span className="hidden text-[7.5px] uppercase tracking-[0.24em] text-ink/30 sm:inline">
                  Studio · live poster
                </span>
              </div>
              <p className="mt-[3px] truncate text-[9.5px] tracking-[0.06em] text-ink/38">
                拖动文字 · 调整笔迹 · 生成一张属于你的剧照
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-[4px] border border-ink/10 px-2 py-[5px] font-display text-[8.5px] tracking-[0.14em] text-ink/40 sm:inline">
              PNG · 3×
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭工作室"
              className="flex h-[30px] w-[30px] items-center justify-center rounded-[4px] border border-ink/12 text-ink/55 transition-colors hover:border-ink/25 hover:bg-stone-warm hover:text-ink"
            >
              <CloseIcon size={15} />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {/* Live preview */}
          <section className="flex shrink-0 flex-col bg-stone-warm lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div className="flex items-center justify-between px-5 pb-3 pt-4 sm:px-7 sm:pt-5">
              <div className="flex items-center gap-2">
                <span className="h-[5px] w-[5px] bg-klein" />
                <span className="text-[9px] uppercase tracking-[0.24em] text-ink/45">
                  Live preview
                </span>
                <span className="text-[9.5px] tracking-[0.06em] text-ink/30">实时预览</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 text-[9px] tracking-[0.04em] text-ink/35 sm:flex">
                  <MouseMoveIcon size={12} />
                  可拖动文字
                </span>
                <button
                  type="button"
                  onClick={() => patch({ x: 50, y: draft.background === "film" ? 70 : 48 })}
                  className="rounded-[4px] border border-ink/12 px-2 py-[5px] text-[9px] tracking-[0.06em] text-ink/45 transition-colors hover:border-klein/40 hover:text-klein"
                >
                  重置位置
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center px-5 pb-5 sm:px-8 sm:pb-7">
              <div
                className={cn(
                  "relative w-full max-w-[292px] overflow-hidden rounded-[4px] shadow-[0_22px_50px_-26px_rgba(28,25,23,0.55)] ring-1 ring-ink/[0.07] sm:max-w-[352px] lg:max-w-[368px] xl:max-w-[390px]",
                  dragging && "ring-1 ring-klein/50",
                )}
                style={{ aspectRatio: "4 / 5" }}
              >
                <QuoteArtwork
                  ref={previewRef}
                  quote={draft}
                  editable
                  dragging={dragging}
                  exporting={exporting}
                  onTextPointerDown={handlePointerDown}
                  onTextPointerMove={handlePointerMove}
                  onTextPointerUp={() => setDragging(false)}
                />
                {draft.text.trim().length === 0 && (
                  <div className="pointer-events-none absolute inset-x-[10%] bottom-[18%] z-40 text-center">
                    <span className="inline-block rounded-[4px] bg-paper/85 px-2 py-1 text-[8.5px] tracking-[0.08em] text-ink/45 backdrop-blur-sm">
                      在右侧写下第一句，预览会替你排好版
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-4 flex w-full max-w-[390px] items-center justify-between px-0.5 text-[8.5px] tracking-[0.08em] text-ink/35">
                <span>POSTER · 4:5</span>
                <span>{backgroundIsKlein ? "克莱因印 · 特种纸" : "小句 · 私人收藏"}</span>
                <span>XI AO JU</span>
              </div>
            </div>
          </section>

          {/* Controls */}
          <aside className="flex w-full shrink-0 flex-col border-t border-ink/10 bg-paper lg:w-[420px] lg:min-h-0 lg:overflow-hidden lg:border-l lg:border-t-0 xl:w-[440px]">
            <div className="min-h-0 flex-1 overflow-x-hidden lg:overflow-y-auto">
              <div className="space-y-4 px-5 py-5 sm:px-7 lg:px-6">
                <div>
                  <SectionLabel
                    index="01"
                    title="句子"
                    en="The line"
                    right={
                      <span className="font-display text-[9px] tracking-[0.12em] text-ink/30">
                        {draft.text.length} / 80
                      </span>
                    }
                  />
                  <div className="relative">
                    <textarea
                      ref={textRef}
                      id="quote-text"
                      value={draft.text}
                      onChange={handleTextChange}
                      maxLength={80}
                      rows={2}
                      placeholder="写下一句，让你停下来的话……"
                      className="w-full resize-none rounded-[4px] border border-ink/12 bg-white/55 px-3 py-2.5 font-serif text-[14.5px] leading-[1.8] tracking-[0.03em] text-ink/85 outline-none transition-colors placeholder:text-ink/25 focus:border-klein/55 focus:bg-white/80"
                    />
                    <span className="pointer-events-none absolute bottom-2 right-2.5 text-[8px] tracking-[0.1em] text-ink/22">
                      ENTER 换行
                    </span>
                  </div>
                </div>

                <div>
                  <SectionLabel index="02" title="落款与标签" en="Signature" />
                  <input
                    id="quote-source"
                    type="text"
                    value={draft.source}
                    onChange={(event) => patch({ source: event.target.value })}
                    placeholder="出处 / 电影名 / 朋友的名字"
                    className="w-full rounded-[4px] border border-ink/12 bg-white/55 px-3 py-2.5 text-[11.5px] tracking-[0.04em] text-ink/80 outline-none transition-colors placeholder:text-ink/25 focus:border-klein/55 focus:bg-white/80"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-[6px]">
                    {TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => patch({ tag: tag as QuoteTag })}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-[6px] text-[10px] tracking-[0.05em] transition-colors",
                          draft.tag === tag
                            ? "border-klein bg-klein text-paper"
                            : "border-ink/12 text-ink/50 hover:border-ink/25 hover:text-ink/75",
                        )}
                      >
                        <span className={draft.tag === tag ? "text-paper/60" : "text-klein/50"}>#</span>
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <SectionLabel index="03" title="纸张背景" en="Paper" />
                  <div className="grid grid-cols-4 gap-2">
                    {BACKGROUNDS.map((background) => {
                      const selected = draft.background === background.id;
                      return (
                        <button
                          key={background.id}
                          type="button"
                          onClick={() =>
                            patch({
                              background: background.id,
                              paperArt: draft.paperArt ?? "plant",
                            })
                          }
                          title={background.en}
                          className="group/background text-left"
                        >
                          <span
                            className={cn(
                              "relative block h-[46px] w-full overflow-hidden rounded-[4px] border transition-colors",
                              selected
                                ? "border-klein ring-1 ring-klein/25"
                                : "border-ink/12 group-hover/background:border-ink/30",
                            )}
                            style={{ background: background.swatch }}
                          >
                            {selected && (
                              <span className="absolute right-1 top-1 flex h-[12px] w-[12px] items-center justify-center rounded-[2px] bg-klein text-paper">
                                <CheckIcon size={8} strokeWidth={2.4} />
                              </span>
                            )}
                          </span>
                          <span
                            className={cn(
                              "mt-[5px] block text-[9.5px] tracking-[0.02em]",
                              selected ? "text-klein" : "text-ink/48",
                            )}
                          >
                            {background.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <SectionLabel
                    index="04"
                    title="笔迹风格"
                    en="Brush"
                    right={
                      <span className="text-[8.5px] tracking-[0.06em] text-ink/30">
                        {BRUSHES.find((brush) => brush.id === draft.brush)?.en}
                      </span>
                    }
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {BRUSHES.map((brush) => {
                      const selected = draft.brush === brush.id;
                      return (
                        <button
                          key={brush.id}
                          type="button"
                          onClick={() => patch({ brush: brush.id })}
                          className={cn(
                            "flex items-center gap-3 rounded-[4px] border px-3 py-2 text-left transition-all",
                            selected
                              ? "border-klein bg-white/80 shadow-[inset_0_0_0_1px_rgba(29,53,135,0.12)]"
                              : "border-ink/11 hover:border-ink/22 hover:bg-white/40",
                          )}
                        >
                          <span className="flex h-[32px] w-[30px] shrink-0 items-center justify-center border-r border-ink/[0.08] pr-2">
                            <BrushSample brush={brush.id} />
                          </span>
                          <span className="min-w-0">
                            <span
                              className={cn(
                                "block text-[11px] tracking-[0.04em]",
                                selected ? "text-klein" : "text-ink/70",
                              )}
                            >
                              {brush.label}
                            </span>
                            <span className="mt-[2px] block text-[7.5px] uppercase tracking-[0.12em] text-ink/28">
                              {brush.en}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[9px] leading-[1.7] tracking-[0.03em] text-ink/32">
                    {BRUSHES.find((brush) => brush.id === draft.brush)?.desc}
                  </p>
                </div>

                <div className="border-t border-ink/[0.08] pt-3.5">
                  <SectionLabel
                    index="05"
                    title="笔触微调"
                    en="Fine tune"
                    right={<SlidersIcon size={14} className="text-ink/30" />}
                  />
                  <div className="grid grid-cols-2 gap-x-5 gap-y-[11px] pb-1">
                    <Slider
                      id="wander"
                      label="游走幅度"
                      value={draft.wander}
                      min={0}
                      max={100}
                      display={`${draft.wander}%`}
                      onChange={(wander) => patch({ wander })}
                    />
                    <Slider
                      id="density"
                      label="线条疏密"
                      value={draft.density}
                      min={0}
                      max={100}
                      display={`${draft.density}%`}
                      onChange={(density) => patch({ density })}
                    />
                    <Slider
                      id="thickness"
                      label="笔画粗细"
                      value={draft.thickness}
                      min={1}
                      max={8}
                      display={`${draft.thickness} / 8`}
                      onChange={(thickness) => patch({ thickness })}
                    />
                    <Slider
                      id="grain"
                      label="胶片噪点"
                      value={draft.grain}
                      min={0}
                      max={100}
                      display={`${draft.grain}%`}
                      onChange={(grain) => patch({ grain })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-ink/10 bg-paper px-5 py-3.5 sm:px-7 lg:px-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!draft.text.trim()}
                  className={cn(
                    "flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[4px] border text-[11px] tracking-[0.06em] transition-colors",
                    saved
                      ? "border-moss/40 bg-moss/[0.07] text-moss"
                      : "border-ink/18 text-ink/65 hover:border-ink/35 hover:bg-stone-warm disabled:cursor-not-allowed disabled:opacity-40",
                  )}
                >
                  {saved ? <CheckIcon size={13} /> : null}
                  {saved ? "已存入句集" : editing ? "保存修改" : "存入句集"}
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="flex h-[38px] flex-[1.35] items-center justify-center gap-2 rounded-[4px] bg-klein text-[11px] tracking-[0.06em] text-paper transition-colors hover:bg-klein-deep disabled:cursor-wait disabled:opacity-80"
                >
                  {exporting ? (
                    <>
                      <span className="h-[11px] w-[11px] animate-spin rounded-[2px] border border-paper/40 border-t-paper" />
                      正在生成…
                    </>
                  ) : (
                    <>
                      <DownloadIcon size={13} />
                      导出高清剧照
                    </>
                  )}
                </button>
              </div>
              <p className="mt-[7px] text-center text-[8px] tracking-[0.1em] text-ink/28">
                PNG · 3× 超清 · 专为手机壁纸留白
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
