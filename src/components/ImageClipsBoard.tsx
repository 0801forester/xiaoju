import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CLIP_TAGS,
  isSafeImageSource,
  optimizeImageFile,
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
import PostcardClipModal from "./PostcardClipModal";
import SpatialCanvas from "./SpatialCanvas";
import { cn } from "../utils/cn";
import { formatShortDate } from "../utils/date";

interface ImageClipsBoardProps {
  clips: ImageClip[];
  searchQuery: string;
  onAddClips: (newClips: ImageClip[]) => void;
  onUpdateClip: (clip: ImageClip) => void;
  onDeleteClip: (id: string) => void;
  onToggleStar: (clip: ImageClip) => void;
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
  onAddClips,
  onUpdateClip,
  onDeleteClip,
  onToggleStar,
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
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, true>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const importFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
      if (files.length === 0) {
        onToast("请放入图片文件（PNG / JPG / WebP）");
        return;
      }
      setImporting(true);
      const created: ImageClip[] = [];
      let failed = 0;

      for (const file of files.slice(0, 12)) {
        try {
          const { dataUrl, aspectRatio } = await optimizeImageFile(file);
          created.push({
            id: makeClipId(),
            src: dataUrl,
            caption: draftCaption.trim(),
            source: draftSource.trim(),
            tag: defaultTag,
            date: formatShortDate(),
            favorite: false,
            aspectRatio,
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
            ? "已收好这张手写图摘"
            : `已收入 ${created.length} 张图片`,
        );
      }
      if (failed > 0 && created.length === 0) {
        onToast("图片读取失败，请换一张再试");
      }
    },
    [defaultTag, draftCaption, draftSource, onAddClips, onToast],
  );

