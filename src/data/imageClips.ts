export type ClipTag = "手写台词" | "书摘截图" | "电影画面" | "随拍灵感";

export const CLIP_TAGS: ClipTag[] = ["手写台词", "书摘截图", "电影画面", "随拍灵感"];

export interface ImageClip {
  id: string;
  src: string;
  caption: string;
  source: string;
  tag: ClipTag;
  date: string;
  favorite: boolean;
  aspectRatio?: number;
}

const CLIPS_STORAGE_KEY = "xiaoju.image_clips.v1";

export function isSafeImageSource(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|bmp|avif);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function loadImageClips(): ImageClip[] {
  try {
    const raw = window.localStorage.getItem(CLIPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ImageClip =>
        Boolean(item) &&
        typeof (item as ImageClip).id === "string" &&
        typeof (item as ImageClip).src === "string" &&
        isSafeImageSource((item as ImageClip).src),
    );
  } catch {
    return [];
  }
}

export function saveImageClips(clips: ImageClip[]): boolean {
  try {
    window.localStorage.setItem(CLIPS_STORAGE_KEY, JSON.stringify(clips));
    return true;
  } catch {
    return false;
  }
}

export function optimizeImageFile(
  file: File,
  maxDim = 1600,
  quality = 0.86,
): Promise<{ dataUrl: string; aspectRatio: number }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("请选择图片文件"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawUrl) {
        reject(new Error("读取图片失败"));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("图片格式不支持"));
      img.onload = () => {
        const w = img.naturalWidth || 1000;
        const h = img.naturalHeight || 1000;
        const aspectRatio = w / Math.max(h, 1);

        // Keep modest files as-is if already compact
        if (w <= maxDim && h <= maxDim && file.size <= 380 * 1024) {
          resolve({ dataUrl: rawUrl, aspectRatio });
          return;
        }

        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ dataUrl: rawUrl, aspectRatio });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve({ dataUrl: compressed, aspectRatio });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
