import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SCRAPBOOK_CONFIG } from "../data/scrapbookHome";
import { useLiveDate } from "../utils/date";
import { prefersReducedMotion, subscribeToScrollFrame } from "./ScrollMotion";
import {
  ArrowUpRightIcon,
  CloseIcon,
  KeyIcon,
  LockIcon,
  MenuIcon,
} from "./icons";

interface KleinEditorialHeroProps {
  quoteCount: number;
  clipCount: number;
  starredCount: number;
  onCreateQuote: () => void;
  onOpenSpatialQuotes: () => void;
  onOpenPasscode: () => void;
  onLock: () => void;
  onScrollToCollage: () => void;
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
  starredCount,
  onCreateQuote,
  onOpenSpatialQuotes,
  onOpenPasscode,
  onLock,
  onScrollToCollage,
}: KleinEditorialHeroProps) {
  const navigate = useNavigate();
  const now = useLiveDate();
  const [bgFailed, setBgFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const banner = SCRAPBOOK_CONFIG.editorialBanner;

  const sectionRef = useRef<HTMLElement>(null);
  const bgImgRef = useRef<HTMLImageElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const footerBandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const updateHeroScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const vh = Math.max(window.innerHeight || 900, section.offsetHeight || 900);
      const progress = Math.max(0, Math.min(1.15, window.scrollY / vh));

      if (bgImgRef.current) {
        const bgY = progress * vh * 0.24;
        const bgScale = 1.02 + progress * 0.06;
        bgImgRef.current.style.transform = `translate3d(0, ${bgY.toFixed(1)}px, 0) scale(${bgScale.toFixed(4)})`;
      }
      if (headlineRef.current) {
        const headY = -progress * 48;
        const headOpacity = Math.max(0.18, 1 - progress * 0.92);
        headlineRef.current.style.transform = `translate3d(0, ${headY.toFixed(1)}px, 0)`;
        headlineRef.current.style.opacity = headOpacity.toFixed(3);
      }
      if (footerBandRef.current) {
        const footY = -progress * 26;
        const footOpacity = Math.max(0.24, 1 - progress * 0.85);
        footerBandRef.current.style.transform = `translate3d(0, ${footY.toFixed(1)}px, 0)`;
        footerBandRef.current.style.opacity = footOpacity.toFixed(3);
      }
    };

    updateHeroScroll();
    return subscribeToScrollFrame(updateHeroScroll);
  }, []);

  const dayLabel = String(now.getDate()).padStart(2, "0");
  const monthLabel = MONTH_SHORT_NAMES[now.getMonth()] ?? "Dec";
  const dateLine = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${dayLabel}`;

  const menuItems: Array<{ label: string; active?: boolean; onClick: () => void }> = [
    { label: "主页手账", active: true, onClick: onScrollToCollage },
    { label: "私人句集", onClick: () => navigate("/quotes") },
    { label: "手写图摘", onClick: () => navigate("/clips") },
    { label: "句子管理", onClick: () => navigate("/manage") },
    { label: "空间画布", onClick: onOpenSpatialQuotes },
    { label: "记一句", onClick: onCreateQuote },
  ];

  const indexedPillars: Array<{
    num: string;
    title: string;
    desc: string;
    onClick: () => void;
  }> = [
    {
      num: "1",
      title: "私人句集",
      desc: `收藏读过的句子、电影对白与手写墨迹 · ${quoteCount} 句`,
      onClick: () => navigate("/quotes"),
    },
    {
      num: "2",
      title: "手写图摘",
      desc: `拖入照片、GIF 动图或短视频片段，双击以明信片打开 · ${clipCount} 份`,
      onClick: () => navigate("/clips"),
    },
    {
      num: "3",
      title: "空间漫游画布",
      desc: `散落画布自由平移、点击放大聚焦与全景回退 · ★ ${starredCount} 星标`,
      onClick: onOpenSpatialQuotes,
    },
  ];

  return (
    <section
      ref={sectionRef}
      aria-label="全屏主页封面与导航"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[#0A1D54] text-[#FAF9F6]"
    >
      {/* Full-bleed cobalt hillside illustration with GPU depth parallax */}
      {!bgFailed && (
        <img
          ref={bgImgRef}
          src={banner.backgroundImage}
          alt="深蓝夜色山丘手账版画全屏背景"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          style={{ transform: "scale(1.02)" }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_56%] will-change-transform"
        />
      )}

      {/* Refined contrast scrim keeping the cobalt night sky and icy hillside crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#061238]/62 via-[#091B4E]/32 to-[#051032]/58"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050E2B]/72 via-transparent to-[#050E2B]/30"
      />

      {/* Full-screen Split Architectural Layout */}
      <div className="relative z-10 grid min-h-[100dvh] grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[288px_minmax(0,1fr)]">
        {/* Left Vertical Menu Sidebar with right hairline */}
        <aside className="flex flex-col justify-between border-b border-[#FAF9F6]/20 lg:border-b-0 lg:border-r lg:border-[#FAF9F6]/22">
          {/* Top-left brand lockup (white seal with Klein-blue glyph) + mobile menu button */}
          <div className="flex items-center justify-between px-6 py-5 lg:px-8 lg:pt-8">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="group flex items-center gap-3 text-left transition-opacity hover:opacity-85"
              aria-label="小句主页"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#FAF9F6] font-serif text-[16px] font-medium text-klein shadow-[0_6px_18px_-6px_rgba(4,12,40,0.72)] ring-1 ring-white/60">
                句
              </span>
              <span className="font-serif text-[18px] tracking-[0.06em] text-[#FAF9F6] drop-shadow-[0_2px_10px_rgba(4,12,40,0.45)]">
                小句 · XiaoJu
              </span>
            </button>

            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                aria-label="修改访问密码"
                onClick={onOpenPasscode}
                className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#FAF9F6]/25 text-[#FAF9F6]/80"
              >
                <KeyIcon size={14} />
              </button>
              <button
                type="button"
                aria-label={mobileMenuOpen ? "收起菜单" : "展开菜单"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="flex h-9 items-center gap-1.5 rounded-[4px] border border-[#FAF9F6]/25 px-3 text-[13px] text-[#FAF9F6]"
              >
                {mobileMenuOpen ? <CloseIcon size={14} /> : <MenuIcon size={14} />}
                <span>菜单</span>
              </button>
            </div>
          </div>

          {/* Mobile expandable menu */}
          {mobileMenuOpen && (
            <nav
              aria-label="移动端导航"
              className="border-t border-[#FAF9F6]/15 bg-[#07153D]/88 px-6 pb-5 pt-2 backdrop-blur-md lg:hidden"
            >
              {menuItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.onClick();
                  }}
                  className="flex w-full items-center gap-2.5 border-b border-[#FAF9F6]/14 py-3 text-left text-[15px] tracking-[0.04em] text-[#FAF9F6]/88 last:border-b-0"
                >
                  {item.active ? (
                    <span className="h-1.5 w-1.5 shrink-0 bg-[#FAF9F6]" />
                  ) : (
                    <span className="h-1.5 w-1.5 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </button>
              ))}
              <div className="mt-3 flex items-center gap-4 pt-2 text-[13px] text-[#FAF9F6]/65">
                <button type="button" onClick={onLock} className="inline-flex items-center gap-1.5">
                  <LockIcon size={13} />
                  锁定退出
                </button>
              </div>
            </nav>
          )}

          {/* Desktop bottom-left stacked hairline menu matching reference */}
          <div className="hidden px-8 pb-9 lg:block">
            <nav aria-label="主页主导航">
              {menuItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`group flex w-full items-center gap-3 border-t border-[#FAF9F6]/16 py-3.5 text-left text-[14.5px] tracking-[0.04em] transition-colors ${
                    item.active
                      ? "font-medium text-[#FAF9F6]"
                      : "text-[#FAF9F6]/68 hover:text-[#FAF9F6]"
                  }`}
                >
                  <span
                    className={`h-[5px] w-[5px] shrink-0 transition-opacity ${
                      item.active
                        ? "bg-[#FAF9F6] opacity-100"
                        : "bg-[#FAF9F6] opacity-0 group-hover:opacity-60"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="mt-4 flex items-center justify-between border-t border-[#FAF9F6]/16 pt-4 text-[12.5px] text-[#FAF9F6]/55">
              <button
                type="button"
                onClick={onOpenPasscode}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#FAF9F6]"
              >
                <KeyIcon size={13} />
                修改密码
              </button>
              <button
                type="button"
                onClick={onLock}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#FAF9F6]"
              >
                <LockIcon size={13} />
                锁定
              </button>
            </div>
          </div>
        </aside>

        {/* Right Main Editorial Stage */}
        <div className="flex flex-col justify-between">
          {/* Quiet documentary corner line at top right */}
          <div className="hidden items-center justify-between px-12 pt-8 text-[12px] tracking-[0.16em] text-[#FAF9F6]/62 lg:flex xl:px-16">
            <span>
              {SCRAPBOOK_CONFIG.corners.topLeftLocation} · {dateLine}
            </span>
            <span>
              ( {dayLabel} {monthLabel} ) · {SCRAPBOOK_CONFIG.corners.topRightTitle}
            </span>
          </div>

          {/* Upper-middle Editorial Serif Headline */}
          <div
            ref={headlineRef}
            className="mt-auto px-6 pb-8 pt-14 will-change-transform sm:px-12 lg:px-16 lg:pb-10 lg:pt-24"
          >
            <p className="mb-3 text-[12px] tracking-[0.16em] text-[#FAF9F6]/65 lg:hidden xj-anim-up">
              ( {dayLabel} {monthLabel} ) · {dateLine}
            </p>
            <h1
              style={{ textWrap: "balance" }}
              className="max-w-[780px] font-serif text-[clamp(2.1rem,4.3vw,3.75rem)] font-normal leading-[1.18] tracking-[-0.015em] text-[#FAF9F6] drop-shadow-[0_3px_22px_rgba(5,12,38,0.52)]"
            >
              <span className="block xj-anim-up">{banner.headlineLine1}</span>
              <span className="block xj-anim-up" style={{ animationDelay: "90ms" }}>
                {banner.headlineLine2}
              </span>
            </h1>
            <p
              style={{ animationDelay: "180ms" }}
              className="mt-3.5 font-display text-[19px] italic tracking-[0.02em] text-[#FAF9F6]/82 drop-shadow-[0_2px_14px_rgba(5,12,38,0.45)] sm:text-[22px] xj-anim-up"
            >
              {banner.subheadline}
            </p>
          </div>

          {/* Lower split band separated by crisp horizontal hairline */}
          <div
            ref={footerBandRef}
            className="border-t border-[#FAF9F6]/22 px-6 pb-9 pt-7 will-change-transform sm:px-12 lg:px-16 lg:pb-12 lg:pt-8"
          >
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* Lower-left CTA */}
              <div
                style={{ animationDelay: "240ms" }}
                className="flex flex-wrap items-center gap-4 lg:col-span-5 xj-anim-up"
              >
                <button
                  type="button"
                  onClick={() => navigate("/quotes")}
                  className="inline-flex h-11 items-center gap-3 whitespace-nowrap rounded-full border border-[#FAF9F6]/32 bg-[#07153D]/74 px-6 text-[14px] tracking-[0.04em] text-[#FAF9F6] backdrop-blur-md transition-colors hover:border-[#FAF9F6]/65 hover:bg-[#07153D]/92"
                >
                  {banner.ctaLabel}
                  <ArrowUpRightIcon size={15} />
                </button>
                <button
                  type="button"
                  onClick={onScrollToCollage}
                  className="whitespace-nowrap text-[13.5px] tracking-[0.04em] text-[#FAF9F6]/80 underline decoration-[#FAF9F6]/40 underline-offset-4 transition-colors hover:text-[#FAF9F6]"
                >
                  继续翻阅手账拼贴
                </button>
              </div>

              {/* Lower-right numbered 1 / 2 / 3 editorial index */}
              <div className="space-y-4 lg:col-span-6 lg:col-start-7">
                {indexedPillars.map((pillar, idx) => (
                  <button
                    key={pillar.num}
                    type="button"
                    onClick={pillar.onClick}
                    style={{ animationDelay: `${260 + idx * 80}ms` }}
                    className="group flex w-full items-start gap-4 text-left transition-opacity hover:opacity-100 xj-anim-up"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#07153D]/74 text-[12px] font-medium tabular-nums text-[#FAF9F6]/90 ring-1 ring-[#FAF9F6]/28 transition-colors group-hover:bg-[#FAF9F6] group-hover:text-klein group-hover:ring-[#FAF9F6]">
                      {pillar.num}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium tracking-[0.03em] text-[#FAF9F6] group-hover:underline group-hover:underline-offset-4">
                        {pillar.title}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-[#FAF9F6]/65">
                        {pillar.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
