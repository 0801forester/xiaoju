import { useCallback, useEffect, useState } from "react";

export type HoloPresetId =
  | "silk"
  | "aurora"
  | "diamond"
  | "glitter"
  | "vivid"
  | "pastel"
  | "rainbow"
  | "black"
  | "none";

export interface HoloPresetMeta {
  id: HoloPresetId;
  label: string;
  zhLabel: string;
  description: string;
  swatchBg: string;
}

export const HOLO_PRESETS: HoloPresetMeta[] = [
  {
    id: "silk",
    label: "Silk",
    zhLabel: "液态银丝",
    description: "流动金属丝绸光泽，随角度柔和起伏",
    swatchBg: "linear-gradient(135deg, #d7e1ec 0%, #f5f7fa 42%, #b7cadf 72%, #e6d7e4 100%)",
  },
  {
    id: "aurora",
    label: "Aurora",
    zhLabel: "极光虹带",
    description: "纵向游动的饱满虹彩极光光谱",
    swatchBg: "linear-gradient(180deg, #5eead4 0%, #38bdf8 28%, #f472b6 62%, #facc15 100%)",
  },
  {
    id: "diamond",
    label: "Diamond",
    zhLabel: "碎钻棱镜",
    description: "几何三角切面折射，随倾角闪烁星斑",
    swatchBg:
      "conic-gradient(from 45deg, #c4b5fd, #67e8f9, #fde68a, #f9a8d4, #93c5fd, #c4b5fd)",
  },
  {
    id: "glitter",
    label: "Glitter",
    zhLabel: "星砂细闪",
    description: "高密微粒星尘银闪，聚光处颗粒跳动",
    swatchBg: "linear-gradient(135deg, #a1a1aa 0%, #f4f4f5 38%, #d8b4fe 70%, #71717a 100%)",
  },
  {
    id: "vivid",
    label: "Vivid",
    zhLabel: "流体热浪",
    description: "高饱和油膜流体炫彩，光感浓烈",
    swatchBg: "linear-gradient(125deg, #fb7185 0%, #facc15 32%, #34d399 64%, #38bdf8 100%)",
  },
  {
    id: "pastel",
    label: "Pastel",
    zhLabel: "粉彩珠光",
    description: "温柔奶昔珍珠虹晕，清透浪漫",
    swatchBg: "linear-gradient(135deg, #fbcfe8 0%, #bae6fd 45%, #ddd6fe 78%, #fef3c7 100%)",
  },
  {
    id: "rainbow",
    label: "Rainbow",
    zhLabel: "斜向彩光",
    description: "经典斜切彩虹光柱与细微星尘",
    swatchBg: "linear-gradient(135deg, #60a5fa 0%, #f472b6 38%, #fde047 72%, #34d399 100%)",
  },
  {
    id: "black",
    label: "Black",
    zhLabel: "黑曜流金",
    description: "深邃暗曜基底，光束掠过时浮现冷冽虹光",
    swatchBg: "radial-gradient(circle at 35% 35%, #52525b 0%, #18181b 68%, #09090b 100%)",
  },
  {
    id: "none",
    label: "Matte",
    zhLabel: "素面关闭",
    description: "纯纸张触感，关闭卡面镭射层",
    swatchBg: "linear-gradient(135deg, #f4f3ef 0%, #e7e5df 100%)",
  },
];

const HOLO_STORAGE_KEY = "xiaoju.holo_preset.v1";
const HOLO_CHANGE_EVENT = "xiaoju:holo-preset-change";

const VALID_PRESETS = new Set<HoloPresetId>(HOLO_PRESETS.map((p) => p.id));

export function readStoredHoloPreset(): HoloPresetId {
  try {
    const raw = window.localStorage.getItem(HOLO_STORAGE_KEY);
    if (raw && VALID_PRESETS.has(raw as HoloPresetId)) {
      return raw as HoloPresetId;
    }
  } catch {
    // Ignore storage read failure
  }
  return "silk";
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
