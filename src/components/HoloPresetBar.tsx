import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  DEFAULT_HOLO_INTENSITY,
  HOLO_BLEND_MODES,
  HOLO_PRESETS,
  useHoloBlendMode,
  useHoloIntensity,
  useHoloPreset,
  type HoloBlendModeId,
  type HoloBlendModeMeta,
  type HoloPresetId,
} from "../utils/holo";
import { cn } from "../utils/cn";
import { CheckIcon, RefreshIcon } from "./icons";

interface HoloPresetBarProps {
  className?: string;
}

const BLEND_GROUPS: { key: HoloBlendModeMeta["group"]; items: HoloBlendModeMeta[] }[] = [
  { key: "default", items: HOLO_BLEND_MODES.filter((m) => m.group === "default") },
  { key: "normal", items: HOLO_BLEND_MODES.filter((m) => m.group === "normal") },
  { key: "darken", items: HOLO_BLEND_MODES.filter((m) => m.group === "darken") },
  { key: "lighten", items: HOLO_BLEND_MODES.filter((m) => m.group === "lighten") },
  { key: "contrast", items: HOLO_BLEND_MODES.filter((m) => m.group === "contrast") },
  { key: "compare", items: HOLO_BLEND_MODES.filter((m) => m.group === "compare") },
  { key: "component", items: HOLO_BLEND_MODES.filter((m) => m.group === "component") },
];

