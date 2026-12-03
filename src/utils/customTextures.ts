import { useCallback, useEffect, useState } from "react";
import type { HoloBlendModeId } from "./holo";

export type CustomTextureMapping = "flow" | "spotlight" | "tile";

export interface CustomHoloTexture {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

export interface CustomTextureConfig {
  activeId: string | null;
  blendMode: Exclude<HoloBlendModeId, "auto">;
  intensity: number; // 0 - 100
  mapping: CustomTextureMapping;
}

export const DEFAULT_CUSTOM_TEXTURE_CONFIG: CustomTextureConfig = {
  activeId: null,
  blendMode: "overlay",
  intensity: 82,
  mapping: "flow",
};

const DB_NAME = "xiaoju_custom_textures_v1";
const STORE_NAME = "textures";
const CONFIG_STORAGE_KEY = "xiaoju.custom_texture_config.v1";
const TEXTURES_CHANGE_EVENT = "xiaoju:custom-textures-change";
const CONFIG_CHANGE_EVENT = "xiaoju:custom-texture-config-change";

let cachedTextures: CustomHoloTexture[] | null = null;
let loadPromise: Promise<CustomHoloTexture[]> | null = null;

function openTextureDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function readAllTexturesFromDb(): Promise<CustomHoloTexture[]> {
  try {
    const db = await openTextureDb();
    return await new Promise<CustomHoloTexture[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as CustomHoloTexture[]) || [];
        items.sort((a, b) => a.createdAt - b.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error("Failed to read textures"));
    });
  } catch {
    return [];
  }
}

async function putTextureInDb(item: CustomHoloTexture): Promise<void> {
  const db = await openTextureDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to save texture"));
  });
}

async function deleteTextureFromDb(id: string): Promise<void> {
  const db = await openTextureDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to delete texture"));
  });
}

function notifyTexturesChanged(next: CustomHoloTexture[]): void {
  cachedTextures = next;
  try {
    window.dispatchEvent(new CustomEvent<CustomHoloTexture[]>(TEXTURES_CHANGE_EVENT, { detail: next }));
  } catch {
    // Ignore event dispatch error
  }
}

export async function ensureCustomTexturesLoaded(): Promise<CustomHoloTexture[]> {
  if (cachedTextures !== null) return cachedTextures;
  if (!loadPromise) {
    loadPromise = readAllTexturesFromDb().then((items) => {
      cachedTextures = items;
      loadPromise = null;
      return items;
    });
  }
  return loadPromise;
}

/**
 * Resize overly large texture photos to keep GPU compositing & IndexedDB fast
 * while preserving PNG transparency when present.
 */
export function processTextureFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxSide = 1600;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h || (w <= maxSide && h <= maxSide && file.size <= 1.2 * 1024 * 1024)) {
          resolve(rawUrl);
          return;
        }
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const keepPng = file.type === "image/png" || file.type === "image/webp";
        const mime = keepPng ? "image/webp" : "image/jpeg";
        try {
          resolve(canvas.toDataURL(mime, 0.9));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function addCustomTextureFile(file: File): Promise<CustomHoloTexture> {
  const dataUrl = await processTextureFile(file);
  const cleanName =
    file.name.replace(/\.[^/.]+$/, "").trim().slice(0, 18) || "自定义贴图";
  const item: CustomHoloTexture = {
    id: `tex_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    dataUrl,
    createdAt: Date.now(),
  };
  await putTextureInDb(item);
  const current = await ensureCustomTexturesLoaded();
  const next = [...current.filter((t) => t.id !== item.id), item];
  notifyTexturesChanged(next);
  return item;
}

export async function removeCustomTexture(id: string): Promise<void> {
  await deleteTextureFromDb(id);
  const current = await ensureCustomTexturesLoaded();
  const next = current.filter((t) => t.id !== id);
  notifyTexturesChanged(next);

  const cfg = readCustomTextureConfig();
  if (cfg.activeId === id) {
    writeCustomTextureConfig({
      ...cfg,
      activeId: next.length > 0 ? next[next.length - 1].id : null,
    });
  }
}

export function readCustomTextureConfig(): CustomTextureConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return {
        activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,
        blendMode:
          typeof parsed.blendMode === "string" && parsed.blendMode !== "auto"
            ? (parsed.blendMode as Exclude<HoloBlendModeId, "auto">)
            : DEFAULT_CUSTOM_TEXTURE_CONFIG.blendMode,
        intensity:
          typeof parsed.intensity === "number" && Number.isFinite(parsed.intensity)
            ? Math.max(0, Math.min(100, Math.round(parsed.intensity)))
            : DEFAULT_CUSTOM_TEXTURE_CONFIG.intensity,
        mapping:
          parsed.mapping === "flow" || parsed.mapping === "spotlight" || parsed.mapping === "tile"
            ? parsed.mapping
            : DEFAULT_CUSTOM_TEXTURE_CONFIG.mapping,
      };
    }
  } catch {
    // Ignore read error
  }
  return DEFAULT_CUSTOM_TEXTURE_CONFIG;
}

export function writeCustomTextureConfig(next: CustomTextureConfig): void {
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  try {
    window.dispatchEvent(new CustomEvent<CustomTextureConfig>(CONFIG_CHANGE_EVENT, { detail: next }));
  } catch {
    // Ignore event error
  }
}

export function useCustomTextures(): CustomHoloTexture[] {
  const [textures, setTextures] = useState<CustomHoloTexture[]>(() => cachedTextures ?? []);

  useEffect(() => {
    let active = true;
    ensureCustomTexturesLoaded().then((items) => {
      if (active) setTextures(items);
    });
    const onCustom = (event: Event) => {
      const custom = event as CustomEvent<CustomHoloTexture[]>;
      if (Array.isArray(custom.detail)) {
        setTextures(custom.detail);
      }
    };
    window.addEventListener(TEXTURES_CHANGE_EVENT, onCustom);
    return () => {
      active = false;
      window.removeEventListener(TEXTURES_CHANGE_EVENT, onCustom);
    };
  }, []);

  return textures;
}

export function useCustomTextureConfig(): [
  CustomTextureConfig,
  (updater: CustomTextureConfig | ((prev: CustomTextureConfig) => CustomTextureConfig)) => void,
] {
  const [config, setConfigState] = useState<CustomTextureConfig>(readCustomTextureConfig);

  useEffect(() => {
    const onCustom = (event: Event) => {
      const custom = event as CustomEvent<CustomTextureConfig>;
      if (custom.detail) setConfigState(custom.detail);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONFIG_STORAGE_KEY) {
        setConfigState(readCustomTextureConfig());
      }
    };
    window.addEventListener(CONFIG_CHANGE_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CONFIG_CHANGE_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const updateConfig = useCallback(
    (updater: CustomTextureConfig | ((prev: CustomTextureConfig) => CustomTextureConfig)) => {
      const current = readCustomTextureConfig();
      const next = typeof updater === "function" ? updater(current) : updater;
      setConfigState(next);
      writeCustomTextureConfig(next);
    },
    [],
  );

  return [config, updateConfig];
}
