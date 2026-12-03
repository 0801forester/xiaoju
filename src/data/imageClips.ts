import { formatShortDate } from "../utils/date";
import { saveMediaBlob } from "../utils/mediaStore";

export type ClipTag = "手写台词" | "书摘截图" | "电影画面" | "随拍灵感";
export type ClipMediaType = "image" | "gif" | "video";

export const CLIP_TAGS: ClipTag[] = ["手写台词", "书摘截图", "电影画面", "随拍灵感"];

export interface ImageClip {
  id: string;
  src: string;
  mediaType?: ClipMediaType;
  caption: string;
  source: string;
  tag: ClipTag;
  date: string;
  capturedAt?: string;
  dimensions?: string;
  duration?: number;
  fileSizeLabel?: string;
  favorite: boolean;
  aspectRatio?: number;
}

const CLIPS_STORAGE_KEY = "xiaoju.image_clips.v1";

export function isSafeImageSource(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("idb://") && trimmed.length > 6) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif|bmp|avif);base64,/i.test(trimmed)) {
    return true;
  }
  if (/^data:video\/(mp4|webm|ogg|quicktime);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function detectMediaTypeFromUrl(url: string, clipTypeHint?: ClipMediaType): ClipMediaType {
  if (clipTypeHint) return clipTypeHint;
  const lower = url.toLowerCase();
  if (
    lower.startsWith("data:video/") ||
    /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(lower)
  ) {
    return "video";
  }
  if (lower.startsWith("data:image/gif") || /\.gif(\?|#|$)/i.test(lower)) {
    return "gif";
  }
  return "image";
}

export function detectMediaTypeFromFile(file: File): ClipMediaType | null {
  const name = file.name.toLowerCase();
  if (
    file.type.startsWith("video/") ||
    /\.(mp4|webm|mov|m4v|ogg|ogv)$/i.test(name)
  ) {
    return "video";
  }
  if (file.type === "image/gif" || name.endsWith(".gif")) {
    return "gif";
  }
  if (
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|webp|bmp|avif)$/i.test(name)
  ) {
    return "image";
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatFullTimestamp(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

export function inferSourceFromFile(file: File): string {
  const base = file.name.replace(/\.[^.]+$/, "").trim();
  const lower = base.toLowerCase();

  if (/xhs|xiaohongshu|小红书/.test(lower)) return "小红书收集";
  if (/weibo|微博/.test(lower)) return "微博收集";
  if (/douban|豆瓣/.test(lower)) return "豆瓣收集";
  if (/pinterest|pinimg/.test(lower)) return "Pinterest";
  if (/instagram|ig_/.test(lower)) return "Instagram";
  if (/wechat|wx_camera|mmexport|微信/.test(lower)) return "微信保存";
  if (/bilibili|b站/.test(lower)) return "Bilibili";
  if (/screenshot|screen_shot|截屏|屏幕截图/.test(lower)) return "屏幕截图";

  // Clean up meaningless raw camera timestamps like IMG_20261201_123456
  const cleaned = base
    .replace(/^(img|dsc|pxl|vid|mov|mmexport|wx_camera|screenshot)[-_ ]*/i, "")
    .replace(/\d{8,}/g, "")
    .replace(/[_-]+/g, " ")
    .trim();

  if (cleaned.length >= 2 && cleaned.length <= 28) {
    return cleaned;
  }
  return file.type.startsWith("video/") ? "本地视频片段" : "本地相册导入";
}

export function inferSourceFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("xiaohongshu") || host.includes("xhscdn")) return "小红书";
    if (host.includes("weibo") || host.includes("sinaimg")) return "微博";
    if (host.includes("douban")) return "豆瓣";
    if (host.includes("pinimg") || host.includes("pinterest")) return "Pinterest";
    if (host.includes("instagram") || host.includes("cdninstagram")) return "Instagram";
    if (host.includes("bilibili") || host.includes("hdslb")) return "Bilibili";
    return host;
  } catch {
    return "网页链接";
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

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取文件失败"));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("读取文件失败"));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(file);
  });
}

function probeImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("图片格式不支持"));
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 1000,
        height: img.naturalHeight || 1000,
      });
    };
    img.src = url;
  });
}

