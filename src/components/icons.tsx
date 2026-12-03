import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 16, strokeWidth = 1.5, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

export function StarIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="m12 3.6 2.55 5.2 5.75.84-4.16 4.05.98 5.72L12 16.72l-5.12 2.69.98-5.72L3.7 9.64l5.75-.84L12 3.6Z" />
    </svg>
  );
}

export function GridIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="3.5" width="7" height="9" rx="0.8" />
      <rect x="13.5" y="3.5" width="7" height="5.5" rx="0.8" />
      <rect x="13.5" y="12" width="7" height="8.5" rx="0.8" />
      <rect x="3.5" y="15.5" width="7" height="5" rx="0.8" />
    </svg>
  );
}

export function CardsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7" y="4" width="13" height="16" rx="1" />
      <path d="M4 7v12.5A2.5 2.5 0 0 0 6.5 22H17" opacity="0.55" />
    </svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m14.5 6-6 6 6 6" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m9.5 6 6 6-6 6" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5" />
      <path d="M4.5 17.5v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5" />
    </svg>
  );
}

export function SlidersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h10M18 7h2M4 17h3M11 17h9" />
      <rect x="14" y="5" width="4" height="4" rx="0.8" />
      <rect x="7" y="15" width="4" height="4" rx="0.8" />
    </svg>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3v4M12 17v4M5 12H3M21 12h-2M6.7 6.7 5.3 5.3M18.7 18.7l-1.4-1.4M17.3 6.7l1.4-1.4M5.3 18.7l1.4-1.4" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h11" />
    </svg>
  );
}

export function ShuffleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 7h3.2c1 0 1.8.4 2.4 1.2l5.8 7.6c.6.8 1.4 1.2 2.4 1.2h3.2" />
      <path d="M3.5 17h3.2c1 0 1.8-.4 2.4-1.2l.9-1.2M14 8.4l.9-1.2c.6-.8 1.4-1.2 2.4-1.2h3.2" />
      <path d="m18 3.5 2.5 2.5-2.5 2.5M18 13.5l2.5 2.5-2.5 2.5" />
    </svg>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 20V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function BookmarkIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M6 3.5h12v17l-6-4-6 4v-17Z" />
    </svg>
  );
}

export function FilmIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1" />
      <path d="M8 4.5v15M16 4.5v15M3.5 9h4.5M3.5 15h4.5M16 9h4.5M16 15h4.5" />
    </svg>
  );
}

export function QuoteMarkIcon(props: IconProps) {
  return (
    <svg {...base(props)} strokeWidth={1.3}>
      <path d="M9.5 6.5C6.6 7.7 5 10 5 12.8c0 2.3 1.3 3.8 3.2 3.8 1.8 0 3-1.2 3-2.9 0-1.6-1.1-2.7-2.6-2.7-.3 0-.6 0-.8.1.3-1.5 1.4-2.7 3-3.4l-1.3-1.2ZM19.5 6.5C16.6 7.7 15 10 15 12.8c0 2.3 1.3 3.8 3.2 3.8 1.8 0 3-1.2 3-2.9 0-1.6-1.1-2.7-2.6-2.7-.3 0-.6 0-.8.1.3-1.5 1.4-2.7 3-3.4l-1.3-1.2Z" />
    </svg>
  );
}

export function MouseMoveIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7.5" y="3.5" width="9" height="13" rx="4.5" />
      <path d="M12 6.5v3" />
      <path d="m8 20 1.5-1.5M16 20l-1.5-1.5M12 21.5V20" />
    </svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19.5 9.5A8 8 0 0 0 5 7.5L3.5 10M3.5 4.5V10H9" />
      <path d="M4.5 14.5A8 8 0 0 0 19 16.5l1.5-2.5M20.5 19.5V14H15" />
    </svg>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" />
      <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </svg>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m20.5 15.5-5-5-6 6-2.5-2.5-3.5 3.5" />
    </svg>
  );
}

export function AlignLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M4 10h11M4 14h14M4 18h9" />
    </svg>
  );
}

export function AlignCenterIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M6.5 10h11M5 14h14M7.5 18h9" />
    </svg>
  );
}

export function AlignRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M9 10h11M6 14h14M11 18h9" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.2" />
      <path d="M5.5 15.5h-1a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

export function SpatialCanvasIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="7" height="9" rx="0.8" />
      <rect x="13" y="3.5" width="7.5" height="5.5" rx="0.8" />
      <rect x="12" y="12" width="8.5" height="8" rx="0.8" />
      <circle cx="6.5" cy="17.5" r="2" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <path d="M8 5.8v12.4a.6.6 0 0 0 .92.5l9.8-6.2a.6.6 0 0 0 0-1L8.92 5.3A.6.6 0 0 0 8 5.8Z" />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <rect x="7" y="5.5" width="3.2" height="13" rx="0.8" />
      <rect x="13.8" y="5.5" width="3.2" height="13" rx="0.8" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </svg>
  );
}

export function KeyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="14" r="3.5" />
      <path d="m10.8 11.4 8-8M16.5 5.7l2 2M14 8.2l1.8 1.8" />
    </svg>
  );
}

export function PenIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m16.5 3.5 4 4L8 20H4v-4L16.5 3.5Z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  );
}

export function UndoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1v-9.5Z" />
      <path d="M9.5 21v-6.5h5V21" />
    </svg>
  );
}

export function ListCheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <path d="m3.5 6 1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17" />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 6.5h15M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />
      <path d="M6.5 6.5 7.5 19.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1l1-13" />
    </svg>
  );
}

