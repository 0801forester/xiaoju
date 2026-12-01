import { NAV_ITEMS, type NavId } from "../data/quotes";
import {
  BookmarkIcon,
  FilmIcon,
  PlusIcon,
  ShuffleIcon,
  StarIcon,
} from "./icons";
import { cn } from "../utils/cn";

interface SidebarProps {
  active: NavId;
  counts: { all: number; starred: number; film: number; week: number };
  onNavigate: (id: NavId) => void;
  onCreate: () => void;
}

function NavGlyph({ id, active }: { id: NavId; active: boolean }) {
  if (id === "starred") return <StarIcon size={14} filled={active} />;
  if (id === "film") return <FilmIcon size={14} />;
  if (id === "random") return <ShuffleIcon size={14} />;
  return <BookmarkIcon size={14} filled={active} />;
}

export default function Sidebar({ active, counts, onNavigate, onCreate }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[254px] flex-col border-r border-ink/[0.07] bg-stone-warm lg:flex">
      <div className="flex items-center gap-[10px] px-7 pb-6 pt-8">
        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[4px] bg-klein font-serif text-[17px] leading-none text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
          句
        </div>
        <div className="leading-none">
          <p className="font-serif text-[19px] tracking-[0.08em] text-ink">小句</p>
          <p className="mt-[5px] text-[7.5px] uppercase tracking-[0.3em] text-ink/35">
            Personal quotes
          </p>
        </div>
      </div>

      <div className="px-7">
        <div className="h-px w-full bg-ink/[0.08]" />
      </div>

      <div className="px-7 pb-5 pt-7">
        <p className="text-[8.5px] uppercase tracking-[0.28em] text-ink/35">Today · 今天</p>
        <div className="mt-3 flex items-end gap-3">
          <span className="font-display text-[54px] font-medium leading-[0.78] tracking-[-0.03em] text-ink">
            28
          </span>
          <span className="mb-[2px] leading-none">
            <span className="block font-display text-[12px] tracking-[0.24em] text-klein">NOV</span>
            <span className="mt-[5px] block text-[9.5px] tracking-[0.1em] text-ink/40">2020</span>
          </span>
          <span className="mb-[3px] ml-auto text-right leading-none">
            <span className="block font-serif text-[11px] text-ink/60">星期六</span>
            <span className="mt-[5px] block text-[8px] tracking-[0.14em] text-ink/35">十一 · 廿八</span>
          </span>
        </div>
        <p className="mt-4 font-display text-[11.5px] tracking-[0.06em] text-ink/45">
          Saturday, Nov 28
        </p>

        <div className="mt-4 grid grid-cols-7 gap-[3px]">
          {["一", "二", "三", "四", "五", "六", "日"].map((day, index) => (
            <div
              key={day}
              className={cn(
                "flex h-[25px] flex-col items-center justify-center rounded-[4px] border border-transparent text-[8px] tracking-[0.04em]",
                index === 5
                  ? "bg-klein text-paper/90"
                  : "text-ink/32",
              )}
            >
              <span>{day}</span>
              <span
                className={cn(
                  "mt-[3px] block h-px w-[7px]",
                  index === 5 ? "bg-paper/45" : index < 5 ? "bg-ink/18" : "bg-transparent",
                )}
              />
            </div>
          ))}
        </div>
      </div>

      <nav className="px-3 pt-1">
        <p className="px-4 pb-2 text-[8.5px] uppercase tracking-[0.26em] text-ink/32">
          句集 · Collection
        </p>
        <div className="space-y-[2px]">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id !== "random" && active === item.id;
            const count =
              item.id === "all"
                ? counts.all
                : item.id === "starred"
                  ? counts.starred
                  : item.id === "film"
                    ? counts.film
                    : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "group relative flex w-full items-center gap-[10px] rounded-[4px] px-4 py-[9px] text-left text-[12px] transition-colors duration-200",
                  isActive
                    ? "bg-paper/80 text-klein"
                    : "text-ink/58 hover:bg-paper/55 hover:text-ink/85",
                )}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-[13px] w-[2px] -translate-y-1/2 bg-klein" />
                )}
                <span className={cn(isActive ? "text-klein" : "text-ink/35 group-hover:text-ink/55")}>
                  <NavGlyph id={item.id} active={isActive} />
                </span>
                <span className="flex-1 tracking-[0.03em]">{item.label}</span>
                {count !== null ? (
                  <span
                    className={cn(
                      "font-display text-[10px] tracking-[0.06em]",
                      isActive ? "text-klein/70" : "text-ink/28",
                    )}
                  >
                    {String(count).padStart(2, "0")}
                  </span>
                ) : (
                  <span className="text-[9px] text-ink/30">↗</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="px-5 pt-5">
        <div className="relative overflow-hidden rounded-[4px] border border-ink/[0.08] bg-paper px-4 py-4">
          <span className="absolute right-3 top-2 font-serif text-[22px] leading-none text-klein/15">
            ”
          </span>
          <p className="font-serif text-[11.5px] leading-[1.9] tracking-[0.04em] text-ink/55">
            把喜欢的句子，
            <br />
            慢慢收好。
          </p>
          <div className="mt-3 h-px w-6 bg-klein/35" />
        </div>
      </div>

      <div className="mt-auto px-5 pb-6 pt-5">
        <div className="mb-3 px-1">
          <div className="flex items-center justify-between text-[9.5px] tracking-[0.06em] text-ink/38">
            <span>本周收录</span>
            <span className="font-display text-[10px] tracking-[0.12em] text-ink/55">
              {Math.min(counts.week, 7)} / 7
            </span>
          </div>
          <div className="mt-2 h-[2px] w-full overflow-hidden bg-ink/[0.09]">
            <div
              className="h-full bg-klein/80 transition-[width] duration-500"
              style={{ width: `${Math.min((counts.week / 7) * 100, 100)}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-klein px-4 py-[11px] text-[12px] tracking-[0.08em] text-paper shadow-[0_6px_16px_-10px_rgba(29,53,135,0.7)] transition-all duration-200 hover:bg-klein-deep active:translate-y-px"
        >
          <PlusIcon size={13} />
          记一句
        </button>
        <p className="mt-3 text-center text-[9px] tracking-[0.06em] text-ink/32">
          一句话，也值得被好好保存
        </p>
      </div>
    </aside>
  );
}
