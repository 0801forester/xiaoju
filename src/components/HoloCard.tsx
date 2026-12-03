import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  useCustomTextureConfig,
  useCustomTextures,
} from "../utils/customTextures";
import {
  useHoloBlendMode,
  useHoloIntensity,
  useHoloPreset,
  type HoloPresetId,
} from "../utils/holo";

interface HoloCardProps {
  children: ReactNode;
  preset?: HoloPresetId;
  /** Maximum 3D tilt angle in degrees on hover/move */
  tiltMax?: number;
  /** Whether to tilt the inner surface in 3D on pointer move */
  enableTilt?: boolean;
  /** Temporarily suppress foil & tilt (e.g. during 3x PNG export or active brushstroke drawing) */
  disabled?: boolean;
  /** Keep resting shimmer understated on dense grids */
  subtleRest?: boolean;
  /** Optional class applied to the outer perspective wrapper */
  className?: string;
  /** Optional class applied to the tilting foil stage */
  innerClassName?: string;
  /** Scale boost on hover when tilt is enabled */
  hoverScale?: number;
}

/**
 * Interactive 3D-tilting physical card shader container.
 * Uses multi-pass substrate, micro-relief engraving, masked foil diffraction,
 * optional custom uploaded texture stacking, full-card lacquer sweep gloss, and specular bevel rim.
 */
export default function HoloCard({
  children,
  preset: presetProp,
  tiltMax = 8,
  enableTilt = true,
  disabled = false,
  subtleRest = false,
  className,
  innerClassName,
  hoverScale = 1.014,
}: HoloCardProps) {
  const [globalPreset] = useHoloPreset();
  const [intensity] = useHoloIntensity();
  const [blendMode] = useHoloBlendMode();
  const customTextures = useCustomTextures();
  const [customConfig] = useCustomTextureConfig();

  const preset = presetProp ?? globalPreset;
  const stageRef = useRef<HTMLDivElement>(null);

  const activeCustomTexture =
    !disabled && presetProp === undefined && customConfig.activeId
      ? customTextures.find((t) => t.id === customConfig.activeId) ?? null
      : null;

  const hasPreset = !disabled && preset !== "none";
  const hasCustom = Boolean(activeCustomTexture);
  const isStageActive = hasPreset || hasCustom;
  const isExplicitBlend = blendMode !== "auto";

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--holo-int", (intensity / 100).toFixed(3));
  }, [intensity]);

  const updatePointerVars = useCallback(
    (clientX: number, clientY: number) => {
      const el = stageRef.current;
      if (!el || disabled) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      // Normalized [-1, 1] from card center
      const nx = (relX - 0.5) * 2;
      const ny = (relY - 0.5) * 2;
      const hyp = Math.min(1, Math.hypot(nx, ny) / 1.414);

      const px = relX * 100;
      const py = relY * 100;
      const bgx = 50 + nx * 24;
      const bgy = 50 + ny * 24;
      const gx = 50 + nx * 38;
      const gy = 50 + ny * 38;
      const tx = -nx * 8.5;
      const ty = -ny * 8.5;

      const rx = enableTilt ? -ny * tiltMax : 0;
      const ry = enableTilt ? nx * tiltMax : 0;
      const angle = 128 + nx * 38 - ny * 16;

      el.style.setProperty("--px", `${px.toFixed(2)}%`);
      el.style.setProperty("--py", `${py.toFixed(2)}%`);
      el.style.setProperty("--bgx", `${bgx.toFixed(2)}%`);
      el.style.setProperty("--bgy", `${bgy.toFixed(2)}%`);
      el.style.setProperty("--gx", `${gx.toFixed(2)}%`);
      el.style.setProperty("--gy", `${gy.toFixed(2)}%`);
      el.style.setProperty("--tx", `${tx.toFixed(2)}%`);
      el.style.setProperty("--ty", `${ty.toFixed(2)}%`);
      el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--hs", enableTilt ? String(hoverScale) : "1");
      el.style.setProperty("--angle", `${angle.toFixed(1)}deg`);
      el.style.setProperty("--hyp", hyp.toFixed(3));
      el.style.setProperty("--holo-o", "0.96");
      el.style.setProperty("--holo-int", (intensity / 100).toFixed(3));
      el.dataset.holoActive = "true";
    },
    [disabled, enableTilt, hoverScale, intensity, tiltMax],
  );

  const resetVars = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--px", "50%");
    el.style.setProperty("--py", "44%");
    el.style.setProperty("--bgx", "50%");
    el.style.setProperty("--bgy", "50%");
    el.style.setProperty("--gx", "48%");
    el.style.setProperty("--gy", "44%");
    el.style.setProperty("--tx", "0%");
    el.style.setProperty("--ty", "0%");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--hs", "1");
    el.style.setProperty("--angle", "128deg");
    el.style.setProperty("--hyp", "0.18");
    el.style.setProperty("--holo-o", subtleRest ? "0.42" : "0.54");
    delete el.dataset.holoActive;
  }, [subtleRest]);

  const foilOverrideStyle: CSSProperties | undefined = isExplicitBlend
    ? { mixBlendMode: blendMode as CSSProperties["mixBlendMode"] }
    : undefined;

  const customLayerStyle: CSSProperties | undefined = activeCustomTexture
    ? {
        mixBlendMode: customConfig.blendMode as CSSProperties["mixBlendMode"],
        opacity: Math.max(0, Math.min(1, customConfig.intensity / 100)),
        ...(customConfig.mapping === "tile"
          ? {
              backgroundImage: `url(${activeCustomTexture.dataUrl})`,
            }
          : {}),
      }
    : undefined;

  return (
    <div
      className={cn("xj-holo-perspective relative h-full w-full", className)}
      onPointerEnter={(event) => updatePointerVars(event.clientX, event.clientY)}
      onPointerMove={(event) => updatePointerVars(event.clientX, event.clientY)}
      onPointerLeave={resetVars}
      onPointerCancel={resetVars}
    >
      <div
        ref={stageRef}
        data-holo={hasPreset ? preset : "none"}
        data-holo-subtle={subtleRest ? "true" : undefined}
        data-blend-explicit={isExplicitBlend ? "true" : undefined}
        className={cn("xj-holo-stage relative h-full w-full", innerClassName)}
        style={{ "--holo-int": (intensity / 100).toFixed(3) } as CSSProperties}
      >
        {children}

        {hasPreset && (
          <>
            <div aria-hidden="true" className="xj-holo-substrate" data-holo={preset} />
            <div aria-hidden="true" className="xj-holo-relief" data-holo={preset} />
            <div
              aria-hidden="true"
              className="xj-holo-foil"
              data-holo={preset}
              style={foilOverrideStyle}
            />
          </>
        )}

        {activeCustomTexture && (
          <div
            aria-hidden="true"
            className="xj-holo-custom"
            data-custom-mapping={customConfig.mapping}
            style={customLayerStyle}
          >
            {customConfig.mapping !== "tile" && (
              <img
                src={activeCustomTexture.dataUrl}
                alt=""
                draggable={false}
                className="xj-holo-custom-img"
              />
            )}
          </div>
        )}

        {isStageActive && (
          <>
            <div aria-hidden="true" className="xj-holo-gloss" data-holo={hasPreset ? preset : "custom"} />
            <div aria-hidden="true" className="xj-holo-rim" data-holo={hasPreset ? preset : "custom"} />
          </>
        )}
      </div>
    </div>
  );
}
