import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import Sidebar from "./components/Sidebar";
import GalleryWall from "./components/GalleryWall";
import QuoteLightbox from "./components/QuoteLightbox";
import QuoteArtwork from "./components/QuoteArtwork";
import HoloCard from "./components/HoloCard";
import HoloPresetBar from "./components/HoloPresetBar";
import QuoteDetailPage from "./components/QuoteDetailPage";
import QuoteManageView from "./components/QuoteManageView";
import HomeScrapbook from "./components/HomeScrapbook";
import SpatialCanvas from "./components/SpatialCanvas";
import ImageClipsBoard from "./components/ImageClipsBoard";
import Studio from "./components/Studio";
import { PasscodeGate, PasscodeModal } from "./components/PasscodeGate";
import {
  ArrowUpIcon,
  ArrowUpRightIcon,
  BookmarkIcon,
  CardsIcon,
  CloseIcon,
  GridIcon,
  HomeIcon,
  ImageIcon,
  KeyIcon,
  ListCheckIcon,
  LockIcon,
  PlusIcon,
  QuoteMarkIcon,
  SearchIcon,
  ShuffleIcon,
  SpatialCanvasIcon,
  SparkIcon,
  StarIcon,
} from "./components/icons";
import {
  BACKGROUNDS,
  BRUSHES,
  createBlankQuote,
  NAV_ITEMS,
  PRESET_QUOTES,
  resolveAspectCss,
  TAGS,
  type BackgroundKind,
  type NavId,
  type Quote,
  type QuoteTag,
} from "./data/quotes";
import {
  loadImageClips,
  saveImageClips,
  type ImageClip,
} from "./data/imageClips";
import { cn } from "./utils/cn";
import { formatCalendarInfo, useLiveDate } from "./utils/date";
import { deleteMediaBlob, extractIdbKey, isIdbMediaRef } from "./utils/mediaStore";
import { clearUnlockState, loadUnlockState } from "./utils/passcode";

const STORAGE_KEY = "xiaoju.quotes.v2";

function loadQuotes(): Quote[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((item) => item && typeof (item as Quote).text === "string")
      ) {
        return parsed as Quote[];
      }
    }
  } catch {
    // Start from the curated pages when storage is unavailable.
  }
  return PRESET_QUOTES;
}

export default function App() {
  const [unlocked, setUnlocked] = useState<boolean>(() => loadUnlockState());

  if (!unlocked) {
    return <PasscodeGate onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <BrowserRouter>
      <UnlockedApp
        onLock={() => {
          clearUnlockState();
          setUnlocked(false);
        }}
      />
    </BrowserRouter>
  );
}

function QuoteDetailRouteWrapper({
  quotes,
  onEdit,
  onStar,
  onCopy,
  onDelete,
  onToast,
}: {
  quotes: Quote[];
  onEdit: (quote: Quote) => void;
  onStar: (quote: Quote) => void;
  onCopy: (quote: Quote) => void;
  onDelete: (id: string) => void;
  onToast: (message: string) => void;
}) {
  const { id } = useParams<{ id: string }>();
  return (
    <QuoteDetailPage
      quotes={quotes}
      quoteId={id ?? ""}
      onEdit={onEdit}
      onStar={onStar}
      onCopy={onCopy}
      onDelete={onDelete}
      onToast={onToast}
    />
  );
}

function ClipsRouteWrapper({
  clips,
  searchQuery,
  onAddClips,
  onUpdateClip,
  onDeleteClip,
  onToggleStar,
  onGoHome,
  onLock,
  onToast,
}: {
  clips: ImageClip[];
  searchQuery: string;
  onAddClips: (newClips: ImageClip[]) => void;
  onUpdateClip: (clip: ImageClip) => void;
  onDeleteClip: (id: string) => void;
  onToggleStar: (clip: ImageClip) => void;
  onGoHome: () => void;
  onLock: () => void;
  onToast: (message: string) => void;
}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return (
    <ImageClipsBoard
      clips={clips}
      searchQuery={searchQuery}
      selectedClipId={id ?? null}
      onSelectClipId={(nextId) => {
        if (nextId) {
          navigate(`/clips/${nextId}`);
        } else {
          navigate("/clips");
        }
      }}
      onAddClips={onAddClips}
      onUpdateClip={onUpdateClip}
      onDeleteClip={onDeleteClip}
      onToggleStar={onToggleStar}
      onGoHome={onGoHome}
      onLock={onLock}
      onToast={onToast}
    />
  );
}

