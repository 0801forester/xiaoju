import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CLIP_TAGS,
  detectMediaTypeFromFile,
  detectMediaTypeFromUrl,
  formatFullTimestamp,
  importMediaFile,
  inferSourceFromUrl,
  isSafeImageSource,
  type ClipTag,
  type ImageClip,
} from "../data/imageClips";
import {
  EyeIcon,
  GridIcon,
  ImageIcon,
  PlusIcon,
  SpatialCanvasIcon,
  StarIcon,
  UploadIcon,
} from "./icons";
import ClipMedia from "./ClipMedia";
import PostcardClipModal from "./PostcardClipModal";
import SpatialCanvas from "./SpatialCanvas";
import HoloCard from "./HoloCard";
import HoloPresetBar from "./HoloPresetBar";
import { cn } from "../utils/cn";
import { formatShortDate } from "../utils/date";
import { extractIdbKey, getMediaBlob, isIdbMediaRef } from "../utils/mediaStore";

interface ImageClipsBoardProps {
  clips: ImageClip[];
  searchQuery: string;
  selectedClipId?: string | null;
  onSelectClipId?: (id: string | null) => void;
  onAddClips: (newClips: ImageClip[]) => void;
  onUpdateClip: (clip: ImageClip) => void;
  onDeleteClip: (id: string) => void;
  onToggleStar: (clip: ImageClip) => void;
  onGoHome?: () => void;
  onLock?: () => void;
  onToast: (message: string) => void;
}

type ClipFilter = "all" | "starred" | ClipTag;

