import { useCallback, useEffect, useState } from "react";

export type HoloPresetId =
  | "starburst"
  | "flakes"
  | "diamond"
  | "whitegold"
  | "platinum"
  | "silk"
  | "aurora"
  | "black"
  | "none";

export type HoloBlendModeId =
  | "auto"
  | "normal"
  | "darken"
  | "multiply"
  | "color-burn"
  | "lighten"
  | "screen"
  | "color-dodge"
  | "plus-lighter"
  | "overlay"
  | "soft-light"
  | "hard-light"
  | "difference"
  | "exclusion"
  | "hue"
  | "saturation"
  | "color"
  | "luminosity";

export interface HoloPresetMeta {
  id: HoloPresetId;
  label: string;
  zhLabel: string;
  description: string;
  swatchBg: string;
}

export interface HoloBlendModeMeta {
  id: HoloBlendModeId;
  zhLabel: string;
  enLabel: string;
  group: "default" | "normal" | "darken" | "lighten" | "contrast" | "compare" | "component";
}

export const HOLO_PRESETS: HoloPresetMeta[] = [
  {
    id: "starburst",
    label: "Starburst",
    zhLabel: "星芒压纹",
    description: "放射状压纹卡基，色散光线咬合微雕纹理折射",
    swatchBg:
      "conic-gradient(from 0deg, #93c5fd, #f9a8d4, #fde68a, #6ee7b7, #a5b4fc, #93c5fd)",
  },
  {
    id: "flakes",
    label: "Flakes",
    zhLabel: "星沙碎箔",
    description: "不规则立体碎箔微晶镶嵌，随角度点亮虹彩亮片",
    swatchBg:
      "linear-gradient(135deg, #d8b4fe 0%, #93c5fd 35%, #fbcfe8 68%, #fef08a 100%)",
  },
  {
    id: "diamond",
    label: "Diamond",
    zhLabel: "钻石切面",
    description: "高精度宝石棱镜切割面，倾角激发火彩锐利闪烁",
    swatchBg:
      "linear-gradient(145deg, #e0f2fe 0%, #f5d0fe 32%, #cffafe 65%, #fef9c3 100%)",
  },
  {
    id: "whitegold",
    label: "White Gold",
    zhLabel: "白金卡牌",
    description: "温润象牙白金珠光漆面，内嵌香槟金丝框与缎面高光",
    swatchBg:
      "linear-gradient(135deg, #faf6eb 0%, #fffdf9 42%, #eadcc0 72%, #f7f1e3 100%)",
  },
  {
    id: "platinum",
    label: "Platinum",
    zhLabel: "铂金卡牌",
    description: "冷冽拉丝钛铂金属合金质感，高反差冷调锐利反射",
    swatchBg:
      "linear-gradient(135deg, #cfd6df 0%, #f8fafc 40%, #9aa5b5 72%, #e2e8f0 100%)",
  },
  {
    id: "silk",
    label: "Silk",
    zhLabel: "液态银丝",
    description: "流动金属丝绸波纹，整卡掠光平滑过渡",
    swatchBg: "linear-gradient(135deg, #d7e1ec 0%, #f5f7fa 42%, #b7cadf 72%, #e6d7e4 100%)",
  },
  {
    id: "aurora",
    label: "Aurora",
    zhLabel: "极光虹带",
    description: "深邃宽幅全息光谱带，随倾斜角整面流动",
    swatchBg: "linear-gradient(180deg, #5eead4 0%, #38bdf8 28%, #f472b6 62%, #facc15 100%)",
  },
  {
    id: "black",
    label: "Obsidian",
    zhLabel: "黑曜流金",
    description: "深邃暗曜磨砂基底，倾斜掠光时隐现冷冽暗虹",
    swatchBg: "radial-gradient(circle at 35% 35%, #52525b 0%, #18181b 68%, #09090b 100%)",
  },
  {
    id: "none",
    label: "Matte",
    zhLabel: "关闭",
    description: "纯纸张触感，关闭卡面镭射层",
    swatchBg: "linear-gradient(135deg, #f4f3ef 0%, #e7e5df 100%)",
  },
];

