import { useState } from "react";
import { detectMediaTypeFromUrl, type ImageClip } from "../data/imageClips";
import { useResolvedMediaUrl } from "../utils/mediaStore";
import { ImageIcon } from "./icons";
import { cn } from "../utils/cn";

interface ClipMediaProps {
  clip: ImageClip;
  className?: string;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  draggable?: boolean;
  broken?: boolean;
  onBroken?: () => void;
}

export default function ClipMedia({
  clip,
  className,
  controls = false,
  autoPlay = true,
  muted = true,
  loop = true,
  draggable = false,
  broken = false,
  onBroken,
}: ClipMediaProps) {
  const { resolvedUrl, loading } = useResolvedMediaUrl(clip.src);
  const [localBroken, setLocalBroken] = useState(false);

  const mediaType = detectMediaTypeFromUrl(clip.src, clip.mediaType);
  const isBroken = broken || localBroken;

  if (loading) {
    return (
      <div
        className={cn(
          "flex min-h-[160px] w-full items-center justify-center bg-stone-warm/80 text-xs tracking-[0.04em] text-ink/40",
          className,
        )}
      >
        读取本地媒体…
      </div>
    );
  }

  if (isBroken || !resolvedUrl) {
    return (
      <div
        className={cn(
          "flex min-h-[180px] w-full flex-col items-center justify-center gap-2 bg-stone-warm px-4 text-center text-ink/45",
          className,
        )}
      >
        <ImageIcon size={24} />
        <span className="text-xs tracking-[0.04em]">媒体暂无法加载</span>
      </div>
    );
  }

  if (mediaType === "video") {
    return (
      <video
        src={resolvedUrl}
        controls={controls}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        playsInline
        preload="metadata"
        onError={() => {
          setLocalBroken(true);
          onBroken?.();
        }}
        className={cn("block w-full bg-black/90", className)}
      />
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={clip.caption || clip.source || clip.tag}
      loading="lazy"
      referrerPolicy="no-referrer"
      draggable={draggable}
      onError={() => {
        setLocalBroken(true);
        onBroken?.();
      }}
      className={cn("block w-full", className)}
    />
  );
}
