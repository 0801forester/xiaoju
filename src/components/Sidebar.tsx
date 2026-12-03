import { NAV_ITEMS, type NavId } from "../data/quotes";
import {
  BookmarkIcon,
  FilmIcon,
  HomeIcon,
  ImageIcon,
  ListCheckIcon,
  PlusIcon,
  ShuffleIcon,
  StarIcon,
} from "./icons";
import { cn } from "../utils/cn";
import { formatCalendarInfo, useLiveDate } from "../utils/date";

interface SidebarProps {
  active: NavId;
  counts: { all: number; starred: number; film: number; clips: number; week: number };
  onNavigate: (id: NavId) => void;
  onGoHome: () => void;
  onCreate: () => void;
}

function NavGlyph({ id, active }: { id: NavId; active: boolean }) {
  if (id === "home") return <HomeIcon size={15} />;
  if (id === "starred") return <StarIcon size={15} filled={active} />;
  if (id === "film") return <FilmIcon size={15} />;
  if (id === "manage") return <ListCheckIcon size={15} />;
  if (id === "clips") return <ImageIcon size={15} />;
  if (id === "random") return <ShuffleIcon size={15} />;
  return <BookmarkIcon size={15} filled={active} />;
}

export default function Sidebar({
  active,
  counts,
  onNavigate,
  onGoHome,
  onCreate,
}: SidebarProps) {
  const now = useLiveDate();
  const cal = formatCalendarInfo(now);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[262px] flex-col border-r border-ink/[0.07] bg-stone-warm lg:flex">
      <div className="px-7 pb-5 pt-7">
        <button
          type="button"
          onClick={onGoHome}
          title="回到小句手账主页"
          aria-label="回到小句手账主页"
          className="group flex items-center gap-3 text-left transition-opacity hover:opacity-85"
        >
          <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[4px] bg-klein font-serif text-[19px] leading-none text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
            句
          </div>
          <div className="leading-none">
            <p className="font-serif text-[21px] tracking-[0.08em] text-ink group-hover:text-klein">
              小句
            </p>
            <p className="mt-[5px] text-[10px] uppercase tracking-[0.24em] text-ink/42">
              回到主页 · Home
            </p>
          </div>
        </button>
      </div>

      <div className="px-7">
        <div className="h-px w-full bg-ink/[0.08]" />
      </div>

      <div className="px-7 pb-4 pt-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-ink/42">Today · 今天</p>
        <div className="mt-2.5 flex items-end gap-3">
          <span className="font-display text-[54px] font-medium leading-[0.78] tracking-[-0.03em] text-ink tabular-nums">
            {cal.day}
          </span>
          <span className="mb-[2px] leading-none">
            <span className="block font-display text-[13px] tracking-[0.22em] text-klein">
              {cal.monthEn}
            </span>
            <span className="mt-[5px] block text-[11px] tracking-[0.1em] text-ink/48 tabular-nums">
              {cal.year}
            </span>
          </span>
          <span className="mb-[3px] ml-auto text-right leading-none">
            <span className="block font-serif text-[12.5px] text-ink/68">{cal.weekdayZh}</span>
            {cal.lunarZh && (
              <span className="mt-[5px] block text-[10.5px] tracking-[0.1em] text-ink/42">
                {cal.lunarZh}
              </span>
            )}
          </span>
        </div>
        <p className="mt-3.5 font-display text-[13px] tracking-[0.05em] text-ink/52">
          {cal.fullEn}
        </p>

        <div className="mt-3.5 grid grid-cols-7 gap-[3px]" aria-label="本周日期">
          {cal.weekDays.map((item) => (
            <div
              key={item.label}
              title={`${cal.year}.${cal.monthEn} · ${item.dayNum}日 周${item.label}`}
              className={cn(
                "flex h-[34px] flex-col items-center justify-center rounded-[4px] border border-transparent text-[10px] tracking-[0.04em] tabular-nums",
                item.isToday
                  ? "bg-klein text-paper"
                  : item.isPast
                    ? "text-ink/50"
                    : "text-ink/34",
              )}
            >
              <span>{item.label}</span>
              <span
                className={cn(
                  "mt-[2px] font-display text-[10px] leading-none",
                  item.isToday ? "text-paper/90" : "text-ink/36",
                )}
              >
                {item.dayNum}
              </span>
            </div>
          ))}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pt-1">
        <p className="px-4 pb-2 text-[11px] uppercase tracking-[0.22em] text-ink/38">
          句集 · Collection
        </p>
        <div className="space-y-[3px]">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id !== "random" && active === item.id;
            const count =
              item.id === "all" || item.id === "manage"
                ? counts.all
                : item.id === "starred"
                  ? counts.starred
                  : item.id === "film"
                    ? counts.film
                    : item.id === "clips"
                      ? counts.clips
                      : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "group relative flex w-full items-center gap-3 rounded-[4px] px-4 py-2.5 text-left text-[13.5px] transition-colors duration-200",
                  isActive
                    ? "bg-paper/85 font-medium text-klein"
                    : "text-ink/68 hover:bg-paper/60 hover:text-ink",
                )}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-[15px] w-[2px] -translate-y-1/2 bg-klein" />
                )}
                <span className={cn(isActive ? "text-klein" : "text-ink/42 group-hover:text-ink/68")}>
                  <NavGlyph id={item.id} active={isActive} />
                </span>
                <span className="flex-1 whitespace-nowrap tracking-[0.03em]">{item.label}</span>
                {count !== null ? (
                  <span
                    className={cn(
                      "font-display text-[12px] tracking-[0.06em] tabular-nums",
                      isActive ? "text-klein/80" : "text-ink/38",
                    )}
                  >
                    {String(count).padStart(2, "0")}
                  </span>
                ) : (
                  <span className="text-[11px] text-ink/35">↗</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="px-5 pb-6 pt-4">
        <div className="mb-3 px-1">
          <div className="flex items-center justify-between text-[12px] tracking-[0.04em] text-ink/48">
            <span>累计收藏</span>
            <span className="font-display text-[12.5px] tracking-[0.1em] text-ink/65 tabular-nums">
              {counts.all} 句
            </span>
          </div>
          <div className="mt-2 h-[2px] w-full overflow-hidden bg-ink/[0.09]">
            <div
              className="h-full bg-klein/80 transition-[width] duration-500"
              style={{ width: `${Math.min((counts.week / 12) * 100, 100)}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-klein px-4 py-3 text-[13.5px] tracking-[0.06em] text-paper shadow-[0_6px_16px_-10px_rgba(29,53,135,0.7)] transition-all duration-200 hover:bg-klein-deep active:translate-y-px"
        >
          <PlusIcon size={14} />
          记一句
        </button>
        <p className="mt-3 text-center text-[11.5px] tracking-[0.04em] text-ink/42">
          一句话，也值得被好好保存
        </p>
      </div>
    </aside>
  );
}
