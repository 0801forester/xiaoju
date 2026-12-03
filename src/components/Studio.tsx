import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { toPng } from "html-to-image";
import {
  ASPECT_RATIOS,
  BACKGROUNDS,
  BG_ART_EFFECTS,
  BRUSHES,
  FONT_FAMILIES,
  GRADIENT_PALETTES,
  GRADIENT_TYPES,
  resolveAspectCss,
  SOLID_COLOR_PRESETS,
  TAGS,
  TEXT_COLOR_PRESETS,
  TEXT_FINISHES,
  type BrushKind,
  type HandwrittenStroke,
  type Quote,
  type QuoteTag,
  type StrokePoint,
  type TextAlignKind,
} from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import HoloCard from "./HoloCard";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  ImageIcon,
  MouseMoveIcon,
  PenIcon,
  QuoteMarkIcon,
  RefreshIcon,
  SlidersIcon,
  UndoIcon,
  UploadIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface StudioProps {
  initial: Quote;
  editing: boolean;
  onClose: () => void;
  onSave: (quote: Quote) => void;
  onToast: (message: string) => void;
}

type StudioTab = "content" | "handwriting" | "background" | "typography" | "effects";

function hexLum(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return 220;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return 220;
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function resolveAutoInk(quote: Quote): string {
  const darkSolid = quote.background === "solid" && hexLum(quote.bgColor1 || "#FAF9F6") < 140;
  const darkGrad =
    quote.background === "gradient" &&
    (hexLum(quote.bgColor1 || "#F5BEC9") +
      hexLum(quote.bgColor2 || "#BACDEB") +
      hexLum(quote.bgColor3 || "#F3E4C9")) /
      3 <
      135;
  const darkCustom =
    quote.background === "custom" && Boolean(quote.customBgUrl) && (quote.bgBrightness ?? 100) < 115;
  const isDark =
    quote.background === "klein" ||
    darkSolid ||
    darkGrad ||
    darkCustom ||
    quote.bgArtEffect === "duotone";
  return isDark ? "#FAF9F6" : "#1C1917";
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read error"));
    reader.onload = () => {
      const raw = String(reader.result || "");
      const img = new Image();
      img.onerror = () => resolve(raw);
      img.onload = () => {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.86));
        } catch {
          resolve(raw);
        }
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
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
  const pct = ((value - min) / Math.max(max - min, 1)) * 100;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-[10.5px] tracking-[0.06em] text-ink/58">
          {label}
        </label>
        <span className="font-display text-[10px] tracking-[0.08em] text-klein/80 tabular-nums">
          {display}
        </span>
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
    fontSize: 22,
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
  if (brush === "running") {
    return <span style={{ ...base, fontFamily: '"Zhi Mang Xing", cursive' }}>云</span>;
  }
  if (brush === "wild") {
    return (
      <span
        style={{
          ...base,
          fontFamily: '"Long Cang", cursive',
          transform: "rotate(-4deg)",
        }}
      >
        梦
      </span>
    );
  }
  if (brush === "typewriter") {
    return (
      <span
        style={{
          ...base,
          fontFamily: '"ZCOOL XiaoWei", serif',
          fontSize: 19,
          letterSpacing: "0.08em",
        }}
      >
        影
      </span>
    );
  }
  if (brush === "seal") {
    return (
      <span
        className="flex h-[24px] w-[24px] items-center justify-center border border-[#9B2C2C]/65 font-serif text-[14px] font-bold text-[#9B2C2C]"
      >
        印
      </span>
    );
  }
  if (brush === "neon") {
    return (
      <span
        style={{
          ...base,
          fontFamily: '"Noto Sans SC", sans-serif',
          fontWeight: 300,
          fontSize: 19,
          color: "#1D3587",
          textShadow: "0 0 6px rgba(29,53,135,0.45)",
        }}
      >
        光
      </span>
    );
  }
  if (brush === "cutout") {
    return (
      <span
        className="inline-block -rotate-3 rounded-[2px] border border-ink/15 bg-white px-1.5 py-0.5 font-serif text-[15px] shadow-xs"
      >
        诗
      </span>
    );
  }
  if (brush === "thread") {
    return (
      <span className="relative inline-flex flex-col items-center" style={base}>
        <span style={{ fontFamily: '"Noto Serif SC", serif', fontSize: 20 }}>念</span>
        <svg width="28" height="7" viewBox="0 0 34 8" fill="none" aria-hidden="true">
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
      <span style={{ fontFamily: '"Noto Serif SC", serif', fontSize: 20 }}>山</span>
      <svg width="24" height="6" viewBox="0 0 26 6" fill="none" aria-hidden="true">
        <path d="M0 4 5 1l5 3 5-3 5 3 5-2" stroke="#1D3587" strokeOpacity="0.5" strokeWidth="0.8" />
      </svg>
    </span>
  );
}

export default function Studio({ initial, editing, onClose, onSave, onToast }: StudioProps) {
  const [draft, setDraft] = useState<Quote>(initial);
  const [tab, setTab] = useState<StudioTab>("content");
  const [dragging, setDragging] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [urlInput, setUrlInput] = useState(
    initial.customBgUrl && !initial.customBgUrl.startsWith("data:") ? initial.customBgUrl : "",
  );
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);

  // Handwriting canvas state
  const [handwritingMode, setHandwritingMode] = useState(false);
  const [hwBrush, setHwBrush] = useState<BrushKind>(initial.brush);
  const [hwSize, setHwSize] = useState(11);
  const [hwColor, setHwColor] = useState("");
  const [activeStroke, setActiveStroke] = useState<HandwrittenStroke | null>(null);
  const [redoStack, setRedoStack] = useState<HandwrittenStroke[]>([]);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeStrokeRef = useRef<HandwrittenStroke | null>(null);

  const patch = useCallback((value: Partial<Quote>) => {
    setDraft((current) => ({ ...current, ...value }));
  }, []);

  const handleStrokeStart = useCallback(
    (point: StrokePoint) => {
      const ink = hwColor.trim() || resolveAutoInk(draft);
      const next: HandwrittenStroke = {
        id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        brush: hwBrush,
        color: ink,
        width: hwSize,
        points: [point],
      };
      activeStrokeRef.current = next;
      setActiveStroke(next);
    },
    [draft, hwBrush, hwColor, hwSize],
  );

  const handleStrokeMove = useCallback((point: StrokePoint) => {
    const current = activeStrokeRef.current;
    if (!current) return;
    const last = current.points[current.points.length - 1];
    if (last && Math.hypot(point.x - last.x, point.y - last.y) < 1.8) return;
    const updated: HandwrittenStroke = {
      ...current,
      points: [...current.points, point],
    };
    activeStrokeRef.current = updated;
    setActiveStroke(updated);
  }, []);

  const handleStrokeEnd = useCallback(() => {
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setActiveStroke(null);
    if (!finished || finished.points.length === 0) return;
    setDraft((current) => ({
      ...current,
      handwritingStrokes: [...(current.handwritingStrokes ?? []), finished],
    }));
    setRedoStack([]);
  }, []);

  const handleUndoStroke = useCallback(() => {
    setDraft((current) => {
      const list = current.handwritingStrokes ?? [];
      if (list.length === 0) return current;
      const popped = list[list.length - 1];
      setRedoStack((redo) => [...redo, popped]);
      return { ...current, handwritingStrokes: list.slice(0, -1) };
    });
  }, []);

  const handleRedoStroke = useCallback(() => {
    setRedoStack((redo) => {
      if (redo.length === 0) return redo;
      const restored = redo[redo.length - 1];
      setDraft((current) => ({
        ...current,
        handwritingStrokes: [...(current.handwritingStrokes ?? []), restored],
      }));
      return redo.slice(0, -1);
    });
  }, []);

  const handleClearStrokes = useCallback(() => {
    setDraft((current) => ({ ...current, handwritingStrokes: [] }));
    setRedoStack([]);
  }, []);

  const applyBrushToAllStrokes = useCallback(
    (nextBrush: BrushKind) => {
      setDraft((current) => ({
        ...current,
        handwritingStrokes: (current.handwritingStrokes ?? []).map((stroke) => ({
          ...stroke,
          brush: nextBrush,
        })),
      }));
      onToast(`已将全部手写笔画切换为「${BRUSHES.find((b) => b.id === nextBrush)?.label ?? nextBrush}」`);
    },
    [onToast],
  );

  const handleImageFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        onToast("请上传图片文件（PNG / JPG / WebP）");
        return;
      }
      try {
        const dataUrl = await fileToCompressedDataUrl(file);
        patch({ background: "custom", customBgUrl: dataUrl });
        setUrlInput("");
        onToast("已载入自定义背景图片");
      } catch {
        onToast("图片读取失败，请换一张再试");
      }
    },
    [onToast, patch],
  );

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void handleImageFile(file);
            setTab("background");
            return;
          }
        }
      }
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;
      const text = event.clipboardData?.getData("text")?.trim() ?? "";
      if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif|avif)/i.test(text) || /^data:image\//i.test(text)) {
        event.preventDefault();
        patch({ background: "custom", customBgUrl: text });
        setUrlInput(text);
        setTab("background");
        onToast("已粘贴背景图片链接");
      }
    };
    window.addEventListener("keydown", handleKey);
    window.addEventListener("paste", handlePaste);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("paste", handlePaste);
    };
  }, [handleImageFile, onClose, onToast, patch]);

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

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDropActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleImageFile(file);
      return;
    }
    const uri = event.dataTransfer.getData("text/uri-list") || event.dataTransfer.getData("text/plain");
    if (uri && /^https?:\/\//i.test(uri.trim())) {
      patch({ background: "custom", customBgUrl: uri.trim() });
      setUrlInput(uri.trim());
      onToast("已应用拖入的图片链接");
    }
  };

  const applyImageUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      onToast("请先输入或粘贴图片链接");
      return;
    }
    if (!/^https?:\/\//i.test(trimmed) && !/^data:image\//i.test(trimmed)) {
      onToast("请输入有效的 http(s) 图片链接");
      return;
    }
    patch({ background: "custom", customBgUrl: trimmed });
    onToast("已应用背景图片链接");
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
        backgroundColor:
          draft.background === "klein"
            ? "#1D3587"
            : draft.background === "solid"
              ? draft.bgColor1 || "#FAF9F6"
              : "#FAF9F6",
      });
      const link = document.createElement("a");
      const name = draft.text.trim().slice(0, 12) || "未命名的一句";
      link.download = `小句-${name}.png`;
      link.href = dataUrl;
      link.click();
      onToast("高清剧照已导出 · 3× PNG");
    } catch {
      onToast("导出没有成功（外链图可能限制跨域，可本地上传或截图保存）");
    } finally {
      setExporting(false);
    }
  };

  const hasHandwriting = (draft.handwritingStrokes?.length ?? 0) > 0;
  const canSave = Boolean(draft.text.trim()) || hasHandwriting;

  const handleSave = () => {
    if (!canSave) {
      setTab("content");
      window.setTimeout(() => textRef.current?.focus(), 40);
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
  const tabs: { id: StudioTab; label: string }[] = [
    { id: "content", label: "内容" },
    { id: "handwriting", label: "手写" },
    { id: "background", label: "背景" },
    { id: "typography", label: "排版" },
    { id: "effects", label: "字效" },
  ];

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
        className="relative flex h-[96dvh] w-full flex-col overflow-hidden rounded-t-[6px] border border-ink/10 bg-paper shadow-[0_30px_90px_-20px_rgba(28,25,23,0.45)] sm:h-auto sm:max-h-[94vh] sm:max-w-[1160px] sm:rounded-[6px] xj-anim-modal"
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
                拖动文字 · 拖拽或粘贴图片 · 自由调整字体与印刻效果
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
          {/* Live preview (also accepts drag & drop image!) */}
          <section
            onDragOver={(event) => {
              event.preventDefault();
              setDropActive(true);
            }}
            onDragLeave={() => setDropActive(false)}
            onDrop={handleDrop}
            className={cn(
              "flex shrink-0 flex-col bg-stone-warm transition-colors lg:min-h-0 lg:flex-1 lg:overflow-y-auto",
              dropActive && "bg-klein-soft/60",
            )}
          >
            <div className="flex items-center justify-between px-5 pb-3 pt-4 sm:px-7 sm:pt-5">
              <div className="flex items-center gap-2">
                <span className="h-[5px] w-[5px] bg-klein" />
                <span className="text-[9px] uppercase tracking-[0.24em] text-ink/45">
                  Live preview
                </span>
                <span className="text-[9.5px] tracking-[0.06em] text-ink/30">
                  {dropActive ? "松开以设为背景图" : "实时预览"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !handwritingMode;
                    setHandwritingMode(next);
                    if (next) setTab("handwriting");
                  }}
                  className={cn(
                    "flex items-center gap-1 rounded-[4px] border px-2 py-[5px] text-[9px] tracking-[0.06em] transition-colors",
                    handwritingMode
                      ? "border-klein bg-klein text-paper"
                      : "border-ink/12 text-ink/55 hover:border-klein/40 hover:text-klein",
                  )}
                >
                  <PenIcon size={10} />
                  {handwritingMode ? "书写中" : "画布手写"}
                </button>
                {!handwritingMode && (
                  <span className="hidden items-center gap-1.5 text-[9px] tracking-[0.04em] text-ink/35 sm:flex">
                    <MouseMoveIcon size={12} />
                    可拖动文字
                  </span>
                )}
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
                  "relative w-full transition-all duration-200",
                  draft.aspectRatio === "9:16"
                    ? "max-w-[230px] sm:max-w-[258px] xl:max-w-[274px]"
                    : draft.aspectRatio === "16:9" || draft.aspectRatio === "3:2"
                      ? "max-w-[340px] sm:max-w-[440px] lg:max-w-[460px] xl:max-w-[490px]"
                      : draft.aspectRatio === "1:1"
                        ? "max-w-[300px] sm:max-w-[370px] xl:max-w-[395px]"
                        : "max-w-[292px] sm:max-w-[352px] lg:max-w-[368px] xl:max-w-[390px]",
                )}
                style={{ aspectRatio: resolveAspectCss(draft) }}
              >
                <HoloCard
                  tiltMax={5}
                  enableTilt={!handwritingMode && !dragging}
                  disabled={exporting}
                  subtleRest
                  innerClassName={cn(
                    "overflow-hidden rounded-[4px] shadow-[0_22px_50px_-26px_rgba(28,25,23,0.55)] ring-1 ring-ink/[0.07] transition-shadow duration-200",
                    dragging && "ring-1 ring-klein/50",
                    handwritingMode && "ring-1 ring-klein/55",
                    dropActive && "ring-2 ring-klein",
                  )}
                >
                  <QuoteArtwork
                    ref={previewRef}
                    quote={draft}
                    editable
                    dragging={dragging}
                    exporting={exporting}
                    handwritingActive={handwritingMode}
                    activeStroke={activeStroke}
                    onStrokeStart={handleStrokeStart}
                    onStrokeMove={handleStrokeMove}
                    onStrokeEnd={handleStrokeEnd}
                    onTextPointerDown={handlePointerDown}
                    onTextPointerMove={handlePointerMove}
                    onTextPointerUp={() => setDragging(false)}
                  />
                  {draft.text.trim().length === 0 && !hasHandwriting && !handwritingMode && (
                    <div className="pointer-events-none absolute inset-x-[10%] bottom-[18%] z-40 text-center">
                      <span className="inline-block rounded-[4px] bg-paper/85 px-2 py-1 text-[8.5px] tracking-[0.08em] text-ink/45 backdrop-blur-sm">
                        在右侧写下第一句，或切到「手写」直接书写
                      </span>
                    </div>
                  )}
                </HoloCard>
              </div>
              <div className="mt-4 flex w-full max-w-[440px] items-center justify-between px-0.5 text-[8.5px] tracking-[0.08em] text-ink/35">
                <span>POSTER · {draft.aspectRatio ?? "4:5"}</span>
                <span>
                  {backgroundIsKlein
                    ? "克莱因印 · 特种纸"
                    : draft.background === "custom"
                      ? "自定义底片 · 特调"
                      : draft.background === "solid"
                        ? "纯色卡纸 · 定制"
                        : "小句 · 私人收藏"}
                </span>
                <span>XI AO JU</span>
              </div>
            </div>
          </section>

          {/* Controls Panel */}
          <aside className="flex w-full shrink-0 flex-col border-t border-ink/10 bg-paper lg:w-[440px] lg:min-h-0 lg:overflow-hidden lg:border-l lg:border-t-0 xl:w-[465px]">
            {/* Studio inspector navigation */}
            <div className="grid shrink-0 grid-cols-5 border-b border-ink/[0.08] bg-stone-warm/45 px-3 pt-2">
              {tabs.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      if (item.id === "handwriting") {
                        setHandwritingMode(true);
                      }
                    }}
                    className={cn(
                      "relative whitespace-nowrap pb-2.5 pt-1.5 text-[10.5px] tracking-[0.05em] transition-colors",
                      active ? "font-medium text-klein" : "text-ink/45 hover:text-ink/80",
                    )}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute inset-x-2 bottom-0 h-[1.5px] bg-klein" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-x-hidden lg:overflow-y-auto">
              <div className="space-y-5 px-5 py-5 sm:px-7 lg:px-6">
                {tab === "handwriting" && (
                  <>
                    <div className="flex items-center justify-between rounded-[4px] border border-ink/10 bg-stone-warm/65 px-3.5 py-2.5">
                      <div>
                        <p className="text-[11px] font-medium tracking-[0.04em] text-ink/85">
                          {handwritingMode ? "画布手写已开启" : "画布手写已暂停"}
                        </p>
                        <p className="mt-0.5 text-[9.5px] text-ink/45">
                          {handwritingMode
                            ? "在左侧海报画布上用鼠标或手指直接书写"
                            : "已切换回自由拖动文字位置"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setHandwritingMode((prev) => !prev)}
                        className={cn(
                          "shrink-0 rounded-[4px] border px-3 py-1.5 text-[10px] tracking-[0.06em] transition-colors",
                          handwritingMode
                            ? "border-klein bg-klein text-paper"
                            : "border-ink/15 bg-paper text-ink/65 hover:border-klein/40 hover:text-klein",
                        )}
                      >
                        {handwritingMode ? "暂停书写" : "开始书写"}
                      </button>
                    </div>

                    <div>
                      <SectionLabel
                        index="01"
                        title="选择手写笔刷"
                        en="Handwriting brush"
                        right={
                          hasHandwriting && (
                            <button
                              type="button"
                              onClick={() => applyBrushToAllStrokes(hwBrush)}
                              className="text-[9.5px] tracking-[0.04em] text-klein underline decoration-klein/30 underline-offset-4 hover:decoration-klein"
                            >
                              应用到已写笔画
                            </button>
                          )
                        }
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        {BRUSHES.map((brush) => {
                          const active = hwBrush === brush.id;
                          return (
                            <button
                              key={brush.id}
                              type="button"
                              onClick={() => setHwBrush(brush.id)}
                              className={cn(
                                "flex items-center gap-2.5 rounded-[4px] border px-2.5 py-2 text-left transition-colors",
                                active
                                  ? "border-klein bg-klein/[0.06] text-klein"
                                  : "border-ink/10 bg-white/40 text-ink/70 hover:border-ink/25",
                              )}
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] bg-paper/90">
                                <BrushSample brush={brush.id} />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-[10.5px] font-medium tracking-[0.04em]">
                                  {brush.label}
                                </span>
                                <span className="block truncate text-[8px] uppercase tracking-[0.12em] text-ink/35">
                                  {brush.en}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel
                        index="02"
                        title="笔锋粗细与墨色"
                        en="Size & ink"
                        right={
                          <span className="font-display text-[9.5px] tracking-[0.1em] text-ink/40 tabular-nums">
                            已写 {draft.handwritingStrokes?.length ?? 0} 笔
                          </span>
                        }
                      />
                      <div className="space-y-3.5">
                        <Slider
                          id="hw-size"
                          label="笔触粗细"
                          value={hwSize}
                          min={4}
                          max={26}
                          display={`${hwSize} px`}
                          onChange={setHwSize}
                        />
                        <div>
                          <span className="mb-1.5 block text-[10px] tracking-[0.04em] text-ink/50">
                            手写墨色
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {TEXT_COLOR_PRESETS.map((preset) => {
                              const active = hwColor === preset.color;
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => setHwColor(preset.color)}
                                  className={cn(
                                    "flex h-7 items-center gap-1.5 rounded-[4px] border px-2 text-[9.5px] transition-colors",
                                    active
                                      ? "border-klein bg-klein/[0.06] text-klein"
                                      : "border-ink/12 bg-white/50 text-ink/60 hover:border-ink/25",
                                  )}
                                >
                                  {preset.color && (
                                    <span
                                      className="h-3 w-3 rounded-[2px] border border-ink/15"
                                      style={{ backgroundColor: preset.color }}
                                    />
                                  )}
                                  {preset.label}
                                </button>
                              );
                            })}
                            <label
                              title="自定义墨水颜色"
                              className="flex h-7 cursor-pointer items-center gap-1 rounded-[4px] border border-ink/12 bg-white/50 px-2 text-[9.5px] text-ink/60 hover:border-ink/25"
                            >
                              <input
                                type="color"
                                value={hwColor || resolveAutoInk(draft)}
                                onChange={(event) => setHwColor(event.target.value)}
                                className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                              />
                              自选
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel index="03" title="画笔操作" en="Actions" />
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={handleUndoStroke}
                          disabled={!hasHandwriting}
                          className="flex h-8 items-center justify-center gap-1.5 rounded-[4px] border border-ink/12 text-[10px] tracking-[0.04em] text-ink/65 transition-colors hover:border-klein/40 hover:text-klein disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <UndoIcon size={12} />
                          撤销一笔
                        </button>
                        <button
                          type="button"
                          onClick={handleRedoStroke}
                          disabled={redoStack.length === 0}
                          className="flex h-8 items-center justify-center gap-1.5 rounded-[4px] border border-ink/12 text-[10px] tracking-[0.04em] text-ink/65 transition-colors hover:border-klein/40 hover:text-klein disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          恢复笔画
                        </button>
                        <button
                          type="button"
                          onClick={handleClearStrokes}
                          disabled={!hasHandwriting}
                          className="flex h-8 items-center justify-center rounded-[4px] border border-ink/12 text-[10px] tracking-[0.04em] text-[#9B2C2C]/75 transition-colors hover:border-[#9B2C2C]/40 hover:text-[#9B2C2C] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          清空手写
                        </button>
                      </div>

                      <label className="mt-3 flex cursor-pointer items-center justify-between rounded-[4px] border border-ink/10 bg-white/40 px-3 py-2 text-[10px] tracking-[0.04em] text-ink/70">
                        <span>隐藏键盘打字文字（纯手写呈现）</span>
                        <input
                          type="checkbox"
                          checked={Boolean(draft.hideTypedText)}
                          onChange={(event) => patch({ hideTypedText: event.target.checked })}
                          className="h-3.5 w-3.5 accent-klein"
                        />
                      </label>
                    </div>
                  </>
                )}

                {tab === "content" && (
                  <>
                    <div>
                      <SectionLabel
                        index="01"
                        title="句子"
                        en="The line"
                        right={
                          <span className="font-display text-[9px] tracking-[0.12em] text-ink/30 tabular-nums">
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
                          rows={3}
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
                            <span className={draft.tag === tag ? "text-paper/60" : "text-klein/50"}>
                              #
                            </span>
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel index="03" title="书摘画幅比例" en="Ratio" />
                      <div className="grid grid-cols-3 gap-1.5">
                        {ASPECT_RATIOS.map((ratio) => {
                          const active = (draft.aspectRatio ?? "4:5") === ratio.id;
                          return (
                            <button
                              key={ratio.id}
                              type="button"
                              onClick={() => patch({ aspectRatio: ratio.id })}
                              className={cn(
                                "flex items-center justify-between rounded-[4px] border px-2.5 py-2 text-left transition-colors",
                                active
                                  ? "border-klein bg-klein text-paper"
                                  : "border-ink/12 text-ink/60 hover:border-ink/28 hover:text-ink",
                              )}
                            >
                              <span className="font-display text-[11px] font-medium tracking-[0.06em] tabular-nums">
                                {ratio.label}
                              </span>
                              <span
                                className={cn(
                                  "text-[9px] tracking-[0.02em]",
                                  active ? "text-paper/75" : "text-ink/35",
                                )}
                              >
                                {ratio.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {draft.background === "paper" && (
                      <div className="border-t border-ink/[0.08] pt-4">
                        <SectionLabel index="04" title="棉纸插画" en="Botany" />
                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              { id: "plant", label: "植物盆栽" },
                              { id: "moon", label: "水底月亮" },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => patch({ paperArt: item.id })}
                              className={cn(
                                "rounded-[4px] border py-2 text-[10.5px] tracking-[0.06em] transition-colors",
                                (draft.paperArt ?? "plant") === item.id
                                  ? "border-klein bg-klein/5 text-klein"
                                  : "border-ink/12 text-ink/55 hover:border-ink/25",
                              )}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {tab === "background" && (
                  <>
                    <div>
                      <SectionLabel index="03" title="纸张与底色" en="Paper & Color" />
                      <div className="grid grid-cols-3 gap-2">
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
                                  bgColor1:
                                    background.id === "solid" && !draft.bgColor1
                                      ? "#ECE8DF"
                                      : draft.bgColor1 || "#F5BEC9",
                                  bgColor2: draft.bgColor2 || "#BACDEB",
                                  bgColor3: draft.bgColor3 || "#F3E4C9",
                                  bgGradientType: draft.bgGradientType ?? "diffused",
                                  bgGradientAngle: draft.bgGradientAngle ?? 135,
                                })
                              }
                              title={background.en}
                              className="group/background text-left"
                            >
                              <span
                                className={cn(
                                  "relative flex h-[40px] w-full items-center justify-center overflow-hidden rounded-[4px] border transition-colors",
                                  selected
                                    ? "border-klein ring-1 ring-klein/25"
                                    : "border-ink/12 group-hover/background:border-ink/30",
                                )}
                                style={{
                                  background:
                                    background.id === "custom" && draft.customBgUrl
                                      ? `url("${draft.customBgUrl}") center/cover, ${background.swatch}`
                                      : background.id === "solid" && draft.bgColor1
                                        ? draft.bgColor1
                                        : background.swatch,
                                }}
                              >
                                {background.id === "custom" && !draft.customBgUrl && (
                                  <ImageIcon size={14} className="text-ink/40" />
                                )}
                                {selected && (
                                  <span className="absolute right-1 top-1 flex h-[12px] w-[12px] items-center justify-center rounded-[2px] bg-klein text-paper">
                                    <CheckIcon size={8} strokeWidth={2.4} />
                                  </span>
                                )}
                              </span>
                              <span
                                className={cn(
                                  "mt-[5px] block truncate text-[9.5px] tracking-[0.02em]",
                                  selected ? "text-klein" : "text-ink/55",
                                )}
                              >
                                {background.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Solid custom color controls */}
                    {draft.background === "solid" && (
                      <div className="rounded-[4px] border border-ink/[0.08] bg-stone-warm/45 p-3.5">
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-[10.5px] tracking-[0.06em] text-ink/70">
                            自定义纯色背景
                          </span>
                          <span className="font-display text-[10px] uppercase tracking-[0.08em] text-ink/45">
                            {draft.bgColor1 || "#FAF9F6"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {SOLID_COLOR_PRESETS.map((preset) => {
                            const active = (draft.bgColor1 || "#FAF9F6").toUpperCase() === preset.color;
                            return (
                              <button
                                key={preset.color}
                                type="button"
                                onClick={() => patch({ bgColor1: preset.color })}
                                title={preset.label}
                                className={cn(
                                  "flex items-center gap-1.5 rounded-[4px] border px-2 py-1 text-[9.5px] transition-colors",
                                  active
                                    ? "border-klein bg-white text-klein"
                                    : "border-ink/12 bg-paper/70 text-ink/58 hover:border-ink/28",
                                )}
                              >
                                <span
                                  className="h-3 w-3 rounded-[2px] border border-ink/15"
                                  style={{ backgroundColor: preset.color }}
                                />
                                {preset.label}
                              </button>
                            );
                          })}
                          <label className="flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-2.5 py-1 text-[9.5px] text-ink/65 hover:border-klein/40">
                            <input
                              type="color"
                              value={draft.bgColor1 || "#FAF9F6"}
                              onChange={(event) => patch({ bgColor1: event.target.value })}
                              className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                            />
                            自由取色
                          </label>
                        </div>
                      </div>
                    )}

                    {/* 5 Gradient types & palette controls */}
                    {draft.background === "gradient" && (
                      <div className="space-y-3.5 rounded-[4px] border border-ink/[0.08] bg-stone-warm/45 p-3.5">
                        <div>
                          <p className="mb-2 text-[10px] tracking-[0.06em] text-ink/65">
                            渐变类型（5 种）
                          </p>
                          <div className="grid grid-cols-5 gap-1">
                            {GRADIENT_TYPES.map((item) => {
                              const active = (draft.bgGradientType ?? "diffused") === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => patch({ bgGradientType: item.id })}
                                  className={cn(
                                    "rounded-[4px] border px-1 py-1.5 text-center transition-colors",
                                    active
                                      ? "border-klein bg-klein text-paper"
                                      : "border-ink/12 bg-paper/70 text-ink/58 hover:border-ink/25",
                                  )}
                                >
                                  <span className="block text-[9.5px] tracking-[0.02em]">
                                    {item.label}
                                  </span>
                                  <span
                                    className={cn(
                                      "mt-0.5 block text-[6.5px] uppercase tracking-[0.1em]",
                                      active ? "text-paper/70" : "text-ink/28",
                                    )}
                                  >
                                    {item.en}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 text-[10px] tracking-[0.06em] text-ink/55">
                            配色灵感
                          </p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {GRADIENT_PALETTES.map((pal) => (
                              <button
                                key={pal.name}
                                type="button"
                                onClick={() =>
                                  patch({
                                    bgColor1: pal.c1,
                                    bgColor2: pal.c2,
                                    bgColor3: pal.c3,
                                  })
                                }
                                className="flex items-center gap-1.5 rounded-[4px] border border-ink/12 bg-paper/80 px-2 py-1 text-[9px] text-ink/65 transition-colors hover:border-klein/45"
                              >
                                <span
                                  className="h-3 w-3 shrink-0 rounded-[2px] border border-ink/10"
                                  style={{
                                    background: `linear-gradient(135deg, ${pal.c1}, ${pal.c2}, ${pal.c3})`,
                                  }}
                                />
                                <span className="truncate">{pal.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { key: "bgColor1", label: "主色 1", fallback: "#F5BEC9" },
                              { key: "bgColor2", label: "主色 2", fallback: "#BACDEB" },
                              { key: "bgColor3", label: "底色 3", fallback: "#F3E4C9" },
                            ] as const
                          ).map((slot) => {
                            const val = draft[slot.key] || slot.fallback;
                            return (
                              <label
                                key={slot.key}
                                className="flex cursor-pointer items-center justify-between rounded-[4px] border border-ink/12 bg-paper px-2 py-1.5 text-[9.5px] text-ink/65 hover:border-klein/40"
                              >
                                <span>{slot.label}</span>
                                <input
                                  type="color"
                                  value={val}
                                  onChange={(event) => patch({ [slot.key]: event.target.value })}
                                  className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                                />
                              </label>
                            );
                          })}
                        </div>

                        {(draft.bgGradientType === "linear" ||
                          draft.bgGradientType === "conic" ||
                          draft.bgGradientType === "horizon") && (
                          <Slider
                            id="bg-grad-angle"
                            label="渐变角度"
                            value={draft.bgGradientAngle ?? 135}
                            min={0}
                            max={360}
                            display={`${draft.bgGradientAngle ?? 135}°`}
                            onChange={(bgGradientAngle) => patch({ bgGradientAngle })}
                          />
                        )}
                      </div>
                    )}

                    {/* Custom photo uploader: click, drag, paste image, or paste URL */}
                    <div className="rounded-[4px] border border-ink/[0.08] bg-stone-warm/45 p-3.5">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[10.5px] tracking-[0.06em] text-ink/70">
                          自定义底图（点击 · 拖拽 · Ctrl+V 粘贴 · 链接）
                        </span>
                        {draft.customBgUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              patch({ customBgUrl: "" });
                              setUrlInput("");
                            }}
                            className="text-[9.5px] text-ink/45 underline underline-offset-4 hover:text-klein"
                          >
                            清除
                          </button>
                        )}
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void handleImageFile(file);
                          event.target.value = "";
                        }}
                      />

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDropActive(true);
                        }}
                        onDragLeave={() => setDropActive(false)}
                        onDrop={handleDrop}
                        className={cn(
                          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[4px] border border-dashed px-3 py-4 text-center transition-colors",
                          dropActive
                            ? "border-klein bg-klein-soft/60 text-klein"
                            : "border-ink/18 bg-paper/70 text-ink/55 hover:border-klein/45 hover:text-ink/80",
                        )}
                      >
                        <UploadIcon size={16} />
                        <span className="text-[10.5px] tracking-[0.04em]">
                          点击选择本地图片，或直接拖入 / 粘贴图片
                        </span>
                      </div>

                      <div className="mt-2.5 flex gap-1.5">
                        <input
                          type="url"
                          value={urlInput}
                          onChange={(event) => setUrlInput(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              applyImageUrl();
                            }
                          }}
                          placeholder="或粘贴图片链接 https://..."
                          className="min-w-0 flex-1 rounded-[4px] border border-ink/12 bg-paper px-2.5 py-1.5 text-[10.5px] text-ink/80 outline-none placeholder:text-ink/28 focus:border-klein/50"
                        />
                        <button
                          type="button"
                          onClick={applyImageUrl}
                          className="shrink-0 rounded-[4px] border border-ink/15 bg-paper px-3 py-1.5 text-[10px] tracking-[0.06em] text-ink/70 transition-colors hover:border-klein hover:text-klein"
                        >
                          应用
                        </button>
                      </div>
                    </div>

                    {/* Background Adjustments & Artistic Effects */}
                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel
                        index="04"
                        title="背景调整与艺术效果"
                        en="Tone & Print"
                        right={
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                bgBrightness: 100,
                                bgContrast: 100,
                                bgBlur: 0,
                                bgArtEffect: "none",
                                grain: 28,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[9.5px] text-ink/40 hover:text-klein"
                          >
                            <RefreshIcon size={10} />
                            重置
                          </button>
                        }
                      />
                      <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                        <Slider
                          id="bg-brightness"
                          label="背景亮度"
                          value={draft.bgBrightness ?? 100}
                          min={50}
                          max={150}
                          display={`${draft.bgBrightness ?? 100}%`}
                          onChange={(bgBrightness) => patch({ bgBrightness })}
                        />
                        <Slider
                          id="bg-contrast"
                          label="背景对比度"
                          value={draft.bgContrast ?? 100}
                          min={50}
                          max={150}
                          display={`${draft.bgContrast ?? 100}%`}
                          onChange={(bgContrast) => patch({ bgContrast })}
                        />
                        <Slider
                          id="bg-blur"
                          label="背景模糊"
                          value={draft.bgBlur ?? 0}
                          min={0}
                          max={24}
                          display={`${draft.bgBlur ?? 0} px`}
                          onChange={(bgBlur) => patch({ bgBlur })}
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

                      <div className="mt-4">
                        <p className="mb-2 text-[10px] tracking-[0.06em] text-ink/50">
                          艺术版画滤镜
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {BG_ART_EFFECTS.map((item) => {
                            const active = (draft.bgArtEffect ?? "none") === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => patch({ bgArtEffect: item.id })}
                                className={cn(
                                  "rounded-[4px] border px-2 py-2 text-center transition-colors",
                                  active
                                    ? "border-klein bg-klein text-paper"
                                    : "border-ink/12 text-ink/58 hover:border-ink/25 hover:text-ink",
                                )}
                              >
                                <span className="block text-[10.5px] tracking-[0.05em]">
                                  {item.label}
                                </span>
                                <span
                                  className={cn(
                                    "mt-0.5 block text-[7px] uppercase tracking-[0.14em]",
                                    active ? "text-paper/65" : "text-ink/28",
                                  )}
                                >
                                  {item.en}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {tab === "typography" && (
                  <>
                    {/* 10 Brush Styles */}
                    <div>
                      <SectionLabel
                        index="05"
                        title="笔迹风格（10 种）"
                        en="Brush"
                        right={
                          <span className="text-[8.5px] tracking-[0.06em] text-ink/30">
                            {BRUSHES.find((brush) => brush.id === draft.brush)?.en}
                          </span>
                        }
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        {BRUSHES.map((brush) => {
                          const selected = draft.brush === brush.id;
                          return (
                            <button
                              key={brush.id}
                              type="button"
                              onClick={() => patch({ brush: brush.id })}
                              className={cn(
                                "flex items-center gap-2.5 rounded-[4px] border px-2.5 py-2 text-left transition-all",
                                selected
                                  ? "border-klein bg-white/85 shadow-[inset_0_0_0_1px_rgba(29,53,135,0.12)]"
                                  : "border-ink/11 hover:border-ink/22 hover:bg-white/40",
                              )}
                            >
                              <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center border-r border-ink/[0.08] pr-2">
                                <BrushSample brush={brush.id} />
                              </span>
                              <span className="min-w-0">
                                <span
                                  className={cn(
                                    "block truncate text-[10.5px] tracking-[0.04em]",
                                    selected ? "text-klein" : "text-ink/72",
                                  )}
                                >
                                  {brush.label}
                                </span>
                                <span className="mt-[1px] block truncate text-[7px] uppercase tracking-[0.12em] text-ink/28">
                                  {brush.en}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-1.5 text-[9px] leading-[1.65] tracking-[0.03em] text-ink/36">
                        {BRUSHES.find((brush) => brush.id === draft.brush)?.desc}
                      </p>
                    </div>

                    {/* Overall Font Family */}
                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel index="06" title="整体字体" en="Typeface" />
                      <div className="grid grid-cols-3 gap-1.5">
                        {FONT_FAMILIES.map((item) => {
                          const active = (draft.fontFamily ?? "auto") === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => patch({ fontFamily: item.id })}
                              className={cn(
                                "flex items-center gap-2 rounded-[4px] border px-2 py-1.5 text-left transition-colors",
                                active
                                  ? "border-klein bg-klein/[0.06] text-klein"
                                  : "border-ink/11 text-ink/60 hover:border-ink/25",
                              )}
                            >
                              <span
                                className="text-[14px] leading-none"
                                style={{ fontFamily: item.stack || undefined }}
                              >
                                {item.sample}
                              </span>
                              <span className="truncate text-[9.5px] tracking-[0.02em]">
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Typography Geometry & Alignment & Color */}
                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel
                        index="07"
                        title="字体排版与打散"
                        en="Typography"
                        right={
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                fontSize: 0,
                                letterSpacing: 0,
                                lineHeight: 0,
                                fontWeight: 0,
                                textColor: "",
                                textAlign: "center",
                                scatter: 0,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[9.5px] text-ink/40 hover:text-klein"
                          >
                            <RefreshIcon size={10} />
                            重置
                          </button>
                        }
                      />

                      <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                        <Slider
                          id="font-size"
                          label="字号"
                          value={draft.fontSize ?? 0}
                          min={0}
                          max={64}
                          display={
                            (draft.fontSize ?? 0) === 0 ? "自动" : `${draft.fontSize} px`
                          }
                          onChange={(fontSize) => patch({ fontSize })}
                        />
                        <Slider
                          id="letter-spacing"
                          label="字距"
                          value={draft.letterSpacing ?? 0}
                          min={-6}
                          max={40}
                          display={
                            (draft.letterSpacing ?? 0) === 0
                              ? "默认"
                              : `${((draft.letterSpacing ?? 0) * 0.01).toFixed(2)}em`
                          }
                          onChange={(letterSpacing) => patch({ letterSpacing })}
                        />
                        <Slider
                          id="line-height"
                          label="行距"
                          value={draft.lineHeight ?? 0}
                          min={0}
                          max={26}
                          display={
                            (draft.lineHeight ?? 0) < 10
                              ? "默认"
                              : `${((draft.lineHeight ?? 16) * 0.1).toFixed(1)}`
                          }
                          onChange={(val) =>
                            patch({ lineHeight: val > 0 && val < 10 ? 10 : val })
                          }
                        />
                        <Slider
                          id="scatter"
                          label="打散字体"
                          value={draft.scatter ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.scatter ?? 0}%`}
                          onChange={(scatter) => patch({ scatter })}
                        />
                      </div>

                      {/* Weight & Alignment */}
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div>
                          <p className="mb-1.5 text-[10px] tracking-[0.06em] text-ink/50">
                            字重
                          </p>
                          <div className="grid grid-cols-5 gap-1">
                            {[
                              { v: 0, label: "默" },
                              { v: 300, label: "细" },
                              { v: 400, label: "常" },
                              { v: 500, label: "中" },
                              { v: 700, label: "粗" },
                            ].map((w) => (
                              <button
                                key={w.v}
                                type="button"
                                onClick={() => patch({ fontWeight: w.v })}
                                className={cn(
                                  "rounded-[3px] border py-1.5 text-[9.5px] transition-colors",
                                  (draft.fontWeight ?? 0) === w.v
                                    ? "border-klein bg-klein text-paper"
                                    : "border-ink/12 text-ink/55 hover:border-ink/25",
                                )}
                              >
                                {w.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 text-[10px] tracking-[0.06em] text-ink/50">
                            对齐方式
                          </p>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: "left", icon: AlignLeftIcon, label: "左对齐" },
                                { id: "center", icon: AlignCenterIcon, label: "居中" },
                                { id: "right", icon: AlignRightIcon, label: "右对齐" },
                              ] as { id: TextAlignKind; icon: typeof AlignLeftIcon; label: string }[]
                            ).map((a) => {
                              const Icon = a.icon;
                              const active = (draft.textAlign ?? "center") === a.id;
                              return (
                                <button
                                  key={a.id}
                                  type="button"
                                  aria-label={a.label}
                                  title={a.label}
                                  onClick={() => patch({ textAlign: a.id })}
                                  className={cn(
                                    "flex items-center justify-center rounded-[3px] border py-1.5 transition-colors",
                                    active
                                      ? "border-klein bg-klein text-paper"
                                      : "border-ink/12 text-ink/55 hover:border-ink/25",
                                  )}
                                >
                                  <Icon size={13} />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Text Color */}
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-[10px] tracking-[0.06em] text-ink/50">
                            文字颜色
                          </span>
                          <span className="font-display text-[9.5px] text-ink/40">
                            {draft.textColor || "随背景自动反白"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {TEXT_COLOR_PRESETS.map((preset) => {
                            const active = (draft.textColor ?? "") === preset.color;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => patch({ textColor: preset.color })}
                                title={preset.label}
                                className={cn(
                                  "flex items-center gap-1.5 rounded-[4px] border px-2 py-1 text-[9.5px] transition-colors",
                                  active
                                    ? "border-klein bg-klein/[0.06] text-klein"
                                    : "border-ink/12 text-ink/55 hover:border-ink/25",
                                )}
                              >
                                {preset.color ? (
                                  <span
                                    className="h-2.5 w-2.5 rounded-[2px] border border-ink/15"
                                    style={{ backgroundColor: preset.color }}
                                  />
                                ) : null}
                                {preset.label}
                              </button>
                            );
                          })}
                          <label
                            title="自定义取色"
                            className="flex cursor-pointer items-center gap-1 rounded-[4px] border border-ink/12 px-2 py-1 text-[9.5px] text-ink/55 hover:border-ink/25"
                          >
                            <input
                              type="color"
                              value={draft.textColor || "#1C1917"}
                              onChange={(event) => patch({ textColor: event.target.value })}
                              className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                            />
                            自选
                          </label>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {tab === "effects" && (
                  <>
                    <div>
                      <SectionLabel
                        index="08"
                        title="文字质感与镭射字效"
                        en="Holo & Metallic FX"
                        right={
                          (draft.textFinish ?? "none") !== "none" ? (
                            <button
                              type="button"
                              onClick={() => patch({ textFinish: "none" })}
                              className="inline-flex items-center gap-1 text-[9.5px] text-ink/40 hover:text-klein"
                            >
                              <RefreshIcon size={10} />
                              还原纯色
                            </button>
                          ) : undefined
                        }
                      />
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {TEXT_FINISHES.map((finish) => {
                          const active = (draft.textFinish ?? "none") === finish.id;
                          return (
                            <button
                              key={finish.id}
                              type="button"
                              onClick={() => patch({ textFinish: finish.id })}
                              title={finish.desc}
                              className={cn(
                                "flex items-center gap-2 rounded-[4px] border px-2 py-2 text-left transition-colors",
                                active
                                  ? "border-klein bg-klein/[0.06] text-klein"
                                  : "border-ink/12 text-ink/65 hover:border-ink/28",
                              )}
                            >
                              <span
                                className="h-4 w-4 shrink-0 rounded-full ring-1 ring-ink/15"
                                style={{ background: finish.swatch }}
                              />
                              <span className="truncate text-[10.5px] tracking-[0.02em]">
                                {finish.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {(draft.textFinish ?? "none") !== "none" && (
                        <div className="mt-3">
                          <Slider
                            id="fx-text-shimmer"
                            label="文字流光饱和度"
                            value={draft.effectTextShimmer ?? 80}
                            min={0}
                            max={100}
                            display={`${draft.effectTextShimmer ?? 80}%`}
                            onChange={(effectTextShimmer) => patch({ effectTextShimmer })}
                          />
                        </div>
                      )}
                    </div>

                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel
                        index="09"
                        title="进阶字效"
                        en="Ink & Print FX"
                        right={
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                textFinish: "none",
                                effectFeibai: 0,
                                effectRoughness: 0,
                                effectInkBleed: 0,
                                effectGlow: 0,
                                effectGhost: 0,
                                effectMisprint: 0,
                                effectStroke: 0,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[9.5px] text-ink/40 hover:text-klein"
                          >
                            <RefreshIcon size={10} />
                            清空字效
                          </button>
                        }
                      />
                      <div className="grid grid-cols-2 gap-x-5 gap-y-3.5">
                        <Slider
                          id="fx-feibai"
                          label="飞白"
                          value={draft.effectFeibai ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.effectFeibai ?? 0}%`}
                          onChange={(effectFeibai) => patch({ effectFeibai })}
                        />
                        <Slider
                          id="fx-rough"
                          label="粗糙度"
                          value={draft.effectRoughness ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.effectRoughness ?? 0}%`}
                          onChange={(effectRoughness) => patch({ effectRoughness })}
                        />
                        <Slider
                          id="fx-bleed"
                          label="墨晕"
                          value={draft.effectInkBleed ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.effectInkBleed ?? 0}%`}
                          onChange={(effectInkBleed) => patch({ effectInkBleed })}
                        />
                        <Slider
                          id="fx-glow"
                          label="发光字效"
                          value={draft.effectGlow ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.effectGlow ?? 0}%`}
                          onChange={(effectGlow) => patch({ effectGlow })}
                        />
                        <Slider
                          id="fx-ghost"
                          label="重影"
                          value={draft.effectGhost ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.effectGhost ?? 0}%`}
                          onChange={(effectGhost) => patch({ effectGhost })}
                        />
                        <Slider
                          id="fx-misprint"
                          label="印刷错板"
                          value={draft.effectMisprint ?? 0}
                          min={0}
                          max={100}
                          display={`${draft.effectMisprint ?? 0}%`}
                          onChange={(effectMisprint) => patch({ effectMisprint })}
                        />
                        <div className="col-span-2">
                          <Slider
                            id="fx-stroke"
                            label="描边（68%+ 为镂空描边）"
                            value={draft.effectStroke ?? 0}
                            min={0}
                            max={100}
                            display={`${draft.effectStroke ?? 0}%`}
                            onChange={(effectStroke) => patch({ effectStroke })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-ink/[0.08] pt-4">
                      <SectionLabel
                        index="10"
                        title="笔触微调"
                        en="Fine tune"
                        right={<SlidersIcon size={14} className="text-ink/30" />}
                      />
                      <div className="grid grid-cols-2 gap-x-5 gap-y-3">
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
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-ink/10 bg-paper px-5 py-3.5 sm:px-7 lg:px-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canSave}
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