export const HOLO_BLEND_MODES: HoloBlendModeMeta[] = [
  { id: "auto", zhLabel: "默认匹配", enLabel: "Auto", group: "default" },
  { id: "normal", zhLabel: "正常", enLabel: "Normal", group: "normal" },
  { id: "darken", zhLabel: "变暗", enLabel: "Darken", group: "darken" },
  { id: "multiply", zhLabel: "正片叠底", enLabel: "Multiply", group: "darken" },
  { id: "color-burn", zhLabel: "颜色加深", enLabel: "Color Burn", group: "darken" },
  { id: "lighten", zhLabel: "变亮", enLabel: "Lighten", group: "lighten" },
  { id: "screen", zhLabel: "滤色", enLabel: "Screen", group: "lighten" },
  { id: "color-dodge", zhLabel: "颜色减淡", enLabel: "Color Dodge", group: "lighten" },
  { id: "plus-lighter", zhLabel: "线性减淡(添加)", enLabel: "Linear Dodge", group: "lighten" },
  { id: "overlay", zhLabel: "叠加", enLabel: "Overlay", group: "contrast" },
  { id: "soft-light", zhLabel: "柔光", enLabel: "Soft Light", group: "contrast" },
  { id: "hard-light", zhLabel: "强光", enLabel: "Hard Light", group: "contrast" },
  { id: "difference", zhLabel: "差值", enLabel: "Difference", group: "compare" },
  { id: "exclusion", zhLabel: "排除", enLabel: "Exclusion", group: "compare" },
  { id: "hue", zhLabel: "色相", enLabel: "Hue", group: "component" },
  { id: "saturation", zhLabel: "饱和度", enLabel: "Saturation", group: "component" },
  { id: "color", zhLabel: "颜色", enLabel: "Color", group: "component" },
  { id: "luminosity", zhLabel: "明度", enLabel: "Luminosity", group: "component" },
];

const LEGACY_PRESET_MAP: Record<string, HoloPresetId> = {
  glitter: "flakes",
  vivid: "aurora",
  pastel: "silk",
  frosted: "silk",
  rainbow: "diamond",
};

const HOLO_STORAGE_KEY = "xiaoju.holo_preset.v1";
const HOLO_CHANGE_EVENT = "xiaoju:holo-preset-change";

const HOLO_INTENSITY_KEY = "xiaoju.holo_intensity.v1";
const HOLO_INTENSITY_EVENT = "xiaoju:holo-intensity-change";
export const DEFAULT_HOLO_INTENSITY = 72;

const HOLO_BLEND_KEY = "xiaoju.holo_blend.v1";
const HOLO_BLEND_EVENT = "xiaoju:holo-blend-change";

const VALID_PRESETS = new Set<HoloPresetId>(HOLO_PRESETS.map((p) => p.id));
const VALID_BLENDS = new Set<HoloBlendModeId>(HOLO_BLEND_MODES.map((m) => m.id));

