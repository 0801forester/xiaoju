import { HOLO_PRESETS, useHoloPreset, type HoloPresetId } from "../utils/holo";
import { cn } from "../utils/cn";

interface HoloPresetBarProps {
  variant?: "dock" | "compact" | "dark";
  showTitle?: boolean;
  className?: string;
}

export default function HoloPresetBar({
  variant = "compact",
  showTitle = true,
  className,
}: HoloPresetBarProps) {
  const [preset, setPreset] = useHoloPreset();
  const activeMeta = HOLO_PRESETS.find((p) => p.id === preset) ?? HOLO_PRESETS[0];
  const isDark = variant === "dark";
  const isDock = variant === "dock";

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        isDock &&
          "rounded-[6px] border border-ink/[0.08] bg-white/65 px-4 py-3 backdrop-blur-sm",
        isDark &&
          "rounded-[6px] border border-paper/14 bg-black/35 px-3.5 py-2.5 text-paper backdrop-blur-md",
        className,
      )}
    >
      {showTitle && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-block h-1.5 w-1.5 rounded-full",
                preset === "none" ? "bg-ink/30" : "bg-klein",
                isDark && preset !== "none" && "bg-[#60A5FA]",
              )}
            />
            <span
              className={cn(
                "text-[11.5px] uppercase tracking-[0.14em]",
                isDark ? "text-paper/65" : "text-ink/55",
              )}
            >
              Holo Foil · 卡片镭射光效
            </span>
          </div>
          <span
            className={cn(
              "text-[12px] tracking-[0.04em]",
              isDark ? "text-paper/85" : "text-klein",
            )}
          >
            {activeMeta.zhLabel} · {activeMeta.label}
          </span>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="选择卡片镭射光效"
        className={cn(
          "no-scrollbar flex items-center overflow-x-auto py-1",
          isDock ? "gap-3 sm:gap-3.5" : "gap-2",
        )}
      >
        {HOLO_PRESETS.map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              title={`${item.zhLabel} (${item.label}) — ${item.description}`}
              onClick={() => setPreset(item.id as HoloPresetId)}
              className={cn(
                "group flex shrink-0 flex-col items-center gap-1 transition-transform duration-200",
                active ? "-translate-y-0.5" : "hover:-translate-y-0.5",
              )}
            >
              <span
                className={cn(
                  "relative block overflow-hidden rounded-full transition-all duration-200",
                  isDock ? "h-9 w-9 sm:h-10 sm:w-10" : "h-7 w-7 sm:h-8 sm:w-8",
                  active
                    ? isDark
                      ? "ring-2 ring-paper ring-offset-2 ring-offset-[#141312] shadow-[0_6px_16px_-4px_rgba(255,255,255,0.4)]"
                      : "ring-2 ring-klein ring-offset-2 ring-offset-paper shadow-[0_6px_16px_-4px_rgba(29,53,135,0.45)]"
                    : isDark
                      ? "opacity-75 ring-1 ring-paper/30 group-hover:opacity-100"
                      : "opacity-80 ring-1 ring-ink/18 group-hover:opacity-100",
                )}
                style={{ background: item.swatchBg }}
              >
                {item.id !== "none" && (
                  <span
                    aria-hidden="true"
                    className="xj-holo-foil pointer-events-none absolute inset-0"
                    data-holo={item.id}
                    style={{ opacity: 0.9 }}
                  />
                )}
                {/* Specular sphere dome reflection */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 30% 26%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.12) 34%, rgba(0,0,0,0.22) 100%)",
                  }}
                />
                {item.id === "none" && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 m-auto h-[1.5px] w-4 -rotate-45 bg-ink/45"
                  />
                )}
              </span>

              {isDock && (
                <span
                  className={cn(
                    "text-[11px] tracking-[0.03em] transition-colors",
                    active
                      ? isDark
                        ? "font-medium text-paper"
                        : "font-medium text-klein"
                      : isDark
                        ? "text-paper/55 group-hover:text-paper/85"
                        : "text-ink/55 group-hover:text-ink/85",
                  )}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
