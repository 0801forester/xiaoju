import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Quote } from "../data/quotes";
import { detectMediaTypeFromUrl, type ImageClip } from "../data/imageClips";
import {
  buildSpatialClipItems,
  buildSpatialItems,
  type SpatialClipItem,
  type SpatialItem,
} from "../data/spatialItems";
import QuoteArtwork from "./QuoteArtwork";
import ClipMedia from "./ClipMedia";
import HoloCard from "./HoloCard";
import HoloPresetBar from "./HoloPresetBar";
import { cn } from "../utils/cn";
import {
  ArrowUpRightIcon,
  CardsIcon,
  EyeIcon,
  GridIcon,
  HomeIcon,
  LockIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  SpatialCanvasIcon,
  StarIcon,
} from "./icons";

export interface CameraState {
  x: number;
  y: number;
  scale: number;
}

type UnifiedSpatialNode =
  | {
      kind: "quote";
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
      zIndex: number;
      depth: number;
      focusScale: number;
      quote: Quote;
    }
  | {
      kind: "clip";
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
      zIndex: number;
      depth: number;
      focusScale: number;
      clip: ImageClip;
    };

interface SpatialCanvasProps {
  quotes?: Quote[];
  clips?: ImageClip[];
  onSwitchView: (nextView: "masonry" | "carousel") => void;
  onGoHome?: () => void;
  onEdit?: (quote: Quote) => void;
  onStar?: (quote: Quote) => void;
  onInspectClip?: (clip: ImageClip) => void;
  onToggleClipStar?: (clip: ImageClip) => void;
  onLock?: () => void;
  suspended?: boolean;
}

interface WorldBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

// Asymmetric editorial curve: gentle takeoff, long damped deceleration landing.
function solveCubicBezierY(t: number, p1x: number, p1y: number, p2x: number, p2y: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const sampleX = (u: number) =>
    3 * (1 - u) * (1 - u) * u * p1x + 3 * (1 - u) * u * u * p2x + u * u * u;
  const sampleDX = (u: number) =>
    3 * (1 - u) * (1 - u) * p1x + 6 * (1 - u) * u * (p2x - p1x) + 3 * u * u * (1 - p2x);
  const sampleY = (u: number) =>
    3 * (1 - u) * (1 - u) * u * p1y + 3 * (1 - u) * u * u * p2y + u * u * u;

  let u = t;
  for (let i = 0; i < 6; i++) {
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-6) break;
    u -= (sampleX(u) - t) / dx;
    u = Math.max(0, Math.min(1, u));
  }
  return sampleY(u);
}

function easeEditorial(t: number): number {
  return solveCubicBezierY(t, 0.28, 0.08, 0.14, 1);
}

function computeBounds(list: UnifiedSpatialNode[]): WorldBounds {
  if (list.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxX: 1200,
      maxY: 800,
      width: 1200,
      height: 800,
      centerX: 600,
      centerY: 400,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const item of list) {
    if (item.x < minX) minX = item.x;
    if (item.y < minY) minY = item.y;
    if (item.x + item.width > maxX) maxX = item.x + item.width;
    if (item.y + item.height > maxY) maxY = item.y + item.height;
  }

  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    centerX: minX + width / 2,
    centerY: minY + height / 2,
  };
}

function getOverviewCamera(bounds: WorldBounds, vw: number, vh: number): CameraState {
  const padX = vw < 640 ? 0.88 : 0.82;
  const padY = vh < 640 ? 0.76 : 0.78;
  const rawScale = Math.min((vw * padX) / bounds.width, (vh * padY) / bounds.height);
  const scale = Math.max(0.2, Math.min(0.95, rawScale));
  return {
    scale,
    x: vw / 2 - bounds.centerX * scale,
    y: vh / 2 - bounds.centerY * scale,
  };
}

function getRegionCamera(
  item: UnifiedSpatialNode,
  bounds: WorldBounds,
  vw: number,
  vh: number,
): CameraState {
  const overview = getOverviewCamera(bounds, vw, vh);
  const scale = Math.min(0.96, Math.max(overview.scale * 1.56, overview.scale + 0.18));
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  const blendX = cx * 0.82 + bounds.centerX * 0.18;
  const blendY = cy * 0.82 + bounds.centerY * 0.18;
  return {
    scale,
    x: vw / 2 - blendX * scale,
    y: vh / 2 - blendY * scale,
  };
}

