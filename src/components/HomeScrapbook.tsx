import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { importMediaFile } from "../data/imageClips";
import {
  SCRAPBOOK_CONFIG,
  clearScrapbookCollageStorage,
  isValidHomeMediaSource,
  loadScrapbookCollageState,
  saveScrapbookCollageState,
  type ScrapbookCollageState,
  type ScrapbookCutoutItem,
  type ScrapbookPhotoItem,
} from "../data/scrapbookHome";
import { deleteMediaBlob, extractIdbKey, isIdbMediaRef, useResolvedMediaUrl } from "../utils/mediaStore";
import KleinEditorialHero from "./KleinEditorialHero";
import HoloCard from "./HoloCard";
import { ScrollParallax, ScrollProgressBar, ScrollReveal } from "./ScrollMotion";
import {
  ArrowUpRightIcon,
  CloseIcon,
  ImageIcon,
  ListCheckIcon,
  PenIcon,
  PlusIcon,
  RefreshIcon,
  SpatialCanvasIcon,
  StarIcon,
  UploadIcon,
} from "./icons";

interface HomeScrapbookProps {
  quoteCount: number;
  clipCount: number;
  starredCount: number;
  onCreateQuote: () => void;
  onOpenSpatialQuotes: () => void;
  onOpenPasscode: () => void;
  onLock: () => void;
  onToast?: (message: string) => void;
}

type InspectablePiece =
  | {
      kind: "photo";
      id: string;
      editing: boolean;
    }
  | {
      kind: "cutout";
      id: string;
      editing: boolean;
    }
  | {
      kind: "note";
    };

interface EditDraft {
  kind: "photo" | "cutout";
  id: string;
  src: string;
  alt: string;
  title: string;
  location: string;
  dateLabel: string;
  handwrittenCaption: string;
  caption: string;
  story: string;
  rotateDeg: number;
}

function ScrapbookMediaImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const { resolvedUrl, loading } = useResolvedMediaUrl(src);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (loading) {
    return <div className={`${className} animate-pulse bg-stone-warm`} aria-label={alt} />;
  }

  if (!resolvedUrl || failedUrl === resolvedUrl) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-2 border border-ink/10 bg-stone-warm px-4 text-center text-ink/45`}
      >
        <ImageIcon size={20} />
        <span className="text-[12.5px] leading-snug">图片暂无预览，可点击编辑重新上传或更换链接</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(resolvedUrl)}
      className={className}
    />
  );
}

function createDraftFromItem(
  kind: "photo" | "cutout",
  item: ScrapbookPhotoItem | ScrapbookCutoutItem,
): EditDraft {
  if (kind === "photo") {
    const photo = item as ScrapbookPhotoItem;
    return {
      kind: "photo",
      id: photo.id,
      src: photo.src,
      alt: photo.alt,
      title: photo.title,
      location: photo.location,
      dateLabel: photo.dateLabel,
      handwrittenCaption: photo.handwrittenCaption,
      caption: "",
      story: photo.story,
      rotateDeg: photo.rotateDeg,
    };
  }
  const cutout = item as ScrapbookCutoutItem;
  return {
    kind: "cutout",
    id: cutout.id,
    src: cutout.src,
    alt: cutout.alt,
    title: cutout.title,
    location: "",
    dateLabel: "",
    handwrittenCaption: "",
    caption: cutout.caption,
    story: cutout.story,
    rotateDeg: cutout.rotateDeg,
  };
}

export default function HomeScrapbook({
  quoteCount,
  clipCount,
  starredCount,
  onCreateQuote,
  onOpenSpatialQuotes,
  onOpenPasscode,
  onLock,
  onToast,
}: HomeScrapbookProps) {
  const navigate = useNavigate();
  const [collage, setCollage] = useState<ScrapbookCollageState>(loadScrapbookCollageState);
  const [inspecting, setInspecting] = useState<InspectablePiece | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [editError, setEditError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const collageSectionRef = useRef<HTMLElement>(null);

  const [cafePhoto, alleyPhoto] = collage.photos;
  const [airplaneCutout, hillsCutout] = collage.cutouts;
  const letter = SCRAPBOOK_CONFIG.diaryLetter;

  const hasCustomOverrides =
    collage.photos.some((p, i) => {
      const def = SCRAPBOOK_CONFIG.photos[i];
      return (
        p.src !== def.src ||
        p.title !== def.title ||
        p.location !== def.location ||
        p.dateLabel !== def.dateLabel ||
        p.handwrittenCaption !== def.handwrittenCaption ||
        p.story !== def.story ||
        p.rotateDeg !== def.rotateDeg
      );
    }) ||
    collage.cutouts.some((c, i) => {
      const def = SCRAPBOOK_CONFIG.cutouts[i];
      return (
        c.src !== def.src ||
        c.title !== def.title ||
        c.caption !== def.caption ||
        c.story !== def.story ||
        c.rotateDeg !== def.rotateDeg
      );
    });

  const activeItem =
    inspecting && inspecting.kind === "photo"
      ? collage.photos.find((p) => p.id === inspecting.id) ?? null
      : inspecting && inspecting.kind === "cutout"
        ? collage.cutouts.find((c) => c.id === inspecting.id) ?? null
        : null;

  const openInspect = (kind: "photo" | "cutout", id: string, startEditing = false) => {
    const target =
      kind === "photo"
        ? collage.photos.find((p) => p.id === id)
        : collage.cutouts.find((c) => c.id === id);
    if (!target) return;
    setEditError("");
    if (startEditing) {
      const nextDraft = createDraftFromItem(kind, target);
      setDraft(nextDraft);
      setUrlInput(
        nextDraft.src.startsWith("http://") || nextDraft.src.startsWith("https://")
          ? nextDraft.src
          : "",
      );
      setInspecting({ kind, id, editing: true });
    } else {
      setDraft(null);
      setInspecting({ kind, id, editing: false });
    }
  };

  const enterEditMode = () => {
    if (!inspecting || inspecting.kind === "note" || !activeItem) return;
    const nextDraft = createDraftFromItem(inspecting.kind, activeItem);
    setDraft(nextDraft);
    setUrlInput(
      nextDraft.src.startsWith("http://") || nextDraft.src.startsWith("https://")
        ? nextDraft.src
        : "",
    );
    setEditError("");
    setInspecting({ ...inspecting, editing: true });
  };

  const closeModal = () => {
    setInspecting(null);
    setDraft(null);
    setUrlInput("");
    setEditError("");
  };

  const handleLocalFileUpload = async (file: File | null) => {
    if (!file || !draft) return;
    setUploading(true);
    setEditError("");
    try {
      const payload = await importMediaFile(file, `home-${draft.id}-${Date.now()}`, 1600, 0.88);
      if (payload.mediaType === "video") {
        setEditError("主页拼贴画框暂支持静态图片或 GIF 动图");
        return;
      }
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              src: payload.src,
              alt: file.name.replace(/\.[^.]+$/, "") || prev.alt,
            }
          : prev,
      );
      setUrlInput("");
    } catch {
      setEditError("无法读取该图片，请换一张 JPG、PNG、WebP 或 GIF");
    } finally {
      setUploading(false);
    }
  };

  const handleApplyUrl = () => {
    if (!draft) return;
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setEditError("请输入图片链接");
      return;
    }
    if (!isValidHomeMediaSource(trimmed)) {
      setEditError("请输入有效的 http:// 或 https:// 图片地址");
      return;
    }
    setEditError("");
    setDraft((prev) => (prev ? { ...prev, src: trimmed } : prev));
  };

  const handleSaveDraft = async () => {
    if (!draft) return;
    if (!isValidHomeMediaSource(draft.src)) {
      setEditError("当前图片地址无效，请重新上传或填写图片链接");
      return;
    }

    const previousSrc =
      draft.kind === "photo"
        ? collage.photos.find((p) => p.id === draft.id)?.src
        : collage.cutouts.find((c) => c.id === draft.id)?.src;

    const nextState: ScrapbookCollageState = {
      photos:
        draft.kind === "photo"
          ? collage.photos.map((item) =>
              item.id === draft.id
                ? {
                    ...item,
                    src: draft.src,
                    alt: draft.alt.trim() || item.alt,
                    title: draft.title.trim() || item.title,
                    location: draft.location.trim() || item.location,
                    dateLabel: draft.dateLabel.trim() || item.dateLabel,
                    handwrittenCaption:
                      draft.handwrittenCaption.trim() || item.handwrittenCaption,
                    story: draft.story.trim() || item.story,
                    rotateDeg: draft.rotateDeg,
                  }
                : item,
            )
          : collage.photos,
      cutouts:
        draft.kind === "cutout"
          ? collage.cutouts.map((item) =>
              item.id === draft.id
                ? {
                    ...item,
                    src: draft.src,
                    alt: draft.alt.trim() || item.alt,
                    title: draft.title.trim() || item.title,
                    caption: draft.caption.trim() || item.caption,
                    story: draft.story.trim() || item.story,
                    rotateDeg: draft.rotateDeg,
                  }
                : item,
            )
          : collage.cutouts,
    };

    if (previousSrc && previousSrc !== draft.src && isIdbMediaRef(previousSrc)) {
      await deleteMediaBlob(extractIdbKey(previousSrc));
    }

    setCollage(nextState);
    const saved = saveScrapbookCollageState(nextState);
    setInspecting({ kind: draft.kind, id: draft.id, editing: false });
    setDraft(null);
    onToast?.(
      saved
        ? "已保存主页拼贴图片与标注"
        : "已更新预览，但本地存储空间不足，部分大图仅本次会话有效",
    );
  };

  const handleResetSingleItem = async () => {
    if (!draft) return;
    const prevSrc =
      draft.kind === "photo"
        ? collage.photos.find((p) => p.id === draft.id)?.src
        : collage.cutouts.find((c) => c.id === draft.id)?.src;

    if (prevSrc && isIdbMediaRef(prevSrc)) {
      await deleteMediaBlob(extractIdbKey(prevSrc));
    }

    const nextState: ScrapbookCollageState = {
      photos:
        draft.kind === "photo"
          ? collage.photos.map((item) => {
              if (item.id !== draft.id) return item;
              const def = SCRAPBOOK_CONFIG.photos.find((d) => d.id === draft.id);
              return def ? { ...def } : item;
            })
          : collage.photos,
      cutouts:
        draft.kind === "cutout"
          ? collage.cutouts.map((item) => {
              if (item.id !== draft.id) return item;
              const def = SCRAPBOOK_CONFIG.cutouts.find((d) => d.id === draft.id);
              return def ? { ...def } : item;
            })
          : collage.cutouts,
    };

    setCollage(nextState);
    saveScrapbookCollageState(nextState);
    const restored =
      draft.kind === "photo"
        ? nextState.photos.find((p) => p.id === draft.id)
        : nextState.cutouts.find((c) => c.id === draft.id);
    if (restored) {
      setDraft(createDraftFromItem(draft.kind, restored));
      setUrlInput("");
    }
    setEditError("");
    onToast?.("已恢复该拼贴的默认图片与文案");
  };

  const handleResetAllCollage = async () => {
    for (const item of [...collage.photos, ...collage.cutouts]) {
      if (isIdbMediaRef(item.src)) {
        await deleteMediaBlob(extractIdbKey(item.src));
      }
    }
    clearScrapbookCollageStorage();
    setCollage({
      photos: SCRAPBOOK_CONFIG.photos.map((p) => ({ ...p })),
      cutouts: SCRAPBOOK_CONFIG.cutouts.map((c) => ({ ...c })),
    });
    onToast?.("已恢复主页全部默认拼贴照片");
  };

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-paper text-ink">
      {/* Hairline scroll reading progress thread */}
      <ScrollProgressBar />

      {/* Subtle warm cotton paper grain */}
      <div className="pointer-events-none fixed inset-0 opacity-[0.26] grain-layer" />

      {/* Full-Screen Cover + Left Vertical Hairline Menu */}
      <KleinEditorialHero
        quoteCount={quoteCount}
        clipCount={clipCount}
        starredCount={starredCount}
        onCreateQuote={onCreateQuote}
        onOpenSpatialQuotes={onOpenSpatialQuotes}
        onOpenPasscode={onOpenPasscode}
        onLock={onLock}
        onScrollToCollage={() => {
          collageSectionRef.current?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Main Asymmetric Scrapbook Collage Canvas */}
      <main
        id="scrapbook-canvas"
        ref={collageSectionRef}
        className="relative z-10 mx-auto max-w-[1280px] px-5 pb-24 pt-14 sm:px-10 sm:pt-20 lg:px-16"
      >
        <ScrollReveal variant="fade" duration={640}>
          <div className="mb-10 flex items-center justify-between border-b border-ink/[0.08] pb-3.5 text-[12px] tracking-[0.14em] text-ink/45">
            <span>ARCHIVE · {quoteCount} QUOTES · {clipCount} CLIPS</span>
            <span className="hidden sm:inline">{SCRAPBOOK_CONFIG.corners.topRightTitle}</span>
          </div>
        </ScrollReveal>

        {/* Band 1: Quiet Editorial Prompt + Editable Cutout Paper Airplane */}
        <section className="grid grid-cols-1 items-center gap-10 border-b border-ink/[0.07] pb-14 lg:grid-cols-12 lg:gap-8">
          <div className="relative lg:col-span-7">
            <ScrollReveal variant="up" delay={0}>
              <p className="font-display text-[17px] italic tracking-[0.03em] text-klein/80 sm:text-[19px]">
                {SCRAPBOOK_CONFIG.hero.questionPrompt}
              </p>
            </ScrollReveal>
            <ScrollReveal variant="up" delay={90}>
              <h2
                style={{ textWrap: "balance" }}
                className="mt-3 max-w-[560px] font-serif text-[clamp(1.45rem,2.4vw,2rem)] font-medium leading-[1.48] tracking-[0.02em] text-ink"
              >
                {SCRAPBOOK_CONFIG.hero.questionZh}
              </h2>
            </ScrollReveal>
            <ScrollReveal variant="up" delay={170}>
              <p className="mt-4 max-w-[510px] font-serif text-[15.5px] leading-[1.9] tracking-[0.03em] text-ink/70">
                {SCRAPBOOK_CONFIG.hero.subtitleZh}
              </p>
            </ScrollReveal>

            <ScrollReveal variant="up" delay={240}>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] tracking-[0.04em] text-ink/55">
                <span>点击任意拼贴照片即可放大阅读或更换图片</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenSpatialQuotes}
                  className="inline-flex items-center gap-1.5 text-klein underline decoration-klein/35 underline-offset-4 transition-colors hover:text-klein-deep"
                >
                  <SpatialCanvasIcon size={14} />
                  进入空间漫游画布
                  <ArrowUpRightIcon size={13} />
                </button>
              </div>
            </ScrollReveal>
          </div>

          {/* Right: Editable Cutout Paper Airplane + Handwritten Flight Trail */}
          <div className="relative flex flex-col items-center lg:col-span-5 lg:items-end">
            <ScrollReveal variant="right" delay={120} className="w-full max-w-[300px] sm:max-w-[340px]">
              <ScrollParallax speed={26} tilt={1.8}>
                <div
                  style={{ transform: `rotate(${airplaneCutout.rotateDeg}deg)` }}
                  className="group relative w-full transition-transform duration-300 ease-out hover:-translate-y-1 hover:scale-[1.015]"
                >
                  <button
                    type="button"
                    onClick={() => openInspect("cutout", airplaneCutout.id, false)}
                    className="block w-full text-left"
                  >
                    <HoloCard
                      tiltMax={7}
                      subtleRest
                      innerClassName="overflow-hidden rounded-[2px] bg-[#f4f1ea] p-2.5 shadow-[0_18px_40px_-24px_rgba(28,25,23,0.35)] ring-1 ring-ink/[0.08]"
                    >
                      <ScrapbookMediaImage
                        src={airplaneCutout.src}
                        alt={airplaneCutout.alt}
                        className="aspect-[4/3] w-full rounded-[2px] object-cover"
                      />
                    </HoloCard>
                    <p
                      style={{ fontFamily: "var(--font-script)" }}
                      className="mt-2.5 text-center text-[19px] text-ink/60 group-hover:text-klein"
                    >
                      {airplaneCutout.caption}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openInspect("cutout", airplaneCutout.id, true)}
                    aria-label={`编辑或更换${airplaneCutout.title}`}
                    className="absolute right-4 top-4 inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper/92 px-2.5 text-[12px] text-ink/75 opacity-90 shadow-sm transition-opacity hover:border-klein/50 hover:text-klein sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <PenIcon size={12} />
                    换图
                  </button>
                </div>
              </ScrollParallax>
            </ScrollReveal>

            {/* Hand-drawn dashed flight curve */}
            <ScrollReveal variant="fade" delay={200} className="hidden lg:block">
              <svg
                viewBox="0 0 180 68"
                className="xj-draw-clip mt-1 h-[52px] w-[150px] text-ink/30"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 10c42 28 74 36 108 16 14-8 10-22-4-20-12 2-10 18 8 24 18 6 34-2 46-12"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
              </svg>
            </ScrollReveal>
          </div>
        </section>

        {/* Band 2: Framed Sunlit Window Cafe Photo + Diary Letter Paragraphs */}
        <section className="mt-16 grid grid-cols-1 items-center gap-12 lg:mt-24 lg:grid-cols-12 lg:gap-12">
          {/* Left: Editable Framed photo with tape + handwritten arrow annotation */}
          <div className="relative lg:col-span-5">
            <ScrollReveal variant="left" delay={60} className="w-full max-w-[380px]">
              <ScrollParallax speed={-22} tilt={-1.6}>
                <div
                  style={{ transform: `rotate(${cafePhoto.rotateDeg}deg)` }}
                  className="group relative w-full transition-transform duration-300 ease-out hover:-translate-y-1 hover:scale-[1.015]"
                >
                  <button
                    type="button"
                    onClick={() => openInspect("photo", cafePhoto.id, false)}
                    className="relative block w-full text-left"
                  >
                    {/* Washi masking tape strip */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-3.5 left-1/2 z-40 h-6 w-24 -translate-x-1/2 -rotate-[2deg] bg-[#E8E2D2]/85 shadow-sm ring-1 ring-ink/[0.06]"
                    />
                    <HoloCard
                      tiltMax={7}
                      subtleRest
                      innerClassName="overflow-hidden bg-white p-3.5 pb-6 shadow-[0_24px_50px_-24px_rgba(28,25,23,0.35)] ring-1 ring-ink/[0.08]"
                    >
                      <ScrapbookMediaImage
                        src={cafePhoto.src}
                        alt={cafePhoto.alt}
                        className="aspect-[3/4] w-full object-cover"
                      />
                      <div className="mt-3.5 flex items-baseline justify-between gap-2 px-1">
                        <span className="font-serif text-[13.5px] text-ink/75">{cafePhoto.location}</span>
                        <span className="font-display text-[12px] tracking-[0.14em] text-ink/45">
                          {cafePhoto.dateLabel}
                        </span>
                      </div>
                    </HoloCard>
                  </button>
                  <button
                    type="button"
                    onClick={() => openInspect("photo", cafePhoto.id, true)}
                    aria-label={`编辑或更换${cafePhoto.title}`}
                    className="absolute right-5 top-5 inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper/92 px-2.5 text-[12px] text-ink/75 opacity-90 shadow-sm transition-opacity hover:border-klein/50 hover:text-klein sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <PenIcon size={12} />
                    换图 / 编辑
                  </button>
                </div>
              </ScrollParallax>
            </ScrollReveal>

            {/* Handwritten caption with pointing arrow */}
            <ScrollReveal variant="up" delay={180}>
              <div className="mt-4 flex items-center gap-3 pl-3">
                <svg
                  viewBox="0 0 46 34"
                  className="h-7 w-10 shrink-0 text-klein/55"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    pathLength={100}
                    className="xj-draw-path"
                    d="M42 26C26 28 14 20 12 6M12 6l-5 7M12 6l7 5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <p
                  style={{ fontFamily: "var(--font-script)" }}
                  className="text-[20px] leading-snug text-ink/70"
                >
                  {cafePhoto.handwrittenCaption}
                </p>
              </div>
            </ScrollReveal>
          </div>

          {/* Right: Diary Letter Paragraphs with hand-drawn underline & circle */}
          <div className="relative lg:col-span-6 lg:col-start-7">
            <ScrollReveal variant="up" delay={70}>
              <p
                style={{ fontFamily: "var(--font-script)" }}
                className="text-[28px] text-klein/85"
              >
                {letter.kicker}
              </p>
            </ScrollReveal>

            <div className="mt-5 space-y-6 font-serif text-[17px] leading-[2.05] tracking-[0.03em] text-ink/82 sm:text-[18px]">
              <ScrollReveal variant="up" delay={150}>
                <p>
                  有时候我们收藏一句话，并不是为了记住某段大道理，只是想
                  <span className="relative mx-1 inline-block px-1">
                    {letter.highlightedPhrase}
                    {/* Hand-drawn oval doodle drawn live on scroll */}
                    <svg
                      viewBox="0 0 220 44"
                      preserveAspectRatio="none"
                      className="pointer-events-none -inset-x-2 -inset-y-1.5 absolute h-[calc(100%+10px)] w-[calc(100%+16px)] text-klein/45"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        pathLength={100}
                        className="xj-draw-path"
                        d="M14 26C6 12 48 5 118 6c62 1 96 10 92 22-4 11-54 13-112 11C44 37 16 33 22 20"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  ，那盏灯，和站在街角的自己。
                </p>
              </ScrollReveal>

              <ScrollReveal variant="up" delay={230}>
                <p className="relative">{letter.paragraphs[1]}</p>
              </ScrollReveal>
            </div>

            <ScrollReveal variant="up" delay={290}>
              <div className="mt-6 flex items-center justify-between border-t border-ink/[0.08] pt-4">
                <span
                  style={{ fontFamily: "var(--font-script)" }}
                  className="text-[21px] text-ink/60"
                >
                  {letter.signature}
                </span>

                {/* Hand-drawn tiny bicycle SVG doodle */}
                <svg
                  viewBox="0 0 88 46"
                  className="h-9 w-16 text-ink/40"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="20"
                    cy="31"
                    r="10.5"
                    pathLength={100}
                    className="xj-draw-path"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="64"
                    cy="31"
                    r="10.5"
                    pathLength={100}
                    className="xj-draw-path"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    pathLength={100}
                    className="xj-draw-path"
                    d="M20 31 35 16h20l9 15M35 16l6 15h-21M53 11h8M31 12h7"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 42c18-3 36 2 56-1 10-1 18-1 24 1"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                </svg>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Band 3: Watercolor Hills + Bicycle Alley Photo + Restrained NOTE Block */}
        <section className="mt-16 grid grid-cols-1 items-start gap-12 lg:mt-24 lg:grid-cols-12 lg:gap-10">
          {/* Editable Watercolor landscape cutout + Wavy sea doodle */}
          <div className="lg:col-span-5 lg:pt-6">
            <ScrollReveal variant="left" delay={60} className="w-full max-w-[390px]">
              <ScrollParallax speed={18} tilt={1.4}>
                <div
                  style={{ transform: `rotate(${hillsCutout.rotateDeg}deg)` }}
                  className="group relative w-full transition-transform duration-300 ease-out hover:-translate-y-1 hover:scale-[1.015]"
                >
                  <button
                    type="button"
                    onClick={() => openInspect("cutout", hillsCutout.id, false)}
                    className="block w-full text-left"
                  >
                    <HoloCard
                      tiltMax={7}
                      subtleRest
                      innerClassName="overflow-hidden rounded-[2px] bg-[#f4f1ea] p-2 shadow-[0_18px_42px_-22px_rgba(28,25,23,0.32)] ring-1 ring-ink/[0.08]"
                    >
                      <ScrapbookMediaImage
                        src={hillsCutout.src}
                        alt={hillsCutout.alt}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    </HoloCard>
                    <p className="mt-3 font-serif text-[13.5px] tracking-[0.04em] text-ink/55 group-hover:text-klein">
                      {hillsCutout.caption}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openInspect("cutout", hillsCutout.id, true)}
                    aria-label={`编辑或更换${hillsCutout.title}`}
                    className="absolute right-4 top-4 inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper/92 px-2.5 text-[12px] text-ink/75 opacity-90 shadow-sm transition-opacity hover:border-klein/50 hover:text-klein sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <PenIcon size={12} />
                    换图
                  </button>
                </div>
              </ScrollParallax>
            </ScrollReveal>

            {/* Wavy line doodle */}
            <ScrollReveal variant="fade" delay={140}>
              <svg
                viewBox="0 0 180 28"
                className="mt-5 h-5 w-40 text-ink/25"
                fill="none"
                aria-hidden="true"
              >
                <path
                  pathLength={100}
                  className="xj-draw-path"
                  d="M4 14c12-9 24 9 36 0s24 9 36 0 24 9 36 0 24 9 36 0 18 6 28 0"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </ScrollReveal>

            {/* Restrained NOTE block */}
            <ScrollReveal variant="up" delay={190}>
              <div className="mt-6 max-w-[400px] rounded-[4px] border border-ink/[0.1] bg-white/60 p-6 shadow-[0_14px_34px_-24px_rgba(28,25,23,0.22)]">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[13px] font-semibold uppercase tracking-[0.22em] text-klein">
                    {SCRAPBOOK_CONFIG.noteBlock.label}
                  </span>
                  <span className="text-[12px] tracking-[0.12em] text-ink/45">
                    ★ {starredCount} 星标
                  </span>
                </div>
                <h3 className="mt-2.5 font-serif text-[18px] font-medium text-ink">
                  {SCRAPBOOK_CONFIG.noteBlock.heading}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.85] text-ink/65">
                  {SCRAPBOOK_CONFIG.noteBlock.body}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate("/manage")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-3.5 text-[13px] text-ink/80 transition-colors hover:border-klein/45 hover:text-klein"
                  >
                    <ListCheckIcon size={14} />
                    批量管理句子
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/starred")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-3.5 text-[13px] text-ink/80 transition-colors hover:border-klein/45 hover:text-klein"
                  >
                    <StarIcon size={13} filled />
                    我的星标
                  </button>
                  {hasCustomOverrides && (
                    <button
                      type="button"
                      onClick={() => void handleResetAllCollage()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper px-3 text-[12.5px] text-ink/65 transition-colors hover:border-klein/45 hover:text-klein"
                    >
                      <RefreshIcon size={13} />
                      恢复默认拼贴
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspecting({ kind: "note" })}
                    className="text-[12.5px] text-ink/55 underline decoration-ink/25 underline-offset-4 hover:text-klein"
                  >
                    素材替换说明
                  </button>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Right: Second Editable Framed Photo (Bicycle Alley) + Margin Handwritten Note */}
          <div className="flex flex-col items-center lg:col-span-6 lg:col-start-7 lg:items-end">
            <div className="relative w-full max-w-[390px]">
              <ScrollReveal variant="right" delay={100}>
                <ScrollParallax speed={-26} tilt={1.8}>
                  <div
                    style={{ transform: `rotate(${alleyPhoto.rotateDeg}deg)` }}
                    className="group relative w-full transition-transform duration-300 ease-out hover:-translate-y-1 hover:scale-[1.015]"
                  >
                    <button
                      type="button"
                      onClick={() => openInspect("photo", alleyPhoto.id, false)}
                      className="relative block w-full text-left"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-3.5 right-10 z-40 h-6 w-20 rotate-[3deg] bg-[#DCE4D7]/85 shadow-sm ring-1 ring-ink/[0.06]"
                      />
                      <HoloCard
                        tiltMax={7}
                        subtleRest
                        innerClassName="overflow-hidden bg-white p-3.5 pb-6 shadow-[0_24px_50px_-24px_rgba(28,25,23,0.35)] ring-1 ring-ink/[0.08]"
                      >
                        <ScrapbookMediaImage
                          src={alleyPhoto.src}
                          alt={alleyPhoto.alt}
                          className="aspect-[3/4] w-full object-cover"
                        />
                        <div className="mt-3.5 flex items-baseline justify-between gap-2 px-1">
                          <span className="font-serif text-[13.5px] text-ink/75">
                            {alleyPhoto.location}
                          </span>
                          <span className="font-display text-[12px] tracking-[0.14em] text-ink/45">
                            {alleyPhoto.dateLabel}
                          </span>
                        </div>
                      </HoloCard>
                    </button>
                    <button
                      type="button"
                      onClick={() => openInspect("photo", alleyPhoto.id, true)}
                      aria-label={`编辑或更换${alleyPhoto.title}`}
                      className="absolute right-5 top-5 inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-ink/15 bg-paper/92 px-2.5 text-[12px] text-ink/75 opacity-90 shadow-sm transition-opacity hover:border-klein/50 hover:text-klein sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <PenIcon size={12} />
                      换图 / 编辑
                    </button>
                  </div>
                </ScrollParallax>
              </ScrollReveal>

              <ScrollReveal variant="up" delay={210}>
                <div className="mt-4 flex items-center justify-end gap-3 pr-2">
                  <p
                    style={{ fontFamily: "var(--font-script)" }}
                    className="text-right text-[20px] leading-snug text-ink/70"
                  >
                    {alleyPhoto.handwrittenCaption}
                  </p>
                  <svg
                    viewBox="0 0 46 34"
                    className="h-7 w-10 shrink-0 text-klein/55"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      pathLength={100}
                      className="xj-draw-path"
                      d="M4 26c16 2 28-6 30-20M34 6l5 7M34 6l-7 5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Centered Footer Emblem */}
        <ScrollReveal variant="scale" delay={80}>
          <footer className="mt-24 flex flex-col items-center text-center">
            <svg
              viewBox="0 0 48 48"
              className="h-8 w-8 text-klein/65"
              fill="none"
              aria-hidden="true"
            >
              <path
                pathLength={100}
                className="xj-draw-path"
                d="M24 4v12M24 32v12M4 24h12M32 24h12M10 10l8 8M30 30l8 8M38 10l-8 8M18 30l-8 8"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="24" cy="24" r="3.5" fill="currentColor" />
            </svg>
            <p
              style={{ fontFamily: "var(--font-script)" }}
              className="mt-3 text-[34px] leading-none text-ink/85"
            >
              {SCRAPBOOK_CONFIG.footer.scriptBrand}
            </p>
            <p className="mt-2.5 text-[12px] uppercase tracking-[0.22em] text-ink/45">
              {SCRAPBOOK_CONFIG.footer.subtitle}
            </p>
          </footer>
        </ScrollReveal>
      </main>

      {/* Click-to-inspect & inline visual editor modal */}
      {inspecting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="手账拼贴详情与编辑"
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#181614]/80 p-4 backdrop-blur-md xj-anim-fade"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="relative max-h-[90dvh] w-full max-w-[760px] overflow-y-auto rounded-[4px] bg-paper p-6 text-ink shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={closeModal}
              aria-label="关闭弹窗"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-[4px] border border-ink/12 text-ink/55 transition-colors hover:border-ink/30 hover:text-ink"
            >
              <CloseIcon size={15} />
            </button>

            {inspecting.kind === "note" ? (
              <div className="pr-8">
                <p className="text-xs uppercase tracking-[0.2em] text-klein">
                  Customization guide · 替换指南
                </p>
                <h3 className="mt-2 font-serif text-[22px] text-ink">
                  如何替换手账主页的拼贴图片与文字
                </h3>
                <div className="mt-4 space-y-3 text-[14px] leading-[1.85] text-ink/75">
                  <p>
                    1. <strong>网页内直接替换</strong>：点击主页任意拼贴照片右上角的「换图 / 编辑」按钮，或先点开照片再点击「更换图片 / 编辑」，即可上传本地图片或粘贴网络链接，修改只保存在当前浏览器的本地存储中。
                  </p>
                  <p>
                    2. <strong>为什么重新发布后会恢复默认？</strong>：因为本站是纯本地隐私架构（无后端服务器），在浏览器里修改的图片保存在当前浏览器缓存内，不会自动同步到代码仓库或新域名；如需在每次发布后都永久生效，请将图片放入 <code>src/assets/images/</code> 并在 <code>src/data/scrapbookHome.ts</code> 中引入。
                  </p>
                  <p>
                    3. <strong>快速切换板块</strong>：全屏封面的左侧导航栏可随时前往私人句集、手写图摘、句子管理与空间画布；任意子页面点击「句」Logo 均可回到主页。
                  </p>
                </div>
              </div>
            ) : inspecting.editing && draft ? (
              <div className="grid gap-6 pt-2 sm:grid-cols-[240px_minmax(0,1fr)]">
                {/* Left preview + upload/URL controls */}
                <div>
                  <div className="overflow-hidden rounded-[3px] bg-white p-2 shadow-sm ring-1 ring-ink/10">
                    <ScrapbookMediaImage
                      src={draft.src}
                      alt={draft.alt}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      void handleLocalFileUpload(file);
                      event.target.value = "";
                    }}
                  />

                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-klein px-3 text-[13px] text-paper transition-colors hover:bg-klein-deep disabled:opacity-55"
                  >
                    <UploadIcon size={14} />
                    {uploading ? "正在处理图片…" : "从本地上传图片"}
                  </button>

                  <div className="mt-3">
                    <label
                      htmlFor="collage-url-input"
                      className="block text-[12px] tracking-[0.06em] text-ink/60"
                    >
                      或粘贴图片链接（http / https）
                    </label>
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        id="collage-url-input"
                        type="url"
                        value={urlInput}
                        onChange={(event) => setUrlInput(event.target.value)}
                        placeholder="https://..."
                        className="h-9 min-w-0 flex-1 rounded-[4px] border border-ink/16 bg-white px-2.5 text-[13px] text-ink placeholder:text-ink/35"
                      />
                      <button
                        type="button"
                        onClick={handleApplyUrl}
                        className="h-9 shrink-0 rounded-[4px] border border-ink/18 px-3 text-[12.5px] text-ink/80 transition-colors hover:border-klein/45 hover:text-klein"
                      >
                        应用
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[12px] text-ink/60">
                      <span>相片倾斜角度</span>
                      <span className="tabular-nums">{draft.rotateDeg.toFixed(1)}°</span>
                    </div>
                    <input
                      type="range"
                      min={-8}
                      max={8}
                      step={0.5}
                      value={draft.rotateDeg}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev ? { ...prev, rotateDeg: Number(event.target.value) } : prev,
                        )
                      }
                      style={{ ["--pct" as string]: `${((draft.rotateDeg + 8) / 16) * 100}%` }}
                      className="xj-range mt-2"
                    />
                  </div>
                </div>

                {/* Right text metadata editor */}
                <div className="space-y-3.5 pr-2">
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.18em] text-klein">
                      编辑主页拼贴素材
                    </p>
                    <h3 className="mt-1 font-serif text-[20px] text-ink">更换图片与手写批注</h3>
                  </div>

                  <div>
                    <label
                      htmlFor="collage-title"
                      className="block text-[12.5px] text-ink/65"
                    >
                      标题
                    </label>
                    <input
                      id="collage-title"
                      type="text"
                      value={draft.title}
                      onChange={(event) =>
                        setDraft((prev) => (prev ? { ...prev, title: event.target.value } : prev))
                      }
                      className="mt-1 h-9.5 w-full rounded-[4px] border border-ink/15 bg-white px-3 text-[14px] text-ink"
                    />
                  </div>

                  {draft.kind === "photo" ? (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="collage-location"
                            className="block text-[12.5px] text-ink/65"
                          >
                            地点标注
                          </label>
                          <input
                            id="collage-location"
                            type="text"
                            value={draft.location}
                            onChange={(event) =>
                              setDraft((prev) =>
                                prev ? { ...prev, location: event.target.value } : prev,
                              )
                            }
                            className="mt-1 h-9.5 w-full rounded-[4px] border border-ink/15 bg-white px-3 text-[13.5px] text-ink"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="collage-datelabel"
                            className="block text-[12.5px] text-ink/65"
                          >
                            胶片 / 时间标
                          </label>
                          <input
                            id="collage-datelabel"
                            type="text"
                            value={draft.dateLabel}
                            onChange={(event) =>
                              setDraft((prev) =>
                                prev ? { ...prev, dateLabel: event.target.value } : prev,
                              )
                            }
                            className="mt-1 h-9.5 w-full rounded-[4px] border border-ink/15 bg-white px-3 text-[13.5px] text-ink"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="collage-handwritten"
                          className="block text-[12.5px] text-ink/65"
                        >
                          照片旁手写批注
                        </label>
                        <input
                          id="collage-handwritten"
                          type="text"
                          value={draft.handwrittenCaption}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev ? { ...prev, handwrittenCaption: event.target.value } : prev,
                            )
                          }
                          className="mt-1 h-9.5 w-full rounded-[4px] border border-ink/15 bg-white px-3 text-[14px] text-ink"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label
                        htmlFor="collage-caption"
                        className="block text-[12.5px] text-ink/65"
                      >
                        纸片底部标注
                      </label>
                      <input
                        id="collage-caption"
                        type="text"
                        value={draft.caption}
                        onChange={(event) =>
                          setDraft((prev) =>
                            prev ? { ...prev, caption: event.target.value } : prev,
                          )
                        }
                        className="mt-1 h-9.5 w-full rounded-[4px] border border-ink/15 bg-white px-3 text-[14px] text-ink"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="collage-story"
                      className="block text-[12.5px] text-ink/65"
                    >
                      这段回忆与说明
                    </label>
                    <textarea
                      id="collage-story"
                      rows={3}
                      value={draft.story}
                      onChange={(event) =>
                        setDraft((prev) => (prev ? { ...prev, story: event.target.value } : prev))
                      }
                      className="mt-1 w-full rounded-[4px] border border-ink/15 bg-white px-3 py-2 text-[14px] leading-relaxed text-ink"
                    />
                  </div>

                  {editError && (
                    <p className="text-[13px] text-[#B91C1C]" role="alert">
                      {editError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => void handleResetSingleItem()}
                      className="inline-flex h-9.5 items-center gap-1.5 rounded-[4px] border border-ink/16 px-3 text-[13px] text-ink/65 transition-colors hover:border-ink/35 hover:text-ink"
                    >
                      <RefreshIcon size={13} />
                      恢复默认图片
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(null);
                          setEditError("");
                          setInspecting((prev) =>
                            prev && prev.kind !== "note" ? { ...prev, editing: false } : prev,
                          );
                        }}
                        className="inline-flex h-9.5 items-center rounded-[4px] border border-ink/15 px-3.5 text-[13px] text-ink/70 hover:border-ink/30"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveDraft()}
                        className="inline-flex h-9.5 items-center rounded-[4px] bg-klein px-4 text-[13px] font-medium text-paper transition-colors hover:bg-klein-deep"
                      >
                        保存修改
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : activeItem ? (
              <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
                <div className="overflow-hidden rounded-[3px] bg-white p-2 shadow-sm ring-1 ring-ink/10">
                  <ScrapbookMediaImage
                    src={activeItem.src}
                    alt={activeItem.alt}
                    className="max-h-[380px] w-full object-cover"
                  />
                </div>
                <div className="pr-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-klein/80">
                    {inspecting.kind === "photo"
                      ? (activeItem as ScrapbookPhotoItem).location
                      : (activeItem as ScrapbookCutoutItem).caption}
                  </p>
                  <h3 className="mt-2 font-serif text-[22px] leading-snug text-ink">
                    {activeItem.title}
                  </h3>
                  <p className="mt-3 font-serif text-[15px] leading-[1.9] text-ink/75">
                    {activeItem.story}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={enterEditMode}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-klein px-4 text-[13px] text-paper hover:bg-klein-deep"
                    >
                      <PenIcon size={13} />
                      更换图片 / 编辑
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        onCreateQuote();
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-ink/16 px-4 text-[13px] text-ink/80 hover:border-klein/45 hover:text-klein"
                    >
                      <PlusIcon size={13} />
                      写一句配这张图
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="inline-flex h-10 items-center rounded-[4px] border border-ink/15 px-3.5 text-[13px] text-ink/65 hover:border-ink/30 hover:text-ink"
                    >
                      关闭
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
