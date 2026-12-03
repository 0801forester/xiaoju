import { useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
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
import {
  DEFAULT_CUSTOM_TEXTURE_CONFIG,
  addCustomTextureFile,
  removeCustomTexture,
  useCustomTextureConfig,
  useCustomTextures,
  type CustomTextureMapping,
} from "../utils/customTextures";
import { cn } from "../utils/cn";
import { CheckIcon, CloseIcon, RefreshIcon, UploadIcon } from "./icons";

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

const CUSTOM_MAPPING_OPTIONS: { id: CustomTextureMapping; label: string; title: string }[] = [
  { id: "flow", label: "整卡流光", title: "贴图随卡片倾斜全幅流动视差" },
  { id: "spotlight", label: "聚光折射", title: "仅在斜角高光区域点亮贴图" },
  { id: "tile", label: "无缝平铺", title: "重复平铺花纹图案随倾斜位移" },
];

function BlendModeDropdown({
  value,
  onChange,
  disabled = false,
  includeAuto = true,
  label = "叠加模式",
}: {
  value: HoloBlendModeId;
  onChange: (next: HoloBlendModeId) => void;
  disabled?: boolean;
  includeAuto?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const groups = includeAuto
    ? BLEND_GROUPS
    : BLEND_GROUPS.filter((g) => g.key !== "default");

  const activeBlend =
    HOLO_BLEND_MODES.find((m) => m.id === value) ??
    (includeAuto ? HOLO_BLEND_MODES[0] : HOLO_BLEND_MODES[1]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={dropdownRef} className="relative flex items-center gap-2">
      <span className="shrink-0 text-[11.5px] tracking-[0.04em] text-ink/52">
        {label}
      </span>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-8 items-center gap-2 whitespace-nowrap rounded-[3px] border bg-paper px-2.5 text-[12px] transition-colors",
          disabled
            ? "cursor-not-allowed border-ink/10 text-ink/35"
            : open
              ? "border-klein text-klein"
              : "border-ink/14 text-ink/82 hover:border-klein/45",
        )}
      >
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
            open && "rotate-180 text-klein",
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

      {open && !disabled && (
        <div
          role="listbox"
          aria-label={`选择${label}`}
          className="absolute left-0 top-full z-50 mt-1.5 max-h-[340px] w-[258px] overflow-y-auto rounded-[4px] border border-ink/14 bg-paper p-1.5 shadow-[0_20px_48px_-14px_rgba(28,25,23,0.28)]"
        >
          {groups.map((group, groupIndex) => (
            <div
              key={group.key}
              className={cn(
                groupIndex > 0 && "mt-1 border-t border-ink/[0.07] pt-1",
              )}
            >
              {group.items.map((mode) => {
                const selected = value === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(mode.id as HoloBlendModeId);
                      setOpen(false);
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
          <p className="mt-1 border-t border-ink/[0.07] px-2.5 py-1.5 text-[10.5px] leading-snug text-ink/42">
            含浏览器原生支持的 17 种 PS 图层混合模式
          </p>
        </div>
      )}
    </div>
  );
}

export default function HoloPresetBar({ className }: HoloPresetBarProps) {
  const [preset, setPreset] = useHoloPreset();
  const [intensity, setIntensity] = useHoloIntensity();
  const [blendMode, setBlendMode] = useHoloBlendMode();
  const customTextures = useCustomTextures();
  const [customConfig, setCustomConfig] = useCustomTextureConfig();

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePreset = HOLO_PRESETS.find((p) => p.id === preset) ?? HOLO_PRESETS[0];
  const activeCustomTexture =
    customConfig.activeId
      ? customTextures.find((t) => t.id === customConfig.activeId) ?? null
      : null;

  const isPresetDisabled = preset === "none";
  const isModified =
    preset !== "starburst" ||
    blendMode !== "auto" ||
    intensity !== DEFAULT_HOLO_INTENSITY ||
    customConfig.activeId !== null ||
    customConfig.blendMode !== DEFAULT_CUSTOM_TEXTURE_CONFIG.blendMode ||
    customConfig.intensity !== DEFAULT_CUSTOM_TEXTURE_CONFIG.intensity ||
    customConfig.mapping !== DEFAULT_CUSTOM_TEXTURE_CONFIG.mapping;

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    setUploading(true);
    try {
      let lastId: string | null = null;
      for (const file of imageFiles) {
        const added = await addCustomTextureFile(file);
        lastId = added.id;
      }
      if (lastId) {
        setCustomConfig((prev) => ({ ...prev, activeId: lastId }));
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    handleFiles(event.dataTransfer.files);
  };

  const handleReset = () => {
    setPreset("starburst");
    setBlendMode("auto");
    setIntensity(DEFAULT_HOLO_INTENSITY);
    setCustomConfig(DEFAULT_CUSTOM_TEXTURE_CONFIG);
  };

  return (
    <section
      aria-label="画廊卡面材质与自定义贴图工艺"
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) {
          event.preventDefault();
          setIsDraggingFile(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={handleDrop}
      className={cn(
        "rounded-[4px] border bg-white/55 px-4 py-3 transition-colors sm:px-5",
        isDraggingFile ? "border-klein bg-klein/[0.04]" : "border-ink/[0.09]",
        className,
      )}
    >
      {/* Hidden multi-file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => handleFiles(event.target.files)}
      />

      {/* Row 1: Built-in Card Material Specimen Tabs */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3.5">
        <span className="shrink-0 font-display text-[11px] uppercase tracking-[0.16em] text-ink/45">
          Finish · 预设
        </span>

        <div
          role="radiogroup"
          aria-label="选择卡面预设材质"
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

      {/* Row 2: Built-in Preset Blend Mode & Intensity */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 border-t border-ink/[0.07] pt-2.5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <BlendModeDropdown
            value={blendMode}
            onChange={(next) => setBlendMode(next)}
            disabled={isPresetDisabled}
            includeAuto
            label="叠加模式"
          />

          <span className="hidden text-[11.5px] text-ink/45 md:inline">
            {activePreset.description}
          </span>
        </div>

        <div className="flex flex-1 items-center justify-end gap-3 sm:flex-initial">
          <div
            className={cn(
              "flex flex-1 items-center gap-2.5 sm:flex-initial",
              isPresetDisabled && "opacity-45",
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
              disabled={isPresetDisabled}
              onChange={(event) => setIntensity(Number(event.target.value))}
              style={{ "--pct": `${isPresetDisabled ? 0 : intensity}%` } as CSSProperties}
              className="xj-range-slim w-28 cursor-pointer disabled:cursor-not-allowed sm:w-40"
            />
            <span className="w-9 shrink-0 text-right font-display text-[12px] tabular-nums text-klein">
              {isPresetDisabled ? "0%" : `${intensity}%`}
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

      {/* Row 3: Custom Texture Upload & Multi-Material Layering */}
      <div className="mt-2.5 border-t border-ink/[0.07] pt-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3.5">
          <span className="shrink-0 font-display text-[11px] uppercase tracking-[0.16em] text-ink/45">
            Texture · 自定义
          </span>

          <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-dashed border-klein/45 bg-klein/[0.04] px-2.5 text-[12px] font-medium text-klein transition-colors hover:border-klein hover:bg-klein/[0.09] disabled:opacity-50"
            >
              <UploadIcon size={12} />
              <span>{uploading ? "载入中..." : "上传贴图"}</span>
            </button>

            {customTextures.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setCustomConfig((prev) => ({ ...prev, activeId: null }))}
                  className={cn(
                    "flex h-8 shrink-0 items-center whitespace-nowrap rounded-[3px] border px-2.5 text-[12px] transition-colors",
                    customConfig.activeId === null
                      ? "border-klein bg-klein/[0.07] font-medium text-klein"
                      : "border-ink/[0.1] bg-paper/75 text-ink/65 hover:border-ink/25 hover:text-ink",
                  )}
                >
                  不使用贴图
                </button>

                {customTextures.map((tex) => {
                  const active = customConfig.activeId === tex.id;
                  return (
                    <div
                      key={tex.id}
                      className={cn(
                        "group flex h-8 shrink-0 items-center gap-1.5 rounded-[3px] border pl-1.5 pr-1 text-[12px] transition-colors",
                        active
                          ? "border-klein bg-klein/[0.07] font-medium text-klein"
                          : "border-ink/[0.1] bg-paper/75 text-ink/72 hover:border-ink/25",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setCustomConfig((prev) => ({
                            ...prev,
                            activeId: prev.activeId === tex.id ? null : tex.id,
                          }))
                        }
                        className="flex h-full items-center gap-1.5 whitespace-nowrap pr-1"
                        title={tex.name}
                      >
                        <img
                          src={tex.dataUrl}
                          alt=""
                          className={cn(
                            "h-4 w-3 shrink-0 rounded-[1.5px] object-cover ring-1",
                            active ? "ring-klein/45" : "ring-ink/18",
                          )}
                        />
                        <span className="max-w-[78px] truncate">{tex.name}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`删除贴图 ${tex.name}`}
                        title="删除这张贴图"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeCustomTexture(tex.id);
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded-[2px] text-ink/40 transition-colors hover:bg-ink/[0.08] hover:text-ink"
                      >
                        <CloseIcon size={10} />
                      </button>
                    </div>
                  );
                })}
              </>
            ) : (
              <span className="whitespace-nowrap pl-1 text-[11.5px] text-ink/45">
                可上传或拖入你的镭射 / 纹理图，与上方预设材质自由叠加，或把上方设为“关闭”单独使用
              </span>
            )}
          </div>
        </div>

        {/* Custom Texture Controls: Mapping, Blend Mode, Intensity */}
        {activeCustomTexture && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-dashed border-ink/[0.08] pt-2.5">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 text-[11.5px] tracking-[0.04em] text-ink/52">
                  受光
                </span>
                <div className="inline-flex rounded-[3px] border border-ink/12 bg-paper p-0.5">
                  {CUSTOM_MAPPING_OPTIONS.map((opt) => {
                    const active = customConfig.mapping === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.title}
                        onClick={() =>
                          setCustomConfig((prev) => ({ ...prev, mapping: opt.id }))
                        }
                        className={cn(
                          "rounded-[2px] px-2 py-1 text-[11.5px] whitespace-nowrap transition-colors",
                          active
                            ? "bg-klein text-white font-medium"
                            : "text-ink/65 hover:text-ink",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <BlendModeDropdown
                value={customConfig.blendMode}
                onChange={(next) =>
                  setCustomConfig((prev) => ({
                    ...prev,
                    blendMode:
                      next === "auto"
                        ? DEFAULT_CUSTOM_TEXTURE_CONFIG.blendMode
                        : next,
                  }))
                }
                includeAuto={false}
                label="贴图混合"
              />
            </div>

            <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-initial">
              <label
                htmlFor="gallery-custom-texture-intensity"
                className="shrink-0 text-[11.5px] tracking-[0.04em] text-ink/52"
              >
                贴图浓度
              </label>
              <input
                id="gallery-custom-texture-intensity"
                type="range"
                min={0}
                max={100}
                value={customConfig.intensity}
                onChange={(event) =>
                  setCustomConfig((prev) => ({
                    ...prev,
                    intensity: Number(event.target.value),
                  }))
                }
                style={{ "--pct": `${customConfig.intensity}%` } as CSSProperties}
                className="xj-range-slim w-28 cursor-pointer sm:w-40"
              />
              <span className="w-9 shrink-0 text-right font-display text-[12px] tabular-nums text-klein">
                {customConfig.intensity}%
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