function UnlockedApp({ onLock }: { onLock: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [quotes, setQuotes] = useState<Quote[]>(loadQuotes);
  const [clips, setClips] = useState<ImageClip[]>(loadImageClips);
  const [activeTag, setActiveTag] = useState<QuoteTag | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"masonry" | "carousel" | "spatial">("masonry");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [studio, setStudio] = useState<{ quote: Quote; editing: boolean; key: number } | null>(null);
  const [passcodeOpen, setPasscodeOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  const now = useLiveDate();
  const cal = useMemo(() => formatCalendarInfo(now), [now]);

  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);
  const toastTimer = useRef<number | null>(null);

  const activeNav: NavId = useMemo(() => {
    const p = location.pathname;
    if (p === "/") return "home";
    if (p.startsWith("/starred")) return "starred";
    if (p.startsWith("/film")) return "film";
    if (p.startsWith("/manage")) return "manage";
    if (p.startsWith("/clips")) return "clips";
    return "all";
  }, [location.pathname]);

  const isQuoteListRoute =
    location.pathname === "/quotes" ||
    location.pathname === "/starred" ||
    location.pathname === "/film";

  const notify = useCallback((message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ message, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(quotes));
    } catch {
      notify("本地存储空间已满，自定义大图仅在当前会话保留");
    }
  }, [quotes, notify]);

  useEffect(() => {
    if (!saveImageClips(clips)) {
      notify("本地存储空间已满，新增媒体仅在当前会话保留");
    }
  }, [clips, notify]);

  const visible = useMemo(() => {
    let list = quotes;
    if (activeNav === "starred") list = list.filter((quote) => quote.favorite);
    if (activeNav === "film") list = list.filter((quote) => quote.tag === "电影台词");
    if (activeTag) list = list.filter((quote) => quote.tag === activeTag);
    const needle = query.trim().toLowerCase().replace(/^#/, "");
    if (needle) {
      list = list.filter((quote) =>
        `${quote.text} ${quote.source} ${quote.tag} ${quote.date}`.toLowerCase().includes(needle),
      );
    }
    return list;
  }, [quotes, activeNav, activeTag, query]);

  const counts = {
    all: quotes.length,
    starred: quotes.filter((quote) => quote.favorite).length,
    film: quotes.filter((quote) => quote.tag === "电影台词").length,
    clips: clips.length,
    week: quotes.length,
  };

  const currentIndex = visible.length
    ? Math.min(carouselIndex, visible.length - 1)
    : 0;
  const currentQuote = visible[currentIndex];

  useEffect(() => {
    setCarouselIndex((index) => (visible.length ? Math.min(index, visible.length - 1) : 0));
  }, [visible.length]);

  const focusSearch = useCallback(() => {
    const target =
      window.innerWidth >= 768 ? desktopSearchRef.current : mobileSearchRef.current;
    target?.focus();
    target?.select();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!studio) focusSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusSearch, studio]);

  useEffect(() => {
    if (!isQuoteListRoute || view !== "carousel" || studio || visible.length === 0) return;
    const onArrow = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === "ArrowLeft") {
        setCarouselIndex((index) => (index - 1 + visible.length) % visible.length);
      }
      if (event.key === "ArrowRight") {
        setCarouselIndex((index) => (index + 1) % visible.length);
      }
    };
    window.addEventListener("keydown", onArrow);
    return () => window.removeEventListener("keydown", onArrow);
  }, [isQuoteListRoute, view, studio, visible.length]);

  useEffect(() => {
    if (view === "carousel" && activeThumbRef.current) {
      activeThumbRef.current.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [view, currentIndex]);

  const goHome = useCallback(() => {
    setView("masonry");
    navigate("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [navigate]);

  const handleNavigate = (id: NavId) => {
    if (id === "random") {
      if (!quotes.length) return;
      const pick = quotes[Math.floor(Math.random() * quotes.length)];
      const pickIndex = quotes.findIndex((quote) => quote.id === pick.id);
      setActiveTag(null);
      setQuery("");
      setView("carousel");
      setCarouselIndex(Math.max(pickIndex, 0));
      navigate("/quotes");
      notify(`随机翻到 · ${(pick.text || "手写一句").slice(0, 12)}`);
      window.setTimeout(() => {
        document.getElementById("collection")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
      return;
    }

    if (id === "home") {
      goHome();
      return;
    }

    setView("masonry");
    setCarouselIndex(0);
    if (id === "starred") navigate("/starred");
    else if (id === "film") navigate("/film");
    else if (id === "manage") navigate("/manage");
    else if (id === "clips") navigate("/clips");
    else navigate("/quotes");
  };

  const handleStar = (quote: Quote) => {
    const next = !quote.favorite;
    setQuotes((current) =>
      current.map((item) => (item.id === quote.id ? { ...item, favorite: next } : item)),
    );
    notify(next ? "已放进星标 · 喜欢就多看一眼" : "已从星标里取下");
  };

  const handleDeleteOneQuote = useCallback(
    (id: string) => {
      setQuotes((current) => current.filter((item) => item.id !== id));
      notify("已删除这句话");
    },
    [notify],
  );

  const handleBatchStar = useCallback(
    (ids: string[], favorite: boolean) => {
      const set = new Set(ids);
      setQuotes((current) =>
        current.map((item) => (set.has(item.id) ? { ...item, favorite } : item)),
      );
      notify(favorite ? `已将 ${ids.length} 句设为星标` : `已取消 ${ids.length} 句的星标`);
    },
    [notify],
  );

  const handleBatchTag = useCallback(
    (ids: string[], tag: QuoteTag) => {
      const set = new Set(ids);
      setQuotes((current) =>
        current.map((item) => (set.has(item.id) ? { ...item, tag } : item)),
      );
      notify(`已将 ${ids.length} 句归入「${tag}」`);
    },
    [notify],
  );

  const handleBatchBackground = useCallback(
    (ids: string[], background: BackgroundKind) => {
      const set = new Set(ids);
      const label = BACKGROUNDS.find((b) => b.id === background)?.label ?? background;
      setQuotes((current) =>
        current.map((item) => (set.has(item.id) ? { ...item, background } : item)),
      );
      notify(`已将 ${ids.length} 句纸底改为「${label}」`);
    },
    [notify],
  );

  const handleBatchDelete = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      setQuotes((current) => current.filter((item) => !set.has(item.id)));
      notify(`已移除 ${ids.length} 句话`);
    },
    [notify],
  );

  const handleAddClips = useCallback((newClips: ImageClip[]) => {
    setClips((current) => [...newClips, ...current]);
  }, []);

  const handleUpdateClip = useCallback((updated: ImageClip) => {
    setClips((current) =>
      current.map((clip) => (clip.id === updated.id ? updated : clip)),
    );
  }, []);

  const handleDeleteClip = useCallback(
    (id: string) => {
      setClips((current) => {
        const target = current.find((clip) => clip.id === id);
        if (target && isIdbMediaRef(target.src)) {
          void deleteMediaBlob(extractIdbKey(target.src));
        }
        return current.filter((clip) => clip.id !== id);
      });
      notify("已从本地移除这项图摘");
    },
    [notify],
  );

  const handleToggleClipStar = useCallback(
    (clip: ImageClip) => {
      const next = !clip.favorite;
      setClips((current) =>
        current.map((item) => (item.id === clip.id ? { ...item, favorite: next } : item)),
      );
      notify(next ? "已放进图摘星标" : "已从星标取下");
    },
    [notify],
  );

  const openStudio = (quote?: Quote) => {
    setStudio({
      quote: quote ? { ...quote } : createBlankQuote(),
      editing: Boolean(quote),
      key: Date.now(),
    });
  };

  const handleSave = (updated: Quote) => {
    const editing = studio?.editing ?? false;
    if (editing) {
      setQuotes((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      notify("这一句，已经替你改好了");
    } else {
      setQuotes((current) => [updated, ...current]);
      setActiveTag(null);
      setQuery("");
      setView("masonry");
      if (location.pathname === "/") {
        navigate("/quotes");
      }
      notify("已存入句集 · 也可以随时再改");
    }
    setStudio(null);
  };

  const handleCopy = async (quote: Quote) => {
    const content = quote.text || (quote.handwritingStrokes?.length ? "手写一句" : "");
    try {
      await navigator.clipboard.writeText(`${content}\n—— ${quote.source || "一句私藏"}`);
      notify("已复制这句话");
    } catch {
      notify("复制没有成功，请手动选中文字");
    }
  };

  const clearFilters = () => {
    setActiveTag(null);
    setQuery("");
    setCarouselIndex(0);
    navigate("/quotes");
  };

  const activeLabel = NAV_ITEMS.find((item) => item.id === activeNav)?.label ?? "全部小句";
  const emptyTitle = query.trim()
    ? `没有找到「${query.trim()}」`
    : activeNav === "starred"
      ? "星标里，还空着一页。"
      : activeNav === "film"
        ? "电影切片还是空白。"
        : activeTag
          ? `还没有 # ${activeTag} 的句子。`
          : "句集还在等第一句话。";

  const renderQuoteCollectionPage = () => (
    <>
      {/* Editorial header */}
      <div className="flex flex-col gap-6 pb-6 pt-7 sm:pt-9 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="h-px w-6 bg-klein/60" />
            <span className="text-[11px] uppercase tracking-[0.22em] text-klein/75">
              The quiet archive
            </span>
          </div>
          <h1 className="mt-3 max-w-[660px] font-serif text-[28px] font-normal leading-[1.4] tracking-[-0.01em] text-ink sm:text-[34px] lg:text-[36px]">
            把喜欢的句子，
            <span className="relative inline-block text-klein">
              慢慢收好
              <svg
                viewBox="0 0 120 8"
                preserveAspectRatio="none"
                className="absolute -bottom-[5px] left-0 h-[6px] w-full text-klein/30"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 5.5c18-3.5 34-4 55-2.2 20 1.7 38 .9 63-2.4"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            。
          </h1>
          <p className="mt-3 max-w-[540px] text-[14px] leading-[1.85] tracking-[0.02em] text-ink/55">
            收藏电影里的对白、书页边的划线，和散步时忽然冒出来的一句话。
          </p>
        </div>

        <div className="hidden shrink-0 items-end gap-6 sm:flex">
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.18em] text-ink/42">
              Archive · {cal.shortDate}
            </p>
            <div className="mt-1.5 flex items-baseline justify-end gap-1.5">
              <span className="font-display text-[38px] leading-none tracking-[-0.02em] text-ink/85 tabular-nums">
                {String(counts.all).padStart(2, "0")}
              </span>
              <span className="text-[12.5px] tracking-[0.1em] text-ink/48">句</span>
            </div>
            <div className="mt-2 flex items-center justify-end gap-1.5 text-[12px] tracking-[0.04em] text-ink/48">
              <StarIcon size={11} className="text-klein/65" filled />
              星标 {counts.starred}
            </div>
          </div>
          <div className="relative flex h-[64px] w-[64px] shrink-0 -rotate-[3deg] items-center justify-center border border-klein/35 bg-white/40 font-serif text-[24px] text-klein/80">
            句
            <span className="absolute -bottom-[7px] right-1 rounded-[2px] bg-paper px-1.5 font-serif text-[9.5px] tracking-[0.14em] text-klein/65">
              私藏
            </span>
          </div>
        </div>
      </div>

      {/* Filters + view toggle */}
      <div className="flex flex-col gap-3 border-y border-ink/[0.08] py-3.5 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <span className="mr-1 hidden shrink-0 text-[11px] uppercase tracking-[0.2em] text-ink/40 sm:inline">
            Filter
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveTag(null);
              setCarouselIndex(0);
            }}
            className={cn(
              "shrink-0 rounded-[4px] border px-3 py-1.5 text-[13px] tracking-[0.04em] transition-colors",
              !activeTag
                ? "border-klein bg-klein text-paper"
                : "border-ink/12 bg-white/35 text-ink/65 hover:border-ink/25 hover:text-ink",
            )}
          >
            全部
          </button>
          {TAGS.map((tag) => {
            const selected = activeTag === tag;
            const tagCount = quotes.filter((quote) => quote.tag === tag).length;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setActiveTag(selected ? null : tag);
                  setCarouselIndex(0);
                }}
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
                    "font-display text-[11.5px] tracking-[0.03em]",
                    selected ? "text-paper/70" : "text-ink/40",
                  )}
                >
                  {tagCount}
                </span>
              </button>
            );
          })}
          {(activeNav !== "all" || activeTag || query) && (
            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 rounded-[4px] px-2.5 py-1.5 text-[12.5px] tracking-[0.03em] text-klein/80 underline decoration-klein/30 underline-offset-4 transition-colors hover:text-klein"
            >
              清除筛选
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          <span className="text-[12.5px] tracking-[0.05em] text-ink/48">
            {String(visible.length).padStart(2, "0")} 句 · 最近收藏
          </span>
          <div
            role="group"
            aria-label="切换视图"
            className="inline-flex items-center gap-1 rounded-[4px] border border-ink/10 bg-stone-warm/70 p-1"
          >
            <button
              type="button"
              title="画廊视图"
              aria-label="画廊视图"
              aria-pressed={view === "masonry"}
              onClick={() => setView("masonry")}
              className={cn(
                "flex h-[30px] items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] transition-colors",
                view === "masonry"
                  ? "bg-paper font-medium text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                  : "text-ink/55 hover:text-ink",
              )}
            >
              <GridIcon size={14} />
              <span className="hidden sm:inline">画廊</span>
            </button>
            <button
              type="button"
              title="大卡片翻阅"
              aria-label="大卡片翻阅"
              aria-pressed={view === "carousel"}
              onClick={() => setView("carousel")}
              className={cn(
                "flex h-[30px] items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] transition-colors",
                view === "carousel"
                  ? "bg-paper font-medium text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                  : "text-ink/55 hover:text-ink",
              )}
            >
              <CardsIcon size={14} />
              <span className="hidden sm:inline">大卡片</span>
            </button>
            <button
              type="button"
              title="空间拼贴画布"
              aria-label="空间拼贴画布"
              aria-pressed={false}
              onClick={() => setView("spatial")}
              className="flex h-[30px] items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] text-ink/55 transition-colors hover:text-ink"
            >
              <SpatialCanvasIcon size={14} />
              <span className="hidden sm:inline">拼贴</span>
            </button>
          </div>
        </div>
      </div>

      <section id="collection" className="scroll-mt-6 pt-7">
        {visible.length === 0 ? (
          <div className="xj-anim-fade mx-auto flex max-w-[460px] flex-col items-center rounded-[4px] border border-dashed border-ink/12 bg-white/35 px-6 py-14 text-center">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[4px] border border-klein/20 bg-klein/[0.04] text-klein/60">
              <QuoteMarkIcon size={22} />
            </div>
            <h2 className="mt-5 font-serif text-[19px] tracking-[0.03em] text-ink/85">
              {emptyTitle}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed tracking-[0.03em] text-ink/50">
              {query || activeTag || activeNav !== "all"
                ? "换个词，或者松开筛选，再看看别处。"
                : "从今天遇见的一句话开始吧。"}
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-[4px] border border-ink/15 px-4 py-2 text-[13px] tracking-[0.04em] text-ink/70 transition-colors hover:border-ink/30 hover:text-ink"
              >
                看看全部
              </button>
              <button
                type="button"
                onClick={() => openStudio()}
                className="flex items-center gap-1.5 rounded-[4px] bg-klein px-4 py-2 text-[13px] tracking-[0.04em] text-paper transition-colors hover:bg-klein-deep"
              >
                <PlusIcon size={13} />
                记一句
              </button>
            </div>
          </div>
        ) : view === "masonry" ? (
          <div>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-[11.5px] uppercase tracking-[0.18em] text-ink/45">
                <span className="inline-block h-[4px] w-[4px] bg-klein/65" />
                Inspiration gallery · 画廊灵感墙
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <HoloPresetBar variant="compact" showTitle={false} />
                <button
                  type="button"
                  onClick={() => setView("carousel")}
                  className="flex items-center gap-1 text-[13px] tracking-[0.03em] text-ink/55 transition-colors hover:text-klein"
                >
                  大卡片翻阅
                  <ArrowUpRightIcon size={12} />
                </button>
              </div>
            </div>
            <GalleryWall
              quotes={visible}
              onView={(quote) => navigate(`/quotes/${quote.id}`)}
              onEdit={openStudio}
              onStar={handleStar}
            />
            <div className="mt-8 flex items-center justify-center gap-3 py-4">
              <span className="h-px w-8 bg-ink/12" />
              <p className="font-serif text-[13px] tracking-[0.14em] text-ink/42">
                每一句，都是一小片自己
              </p>
              <span className="h-px w-8 bg-ink/12" />
            </div>
          </div>
        ) : (
          <div className="xj-anim-fade">
            <div className="mb-4 flex items-center justify-between">
              <p className="flex items-center gap-2 text-[11.5px] uppercase tracking-[0.18em] text-ink/45">
                <span className="inline-block h-[4px] w-[4px] bg-klein/65" />
                Reading room · 大卡片翻阅
              </p>
              <span className="font-display text-[13px] tracking-[0.12em] text-ink/50">
                {String(currentIndex + 1).padStart(2, "0")} /{" "}
                {String(visible.length).padStart(2, "0")}
              </span>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
              <div className="relative flex min-h-[460px] flex-col items-center justify-between gap-5 overflow-hidden rounded-[4px] border border-ink/[0.08] bg-stone-warm/55 px-5 pb-4 pt-7 sm:px-8 sm:pb-5 sm:pt-9">
                <div className="pointer-events-none absolute inset-0 opacity-[0.55] xj-preview-grid" />
                <div className="relative z-10 flex w-full flex-1 items-center justify-center">
                  <div
                    key={currentQuote.id}
                    className={cn(
                      "relative w-full xj-anim-slide",
                      currentQuote.aspectRatio === "9:16"
                        ? "max-w-[250px] sm:max-w-[280px]"
                        : currentQuote.aspectRatio === "16:9" ||
                            currentQuote.aspectRatio === "3:2"
                          ? "max-w-[440px] sm:max-w-[520px]"
                          : currentQuote.aspectRatio === "1:1"
                            ? "max-w-[350px] sm:max-w-[390px]"
                            : "max-w-[360px] sm:max-w-[400px]",
                    )}
                    style={{ aspectRatio: resolveAspectCss(currentQuote) }}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`进入详情：「${currentQuote.text || "手写一句"}」`}
                      onClick={() => navigate(`/quotes/${currentQuote.id}`)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          navigate(`/quotes/${currentQuote.id}`);
                        }
                      }}
                      className="group h-full w-full rounded-[4px] shadow-[0_24px_60px_-30px_rgba(28,25,23,0.5)] ring-1 ring-ink/[0.07]"
                    >
                      <HoloCard tiltMax={10} innerClassName="overflow-hidden rounded-[4px]">
                        <QuoteArtwork quote={currentQuote} />
                      </HoloCard>
                      <div className="absolute right-[5%] top-[4.5%] z-40 flex items-center gap-1.5">
                        <span className="rounded-[4px] border border-white/35 bg-paper/90 px-2.5 py-1 text-[11.5px] tracking-[0.04em] text-ink/70 backdrop-blur-sm">
                          # {currentQuote.tag}
                        </span>
                        <button
                          type="button"
                          aria-label={currentQuote.favorite ? "取消星标" : "加入星标"}
                          onClick={(event) => {
                            event.stopPropagation();
                            handleStar(currentQuote);
                          }}
                          className={cn(
                            "flex h-[30px] w-[30px] items-center justify-center rounded-[4px] border border-white/35 backdrop-blur-sm transition-colors",
                            currentQuote.favorite
                              ? "bg-paper/95 text-klein"
                              : "bg-paper/85 text-ink/50 hover:text-klein",
                          )}
                        >
                          <StarIcon size={13} filled={currentQuote.favorite} />
                        </button>
                      </div>
                      <span className="pointer-events-none absolute bottom-[17%] right-[5%] z-40 inline-flex translate-y-1 items-center gap-1 rounded-[4px] bg-paper/92 px-2.5 py-1 text-[12px] tracking-[0.04em] text-ink/75 opacity-0 backdrop-blur-sm transition-all group-hover:translate-y-0 group-hover:opacity-100">
                        进入详情
                        <ArrowUpRightIcon size={11} />
                      </span>
                    </div>
                  </div>
                </div>

                <HoloPresetBar variant="dock" className="relative z-10 w-full max-w-[540px]" />

                <div className="relative z-10 w-full border-t border-ink/[0.07] pt-3">
                  <div className="no-scrollbar w-full overflow-x-auto px-1 py-1.5">
                    <div className="mx-auto flex w-max items-center gap-2.5">
                      {visible.map((quote, index) => {
                        const active = index === currentIndex;
                        return (
                          <button
                            key={quote.id}
                            ref={active ? activeThumbRef : null}
                            type="button"
                            aria-label={`预览第 ${index + 1} 句：${quote.text.slice(0, 12)}`}
                            aria-current={active ? "true" : undefined}
                            onClick={() => setCarouselIndex(index)}
                            style={{ aspectRatio: resolveAspectCss(quote) }}
                            className={cn(
                              "relative h-[54px] shrink-0 overflow-hidden rounded-[3px] transition-all duration-200 sm:h-[62px]",
                              active
                                ? "scale-[1.04] opacity-100 ring-2 ring-klein ring-offset-2 ring-offset-stone-warm/80 shadow-[0_8px_18px_-8px_rgba(29,53,135,0.55)]"
                                : "opacity-60 ring-1 ring-ink/15 hover:scale-[1.02] hover:opacity-95",
                            )}
                          >
                            <QuoteArtwork quote={quote} compact />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <aside className="flex flex-col justify-between rounded-[4px] border border-ink/[0.08] bg-white/35 px-5 py-5 sm:px-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-ink/45">
                      Current page
                    </span>
                    <span className="flex items-center gap-1.5 text-[12px] tracking-[0.05em] text-klein/75">
                      <span className="h-[4px] w-[4px] bg-klein/70" />
                      {currentQuote.tag}
                    </span>
                  </div>
                  <p className="mt-4 font-serif text-[19px] font-normal leading-[1.85] tracking-[0.02em] text-ink/90">
                    「{currentQuote.text || (currentQuote.handwritingStrokes?.length ? "（手写一句）" : "（空白的一句）")}」
                  </p>
                  <div className="mt-4 flex items-center gap-2 font-serif text-[13.5px] tracking-[0.04em] text-ink/58">
                    <span className="h-px w-4 bg-ink/25" />
                    {currentQuote.source || "一句私藏"}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-2 text-[12px] tracking-[0.05em] text-ink/50">
                    <span className="rounded-[4px] border border-ink/12 px-2 py-0.5">
                      NO.{String(currentIndex + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded-[4px] border border-ink/12 px-2 py-0.5">
                      {currentQuote.date}
                    </span>
                    <span className="rounded-[4px] border border-ink/12 px-2 py-0.5">
                      {BRUSHES.find((b) => b.id === currentQuote.brush)?.label ??
                        currentQuote.brush}
                    </span>
                  </div>
                </div>

                <div className="mt-7">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openStudio(currentQuote)}
                      className="flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-klein text-[13px] tracking-[0.04em] text-paper transition-colors hover:bg-klein-deep"
                    >
                      打开编辑
                      <ArrowUpRightIcon size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/quotes/${currentQuote.id}`)}
                      className="flex h-[38px] items-center justify-center rounded-[4px] border border-ink/15 px-3 text-[13px] text-ink/75 transition-colors hover:border-klein/40 hover:text-klein"
                    >
                      详情
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStar(currentQuote)}
                      aria-label={currentQuote.favorite ? "取消星标" : "加入星标"}
                      className={cn(
                        "flex h-[38px] w-[38px] items-center justify-center rounded-[4px] border transition-colors",
                        currentQuote.favorite
                          ? "border-klein/40 bg-klein/[0.06] text-klein"
                          : "border-ink/15 text-ink/50 hover:border-klein/30 hover:text-klein",
                      )}
                    >
                      <StarIcon size={14} filled={currentQuote.favorite} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(currentQuote)}
                      aria-label="复制这句话"
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-[4px] border border-ink/15 text-ink/50 transition-colors hover:border-klein/30 hover:text-klein"
                    >
                      <SparkIcon size={14} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-[5px]">
                      {visible.map((quote, index) => (
                        <button
                          key={quote.id}
                          type="button"
                          aria-label={`翻到第 ${index + 1} 句`}
                          onClick={() => setCarouselIndex(index)}
                          className={cn(
                            "h-[4px] rounded-[4px] transition-all duration-300",
                            index === currentIndex
                              ? "w-6 bg-klein"
                              : "w-3 bg-ink/15 hover:bg-ink/30",
                          )}
                        />
                      ))}
                    </div>
                    <span className="hidden items-center gap-1 text-[11.5px] tracking-[0.04em] text-ink/42 sm:flex">
                      <span className="rounded-[3px] border border-ink/15 px-1.5 py-[1px]">←</span>
                      <span className="rounded-[3px] border border-ink/15 px-1.5 py-[1px]">→</span>
                      翻阅
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </section>
    </>
  );

  const renderSidebarLayout = (content: React.ReactNode) => (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <Sidebar
        active={activeNav}
        counts={counts}
        onNavigate={handleNavigate}
        onGoHome={goHome}
        onCreate={() => openStudio()}
      />

      <div className="min-h-[100dvh] lg:pl-[262px]">
        {/* Mobile brand bar with clickable LOGO -> Home */}
        <div className="sticky top-0 z-40 flex items-center justify-between border-b border-ink/[0.08] bg-paper/92 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={goHome}
            title="回到小句手账主页"
            aria-label="回到小句手账主页"
            className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
          >
            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[4px] bg-klein font-serif text-[17px] text-paper">
              句
            </div>
            <div className="leading-none">
              <p className="font-serif text-[17px] tracking-[0.08em]">小句</p>
              <p className="mt-[4px] text-[10px] tracking-[0.14em] text-ink/48 tabular-nums">
                {cal.shortDate} · {cal.weekdayZh}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="修改密码"
              title="修改密码"
              onClick={() => setPasscodeOpen(true)}
              className="flex h-[34px] w-[34px] items-center justify-center rounded-[4px] border border-ink/12 text-ink/55 transition-colors hover:text-klein"
            >
              <KeyIcon size={14} />
            </button>
            <button
              type="button"
              aria-label="锁定并退出"
              title="锁定并退出"
              onClick={onLock}
              className="flex h-[34px] w-[34px] items-center justify-center rounded-[4px] border border-ink/12 text-ink/55 transition-colors hover:text-klein"
            >
              <LockIcon size={14} />
            </button>
            <button
              type="button"
              aria-label="我的星标"
              onClick={() => handleNavigate("starred")}
              className="flex h-[34px] w-[34px] items-center justify-center rounded-[4px] border border-ink/12 text-ink/55 transition-colors hover:text-klein"
            >
              <StarIcon size={15} />
            </button>
            <button
              type="button"
              onClick={() => openStudio()}
              className="flex h-[34px] items-center gap-1.5 rounded-[4px] bg-klein px-3.5 text-[13px] tracking-[0.04em] text-paper"
            >
              <PlusIcon size={13} />
              记一句
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1240px] px-4 pb-20 sm:px-7 lg:px-9 xl:px-11">
          {/* Utility bar */}
          <div className="flex items-center justify-between gap-3 border-b border-ink/[0.07] py-4">
            <div className="hidden items-center gap-2 text-[12.5px] tracking-[0.06em] text-ink/45 md:flex">
              <button
                type="button"
                onClick={goHome}
                className="transition-colors hover:text-klein"
              >
                手账主页
              </button>
              <span className="text-ink/25">/</span>
              <span className="font-medium text-ink/80">{activeLabel}</span>
              <span className="ml-2 hidden h-[3px] w-[3px] bg-klein/70 lg:block" />
              <span className="hidden text-[12px] tracking-[0.06em] text-ink/38 lg:block">
                Vol. 04
              </span>
            </div>

            <div className="relative w-full md:hidden">
              <SearchIcon
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/35"
              />
              <input
                ref={mobileSearchRef}
                id="mobile-search"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCarouselIndex(0);
                }}
                placeholder={
                  activeNav === "clips" ? "搜索图摘备注、来源…" : "搜索一句、一部电影…"
                }
                className="h-[38px] w-full rounded-[4px] border border-ink/12 bg-white/60 pl-9 pr-8 text-[13.5px] tracking-[0.02em] text-ink/85 outline-none transition-colors placeholder:text-ink/35 focus:border-klein/45 focus:bg-white/90"
                aria-label="搜索小句"
              />
              {query && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => setQuery("")}
                  className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[4px] text-ink/45 hover:text-ink"
                >
                  <CloseIcon size={13} />
                </button>
              )}
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <div className="relative">
                <SearchIcon
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/35"
                />
                <input
                  ref={desktopSearchRef}
                  id="global-search"
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setCarouselIndex(0);
                  }}
                  placeholder={
                    activeNav === "clips" ? "搜索图摘备注、来源…" : "搜索一句、一部电影…"
                  }
                  aria-label="搜索小句"
                  className="h-[38px] w-[240px] rounded-[4px] border border-ink/12 bg-white/60 pl-9 pr-12 text-[13.5px] tracking-[0.02em] text-ink/85 outline-none transition-[width,border-color,background-color] placeholder:text-ink/35 focus:w-[276px] focus:border-klein/45 focus:bg-white/90"
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-[3px] border border-ink/12 bg-paper px-1.5 py-[2px] font-display text-[10px] tracking-[0.04em] text-ink/40">
                  ⌘ K
                </span>
              </div>
              <button
                type="button"
                aria-label="只看星标"
                onClick={() => handleNavigate("starred")}
                className={cn(
                  "flex h-[38px] w-[38px] items-center justify-center rounded-[4px] border transition-colors",
                  activeNav === "starred"
                    ? "border-klein bg-klein text-paper"
                    : "border-ink/12 bg-white/50 text-ink/55 hover:border-ink/25 hover:text-klein",
                )}
              >
                <StarIcon size={15} filled={activeNav === "starred"} />
              </button>
              <button
                type="button"
                aria-label="随机翻阅"
                onClick={() => handleNavigate("random")}
                className="flex h-[38px] w-[38px] items-center justify-center rounded-[4px] border border-ink/12 bg-white/50 text-ink/55 transition-colors hover:border-ink/25 hover:text-klein"
              >
                <ShuffleIcon size={15} />
              </button>
              <button
                type="button"
                title="修改访问密码"
                aria-label="修改访问密码"
                onClick={() => setPasscodeOpen(true)}
                className="flex h-[38px] w-[38px] items-center justify-center rounded-[4px] border border-ink/12 bg-white/50 text-ink/50 transition-colors hover:border-ink/25 hover:text-klein"
              >
                <KeyIcon size={14} />
              </button>
              <button
                type="button"
                title="锁定并退出"
                aria-label="锁定并退出"
                onClick={onLock}
                className="flex h-[38px] items-center gap-1.5 rounded-[4px] border border-ink/12 bg-white/50 px-3 text-[12.5px] tracking-[0.03em] text-ink/60 transition-colors hover:border-ink/25 hover:text-ink"
              >
                <LockIcon size={13} />
                <span className="hidden xl:inline">锁定</span>
              </button>
              <button
                type="button"
                onClick={goHome}
                title="点击回到小句手账主页"
                aria-label="点击回到小句手账主页"
                className="ml-1 flex h-[38px] w-[38px] items-center justify-center rounded-[4px] bg-klein font-serif text-[16px] text-paper shadow-[0_5px_12px_-8px_rgba(29,53,135,0.8)] transition-opacity hover:opacity-85"
              >
                句
              </button>
            </div>
          </div>

          {/* Mobile navigation */}
          <div className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto border-b border-ink/[0.07] py-2.5 lg:hidden">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id !== "random" && activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-[13px] tracking-[0.03em] transition-colors",
                    isActive
                      ? "bg-klein text-paper"
                      : "text-ink/65 hover:bg-white/70 hover:text-ink",
                  )}
                >
                  {item.id === "home" ? (
                    <HomeIcon size={13} />
                  ) : item.id === "starred" ? (
                    <StarIcon size={13} filled={isActive} />
                  ) : item.id === "film" ? (
                    <BookmarkIcon size={13} />
                  ) : item.id === "manage" ? (
                    <ListCheckIcon size={13} />
                  ) : item.id === "clips" ? (
                    <ImageIcon size={13} />
                  ) : item.id === "random" ? (
                    <ShuffleIcon size={13} />
                  ) : (
                    <GridIcon size={13} />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Route Content */}
          {content}

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-ink/[0.08] pb-4 pt-5">
            <button
              type="button"
              onClick={goHome}
              className="flex items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-ink/48 transition-colors hover:text-klein"
            >
              <span className="flex h-[20px] w-[20px] items-center justify-center rounded-[2px] bg-klein/90 font-serif text-[11px] text-paper">
                句
              </span>
              小句 XiaoJu · 回到主页
            </button>
            <div className="flex items-center gap-3 text-[12px] uppercase tracking-[0.12em] text-ink/42">
              <span className="hidden sm:inline">把生活读慢一点</span>
              <span className="hidden h-[10px] w-px bg-ink/15 sm:inline" />
              <span className="font-display tracking-[0.12em] tabular-nums">
                © 2020—{cal.year}
              </span>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="flex h-[28px] w-[28px] items-center justify-center rounded-[4px] border border-ink/12 text-ink/50 transition-colors hover:border-klein/35 hover:text-klein"
                aria-label="回到顶部"
              >
                <ArrowUpIcon size={12} />
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile compose */}
      <button
        type="button"
        onClick={() => openStudio()}
        className="fixed bottom-5 right-4 z-40 flex h-[44px] items-center gap-2 rounded-[4px] bg-klein px-4 text-[13.5px] tracking-[0.04em] text-paper shadow-[0_10px_28px_-10px_rgba(29,53,135,0.7)] transition-colors hover:bg-klein-deep lg:hidden"
      >
        <PlusIcon size={14} />
        记一句
      </button>
    </div>
  );

  return (
    <>
      {isQuoteListRoute && view === "spatial" ? (
        <SpatialCanvas
          quotes={visible}
          onSwitchView={(nextView) => setView(nextView)}
          onGoHome={goHome}
          onEdit={openStudio}
          onStar={handleStar}
          onLock={onLock}
          suspended={Boolean(studio || viewingId || passcodeOpen)}
        />
      ) : (
        <Routes>
          <Route
            path="/"
            element={
              <HomeScrapbook
                quoteCount={counts.all}
                clipCount={counts.clips}
                starredCount={counts.starred}
                onCreateQuote={() => openStudio()}
                onOpenSpatialQuotes={() => {
                  setView("spatial");
                  navigate("/quotes");
                }}
                onOpenPasscode={() => setPasscodeOpen(true)}
                onLock={onLock}
                onToast={notify}
              />
            }
          />
          <Route path="/quotes" element={renderSidebarLayout(renderQuoteCollectionPage())} />
          <Route path="/starred" element={renderSidebarLayout(renderQuoteCollectionPage())} />
          <Route path="/film" element={renderSidebarLayout(renderQuoteCollectionPage())} />
          <Route
            path="/quotes/:id"
            element={renderSidebarLayout(
              <QuoteDetailRouteWrapper
                quotes={quotes}
                onEdit={openStudio}
                onStar={handleStar}
                onCopy={(q) => void handleCopy(q)}
                onDelete={handleDeleteOneQuote}
                onToast={notify}
              />,
            )}
          />
          <Route
            path="/manage"
            element={renderSidebarLayout(
              <QuoteManageView
                quotes={quotes}
                searchQuery={query}
                onOpenDetail={(id) => navigate(`/quotes/${id}`)}
                onEdit={openStudio}
                onCreate={() => openStudio()}
                onToggleStar={handleStar}
                onDeleteOne={handleDeleteOneQuote}
                onBatchStar={handleBatchStar}
                onBatchTag={handleBatchTag}
                onBatchBackground={handleBatchBackground}
                onBatchDelete={handleBatchDelete}
                onToast={notify}
              />,
            )}
          />
          <Route
            path="/clips"
            element={renderSidebarLayout(
              <ClipsRouteWrapper
                clips={clips}
                searchQuery={query}
                onAddClips={handleAddClips}
                onUpdateClip={handleUpdateClip}
                onDeleteClip={handleDeleteClip}
                onToggleStar={handleToggleClipStar}
                onGoHome={goHome}
                onLock={onLock}
                onToast={notify}
              />,
            )}
          />
          <Route
            path="/clips/:id"
            element={renderSidebarLayout(
              <ClipsRouteWrapper
                clips={clips}
                searchQuery={query}
                onAddClips={handleAddClips}
                onUpdateClip={handleUpdateClip}
                onDeleteClip={handleDeleteClip}
                onToggleStar={handleToggleClipStar}
                onGoHome={goHome}
                onLock={onLock}
                onToast={notify}
              />,
            )}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}

      {toast && (
        <div
          key={toast.id}
          className="xj-toast pointer-events-none fixed bottom-7 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2.5 rounded-[4px] bg-ink/95 px-4 py-2.5 text-[13px] tracking-[0.04em] text-paper/95 shadow-[0_12px_30px_-14px_rgba(28,25,23,0.7)]"
          role="status"
        >
          <span className="h-[5px] w-[5px] shrink-0 bg-paper/75" />
          {toast.message}
        </div>
      )}

      {viewingId && !studio && (
        <QuoteLightbox
          quotes={visible}
          currentId={viewingId}
          onSelectId={setViewingId}
          onClose={() => setViewingId(null)}
          onEdit={(quote) => {
            setViewingId(null);
            openStudio(quote);
          }}
          onStar={handleStar}
          onCopy={handleCopy}
          onToast={notify}
        />
      )}

      {studio && (
        <Studio
          key={studio.key}
          initial={studio.quote}
          editing={studio.editing}
          onClose={() => setStudio(null)}
          onSave={handleSave}
          onToast={notify}
        />
      )}

      {passcodeOpen && (
        <PasscodeModal
          onClose={() => setPasscodeOpen(false)}
          onSuccess={(message) => notify(message)}
        />
      )}
    </>
  );
}