export default function HoloPresetBar({ className }: HoloPresetBarProps) {
  const [preset, setPreset] = useHoloPreset();
  const [intensity, setIntensity] = useHoloIntensity();
  const [blendMode, setBlendMode] = useHoloBlendMode();
  const [blendOpen, setBlendOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const activePreset = HOLO_PRESETS.find((p) => p.id === preset) ?? HOLO_PRESETS[0];
  const activeBlend =
    HOLO_BLEND_MODES.find((m) => m.id === blendMode) ?? HOLO_BLEND_MODES[0];
  const isDisabled = preset === "none";
  const isModified =
    preset !== "starburst" ||
    blendMode !== "auto" ||
    intensity !== DEFAULT_HOLO_INTENSITY;

  useEffect(() => {
    if (!blendOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setBlendOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setBlendOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [blendOpen]);

  const handleReset = () => {
    setPreset("starburst");
    setBlendMode("auto");
    setIntensity(DEFAULT_HOLO_INTENSITY);
    setBlendOpen(false);
  };

  return (
    <section
      aria-label="画廊卡面材质与图层叠加工艺"
      className={cn(
        "rounded-[4px] border border-ink/[0.09] bg-white/55 px-4 py-3 sm:px-5",
        className,
      )}
    >
      {/* Row 1: Editorial Card Material Specimen Tabs */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3.5">
        <span className="shrink-0 font-display text-[11px] uppercase tracking-[0.16em] text-ink/45">
          Finish · 材质
        </span>

        <div
          role="radiogroup"
          aria-label="选择卡面材质"
          className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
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
                  "flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-[3px] border px-2.5 text-[12px] tracking-[0.02em] transition-colors",
                  active
                    ? "border-klein bg-klein/[0.07] font-medium text-klein"
                    : "border-ink/[0.1] bg-paper/75 text-ink/68 hover:border-ink/25 hover:text-ink",
                )}
              >
                {/* Rectangular miniature card specimen chip */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative h-3.5 w-2.5 shrink-0 overflow-hidden rounded-[1.5px] ring-1",
                    active ? "ring-klein/45" : "ring-ink/18",
                  )}
                  style={{ background: item.swatchBg }}
                >
                  {item.id === "whitegold" && (
                    <span className="absolute inset-[1.5px] border border-[#c8a24f]/65" />
                  )}
                  {item.id === "platinum" && (
                    <span
                      className="absolute inset-0 opacity-60"
                      style={{
                        background:
                          "repeating-linear-gradient(90deg, rgba(255,255,255,0.5) 0px, transparent 1px, rgba(71,85,105,0.22) 2px)",
                      }}
                    />
                  )}
                  {item.id === "none" && (
                    <span className="absolute inset-0 m-auto h-[1px] w-3 -rotate-45 bg-ink/45" />
                  )}
                </span>
                <span>{item.zhLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Photoshop Blend Mode + Intensity Slider */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 border-t border-ink/[0.07] pt-2.5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {/* Photoshop-style Blend Mode Selector */}
          <div ref={dropdownRef} className="relative flex items-center gap-2">
            <span className="shrink-0 text-[11.5px] tracking-[0.04em] text-ink/52">
              叠加模式
            </span>
            <button
              type="button"
              disabled={isDisabled}
              aria-haspopup="listbox"
              aria-expanded={blendOpen}
              onClick={() => setBlendOpen((prev) => !prev)}
              className={cn(
                "flex h-8 items-center gap-2 whitespace-nowrap rounded-[3px] border bg-paper px-2.5 text-[12px] transition-colors",
                isDisabled
                  ? "cursor-not-allowed border-ink/10 text-ink/35"
                  : blendOpen
                    ? "border-klein text-klein"
                    : "border-ink/14 text-ink/82 hover:border-klein/45",
              )}
            >
              {/* Minimal overlapping layer icon */}
              <svg
                width="13"
                height="13"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                className="shrink-0 opacity-65"
              >
                <rect
                  x="1.75"
                  y="1.75"
                  width="7"
                  height="7"
                  rx="1"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <rect
                  x="5.25"
                  y="5.25"
                  width="7"
                  height="7"
                  rx="1"
                  fill="currentColor"
                  fillOpacity="0.14"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
              <span>{activeBlend.zhLabel}</span>
              <span className="hidden font-display text-[10.5px] text-ink/42 sm:inline">
                {activeBlend.enLabel}
              </span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
                className={cn(
                  "ml-0.5 text-ink/45 transition-transform duration-150",
                  blendOpen && "rotate-180 text-klein",
                )}
              >
                <path
                  d="M3 4.5 6 7.5 9 4.5"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {blendOpen && !isDisabled && (
              <div
                role="listbox"
                aria-label="选择图层叠加模式"
                className="absolute left-0 top-full z-50 mt-1.5 max-h-[320px] w-[238px] overflow-y-auto rounded-[4px] border border-ink/14 bg-paper p-1.5 shadow-[0_20px_48px_-14px_rgba(28,25,23,0.28)]"
              >
                {BLEND_GROUPS.map((group, groupIndex) => (
                  <div
                    key={group.key}
                    className={cn(
                      groupIndex > 0 && "mt-1 border-t border-ink/[0.07] pt-1",
                    )}
                  >
                    {group.items.map((mode) => {
                      const selected = blendMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setBlendMode(mode.id as HoloBlendModeId);
                            setBlendOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors",
                            selected
                              ? "bg-klein/[0.08] font-medium text-klein"
                              : "text-ink/80 hover:bg-stone-warm/80 hover:text-ink",
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <span className="flex h-3.5 w-3.5 items-center justify-center">
                              {selected && <CheckIcon size={11} />}
                            </span>
                            <span>{mode.zhLabel}</span>
                          </span>
                          <span
                            className={cn(
                              "font-display text-[10.5px]",
                              selected ? "text-klein/75" : "text-ink/40",
                            )}
                          >
                            {mode.enLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          <span className="hidden text-[11.5px] text-ink/45 md:inline">
            {activePreset.description}
          </span>
        </div>

        {/* Right: Intensity Precision Slider + Reset */}
        <div className="flex flex-1 items-center justify-end gap-3 sm:flex-initial">
          <div
            className={cn(
              "flex flex-1 items-center gap-2.5 sm:flex-initial",
              isDisabled && "opacity-45",
            )}
          >
            <label
              htmlFor="gallery-holo-intensity"
              className="shrink-0 text-[11.5px] tracking-[0.04em] text-ink/52"
            >
              浓度
            </label>
            <input
              id="gallery-holo-intensity"
              type="range"
              min={0}
              max={100}
              value={intensity}
              disabled={isDisabled}
              onChange={(event) => setIntensity(Number(event.target.value))}
              style={{ "--pct": `${isDisabled ? 0 : intensity}%` } as CSSProperties}
              className="xj-range-slim w-28 cursor-pointer disabled:cursor-not-allowed sm:w-40"
            />
            <span className="w-9 shrink-0 text-right font-display text-[12px] tabular-nums text-klein">
              {isDisabled ? "0%" : `${intensity}%`}
            </span>
          </div>

          {isModified && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[3px] border border-ink/12 px-2 text-[11px] text-ink/55 transition-colors hover:border-klein/40 hover:text-klein"
            >
              <RefreshIcon size={10} />
              重置
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