export function readStoredHoloPreset(): HoloPresetId {
  try {
    const raw = window.localStorage.getItem(HOLO_STORAGE_KEY);
    if (raw) {
      if (VALID_PRESETS.has(raw as HoloPresetId)) {
        return raw as HoloPresetId;
      }
      if (raw in LEGACY_PRESET_MAP) {
        return LEGACY_PRESET_MAP[raw];
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return "starburst";
}

export function writeStoredHoloPreset(preset: HoloPresetId): void {
  try {
    window.localStorage.setItem(HOLO_STORAGE_KEY, preset);
  } catch {
    // Ignore storage write failure
  }
  try {
    window.dispatchEvent(new CustomEvent<HoloPresetId>(HOLO_CHANGE_EVENT, { detail: preset }));
  } catch {
    // Ignore custom event dispatch error
  }
}

export function useHoloPreset(): [HoloPresetId, (next: HoloPresetId) => void] {
  const [preset, setPresetState] = useState<HoloPresetId>(readStoredHoloPreset);

  useEffect(() => {
    const onCustom = (event: Event) => {
      const custom = event as CustomEvent<HoloPresetId>;
      if (custom.detail && VALID_PRESETS.has(custom.detail)) {
        setPresetState(custom.detail);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === HOLO_STORAGE_KEY) {
        setPresetState(readStoredHoloPreset());
      }
    };
    window.addEventListener(HOLO_CHANGE_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(HOLO_CHANGE_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setPreset = useCallback((next: HoloPresetId) => {
    setPresetState(next);
    writeStoredHoloPreset(next);
  }, []);

  return [preset, setPreset];
}

export function readStoredHoloIntensity(): number {
  try {
    const raw = window.localStorage.getItem(HOLO_INTENSITY_KEY);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) {
        return Math.max(0, Math.min(100, Math.round(n)));
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return DEFAULT_HOLO_INTENSITY;
}

export function writeStoredHoloIntensity(intensity: number): void {
  const clamped = Math.max(0, Math.min(100, Math.round(intensity)));
  try {
    window.localStorage.setItem(HOLO_INTENSITY_KEY, String(clamped));
  } catch {
    // Ignore storage write failure
  }
  try {
    window.dispatchEvent(
      new CustomEvent<number>(HOLO_INTENSITY_EVENT, { detail: clamped }),
    );
  } catch {
    // Ignore custom event dispatch error
  }
}

export function useHoloIntensity(): [number, (next: number) => void] {
  const [intensity, setIntensityState] = useState<number>(readStoredHoloIntensity);

  useEffect(() => {
    const onCustom = (event: Event) => {
      const custom = event as CustomEvent<number>;
      if (typeof custom.detail === "number" && Number.isFinite(custom.detail)) {
        setIntensityState(Math.max(0, Math.min(100, Math.round(custom.detail))));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === HOLO_INTENSITY_KEY) {
        setIntensityState(readStoredHoloIntensity());
      }
    };
    window.addEventListener(HOLO_INTENSITY_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(HOLO_INTENSITY_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setIntensity = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(next)));
    setIntensityState(clamped);
    writeStoredHoloIntensity(clamped);
  }, []);

  return [intensity, setIntensity];
}

export function readStoredHoloBlendMode(): HoloBlendModeId {
  try {
    const raw = window.localStorage.getItem(HOLO_BLEND_KEY);
    if (raw && VALID_BLENDS.has(raw as HoloBlendModeId)) {
      return raw as HoloBlendModeId;
    }
  } catch {
    // Ignore storage read failure
  }
  return "auto";
}

export function writeStoredHoloBlendMode(mode: HoloBlendModeId): void {
  try {
    window.localStorage.setItem(HOLO_BLEND_KEY, mode);
  } catch {
    // Ignore storage write failure
  }
  try {
    window.dispatchEvent(new CustomEvent<HoloBlendModeId>(HOLO_BLEND_EVENT, { detail: mode }));
  } catch {
    // Ignore custom event dispatch error
  }
}

export function useHoloBlendMode(): [HoloBlendModeId, (next: HoloBlendModeId) => void] {
  const [blendMode, setBlendModeState] = useState<HoloBlendModeId>(readStoredHoloBlendMode);

  useEffect(() => {
    const onCustom = (event: Event) => {
      const custom = event as CustomEvent<HoloBlendModeId>;
      if (custom.detail && VALID_BLENDS.has(custom.detail)) {
        setBlendModeState(custom.detail);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === HOLO_BLEND_KEY) {
        setBlendModeState(readStoredHoloBlendMode());
      }
    };
    window.addEventListener(HOLO_BLEND_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(HOLO_BLEND_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setBlendMode = useCallback((next: HoloBlendModeId) => {
    setBlendModeState(next);
    writeStoredHoloBlendMode(next);
  }, []);

  return [blendMode, setBlendMode];
}