function getFocusCamera(item: UnifiedSpatialNode, vw: number, vh: number): CameraState {
  const availW = vw < 640 ? vw * 0.88 : vw * 0.74;
  const availH = vw < 640 ? vh * 0.7 : vh * 0.78;
  const baseScale = Math.min(availW / item.width, availH / item.height);
  const scale = Math.min(3.2, baseScale * (item.focusScale ?? 1));
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  return {
    scale,
    x: vw / 2 - cx * scale,
    y: vh / 2 - cy * scale,
  };
}

// Restrained yet unmistakable multi-plane spatial parallax during pan & zoom
const PARALLAX_STRENGTH = 0.95;

export default function SpatialCanvas({
  quotes = [],
  clips,
  onSwitchView,
  onGoHome,
  onEdit,
  onStar,
  onInspectClip,
  onToggleClipStar,
  onLock,
  suspended = false,
}: SpatialCanvasProps) {
  const isClipsMode = Array.isArray(clips);

  const items = useMemo<UnifiedSpatialNode[]>(() => {
    if (clips) {
      return buildSpatialClipItems(clips).map((item: SpatialClipItem) => ({
        kind: "clip",
        id: item.id,
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height,
        zIndex: item.zIndex,
        depth: item.depth,
        focusScale: item.focusScale ?? 1,
        clip: item.clip,
      }));
    }
    return buildSpatialItems(quotes).map((item: SpatialItem) => ({
      kind: "quote",
      id: item.id,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      zIndex: item.zIndex,
      depth: item.depth,
      focusScale: item.focusScale ?? 1,
      quote: item.quote,
    }));
  }, [clips, quotes]);

  const bounds = useMemo(() => computeBounds(items), [items]);

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [autoTour, setAutoTour] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [brokenClipIds, setBrokenClipIds] = useState<Record<string, true>>({});

  const worldRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const itemsRef = useRef<UnifiedSpatialNode[]>(items);
  const overviewScaleRef = useRef<number>(
    getOverviewCamera(
      bounds,
      typeof window !== "undefined" ? window.innerWidth : 1440,
      typeof window !== "undefined" ? window.innerHeight : 900,
    ).scale,
  );

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const cameraRef = useRef<CameraState>(
    getOverviewCamera(
      bounds,
      typeof window !== "undefined" ? window.innerWidth : 1440,
      typeof window !== "undefined" ? window.innerHeight : 900,
    ),
  );

  // Unified RAF animation & drag inertia controller
  const animRef = useRef<{
    mode: "idle" | "tween" | "inertia";
    startTime: number;
    duration: number;
    startWx: number;
    startWy: number;
    startScale: number;
    targetWx: number;
    targetWy: number;
    targetScale: number;
    vx: number;
    vy: number;
    lastFrameTime: number;
  }>({
    mode: "idle",
    startTime: 0,
    duration: 1200,
    startWx: bounds.centerX,
    startWy: bounds.centerY,
    startScale: cameraRef.current.scale,
    targetWx: bounds.centerX,
    targetWy: bounds.centerY,
    targetScale: cameraRef.current.scale,
    vx: 0,
    vy: 0,
    lastFrameTime: 0,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    moved: boolean;
    vx: number;
    vy: number;
    cardId: string | null;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    moved: false,
    vx: 0,
    vy: 0,
    cardId: null,
  });

  const rafIdRef = useRef<number | null>(null);
  const tourTimersRef = useRef<number[]>([]);
  const tourIndexRef = useRef(0);
  const focusedIdRef = useRef<string | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: "", time: 0 });

  useEffect(() => {
    focusedIdRef.current = focusedId;
  }, [focusedId]);

  const applyCamera = useCallback((cam: CameraState) => {
    cameraRef.current = cam;
    if (worldRef.current) {
      worldRef.current.style.transform = `translate3d(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px, 0) scale(${cam.scale.toFixed(5)})`;
    }

    // Dynamic multi-plane depth parallax during pan & zoom:
    // Foreground cards (depth > 1) travel slightly faster across the viewport;
    // Background cards (depth < 1) trail gently behind.
    // Because focused card center settles to camCenter, its offset resolves cleanly to (0, 0).
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const vw = typeof window !== "undefined" ? window.innerWidth || 1440 : 1440;
    const vh = typeof window !== "undefined" ? window.innerHeight || 900 : 900;
    const camCenterX = (vw / 2 - cam.x) / cam.scale;
    const camCenterY = (vh / 2 - cam.y) / cam.scale;
    const baseOverview = Math.max(0.2, overviewScaleRef.current);
    const zoomRatio = Math.max(0, (cam.scale - baseOverview) / baseOverview);
    const zoomMultiplier = 1 + Math.min(0.6, zoomRatio * 0.42);

    for (const item of itemsRef.current) {
      const el = cardRefs.current[item.id];
      if (!el) continue;
      if (reduced || Math.abs(item.depth - 1) < 0.001) {
        el.style.transform = "translate3d(0px, 0px, 0)";
        continue;
      }
      const cardCx = item.x + item.width / 2;
      const cardCy = item.y + item.height / 2;
      const factor = (item.depth - 1) * PARALLAX_STRENGTH * zoomMultiplier;
      const px = (cardCx - camCenterX) * factor;
      const py = (cardCy - camCenterY) * factor;
      el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
    }
  }, []);

  const clearTourTimers = useCallback(() => {
    for (const id of tourTimersRef.current) {
      window.clearTimeout(id);
    }
    tourTimersRef.current = [];
  }, []);

  const pauseTour = useCallback(() => {
    clearTourTimers();
    setAutoTour((prev) => (prev ? false : prev));
  }, [clearTourTimers]);

  const clampCameraToBounds = useCallback(
    (cam: CameraState): CameraState => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const marginX = vw * 0.42;
      const marginY = vh * 0.42;
      const minCamX = marginX - bounds.maxX * cam.scale;
      const maxCamX = vw - marginX - bounds.minX * cam.scale;
      const minCamY = marginY - bounds.maxY * cam.scale;
      const maxCamY = vh - marginY - bounds.minY * cam.scale;

      return {
        scale: cam.scale,
        x:
          minCamX <= maxCamX
            ? Math.max(minCamX, Math.min(maxCamX, cam.x))
            : (minCamX + maxCamX) / 2,
        y:
          minCamY <= maxCamY
            ? Math.max(minCamY, Math.min(maxCamY, cam.y))
            : (minCamY + maxCamY) / 2,
      };
    },
    [bounds],
  );

  const stopMotionLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const startMotionLoop = useCallback(() => {
    if (rafIdRef.current !== null) return;

    const tick = (now: number) => {
      const anim = animRef.current;
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;

      if (anim.mode === "tween") {
        const elapsed = now - anim.startTime;
        const rawT = Math.min(1, Math.max(0, elapsed / Math.max(1, anim.duration)));
        const e = easeEditorial(rawT);

        const wx = anim.startWx + (anim.targetWx - anim.startWx) * e;
        const wy = anim.startWy + (anim.targetWy - anim.startWy) * e;
        const scale = anim.startScale * Math.pow(anim.targetScale / anim.startScale, e);

        applyCamera({
          scale,
          x: vw / 2 - wx * scale,
          y: vh / 2 - wy * scale,
        });

        if (rawT >= 1) {
          anim.mode = "idle";
          rafIdRef.current = null;
          return;
        }
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (anim.mode === "inertia") {
        const dt = Math.min(34, Math.max(1, now - anim.lastFrameTime));
        anim.lastFrameTime = now;
        const friction = Math.pow(0.92, dt / 16.667);
        anim.vx *= friction;
        anim.vy *= friction;

        const next = clampCameraToBounds({
          scale: cameraRef.current.scale,
          x: cameraRef.current.x + anim.vx * dt,
          y: cameraRef.current.y + anim.vy * dt,
        });
        applyCamera(next);

        if (Math.hypot(anim.vx, anim.vy) < 0.02) {
          anim.mode = "idle";
          rafIdRef.current = null;
          return;
        }
        rafIdRef.current = window.requestAnimationFrame(tick);
        return;
      }

      rafIdRef.current = null;
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyCamera, clampCameraToBounds]);

  const flyTo = useCallback(
    (target: CameraState, durationMs = 1250) => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const cur = cameraRef.current;

      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        animRef.current.mode = "idle";
        stopMotionLoop();
        applyCamera(target);
        return;
      }

      const startWx = (vw / 2 - cur.x) / cur.scale;
      const startWy = (vh / 2 - cur.y) / cur.scale;
      const targetWx = (vw / 2 - target.x) / target.scale;
      const targetWy = (vh / 2 - target.y) / target.scale;

      animRef.current = {
        mode: "tween",
        startTime: performance.now(),
        duration: durationMs,
        startWx,
        startWy,
        startScale: cur.scale,
        targetWx,
        targetWy,
        targetScale: target.scale,
        vx: 0,
        vy: 0,
        lastFrameTime: performance.now(),
      };
      startMotionLoop();
    },
    [applyCamera, startMotionLoop, stopMotionLoop],
  );

  const zoomOutToOverview = useCallback(
    (durationMs = 1200) => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const overview = getOverviewCamera(bounds, vw, vh);
      overviewScaleRef.current = overview.scale;
      setFocusedId(null);
      flyTo(overview, durationMs);
    },
    [bounds, flyTo],
  );

  const focusOnItem = useCallback(
    (item: UnifiedSpatialNode, durationMs = 1300) => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      setFocusedId(item.id);
      flyTo(getFocusCamera(item, vw, vh), durationMs);
    },
    [flyTo],
  );

  // Sync initial overview camera and keep centered cleanly on resize or item updates
  useEffect(() => {
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;
    const overview = getOverviewCamera(bounds, vw, vh);
    overviewScaleRef.current = overview.scale;

    const activeId = focusedIdRef.current;
    if (activeId) {
      const activeItem = items.find((it) => it.id === activeId);
      if (activeItem) {
        applyCamera(getFocusCamera(activeItem, vw, vh));
      } else {
        setFocusedId(null);
        applyCamera(overview);
      }
    } else {
      applyCamera(overview);
    }

    const onResize = () => {
      const nvw = window.innerWidth || 1440;
      const nvh = window.innerHeight || 900;
      const nextOverview = getOverviewCamera(bounds, nvw, nvh);
      overviewScaleRef.current = nextOverview.scale;
      const curId = focusedIdRef.current;
      if (curId) {
        const curItem = items.find((it) => it.id === curId);
        if (curItem) {
          applyCamera(getFocusCamera(curItem, nvw, nvh));
          return;
        }
      }
      if (animRef.current.mode === "idle") {
        applyCamera(nextOverview);
      }
    };

    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      stopMotionLoop();
      clearTourTimers();
    };
  }, [applyCamera, bounds, clearTourTimers, items, stopMotionLoop]);

  // Esc key to zoom back out from focus
  useEffect(() => {
    if (suspended) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && focusedIdRef.current !== null) {
        event.preventDefault();
        pauseTour();
        zoomOutToOverview(1150);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pauseTour, suspended, zoomOutToOverview]);

  // Auto Tour choreography loop
  useEffect(() => {
    clearTourTimers();
    if (!autoTour || suspended || items.length === 0) return;

    let cancelled = false;
    const schedule = (fn: () => void, delayMs: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, delayMs);
      tourTimersRef.current.push(id);
    };

    const runStop = () => {
      if (cancelled) return;
      const stop = items[tourIndexRef.current % items.length];
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;

      // 1. Pan cleanly to the region surrounding this card
      setFocusedId(null);
      flyTo(getRegionCamera(stop, bounds, vw, vh), 1400);

      // 2. Brief pause in the region, then zoom-in & focus on the card
      schedule(() => {
        focusOnItem(stop, 1300);

        // 3. Hold focus with subtle breathing micro-motion, then zoom back out to collage overview
        schedule(() => {
          zoomOutToOverview(1250);

          // 4. Linger on collage overview, then pan to the next region
          schedule(() => {
            tourIndexRef.current = (tourIndexRef.current + 1) % items.length;
            runStop();
          }, 1950);
        }, 4300);
      }, 2150);
    };

    if (focusedIdRef.current !== null) {
      zoomOutToOverview(1100);
      schedule(runStop, 1450);
    } else {
      schedule(runStop, 850);
    }

    return () => {
      cancelled = true;
      clearTourTimers();
    };
  }, [autoTour, bounds, clearTourTimers, flyTo, focusOnItem, items, suspended, zoomOutToOverview]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-spatial-hud]")) return;

    const cardEl = target?.closest("[data-card-id]") as HTMLElement | null;
    const cardId = cardEl?.getAttribute("data-card-id") ?? null;

    animRef.current.mode = "idle";
    stopMotionLoop();

    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
      moved: false,
      vx: 0,
      vy: 0,
      cardId,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const totalDist = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (!drag.moved && totalDist > 4) {
      drag.moved = true;
      setIsDragging(true);
      pauseTour();
      if (focusedIdRef.current !== null) {
        setFocusedId(null);
      }
    }

    if (drag.moved) {
      const now = performance.now();
      const dt = Math.max(4, now - drag.lastTime);
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;

      const instantVx = dx / dt;
      const instantVy = dy / dt;
      drag.vx = drag.vx * 0.45 + instantVx * 0.55;
      drag.vy = drag.vy * 0.45 + instantVy * 0.55;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastTime = now;

      const next = clampCameraToBounds({
        scale: cameraRef.current.scale,
        x: cameraRef.current.x + dx,
        y: cameraRef.current.y + dy,
      });
      applyCamera(next);
    }
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    drag.active = false;
    setIsDragging(false);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore if pointer capture already released
    }

    if (drag.moved) {
      const staleMs = performance.now() - drag.lastTime;
      if (staleMs < 90 && Math.hypot(drag.vx, drag.vy) > 0.04) {
        animRef.current = {
          ...animRef.current,
          mode: "inertia",
          vx: Math.max(-2.2, Math.min(2.2, drag.vx)),
          vy: Math.max(-2.2, Math.min(2.2, drag.vy)),
          lastFrameTime: performance.now(),
        };
        startMotionLoop();
      }
      return;
    }

    // Pure click interaction
    if (drag.cardId) {
      pauseTour();
      const clickedItem = items.find((item) => item.id === drag.cardId);
      if (!clickedItem) return;

      if (clickedItem.kind === "clip" && onInspectClip) {
        const now = performance.now();
        const isDoubleTap =
          lastTapRef.current.id === clickedItem.id && now - lastTapRef.current.time < 340;
        if (isDoubleTap) {
          lastTapRef.current = { id: "", time: 0 };
          onInspectClip(clickedItem.clip);
          return;
        }
        lastTapRef.current = { id: clickedItem.id, time: now };
      }

      if (focusedIdRef.current === clickedItem.id) {
        zoomOutToOverview(1150);
      } else {
        focusOnItem(clickedItem, 1250);
      }
      return;
    }

    if (focusedIdRef.current !== null) {
      pauseTour();
      zoomOutToOverview(1150);
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-spatial-hud]")) return;

    pauseTour();
    animRef.current.mode = "idle";
    stopMotionLoop();

    if (focusedIdRef.current !== null && !event.ctrlKey) {
      setFocusedId(null);
    }

    const cur = cameraRef.current;
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;
    const overview = getOverviewCamera(bounds, vw, vh);

    if (event.ctrlKey) {
      const factor = Math.exp(-event.deltaY * 0.004);
      const nextScale = Math.max(overview.scale * 0.72, Math.min(2.6, cur.scale * factor));
      const ratio = nextScale / cur.scale;
      const next = clampCameraToBounds({
        scale: nextScale,
        x: event.clientX - (event.clientX - cur.x) * ratio,
        y: event.clientY - (event.clientY - cur.y) * ratio,
      });
      applyCamera(next);
      return;
    }

    const next = clampCameraToBounds({
      scale: cur.scale,
      x: cur.x - event.deltaX * 0.9,
      y: cur.y - event.deltaY * 0.9,
    });
    applyCamera(next);
  };

  const handleToggleAutoTour = () => {
    if (autoTour) {
      pauseTour();
    } else {
      setAutoTour(true);
    }
  };

  const handleResetOverview = () => {
    pauseTour();
    zoomOutToOverview(1150);
  };

  const focusedIndex = focusedId ? items.findIndex((it) => it.id === focusedId) : -1;
  const focusedItem = focusedIndex >= 0 ? items[focusedIndex] : null;
  const hasAnyFocus = focusedId !== null;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onWheel={handleWheel}
      className={cn(
        "fixed inset-0 z-50 h-[100dvh] w-screen touch-none select-none overflow-hidden bg-paper text-ink",
        isDragging ? "cursor-grabbing" : "cursor-grab",
      )}
    >
      {/* Unified camera-transformed spatial world */}
      {items.length > 0 ? (
        <div
          ref={worldRef}
          style={{
            transformOrigin: "0 0",
            transform: `translate3d(${cameraRef.current.x.toFixed(2)}px, ${cameraRef.current.y.toFixed(2)}px, 0) scale(${cameraRef.current.scale.toFixed(5)})`,
          }}
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
        >
          {items.map((item) => {
            const isFocused = focusedId === item.id;
            const isReceded = hasAnyFocus && !isFocused;

            // Depth-based spatial scale, opacity, and subtle optical DOF blur
            const restingDepthScale = 1 + (item.depth - 1) * 0.52;
            const restingOpacity =
              item.depth < 1 ? Math.max(0.86, 1 - (1 - item.depth) * 0.9) : 1;
            const restingBlur = item.depth < 0.96 ? (0.96 - item.depth) * 5.5 : 0;

            const stageScale = isFocused
              ? 1
              : isReceded
                ? restingDepthScale * 0.88
                : restingDepthScale;
            const stageOpacity = isFocused ? 1 : isReceded ? 0.36 : restingOpacity;
            const stageBlur = isFocused ? 0 : isReceded ? 3 : restingBlur;

            const ariaLabel =
              item.kind === "quote"
                ? isFocused
                  ? `退出聚焦：${item.quote.text || "手写一句"}`
                  : `聚焦查看：${item.quote.text || "手写一句"}`
                : isFocused
                  ? `双击打开明信片或再次点击退出：${item.clip.caption || item.clip.source || item.clip.tag}`
                  : `单击放大聚焦、双击打开明信片：${item.clip.caption || item.clip.source || item.clip.tag}`;

            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[item.id] = el;
                }}
                data-card-id={item.id}
                role="button"
                tabIndex={0}
                aria-label={ariaLabel}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    pauseTour();
                    if (focusedIdRef.current === item.id) {
                      if (item.kind === "clip" && onInspectClip && event.key === "Enter") {
                        onInspectClip(item.clip);
                      } else {
                        zoomOutToOverview(1150);
                      }
                    } else {
                      focusOnItem(item, 1250);
                    }
                  }
                }}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: `${item.width}px`,
                  height: `${item.height}px`,
                  zIndex: isFocused ? 999 : item.zIndex,
                }}
                className="group pointer-events-auto absolute cursor-pointer will-change-transform"
              >
                {/* Depth-stage layer: smooth scale/opacity/blur transitions on focus & overview */}
                <div
                  style={{
                    transform: `scale(${stageScale.toFixed(4)})`,
                    opacity: stageOpacity,
                    filter: stageBlur > 0.05 ? `blur(${stageBlur.toFixed(2)}px)` : "none",
                  }}
                  className={cn(
                    "relative h-full w-full overflow-hidden rounded-[3px] transition-[transform,opacity,filter,box-shadow] duration-700 ease-out will-change-transform",
                    isFocused
                      ? "shadow-[0_36px_84px_-24px_rgba(28,25,23,0.34)] ring-1 ring-ink/[0.14]"
                      : item.depth > 1.03
                        ? "shadow-[0_24px_54px_-22px_rgba(28,25,23,0.28)] ring-1 ring-ink/[0.09] group-hover:shadow-[0_32px_68px_-22px_rgba(28,25,23,0.34)]"
                        : "shadow-[0_14px_38px_-22px_rgba(28,25,23,0.18)] ring-1 ring-ink/[0.07] group-hover:shadow-[0_24px_56px_-22px_rgba(28,25,23,0.28)]",
                  )}
                >
                  <div
                    className={cn(
                      "h-full w-full transition-transform duration-700 ease-out will-change-transform",
                      isFocused ? "xj-spatial-breathe" : "group-hover:scale-[1.015]",
                    )}
                  >
                    <HoloCard
                      tiltMax={isFocused ? 9 : 7}
                      enableTilt={!isDragging}
                      subtleRest={!isFocused}
                      innerClassName="overflow-hidden rounded-[3px]"
                    >
                      {item.kind === "quote" ? (
                        <QuoteArtwork quote={item.quote} />
                      ) : (
                        <div className="relative h-full w-full overflow-hidden">
                          <ClipMedia
                            clip={item.clip}
                            className="h-full w-full object-cover"
                            broken={Boolean(brokenClipIds[item.clip.id])}
                            onBroken={() =>
                              setBrokenClipIds((prev) =>
                                prev[item.clip.id] ? prev : { ...prev, [item.clip.id]: true },
                              )
                            }
                          />
                          {detectMediaTypeFromUrl(item.clip.src, item.clip.mediaType) !== "image" && (
                            <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-[3px] bg-ink/75 px-2 py-0.5 font-display text-[11px] uppercase tracking-[0.08em] text-paper backdrop-blur-sm">
                              {detectMediaTypeFromUrl(item.clip.src, item.clip.mediaType) === "video"
                                ? "VIDEO"
                                : "GIF"}
                            </span>
                          )}
                          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-[3px] bg-paper/92 px-2.5 py-1 text-[12px] tracking-[0.04em] text-ink/80 opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                            <EyeIcon size={12} />
                            双击明信片
                          </span>
                        </div>
                      )}
                    </HoloCard>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <p className="font-serif text-[18px] text-ink/75">
            {isClipsMode ? "当前筛选下还没有图摘" : "当前筛选下还没有书摘"}
          </p>
          <button
            type="button"
            data-spatial-hud="true"
            onClick={() => onSwitchView("masonry")}
            className="mt-4 rounded-[4px] border border-ink/15 px-4 py-2 text-[13.5px] tracking-[0.04em] text-ink/75 transition-colors hover:border-klein/40 hover:text-klein"
          >
            {isClipsMode ? "回到瀑布流视图" : "回到画廊视图"}
          </button>
        </div>
      )}

      {/* Top-left: clear labeled view switcher + Home Logo */}
      <div
        data-spatial-hud="true"
        className="pointer-events-auto fixed left-4 top-4 z-[60] flex flex-wrap items-center gap-2 sm:left-6 sm:top-6"
      >
        {onGoHome && (
          <button
            type="button"
            title="回到小句手账主页"
            aria-label="回到小句手账主页"
            onClick={onGoHome}
            className="flex h-10 items-center gap-2 rounded-[4px] border border-ink/12 bg-paper/92 px-3 text-[13px] text-ink/80 shadow-sm backdrop-blur-md transition-colors hover:border-klein/40 hover:text-klein"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-[3px] bg-klein font-serif text-[13px] text-paper">
              句
            </span>
            <HomeIcon size={13} className="hidden sm:block" />
            <span className="hidden sm:inline">主页</span>
          </button>
        )}

        <div
          role="group"
          aria-label="切换视图"
          className="inline-flex h-10 items-center gap-1 rounded-[4px] border border-ink/12 bg-paper/92 p-1 shadow-sm backdrop-blur-md"
        >
          <button
            type="button"
            title={isClipsMode ? "切换回瀑布流视图" : "切换回画廊视图"}
            aria-label={isClipsMode ? "瀑布流视图" : "画廊视图"}
            onClick={() => onSwitchView("masonry")}
            className="flex h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] text-ink/65 transition-colors hover:bg-white/70 hover:text-klein"
          >
            <GridIcon size={14} />
            <span>{isClipsMode ? "瀑布流" : "画廊"}</span>
          </button>
          {!isClipsMode && (
            <button
              type="button"
              title="切换为大卡片翻阅"
              aria-label="大卡片翻阅"
              onClick={() => onSwitchView("carousel")}
              className="flex h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-[12.5px] text-ink/65 transition-colors hover:bg-white/70 hover:text-klein"
            >
              <CardsIcon size={14} />
              <span className="hidden sm:inline">大卡片</span>
            </button>
          )}
          <button
            type="button"
            title="空间拼贴画布"
            aria-label="空间拼贴画布"
            aria-pressed="true"
            className="flex h-8 items-center gap-1.5 rounded-[3px] bg-white px-2.5 text-[12.5px] font-medium text-klein shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
          >
            <SpatialCanvasIcon size={14} />
            <span>空间拼贴</span>
          </button>
        </div>
      </div>

      {/* Top-right: Auto Tour toggle & Reset */}
      <div
        data-spatial-hud="true"
        className="pointer-events-auto fixed right-4 top-4 z-[60] flex items-center gap-2 sm:right-6 sm:top-6"
      >
        <button
          type="button"
          onClick={handleResetOverview}
          title="回到拼贴全景"
          aria-label="回到拼贴全景"
          className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-ink/12 bg-paper/92 px-3 text-[13px] tracking-[0.04em] text-ink/75 shadow-sm backdrop-blur-md transition-colors hover:border-ink/25 hover:text-ink"
        >
          <RefreshIcon size={13} />
          <span className="hidden sm:inline">全景</span>
        </button>

        <button
          type="button"
          onClick={handleToggleAutoTour}
          aria-pressed={autoTour}
          className={cn(
            "flex h-10 items-center gap-2 whitespace-nowrap rounded-[4px] border px-4 text-[13px] tracking-[0.04em] shadow-sm backdrop-blur-md transition-colors",
            autoTour
              ? "border-klein/35 bg-klein text-paper shadow-[0_8px_22px_-10px_rgba(29,53,135,0.65)] hover:bg-klein-deep"
              : "border-ink/15 bg-paper/92 text-ink/80 hover:border-klein/40 hover:text-klein",
          )}
        >
          {autoTour ? <PauseIcon size={12} /> : <PlayIcon size={12} />}
          <span>自动导览</span>
          <span className={cn("hidden text-[11.5px] sm:inline", autoTour ? "text-paper/80" : "text-ink/45")}>
            {autoTour ? "进行中" : "已暂停"}
          </span>
        </button>

        {onLock && (
          <button
            type="button"
            onClick={onLock}
            title="锁定并退出"
            aria-label="锁定并退出"
            className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-ink/12 bg-paper/92 text-ink/50 shadow-sm backdrop-blur-md transition-colors hover:border-ink/25 hover:text-ink"
          >
            <LockIcon size={14} />
          </button>
        )}
      </div>

      {/* Bottom editorial metadata / gentle guidance */}
      <div
        data-spatial-hud="true"
        className="pointer-events-none fixed bottom-4 left-4 right-4 z-[60] flex flex-wrap items-end justify-between gap-3 sm:bottom-6 sm:left-6 sm:right-6"
      >
        <div className="min-w-0">
          {focusedItem ? (
            focusedItem.kind === "quote" ? (
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 text-[13px] tracking-[0.03em] text-ink/80">
                <span className="font-display text-[13px] tracking-[0.12em] text-ink/55 tabular-nums">
                  {String(focusedIndex + 1).padStart(2, "0")} /{" "}
                  {String(items.length).padStart(2, "0")}
                </span>
                <span aria-hidden="true" className="text-ink/25">
                  ·
                </span>
                <span className="max-w-[220px] truncate font-serif font-medium text-ink sm:max-w-[340px]">
                  {focusedItem.quote.source || "一句私藏"}
                </span>
                <span aria-hidden="true" className="text-ink/25">
                  ·
                </span>
                <span className="text-ink/60"># {focusedItem.quote.tag}</span>
                {onStar && (
                  <button
                    type="button"
                    aria-label={focusedItem.quote.favorite ? "取消星标" : "加入星标"}
                    onClick={() => onStar(focusedItem.quote)}
                    className={cn(
                      "ml-1 inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-ink/12 bg-paper/90 backdrop-blur-sm transition-colors",
                      focusedItem.quote.favorite
                        ? "border-klein/35 text-klein"
                        : "text-ink/50 hover:border-klein/35 hover:text-klein",
                    )}
                  >
                    <StarIcon size={13} filled={focusedItem.quote.favorite} />
                  </button>
                )}
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(focusedItem.quote)}
                    className="inline-flex h-8 items-center gap-1 rounded-[4px] border border-ink/12 bg-paper/90 px-3 text-[12.5px] tracking-[0.04em] text-ink/80 backdrop-blur-sm transition-colors hover:border-klein/35 hover:text-klein"
                  >
                    编辑
                    <ArrowUpRightIcon size={11} />
                  </button>
                )}
              </div>
            ) : (
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 text-[13px] tracking-[0.03em] text-ink/80">
                <span className="font-display text-[13px] tracking-[0.12em] text-ink/55 tabular-nums">
                  {String(focusedIndex + 1).padStart(2, "0")} /{" "}
                  {String(items.length).padStart(2, "0")}
                </span>
                <span aria-hidden="true" className="text-ink/25">
                  ·
                </span>
                <span className="max-w-[220px] truncate font-serif font-medium text-ink sm:max-w-[340px]">
                  {focusedItem.clip.source || focusedItem.clip.caption || "一张图摘"}
                </span>
                <span aria-hidden="true" className="text-ink/25">
                  ·
                </span>
                <span className="text-ink/60">{focusedItem.clip.tag}</span>
                {onToggleClipStar && (
                  <button
                    type="button"
                    aria-label={focusedItem.clip.favorite ? "取消星标" : "加入星标"}
                    onClick={() => onToggleClipStar(focusedItem.clip)}
                    className={cn(
                      "ml-1 inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-ink/12 bg-paper/90 backdrop-blur-sm transition-colors",
                      focusedItem.clip.favorite
                        ? "border-klein/35 text-klein"
                        : "text-ink/50 hover:border-klein/35 hover:text-klein",
                    )}
                  >
                    <StarIcon size={13} filled={focusedItem.clip.favorite} />
                  </button>
                )}
                {onInspectClip && (
                  <button
                    type="button"
                    onClick={() => onInspectClip(focusedItem.clip)}
                    className="inline-flex h-8 items-center gap-1 rounded-[4px] bg-klein px-3 text-[12.5px] tracking-[0.04em] text-paper transition-colors hover:bg-klein-deep"
                  >
                    明信片查看
                    <ArrowUpRightIcon size={11} />
                  </button>
                )}
              </div>
            )
          ) : (
            <p className="text-[12.5px] tracking-[0.04em] text-ink/55">
              {isClipsMode
                ? "拖拽画布自由漫游 · 单击图片放大聚焦 · 双击打开明信片 · Esc 返回全景"
                : "拖拽画布自由漫游 · 单击书摘放大聚焦 · Esc 返回全景"}
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-3">
          {focusedItem && (
            <p className="hidden text-[12px] tracking-[0.04em] text-ink/50 xl:block">
              {focusedItem.kind === "clip"
                ? "再次单击返回拼贴全景 · 双击打开明信片"
                : "再次点击或按 Esc 返回拼贴全景"}
            </p>
          )}
          <div className="rounded-[4px] border border-ink/12 bg-paper/90 px-2.5 py-1 shadow-sm backdrop-blur-md">
            <HoloPresetBar variant="compact" showTitle={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