function makeClipId() {
  return `clip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ImageClipsBoard({
  clips,
  searchQuery,
  selectedClipId,
  onSelectClipId,
  onAddClips,
  onUpdateClip,
  onDeleteClip,
  onToggleStar,
  onGoHome,
  onLock,
  onToast,
}: ImageClipsBoardProps) {
  const [filter, setFilter] = useState<ClipFilter>("all");
  const [viewMode, setViewMode] = useState<"masonry" | "spatial">("masonry");
  const [defaultTag, setDefaultTag] = useState<ClipTag>("手写台词");
  const [draftSource, setDraftSource] = useState("");
  const [draftCaption, setDraftCaption] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(() => clips.length === 0);
  const [localViewingId, setLocalViewingId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, true>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const viewingId = selectedClipId !== undefined ? selectedClipId : localViewingId;
  const setViewingId = useCallback(
    (id: string | null) => {
      if (onSelectClipId) {
        onSelectClipId(id);
      } else {
        setLocalViewingId(id);
      }
    },
    [onSelectClipId],
  );

  const importFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => detectMediaTypeFromFile(f) !== null);
      if (files.length === 0) {
        onToast("请放入图片、GIF 动图或视频文件（PNG / JPG / GIF / MP4 / WebM）");
        return;
      }
      setImporting(true);
      const created: ImageClip[] = [];
      let failed = 0;

      for (const file of files.slice(0, 12)) {
        const id = makeClipId();
        try {
          const payload = await importMediaFile(file, id);
          created.push({
            id,
            src: payload.src,
            mediaType: payload.mediaType,
            caption: draftCaption.trim(),
            source: draftSource.trim() || payload.autoSource,
            tag: defaultTag,
            date: payload.autoDate,
            capturedAt: payload.autoCapturedAt,
            dimensions: payload.dimensions,
            duration: payload.duration,
            fileSizeLabel: payload.fileSizeLabel,
            favorite: false,
            aspectRatio: payload.aspectRatio,
          });
        } catch {
          failed += 1;
        }
      }

      setImporting(false);

      if (created.length > 0) {
        onAddClips(created);
        setDraftCaption("");
        onToast(
          created.length === 1
            ? "已自动录入来源与时间，收好这件手写图摘"
            : `已收入 ${created.length} 份媒体图摘`,
        );
      }
      if (failed > 0 && created.length === 0) {
        onToast("媒体读取失败，请换一个文件再试");
      }
    },
    [defaultTag, draftCaption, draftSource, onAddClips, onToast],
  );

  // Global clipboard image/GIF/video paste while ImageClipsBoard is active
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (viewingId) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      const mediaFiles: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file && detectMediaTypeFromFile(file) !== null) {
            mediaFiles.push(file);
          }
        }
      }
      if (mediaFiles.length > 0) {
        event.preventDefault();
        void importFiles(mediaFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [importFiles, viewingId]);

  const handleAddByUrl = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = urlInput.trim();
    if (!isSafeImageSource(cleaned)) {
      onToast("请输入有效的 http / https 图片、GIF 或视频链接");
      return;
    }
    const now = new Date();
    const nextClip: ImageClip = {
      id: makeClipId(),
      src: cleaned,
      mediaType: detectMediaTypeFromUrl(cleaned),
      caption: draftCaption.trim(),
      source: draftSource.trim() || inferSourceFromUrl(cleaned),
      tag: defaultTag,
      date: formatShortDate(now),
      capturedAt: formatFullTimestamp(now),
      favorite: false,
    };
    onAddClips([nextClip]);
    setUrlInput("");
    setDraftCaption("");
    onToast("已自动识别来源并加入图摘链接");
  };

  const visibleClips = useMemo(() => {
    let list = clips;
    if (filter === "starred") {
      list = list.filter((clip) => clip.favorite);
    } else if (filter !== "all") {
      list = list.filter((clip) => clip.tag === filter);
    }
    const needle = searchQuery.trim().toLowerCase().replace(/^#/, "");
    if (needle) {
      list = list.filter((clip) =>
        `${clip.caption} ${clip.source} ${clip.tag} ${clip.date} ${clip.capturedAt ?? ""}`
          .toLowerCase()
          .includes(needle),
      );
    }
    return list;
  }, [clips, filter, searchQuery]);

  const modalClips = visibleClips.length > 0 ? visibleClips : clips;
  const viewingIndex = viewingId
    ? modalClips.findIndex((clip) => clip.id === viewingId)
    : -1;
  const activeClip = viewingIndex >= 0 ? modalClips[viewingIndex] : null;

  const handleDownloadClip = async (clip: ImageClip) => {
    const safeName = (clip.caption || clip.source || clip.tag)
      .replace(/[\\/:*?"<>|]/g, "")
      .slice(0, 16);
    const mediaType = detectMediaTypeFromUrl(clip.src, clip.mediaType);
    const ext = mediaType === "video" ? "mp4" : mediaType === "gif" ? "gif" : "jpg";

    try {
      if (isIdbMediaRef(clip.src)) {
        const blob = await getMediaBlob(extractIdbKey(clip.src));
        if (!blob) {
          onToast("本地媒体文件暂未找到");
          return;
        }
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `小句图摘-${safeName || "clip"}.${ext}`;
        link.href = objectUrl;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
        onToast("已开始保存原件");
        return;
      }

      const link = document.createElement("a");
      link.download = `小句图摘-${safeName || "clip"}.${ext}`;
      link.href = clip.src;
      link.click();
      onToast("已开始保存媒体");
    } catch {
      onToast("外部链接受跨域限制，可右键另存为");
    }
  };

  const starredCount = clips.filter((c) => c.favorite).length;

  return (
    <div className="xj-anim-fade">
      {/* Editorial Header */}
      <div className="flex flex-col gap-6 pb-6 pt-7 sm:pt-9 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="h-px w-6 bg-klein/60" />
            <span className="text-[11px] uppercase tracking-[0.22em] text-klein/75">
              Saved media clips
            </span>
          </div>
          <h1 className="mt-3 max-w-[660px] font-serif text-[28px] font-normal leading-[1.4] tracking-[-0.01em] text-ink sm:text-[34px] lg:text-[36px]">
            收集喜欢的
            <span className="text-klein">手写图摘</span>
            与片段。
          </h1>
          <p className="mt-3 max-w-[580px] text-[14px] leading-[1.85] tracking-[0.02em] text-ink/55">
            支持静态图片、GIF 动图与短视频片段，拖入或粘贴时自动记录来源与时间，仅保存在本地浏览器。
          </p>
        </div>

        <div className="flex shrink-0 items-end gap-5">
          <div className="hidden text-right sm:block">
            <p className="text-[11px] uppercase tracking-[0.18em] text-ink/42">
              Media Archive
            </p>
            <div className="mt-1.5 flex items-baseline justify-end gap-1.5">
              <span className="font-display text-[38px] leading-none tracking-[-0.02em] text-ink/85 tabular-nums">
                {String(clips.length).padStart(2, "0")}
              </span>
              <span className="text-[12.5px] tracking-[0.1em] text-ink/50">份</span>
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[12px] tracking-[0.04em] text-ink/48">
              <StarIcon size={11} className="text-klein/65" filled />
              星标 {starredCount}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowImportPanel((v) => !v)}
            className={cn(
              "flex h-[40px] items-center gap-2 rounded-[4px] px-4 text-[13.5px] tracking-[0.04em] transition-colors",
              showImportPanel
                ? "border border-ink/15 bg-white/70 text-ink/80 hover:border-ink/30"
                : "bg-klein text-paper shadow-[0_6px_16px_-10px_rgba(29,53,135,0.7)] hover:bg-klein-deep",
            )}
          >
            <PlusIcon size={14} />
            {showImportPanel ? "收起上传区" : "收入图摘 / 视频"}
          </button>
        </div>
      </div>

      {/* Upload / Drag-Drop / URL Import Zone */}
      {showImportPanel && (
        <section className="mb-6 rounded-[4px] border border-ink/[0.09] bg-white/50 p-4 sm:p-5 xj-anim-fade">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            {/* Drag & Drop + File Pick */}
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                if (event.dataTransfer.files?.length) {
                  void importFiles(event.dataTransfer.files);
                }
              }}
              className={cn(
                "flex min-h-[176px] flex-col items-center justify-center rounded-[4px] border border-dashed px-5 py-6 text-center transition-colors",
                dragging
                  ? "border-klein bg-klein/[0.06]"
                  : "border-ink/15 bg-paper/75 hover:border-klein/40",
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={(event) => {
                  if (event.target.files?.length) {
                    void importFiles(event.target.files);
                  }
                  event.target.value = "";
                }}
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-[4px] border border-klein/20 bg-klein/[0.05] text-klein">
                <UploadIcon size={18} />
              </div>
              <p className="mt-3 font-serif text-[15px] text-ink/85">
                {importing
                  ? "正在识别尺寸、时间并存入本地…"
                  : "拖拽图片 / 动图 / 视频到这里，或 Ctrl / ⌘ + V 粘贴"}
              </p>
              <p className="mt-1.5 text-[12.5px] tracking-[0.03em] text-ink/50">
                支持 JPG / PNG / WebP / GIF 动图 / MP4 / WebM，自动录入来源与拍摄时间
              </p>
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 flex h-[36px] items-center gap-1.5 rounded-[4px] bg-klein px-4 text-[13px] tracking-[0.04em] text-paper transition-colors hover:bg-klein-deep disabled:opacity-50"
              >
                <ImageIcon size={14} />
                选择本地文件
              </button>
            </div>

            {/* Metadata + URL Paste */}
            <div className="flex flex-col justify-between gap-3.5 rounded-[4px] border border-ink/[0.07] bg-paper/80 p-4">
              <div>
                <p className="text-[11.5px] uppercase tracking-[0.16em] text-ink/48">
                  Auto metadata · 留空将自动识别出处与时间
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {CLIP_TAGS.map((tag) => {
                    const active = defaultTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setDefaultTag(tag)}
                        className={cn(
                          "rounded-[4px] border px-3 py-1.5 text-[12.5px] tracking-[0.03em] transition-colors",
                          active
                            ? "border-klein bg-klein text-paper"
                            : "border-ink/12 bg-white/55 text-ink/65 hover:border-ink/25 hover:text-ink",
                        )}
                      >
                        # {tag}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={draftSource}
                    onChange={(event) => setDraftSource(event.target.value)}
                    placeholder="出处 / 博主（留空自动识别）"
                    className="h-[38px] rounded-[4px] border border-ink/12 bg-white/75 px-3 text-[13.5px] text-ink/85 outline-none transition-colors placeholder:text-ink/35 focus:border-klein/45"
                  />
                  <input
                    type="text"
                    value={draftCaption}
                    onChange={(event) => setDraftCaption(event.target.value)}
                    placeholder="图中一句话或备注（选填）"
                    className="h-[38px] rounded-[4px] border border-ink/12 bg-white/75 px-3 text-[13.5px] text-ink/85 outline-none transition-colors placeholder:text-ink/35 focus:border-klein/45"
                  />
                </div>
              </div>

              <form onSubmit={handleAddByUrl} className="border-t border-ink/[0.07] pt-3">
                <label
                  htmlFor="clip-url-input"
                  className="mb-1.5 block text-[12.5px] tracking-[0.04em] text-ink/55"
                >
                  或者粘贴公开图片 / 动图 / 视频链接
                </label>
                <div className="flex gap-2">
                  <input
                    id="clip-url-input"
                    type="url"
                    value={urlInput}
                    onChange={(event) => setUrlInput(event.target.value)}
                    placeholder="https://..."
                    className="h-[38px] min-w-0 flex-1 rounded-[4px] border border-ink/12 bg-white/75 px-3 text-[13.5px] text-ink/85 outline-none transition-colors placeholder:text-ink/35 focus:border-klein/45"
                  />
                  <button
                    type="submit"
                    className="h-[38px] shrink-0 rounded-[4px] border border-ink/15 bg-white/85 px-4 text-[13px] tracking-[0.04em] text-ink/80 transition-colors hover:border-klein/45 hover:text-klein"
                  >
                    添加链接
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 border-y border-ink/[0.08] py-3.5 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <span className="mr-1 hidden shrink-0 text-[11px] uppercase tracking-[0.2em] text-ink/40 sm:inline">
            Filter
          </span>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "shrink-0 rounded-[4px] border px-3 py-1.5 text-[13px] tracking-[0.04em] transition-colors",
              filter === "all"
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/35 text-ink/65 hover:border-ink/25 hover:text-ink",
            )}
          >
            全部
          </button>
          <button
            type="button"
            onClick={() => setFilter("starred")}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[13px] tracking-[0.03em] transition-colors",
              filter === "starred"
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/35 text-ink/65 hover:border-ink/25 hover:text-ink",
            )}
          >
            <StarIcon size={12} filled={filter === "starred"} />
            星标
            <span
              className={cn(
                "font-display text-[11.5px]",
                filter === "starred" ? "text-paper/75" : "text-ink/40",
              )}
            >
              {starredCount}
            </span>
          </button>
          {CLIP_TAGS.map((tag) => {
            const selected = filter === tag;
            const tagCount = clips.filter((clip) => clip.tag === tag).length;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setFilter(selected ? "all" : tag)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[13px] tracking-[0.03em] transition-colors",
                  selected
                    ? "border-klein bg-klein text-paper"
                    : "border-ink/12 bg-white/35 text-ink/65 hover:border-ink/25 hover:text-ink",
                )}
              >
                <span className={selected ? "text-paper/65" : "text-klein/65"}>#</span>
                {tag}
                <span
                  className={cn(
                    "font-display text-[11.5px]",
                    selected ? "text-paper/70" : "text-ink/40",
                  )}
                >
                  {tagCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          <span className="text-[12.5px] tracking-[0.05em] text-ink/48">
            {String(visibleClips.length).padStart(2, "0")} 份 · 本地存储
          </span>
          <div
            role="group"
            aria-label="切换图摘视图"
            className="inline-flex items-center gap-1 rounded-[4px] border border-ink/10 bg-stone-warm/70 p-1"
          >
            <button
              type="button"
              title="瀑布流视图"
              aria-label="瀑布流视图"
              aria-pressed={viewMode === "masonry"}
              onClick={() => setViewMode("masonry")}
              className={cn(
                "flex h-[30px] items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] transition-colors",
                viewMode === "masonry"
                  ? "bg-paper font-medium text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                  : "text-ink/55 hover:text-ink",
              )}
            >
              <GridIcon size={14} />
              <span>瀑布流</span>
            </button>
            <button
              type="button"
              title="空间拼贴画布"
              aria-label="空间拼贴画布"
              aria-pressed={viewMode === "spatial"}
              onClick={() => setViewMode("spatial")}
              className={cn(
                "flex h-[30px] items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] transition-colors",
                viewMode === "spatial"
                  ? "bg-paper font-medium text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                  : "text-ink/55 hover:text-ink",
              )}
            >
              <SpatialCanvasIcon size={14} />
              <span>空间拼贴</span>
            </button>
          </div>
        </div>
      </div>

      {/* Gallery Content */}
      <section className="pt-7">
        {visibleClips.length === 0 ? (
          <div className="mx-auto flex max-w-[480px] flex-col items-center rounded-[4px] border border-dashed border-ink/12 bg-white/40 px-6 py-14 text-center">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[4px] border border-klein/20 bg-klein/[0.04] text-klein/65">
              <ImageIcon size={22} />
            </div>
            <h2 className="mt-5 font-serif text-[19px] tracking-[0.03em] text-ink/85">
              {searchQuery.trim()
                ? `没有找到包含「${searchQuery.trim()}」的图摘`
                : filter !== "all"
                  ? "这一栏暂时还没有内容"
                  : "手写图摘墙还空着"}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed tracking-[0.03em] text-ink/50">
              {clips.length === 0
                ? "你可以拖入博主手写的台词图、GIF 动图或电影片段，或直接 Ctrl / ⌘ + V 粘贴。"
                : "换个标签看看，或者继续收入新媒体。"}
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              {filter !== "all" && (
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className="rounded-[4px] border border-ink/15 px-4 py-2 text-[13px] tracking-[0.04em] text-ink/70 hover:border-ink/30 hover:text-ink"
                >
                  查看全部
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel(true);
                  fileInputRef.current?.click();
                }}
                className="flex items-center gap-1.5 rounded-[4px] bg-klein px-4 py-2 text-[13px] tracking-[0.04em] text-paper transition-colors hover:bg-klein-deep"
              >
                <UploadIcon size={13} />
                上传第一份
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11.5px] uppercase tracking-[0.16em] text-ink/45">
                Clip wall · 悬停卡面可折射镭射光感
              </p>
              <HoloPresetBar variant="compact" showTitle={false} />
            </div>
            <div className="columns-1 gap-5 sm:columns-2 xl:columns-3">
              {visibleClips.map((clip) => {
                const isBroken = Boolean(brokenIds[clip.id]);
                const mediaType = detectMediaTypeFromUrl(clip.src, clip.mediaType);
                return (
                  <article
                    key={clip.id}
                    className="group mb-5 break-inside-avoid"
                  >
                    <HoloCard
                      tiltMax={6}
                      subtleRest
                      innerClassName="overflow-hidden rounded-[4px] border border-ink/[0.08] bg-white/60 shadow-[0_14px_34px_-24px_rgba(28,25,23,0.35)] transition-shadow hover:border-ink/18 hover:shadow-[0_22px_46px_-24px_rgba(28,25,23,0.45)]"
                    >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`以明信片查看：${clip.caption || clip.source || clip.tag}`}
                    onClick={() => setViewingId(clip.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setViewingId(clip.id);
                      }
                    }}
                    className="relative cursor-pointer overflow-hidden bg-stone-warm/60"
                  >
                    <ClipMedia
                      clip={clip}
                      broken={isBroken}
                      onBroken={() =>
                        setBrokenIds((prev) =>
                          prev[clip.id] ? prev : { ...prev, [clip.id]: true },
                        )
                      }
                      className="block w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />

                    {mediaType !== "image" && (
                      <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-[3px] bg-ink/75 px-2 py-0.5 font-display text-[11px] uppercase tracking-[0.08em] text-paper backdrop-blur-sm">
                        {mediaType === "video"
                          ? clip.duration
                            ? `VIDEO · ${clip.duration}s`
                            : "VIDEO"
                          : "GIF"}
                      </span>
                    )}

                    {/* Top-right hover actions */}
                    <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5 opacity-90 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <button
                        type="button"
                        aria-label={clip.favorite ? "取消星标" : "加入星标"}
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggleStar(clip);
                        }}
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/40 bg-paper/90 backdrop-blur-sm transition-colors",
                          clip.favorite ? "text-klein" : "text-ink/55 hover:text-klein",
                        )}
                      >
                        <StarIcon size={13} filled={clip.favorite} />
                      </button>
                      <button
                        type="button"
                        aria-label="明信片查看"
                        onClick={(event) => {
                          event.stopPropagation();
                          setViewingId(clip.id);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/40 bg-paper/90 text-ink/65 backdrop-blur-sm transition-colors hover:text-klein"
                      >
                        <EyeIcon size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Clean footer metadata */}
                  <div className="px-4 py-3.5">
                    {clip.caption && (
                      <p className="line-clamp-3 font-serif text-[15px] leading-[1.75] text-ink/88">
                        「{clip.caption}」
                      </p>
                    )}
                    <div
                      className={cn(
                        "flex items-center justify-between gap-2 text-[12.5px] tracking-[0.03em] text-ink/52",
                        clip.caption ? "mt-2" : "",
                      )}
                    >
                      <span className="truncate">
                        {clip.source ? `—— ${clip.source}` : `# ${clip.tag}`}
                      </span>
                      <span className="shrink-0 font-display text-[12px] tabular-nums text-ink/42">
                        {clip.source ? `# ${clip.tag} · ${clip.date}` : clip.date}
                      </span>
                    </div>
                    </div>
                    </HoloCard>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Spatial Editorial Canvas view for Image Clips */}
      {viewMode === "spatial" && (
        <SpatialCanvas
          clips={visibleClips}
          onSwitchView={() => setViewMode("masonry")}
          onGoHome={onGoHome}
          onInspectClip={(clip) => setViewingId(clip.id)}
          onToggleClipStar={onToggleStar}
          onLock={onLock}
          suspended={Boolean(activeClip)}
        />
      )}

      {/* Postcard Lightbox Presentation */}
      {activeClip && (
        <PostcardClipModal
          clips={modalClips}
          currentId={activeClip.id}
          brokenIds={brokenIds}
          onMarkBroken={(id) =>
            setBrokenIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }))
          }
          onSelectId={setViewingId}
          onClose={() => setViewingId(null)}
          onUpdateClip={onUpdateClip}
          onDeleteClip={onDeleteClip}
          onToggleStar={onToggleStar}
          onDownloadClip={(c) => void handleDownloadClip(c)}
        />
      )}
    </div>
  );
}