  // Global clipboard image paste while ImageClipsBoard is active
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (viewingId) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
      if (imageFiles.length > 0) {
        event.preventDefault();
        void importFiles(imageFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [importFiles, viewingId]);

  const handleAddByUrl = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = urlInput.trim();
    if (!isSafeImageSource(cleaned)) {
      onToast("请输入有效的 http / https 图片链接");
      return;
    }
    const nextClip: ImageClip = {
      id: makeClipId(),
      src: cleaned,
      caption: draftCaption.trim(),
      source: draftSource.trim(),
      tag: defaultTag,
      date: formatShortDate(),
      favorite: false,
    };
    onAddClips([nextClip]);
    setUrlInput("");
    setDraftCaption("");
    onToast("已加入图片链接");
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
        `${clip.caption} ${clip.source} ${clip.tag} ${clip.date}`.toLowerCase().includes(needle),
      );
    }
    return list;
  }, [clips, filter, searchQuery]);

  const viewingIndex = viewingId
    ? visibleClips.findIndex((clip) => clip.id === viewingId)
    : -1;
  const activeClip = viewingIndex >= 0 ? visibleClips[viewingIndex] : null;

  const handleDownloadClip = (clip: ImageClip) => {
    try {
      const link = document.createElement("a");
      const safeName = (clip.caption || clip.source || clip.tag)
        .replace(/[\\/:*?"<>|]/g, "")
        .slice(0, 16);
      link.download = `小句图摘-${safeName || "clip"}.jpg`;
      link.href = clip.src;
      link.click();
      onToast("已开始保存图片");
    } catch {
      onToast("外部图片受跨域限制，可右键图片另存为");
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
            <span className="text-[8.5px] uppercase tracking-[0.28em] text-klein/65">
              Saved image clips
            </span>
          </div>
          <h1 className="mt-3 max-w-[660px] font-serif text-[25px] font-normal leading-[1.45] tracking-[-0.01em] text-ink sm:text-[30px] lg:text-[33px]">
            收集喜欢的
            <span className="text-klein">手写图摘</span>
            与截屏。
          </h1>
          <p className="mt-3 max-w-[560px] text-[11px] leading-[1.95] tracking-[0.03em] text-ink/42">
            把博主手写的台词、书页拍照或电影画面拖进来、粘贴进来，仅保存在你的浏览器本地。
          </p>
        </div>

        <div className="flex shrink-0 items-end gap-4">
          <div className="hidden text-right sm:block">
            <p className="text-[8.5px] uppercase tracking-[0.2em] text-ink/32">
              Image Archive
            </p>
            <div className="mt-1.5 flex items-baseline justify-end gap-1.5">
              <span className="font-display text-[34px] leading-none tracking-[-0.02em] text-ink/85 tabular-nums">
                {String(clips.length).padStart(2, "0")}
              </span>
              <span className="text-[9px] tracking-[0.12em] text-ink/38">张</span>
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[9px] tracking-[0.06em] text-ink/35">
              <StarIcon size={9} className="text-klein/55" filled />
              星标 {starredCount}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowImportPanel((v) => !v)}
            className={cn(
              "flex h-[38px] items-center gap-2 rounded-[4px] px-4 text-[11.5px] tracking-[0.06em] transition-colors",
              showImportPanel
                ? "border border-ink/15 bg-white/60 text-ink/75 hover:border-ink/30"
                : "bg-klein text-paper shadow-[0_6px_16px_-10px_rgba(29,53,135,0.7)] hover:bg-klein-deep",
            )}
          >
            <PlusIcon size={13} />
            {showImportPanel ? "收起上传区" : "收入图片"}
          </button>
        </div>
      </div>

      {/* Upload / Drag-Drop / URL Import Zone */}
      {showImportPanel && (
        <section className="mb-6 rounded-[4px] border border-ink/[0.09] bg-white/45 p-4 sm:p-5 xj-anim-fade">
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
                "flex min-h-[168px] flex-col items-center justify-center rounded-[4px] border border-dashed px-5 py-6 text-center transition-colors",
                dragging
                  ? "border-klein bg-klein/[0.06]"
                  : "border-ink/15 bg-paper/70 hover:border-klein/40",
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(event) => {
                  if (event.target.files?.length) {
                    void importFiles(event.target.files);
                  }
                  event.target.value = "";
                }}
              />
              <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-klein/20 bg-klein/[0.05] text-klein">
                <UploadIcon size={17} />
              </div>
              <p className="mt-3 font-serif text-[13.5px] text-ink/80">
                {importing
                  ? "正在压缩并收好图片…"
                  : "拖拽图片到这里，或直接按 Ctrl / ⌘ + V 粘贴截图"}
              </p>
              <p className="mt-1 text-[10px] tracking-[0.04em] text-ink/40">
                支持手写台词照、书页摘录、电影截图（自动适度压缩以节省本地空间）
              </p>
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 flex h-[32px] items-center gap-1.5 rounded-[4px] bg-klein px-3.5 text-[10.5px] tracking-[0.06em] text-paper transition-colors hover:bg-klein-deep disabled:opacity-50"
              >
                <ImageIcon size={12} />
                选择本地图片
              </button>
            </div>

            {/* Metadata + URL Paste */}
            <div className="flex flex-col justify-between gap-3 rounded-[4px] border border-ink/[0.07] bg-paper/75 p-4">
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] text-ink/35">
                  Optional info · 入库备注（可上传后再改）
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
                          "rounded-[4px] border px-2.5 py-[5px] text-[10px] tracking-[0.04em] transition-colors",
                          active
                            ? "border-klein bg-klein text-paper"
                            : "border-ink/12 bg-white/50 text-ink/55 hover:border-ink/25 hover:text-ink",
                        )}
                      >
                        # {tag}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={draftSource}
                    onChange={(event) => setDraftSource(event.target.value)}
                    placeholder="出处 / 手写博主（选填）"
                    className="h-[34px] rounded-[4px] border border-ink/12 bg-white/70 px-3 text-[11px] text-ink/80 outline-none transition-colors placeholder:text-ink/30 focus:border-klein/45"
                  />
                  <input
                    type="text"
                    value={draftCaption}
                    onChange={(event) => setDraftCaption(event.target.value)}
                    placeholder="图中一句话或备注（选填）"
                    className="h-[34px] rounded-[4px] border border-ink/12 bg-white/70 px-3 text-[11px] text-ink/80 outline-none transition-colors placeholder:text-ink/30 focus:border-klein/45"
                  />
                </div>
              </div>

              <form onSubmit={handleAddByUrl} className="border-t border-ink/[0.07] pt-3">
                <label
                  htmlFor="clip-url-input"
                  className="mb-1.5 block text-[9.5px] tracking-[0.06em] text-ink/45"
                >
                  或者粘贴公开图片链接
                </label>
                <div className="flex gap-2">
                  <input
                    id="clip-url-input"
                    type="url"
                    value={urlInput}
                    onChange={(event) => setUrlInput(event.target.value)}
                    placeholder="https://..."
                    className="h-[34px] min-w-0 flex-1 rounded-[4px] border border-ink/12 bg-white/70 px-3 text-[11px] text-ink/80 outline-none transition-colors placeholder:text-ink/30 focus:border-klein/45"
                  />
                  <button
                    type="submit"
                    className="h-[34px] shrink-0 rounded-[4px] border border-ink/15 bg-white/80 px-3.5 text-[10.5px] tracking-[0.05em] text-ink/75 transition-colors hover:border-klein/45 hover:text-klein"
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
          <span className="mr-1 hidden shrink-0 text-[7.5px] uppercase tracking-[0.24em] text-ink/28 sm:inline">
            Filter
          </span>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "shrink-0 rounded-[4px] border px-2.5 py-[6px] text-[10px] tracking-[0.06em] transition-colors",
              filter === "all"
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/30 text-ink/48 hover:border-ink/25 hover:text-ink/75",
            )}
          >
            全部
          </button>
          <button
            type="button"
            onClick={() => setFilter("starred")}
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-[4px] border px-2.5 py-[6px] text-[10px] tracking-[0.04em] transition-colors",
              filter === "starred"
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/30 text-ink/48 hover:border-ink/25 hover:text-ink/75",
            )}
          >
            <StarIcon size={10} filled={filter === "starred"} />
            星标
            <span
              className={cn(
                "font-display text-[8.5px]",
                filter === "starred" ? "text-paper/60" : "text-ink/25",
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
                  "flex shrink-0 items-center gap-1.5 rounded-[4px] border px-2.5 py-[6px] text-[10px] tracking-[0.04em] transition-colors",
                  selected
                    ? "border-klein bg-klein text-paper"
                    : "border-ink/12 bg-white/30 text-ink/48 hover:border-ink/25 hover:text-ink/75",
                )}
              >
                <span className={selected ? "text-paper/55" : "text-klein/55"}>#</span>
                {tag}
                <span
                  className={cn(
                    "font-display text-[8.5px]",
                    selected ? "text-paper/50" : "text-ink/25",
                  )}
                >
                  {tagCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          <span className="text-[9px] tracking-[0.08em] text-ink/35">
            {String(visibleClips.length).padStart(2, "0")} 张 · 仅存于本地浏览器
          </span>
          <div
            role="group"
            aria-label="切换图摘视图"
            className="inline-flex items-center gap-[2px] rounded-[4px] border border-ink/10 bg-stone-warm/70 p-[3px]"
          >
            <button
              type="button"
              title="瀑布流视图"
              aria-label="瀑布流视图"
              aria-pressed={viewMode === "masonry"}
              onClick={() => setViewMode("masonry")}
              className={cn(
                "flex h-[28px] w-[32px] items-center justify-center rounded-[3px] transition-colors",
                viewMode === "masonry"
                  ? "bg-paper text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                  : "text-ink/40 hover:text-ink/75",
              )}
            >
              <GridIcon size={14} />
            </button>
            <button
              type="button"
              title="空间拼贴画布"
              aria-label="空间拼贴画布"
              aria-pressed={viewMode === "spatial"}
              onClick={() => setViewMode("spatial")}
              className={cn(
                "flex h-[28px] w-[32px] items-center justify-center rounded-[3px] transition-colors",
                viewMode === "spatial"
                  ? "bg-paper text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                  : "text-ink/40 hover:text-ink/75",
              )}
            >
              <SpatialCanvasIcon size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Gallery Content */}
      <section className="pt-7">
        {visibleClips.length === 0 ? (
          <div className="mx-auto flex max-w-[460px] flex-col items-center rounded-[4px] border border-dashed border-ink/12 bg-white/35 px-6 py-14 text-center">
            <div className="flex h-[44px] w-[44px] items-center justify-center rounded-[4px] border border-klein/20 bg-klein/[0.04] text-klein/60">
              <ImageIcon size={20} />
            </div>
            <h2 className="mt-5 font-serif text-[17px] tracking-[0.04em] text-ink/80">
              {searchQuery.trim()
                ? `没有找到包含「${searchQuery.trim()}」的图片`
                : filter !== "all"
                  ? "这一栏暂时还没有图片"
                  : "手写图摘墙还空着"}
            </h2>
            <p className="mt-2 text-[10.5px] leading-relaxed tracking-[0.04em] text-ink/40">
              {clips.length === 0
                ? "你可以上传博主手写的台词卡片、书摘截图，或直接 Ctrl / ⌘ + V 粘贴截图。"
                : "换个标签看看，或者继续收入新图片。"}
            </p>
            <div className="mt-6 flex items-center gap-2">
              {filter !== "all" && (
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className="rounded-[4px] border border-ink/15 px-3.5 py-[8px] text-[10.5px] tracking-[0.05em] text-ink/60 hover:border-ink/30 hover:text-ink"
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
                className="flex items-center gap-1.5 rounded-[4px] bg-klein px-3.5 py-[8px] text-[10.5px] tracking-[0.05em] text-paper transition-colors hover:bg-klein-deep"
              >
                <UploadIcon size={12} />
                上传第一张
              </button>
            </div>
          </div>
        ) : (
          <div className="columns-1 gap-5 sm:columns-2 xl:columns-3">
            {visibleClips.map((clip) => {
              const isBroken = Boolean(brokenIds[clip.id]);
              return (
                <article
                  key={clip.id}
                  className="group mb-5 break-inside-avoid overflow-hidden rounded-[4px] border border-ink/[0.08] bg-white/55 shadow-[0_14px_34px_-24px_rgba(28,25,23,0.35)] transition-shadow hover:border-ink/18 hover:shadow-[0_22px_46px_-24px_rgba(28,25,23,0.45)]"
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
                    {isBroken ? (
                      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-stone-warm px-4 text-center text-ink/40">
                        <ImageIcon size={22} />
                        <span className="text-[10.5px] tracking-[0.04em]">
                          图片链接暂无法加载
                        </span>
                      </div>
                    ) : (
                      <img
                        src={clip.src}
                        alt={clip.caption || clip.source || clip.tag}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenIds((prev) =>
                            prev[clip.id] ? prev : { ...prev, [clip.id]: true },
                          )
                        }
                        className="block w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      />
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
                          "flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/40 bg-paper/90 backdrop-blur-sm transition-colors",
                          clip.favorite ? "text-klein" : "text-ink/50 hover:text-klein",
                        )}
                      >
                        <StarIcon size={12} filled={clip.favorite} />
                      </button>
                      <button
                        type="button"
                        aria-label="明信片查看"
                        onClick={(event) => {
                          event.stopPropagation();
                          setViewingId(clip.id);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/40 bg-paper/90 text-ink/60 backdrop-blur-sm transition-colors hover:text-klein"
                      >
                        <EyeIcon size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Clean footer metadata */}
                  <div className="px-3.5 py-3">
                    {clip.caption && (
                      <p className="line-clamp-3 font-serif text-[13px] leading-[1.7] text-ink/85">
                        「{clip.caption}」
                      </p>
                    )}
                    <div
                      className={cn(
                        "flex items-center justify-between gap-2 text-[10px] tracking-[0.04em] text-ink/42",
                        clip.caption ? "mt-2" : "",
                      )}
                    >
                      <span className="truncate">
                        {clip.source ? `—— ${clip.source}` : `# ${clip.tag}`}
                      </span>
                      <span className="shrink-0 font-display text-[9.5px] tabular-nums text-ink/32">
                        {clip.source ? `# ${clip.tag} · ${clip.date}` : clip.date}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Spatial Editorial Canvas view for Image Clips */}
      {viewMode === "spatial" && (
        <SpatialCanvas
          clips={visibleClips}
          onSwitchView={() => setViewMode("masonry")}
          onInspectClip={(clip) => setViewingId(clip.id)}
          onToggleClipStar={onToggleStar}
          onLock={onLock}
          suspended={Boolean(activeClip)}
        />
      )}

      {/* Postcard Lightbox Presentation */}
      {activeClip && (
        <PostcardClipModal
          clips={visibleClips}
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
          onDownloadClip={handleDownloadClip}
        />
      )}
    </div>
  );
}