function probeVideoMetadata(
  file: File,
): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    const finish = (meta: { width: number; height: number; duration: number }) => {
      URL.revokeObjectURL(url);
      resolve(meta);
    };
    video.onloadedmetadata = () => {
      finish({
        width: video.videoWidth || 1280,
        height: video.videoHeight || 720,
        duration: Number.isFinite(video.duration) ? Math.round(video.duration) : 0,
      });
    };
    video.onerror = () => {
      finish({ width: 1280, height: 720, duration: 0 });
    };
    video.src = url;
  });
}

export interface ImportedMediaPayload {
  src: string;
  mediaType: ClipMediaType;
  aspectRatio: number;
  dimensions: string;
  duration?: number;
  fileSizeLabel: string;
  autoDate: string;
  autoCapturedAt: string;
  autoSource: string;
}

export async function importMediaFile(
  file: File,
  clipId: string,
  maxDim = 1600,
  quality = 0.86,
): Promise<ImportedMediaPayload> {
  const mediaType = detectMediaTypeFromFile(file);
  if (!mediaType) {
    throw new Error("不支持的媒体格式");
  }

  const fileDate = file.lastModified ? new Date(file.lastModified) : new Date();
  const autoDate = formatShortDate(fileDate);
  const autoCapturedAt = formatFullTimestamp(fileDate);
  const autoSource = inferSourceFromFile(file);
  const fileSizeLabel = formatFileSize(file.size);

  if (mediaType === "video") {
    const meta = await probeVideoMetadata(file);
    const stored = await saveMediaBlob(clipId, file);
    if (!stored) {
      throw new Error("本地视频存储空间不足");
    }
    return {
      src: `idb://${clipId}`,
      mediaType: "video",
      aspectRatio: meta.width / Math.max(meta.height, 1),
      dimensions: `${meta.width} × ${meta.height}`,
      duration: meta.duration,
      fileSizeLabel,
      autoDate,
      autoCapturedAt,
      autoSource,
    };
  }

  if (mediaType === "gif") {
    const tempUrl = URL.createObjectURL(file);
    let width = 800;
    let height = 800;
    try {
      const dims = await probeImageDimensions(tempUrl);
      width = dims.width;
      height = dims.height;
    } catch {
      // Keep fallback dimensions
    } finally {
      URL.revokeObjectURL(tempUrl);
    }

    // Preserve animated GIF frames cleanly without flattening onto canvas
    if (file.size > 280 * 1024) {
      const stored = await saveMediaBlob(clipId, file);
      if (stored) {
        return {
          src: `idb://${clipId}`,
          mediaType: "gif",
          aspectRatio: width / Math.max(height, 1),
          dimensions: `${width} × ${height}`,
          fileSizeLabel,
          autoDate,
          autoCapturedAt,
          autoSource,
        };
      }
    }

    const rawUrl = await readAsDataUrl(file);
    return {
      src: rawUrl,
      mediaType: "gif",
      aspectRatio: width / Math.max(height, 1),
      dimensions: `${width} × ${height}`,
      fileSizeLabel,
      autoDate,
      autoCapturedAt,
      autoSource,
    };
  }

  // Standard static image
  const rawUrl = await readAsDataUrl(file);
  const { width, height } = await probeImageDimensions(rawUrl);
  const aspectRatio = width / Math.max(height, 1);
  const dimensions = `${width} × ${height}`;

  if (width <= maxDim && height <= maxDim && file.size <= 380 * 1024) {
    return {
      src: rawUrl,
      mediaType: "image",
      aspectRatio,
      dimensions,
      fileSizeLabel,
      autoDate,
      autoCapturedAt,
      autoSource,
    };
  }

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("图片解码失败"));
    img.src = rawUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      src: rawUrl,
      mediaType: "image",
      aspectRatio,
      dimensions,
      fileSizeLabel,
      autoDate,
      autoCapturedAt,
      autoSource,
    };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const compressed = canvas.toDataURL("image/jpeg", quality);
  return {
    src: compressed,
    mediaType: "image",
    aspectRatio,
    dimensions: `${targetW} × ${targetH}`,
    fileSizeLabel,
    autoDate,
    autoCapturedAt,
    autoSource,
  };
}
