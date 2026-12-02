import { resolveAspectCss, type Quote } from "./quotes";

export interface SpatialItem {
  id: string;
  quote: Quote;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  /** 空间深度系数（0.85 ~ 1.15），用于镜头平移时的轻微视差 */
  depth: number;
  focusScale?: number;
}

interface SpatialSlot {
  x: number;
  y: number;
  baseWidth: number;
  zIndex: number;
  depth: number;
  focusScale?: number;
}

// 带有轻微交错与轻度叠压的策展坐标槽位（保留整体留白与前后层次）
const CURATED_SLOTS: SpatialSlot[] = [
  { x: 180, y: 150, baseWidth: 340, zIndex: 2, depth: 0.93, focusScale: 0.98 },
  { x: 465, y: 315, baseWidth: 295, zIndex: 4, depth: 1.09, focusScale: 1.0 },
  { x: 960, y: 140, baseWidth: 390, zIndex: 3, depth: 1.03, focusScale: 0.98 },
  { x: 1285, y: 290, baseWidth: 310, zIndex: 1, depth: 0.87, focusScale: 1.0 },
  { x: 640, y: 740, baseWidth: 350, zIndex: 5, depth: 1.14, focusScale: 0.98 },
  { x: 930, y: 845, baseWidth: 315, zIndex: 3, depth: 0.96, focusScale: 1.0 },
  { x: 1690, y: 610, baseWidth: 335, zIndex: 4, depth: 1.06, focusScale: 0.98 },
  { x: 1965, y: 740, baseWidth: 290, zIndex: 2, depth: 0.9, focusScale: 1.0 },
  { x: 190, y: 690, baseWidth: 300, zIndex: 2, depth: 0.91, focusScale: 1.0 },
  { x: 1640, y: 160, baseWidth: 320, zIndex: 5, depth: 1.12, focusScale: 0.98 },
];

function parseAspectRatio(css: string): number {
  const parts = css.split("/").map((p) => Number.parseFloat(p.trim()));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[1] > 0) {
    return parts[0] / parts[1];
  }
  return 0.8;
}

export function buildSpatialItems(quotes: Quote[]): SpatialItem[] {
  return quotes.map((quote, index) => {
    const ratio = parseAspectRatio(resolveAspectCss(quote));
    let slot: SpatialSlot;

    if (index < CURATED_SLOTS.length) {
      slot = CURATED_SLOTS[index];
    } else {
      const extraIdx = index - CURATED_SLOTS.length;
      const ring = Math.floor(extraIdx / 4) + 1;
      const col = extraIdx % 4;
      const offsetShift = col % 2 === 0 ? -36 : 42;
      slot = {
        x: 240 + col * 480 + offsetShift,
        y: 1180 + (ring - 1) * 440 + (col % 2 === 1 ? 85 : 0),
        baseWidth: [315, 345, 290, 330][col % 4],
        zIndex: (index % 5) + 1,
        depth: Number((0.86 + ((index * 7) % 10) * 0.03).toFixed(2)),
        focusScale: 0.98,
      };
    }

    // 针对宽屏比例略微放大基准宽，保持视觉分量均衡
    const width =
      ratio >= 1.4
        ? Math.round(slot.baseWidth * 1.18)
        : ratio <= 0.65
          ? Math.round(slot.baseWidth * 0.82)
          : slot.baseWidth;
    const height = Math.round(width / ratio);

    return {
      id: quote.id,
      quote,
      x: slot.x,
      y: slot.y,
      width,
      height,
      zIndex: slot.zIndex,
      depth: Math.max(0.85, Math.min(1.15, slot.depth)),
      focusScale: slot.focusScale ?? 1,
    };
  });
}
