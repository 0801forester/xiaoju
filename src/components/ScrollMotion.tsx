import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../utils/cn";

type RevealVariant = "up" | "down" | "left" | "right" | "scale" | "fade";

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  innerClassName?: string;
}

interface ScrollParallaxProps {
  children: ReactNode;
  /** Vertical drift in pixels across viewport travel (positive = moves slower/downward as you scroll down) */
  speed?: number;
  /** Additional subtle rotation in degrees across viewport travel */
  tilt?: number;
  className?: string;
}

type ScrollSubscriber = () => void;
const scrollSubscribers = new Set<ScrollSubscriber>();
let rafPending = false;
let listenersAttached = false;

function flushScrollSubscribers() {
  rafPending = false;
  scrollSubscribers.forEach((fn) => fn());
}

function scheduleScrollTick() {
  if (rafPending) return;
  rafPending = true;
  window.requestAnimationFrame(flushScrollSubscribers);
}

function subscribeToScrollFrame(fn: ScrollSubscriber): () => void {
  scrollSubscribers.add(fn);
  if (!listenersAttached && typeof window !== "undefined") {
    listenersAttached = true;
    window.addEventListener("scroll", scheduleScrollTick, { passive: true });
    window.addEventListener("resize", scheduleScrollTick, { passive: true });
  }
  return () => {
    scrollSubscribers.delete(fn);
    if (scrollSubscribers.size === 0 && listenersAttached && typeof window !== "undefined") {
      listenersAttached = false;
      window.removeEventListener("scroll", scheduleScrollTick);
      window.removeEventListener("resize", scheduleScrollTick);
    }
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Bidirectional scroll-triggered enter/exit container.
 * Observes the stationary outer box while animating the inner box so elements
 * never jitter or self-trigger at viewport boundaries.
 */
export function ScrollReveal({
  children,
  variant = "up",
  delay = 0,
  duration = 720,
  className,
  innerClassName,
}: ScrollRevealProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (prefersReducedMotion()) {
      setInView(true);
      return;
    }
    const el = outerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
          } else {
            // Reset cleanly once completely outside viewport so scrolling back up replays motion
            setInView(false);
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: "24px 0px -36px 0px",
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={outerRef} className={className}>
      <div
        data-inview={inView ? "true" : "false"}
        data-reveal={variant}
        style={
          {
            "--xj-delay": `${delay}ms`,
            "--xj-dur": `${duration}ms`,
          } as CSSProperties
        }
        className={cn("xj-scroll-reveal", innerClassName)}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Continuous scroll-scrubbed depth parallax & micro-tilt wrapper.
 * Updates CSS custom properties directly in a shared RAF loop with zero React re-renders.
 */
export function ScrollParallax({
  children,
  speed = 24,
  tilt = 0,
  className,
}: ScrollParallaxProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const update = () => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;

      const rect = outer.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Normalized progress [-1, 1] relative to viewport center
      const center = rect.top + rect.height * 0.5;
      const rawNorm = (center - vh * 0.5) / (vh * 0.65);
      const norm = Math.max(-1.25, Math.min(1.25, rawNorm));

      const offsetY = norm * speed;
      const rot = norm * tilt;

      inner.style.setProperty("--sy", `${offsetY.toFixed(2)}px`);
      inner.style.setProperty("--sr", `${rot.toFixed(2)}deg`);
    };

    update();
    return subscribeToScrollFrame(update);
  }, [speed, tilt]);

  return (
    <div ref={outerRef} className={className}>
      <div ref={innerRef} className="xj-scroll-parallax">
        {children}
      </div>
    </div>
  );
}

/**
 * Ultra-thin Klein-blue ink reading progress thread pinned to the top edge of the page.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const bar = barRef.current;
      if (!bar) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      bar.style.opacity = ratio > 0.015 ? "1" : "0";
    };

    update();
    return subscribeToScrollFrame(update);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-klein/80 via-klein to-[#5574d8] transition-opacity duration-300 will-change-transform"
        style={{ transform: "scaleX(0)", opacity: 0 }}
      />
    </div>
  );
}

export { subscribeToScrollFrame, prefersReducedMotion };
