import { useMemo, useState } from "react";
import {
  BACKGROUNDS,
  BRUSHES,
  resolveAspectCss,
  TAGS,
  type BackgroundKind,
  type Quote,
  type QuoteTag,
} from "../data/quotes";
import QuoteArtwork from "./QuoteArtwork";
import {
  ArrowUpRightIcon,
  CheckIcon,
  DownloadIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface QuoteManageViewProps {
  quotes: Quote[];
  searchQuery: string;
  onOpenDetail: (id: string) => void;
  onEdit: (quote: Quote) => void;
  onCreate: () => void;
  onToggleStar: (quote: Quote) => void;
  onDeleteOne: (id: string) => void;
  onBatchStar: (ids: string[], favorite: boolean) => void;
  onBatchTag: (ids: string[], tag: QuoteTag) => void;
  onBatchBackground: (ids: string[], background: BackgroundKind) => void;
  onBatchDelete: (ids: string[]) => void;
  onToast: (message: string) => void;
}

type SortKind = "order" | "longest" | "shortest" | "source";

export default function QuoteManageView({
  quotes,
  searchQuery,
  onOpenDetail,
  onEdit,
  onCreate,
  onToggleStar,
  onDeleteOne,
  onBatchStar,
  onBatchTag,
  onBatchBackground,
  onBatchDelete,
  onToast,
}: QuoteManageViewProps) {
  const [filterTag, setFilterTag] = useState<"all" | "starred" | QuoteTag>("all");
  const [sortBy, setSortBy] = useState<SortKind>("order");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const [confirmRowDeleteId, setConfirmRowDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = [...quotes];
    if (filterTag === "starred") {
      list = list.filter((q) => q.favorite);
    } else if (filterTag !== "all") {
      list = list.filter((q) => q.tag === filterTag);
    }
    const needle = searchQuery.trim().toLowerCase().replace(/^#/, "");
    if (needle) {
      list = list.filter((q) =>
        `${q.text} ${q.source} ${q.tag} ${q.date}`.toLowerCase().includes(needle),
      );
    }
    if (sortBy === "longest") {
      list.sort((a, b) => b.text.length - a.text.length);
    } else if (sortBy === "shortest") {
      list.sort((a, b) => a.text.length - b.text.length);
    } else if (sortBy === "source") {
      list.sort((a, b) => (a.source || "未署名").localeCompare(b.source || "未署名", "zh-CN"));
    }
    return list;
  }, [filterTag, quotes, searchQuery, sortBy]);

  const visibleIds = useMemo(() => filtered.map((q) => q.id), [filtered]);
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => quotes.some((q) => q.id === id)),
    [quotes, selectedIds],
  );
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => validSelectedIds.includes(id));

  const toggleSelectOne = (id: string) => {
    setConfirmBatchDelete(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllVisible = () => {
    setConfirmBatchDelete(false);
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleExportSelectedJson = () => {
    const target = quotes.filter((q) => validSelectedIds.includes(q.id));
    if (target.length === 0) return;
    try {
      const blob = new Blob([JSON.stringify(target, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `小句备份-${target.length}句.json`;
      a.click();
      URL.revokeObjectURL(url);
      onToast(`已导出 ${target.length} 句本地备份`);
    } catch {
      onToast("导出失败，请重试");
    }
  };

  return (
    <div className="xj-anim-fade">
      {/* Header */}
      <div className="flex flex-col gap-5 pb-6 pt-7 sm:pt-9 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-klein/75">
            Quote management · 句子管理
          </p>
          <h1 className="mt-2.5 font-serif text-[28px] font-normal leading-[1.35] text-ink sm:text-[34px]">
            整理、筛选与批量管理你的句子
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-ink/55">
            支持多选批量改标签、批量星标、统一切换背景风格、导出 JSON 备份或安全删除。
          </p>
        </div>

        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-[4px] bg-klein px-4 text-[13.5px] tracking-[0.04em] text-paper transition-colors hover:bg-klein-deep md:self-auto"
        >
          <PlusIcon size={14} />
          新增一句
        </button>
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex flex-col gap-3 border-y border-ink/[0.08] py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setFilterTag("all")}
            className={cn(
              "shrink-0 rounded-[4px] border px-3 py-1.5 text-[13px] transition-colors",
              filterTag === "all"
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/40 text-ink/65 hover:border-ink/25 hover:text-ink",
            )}
          >
            全部 ({quotes.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTag("starred")}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[13px] transition-colors",
              filterTag === "starred"
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/40 text-ink/65 hover:border-ink/25 hover:text-ink",
            )}
          >
            <StarIcon size={12} filled={filterTag === "starred"} />
            星标 ({quotes.filter((q) => q.favorite).length})
          </button>
          {TAGS.map((tag) => {
            const active = filterTag === tag;
            const count = quotes.filter((q) => q.tag === tag).length;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setFilterTag(active ? "all" : tag)}
                className={cn(
                  "shrink-0 rounded-[4px] border px-3 py-1.5 text-[13px] transition-colors",
                  active
                    ? "border-klein bg-klein text-paper"
                    : "border-ink/12 bg-white/40 text-ink/65 hover:border-ink/25 hover:text-ink",
                )}
              >
                {tag} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] text-ink/60">
            <span>排序</span>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortKind)}
              className="h-9 rounded-[4px] border border-ink/15 bg-white/60 px-2.5 text-[13px] text-ink outline-none focus:border-klein"
            >
              <option value="order">默认收藏顺序</option>
              <option value="longest">字数由多到少</option>
              <option value="shortest">字数由少到多</option>
              <option value="source">按出处名称</option>
            </select>
          </label>

          <button
            type="button"
            onClick={toggleSelectAllVisible}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-[4px] border px-3 text-[13px] transition-colors",
              allVisibleSelected
                ? "border-klein bg-klein/10 text-klein"
                : "border-ink/15 bg-white/60 text-ink/70 hover:border-klein/40 hover:text-klein",
            )}
          >
            <CheckIcon size={13} />
            {allVisibleSelected ? "取消全选当前" : "全选当前列表"}
          </button>
        </div>
      </div>

      {/* Batch Toolbar */}
      {validSelectedIds.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-[4px] border border-klein/25 bg-klein-soft/65 p-4 xj-anim-fade">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="font-serif text-[15px] font-medium text-klein">
                已选中 {validSelectedIds.length} 句
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setConfirmBatchDelete(false);
                }}
                className="text-[13px] text-ink/55 underline underline-offset-4 hover:text-ink"
              >
                清空选择
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onBatchStar(validSelectedIds, true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-3 text-[13px] text-ink/80 hover:border-klein hover:text-klein"
              >
                <StarIcon size={12} filled />
                批量星标
              </button>
              <button
                type="button"
                onClick={() => onBatchStar(validSelectedIds, false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-3 text-[13px] text-ink/80 hover:border-ink/35"
              >
                取消星标
              </button>
              <button
                type="button"
                onClick={handleExportSelectedJson}
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-3 text-[13px] text-ink/80 hover:border-klein hover:text-klein"
              >
                <DownloadIcon size={13} />
                导出备份
              </button>
              {confirmBatchDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onBatchDelete(validSelectedIds);
                      setSelectedIds([]);
                      setConfirmBatchDelete(false);
                    }}
                    className="h-9 rounded-[4px] bg-rose-700 px-3 text-[13px] text-paper hover:bg-rose-800"
                  >
                    确认删除这 {validSelectedIds.length} 句
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBatchDelete(false)}
                    className="h-9 rounded-[4px] border border-ink/15 bg-paper px-3 text-[13px] text-ink/70"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBatchDelete(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-rose-600/30 bg-paper px-3 text-[13px] text-rose-700 hover:bg-rose-50"
                >
                  <TrashIcon size={13} />
                  批量删除
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-klein/15 pt-3 text-[13px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-ink/55">批量设标签：</span>
              {TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onBatchTag(validSelectedIds, tag)}
                  className="rounded-[4px] border border-ink/15 bg-paper px-2.5 py-1 text-[12.5px] text-ink/80 hover:border-klein hover:text-klein"
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-ink/55">批量换纸底：</span>
              {BACKGROUNDS.filter((b) => b.id !== "custom").map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => onBatchBackground(validSelectedIds, bg.id)}
                  className="rounded-[4px] border border-ink/15 bg-paper px-2.5 py-1 text-[12.5px] text-ink/80 hover:border-klein hover:text-klein"
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="mt-5 divide-y divide-ink/[0.08] border-y border-ink/[0.08] bg-white/35">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-[15px] text-ink/50">
            没有符合条件的句子，换个筛选条件或新增一句试试。
          </div>
        ) : (
          filtered.map((quote) => {
            const checked = validSelectedIds.includes(quote.id);
            const brushLabel =
              BRUSHES.find((b) => b.id === quote.brush)?.label ?? quote.brush;
            const hasHandwriting = Boolean(quote.handwritingStrokes?.length);

            return (
              <div
                key={quote.id}
                className={cn(
                  "flex flex-col gap-4 px-3 py-4 transition-colors sm:flex-row sm:items-center sm:px-4",
                  checked ? "bg-klein-soft/45" : "hover:bg-white/60",
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`选择：${quote.text || "手写一句"}`}
                    onClick={() => toggleSelectOne(quote.id)}
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border transition-colors",
                      checked
                        ? "border-klein bg-klein text-paper"
                        : "border-ink/25 bg-paper hover:border-klein",
                    )}
                  >
                    {checked && <CheckIcon size={12} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDetail(quote.id)}
                    style={{ aspectRatio: resolveAspectCss(quote) }}
                    className="relative h-16 w-14 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-ink/10 transition-transform hover:scale-105"
                  >
                    <QuoteArtwork quote={quote} compact />
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(quote.id)}
                      className="block w-full truncate text-left font-serif text-[16px] text-ink transition-colors hover:text-klein"
                    >
                      {quote.text || (hasHandwriting ? "（纯手写作品）" : "（空白的一句）")}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-ink/50">
                      <span>{quote.source || "未署名"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{quote.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{brushLabel}</span>
                      {hasHandwriting && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-klein/80">
                            手写 {quote.handwritingStrokes?.length} 笔
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-display tabular-nums">{quote.date}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 pl-8 sm:pl-0">
                  <button
                    type="button"
                    aria-label={quote.favorite ? "取消星标" : "加入星标"}
                    onClick={() => onToggleStar(quote)}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-[4px] border transition-colors",
                      quote.favorite
                        ? "border-klein/40 bg-klein/[0.06] text-klein"
                        : "border-ink/12 text-ink/45 hover:border-klein/35 hover:text-klein",
                    )}
                  >
                    <StarIcon size={14} filled={quote.favorite} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(quote.id)}
                    className="inline-flex h-9 items-center gap-1 rounded-[4px] border border-ink/15 bg-paper px-3 text-[13px] text-ink/75 hover:border-klein/45 hover:text-klein"
                  >
                    详情
                    <ArrowUpRightIcon size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(quote)}
                    className="inline-flex h-9 items-center rounded-[4px] border border-ink/15 bg-paper px-3 text-[13px] text-ink/75 hover:border-klein/45 hover:text-klein"
                  >
                    编辑
                  </button>
                  {confirmRowDeleteId === quote.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteOne(quote.id);
                          setConfirmRowDeleteId(null);
                        }}
                        className="h-9 rounded-[4px] bg-rose-700 px-2.5 text-[12.5px] text-paper hover:bg-rose-800"
                      >
                        确认删
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRowDeleteId(null)}
                        className="h-9 rounded-[4px] border border-ink/15 px-2 text-[12.5px] text-ink/60"
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label="删除这句话"
                      onClick={() => setConfirmRowDeleteId(quote.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-ink/12 text-ink/40 transition-colors hover:border-rose-500/40 hover:text-rose-700"
                    >
                      <TrashIcon size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
