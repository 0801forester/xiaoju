/**
 * 手账拼贴主页配置（Scrapbook / Editorial Zine Config）
 * -----------------------------------------------------------------------------
 * 所有文案、拼贴照片、纸片插画与角度都在这里集中配置；
 * 用户在页面上直接上传/更换的照片与标注也会安全保存在本地浏览器中（localStorage + IndexedDB）。
 */

import windowCafeImg from "../assets/images/scrapbook_window_cafe_1796200941484.jpg";
import paperAirplaneImg from "../assets/images/scrapbook_paper_airplane_1796200940561.jpg";
import watercolorHillsImg from "../assets/images/scrapbook_watercolor_hills_1796200943707.jpg";
import bicycleAlleyImg from "../assets/images/scrapbook_bicycle_alley_1796200942921.jpg";
import { isSafeImageSource } from "./imageClips";

export interface ScrapbookPhotoItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  location: string;
  dateLabel: string;
  handwrittenCaption: string;
  story: string;
  rotateDeg: number;
  tapeTone: "cream" | "sage";
  arrowDirection: "left" | "right";
}

export interface ScrapbookDiaryBlock {
  id: string;
  kicker: string;
  paragraphs: string[];
  highlightedPhrase: string;
  signature: string;
}

export interface ScrapbookCutoutItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  caption: string;
  story: string;
  rotateDeg: number;
}

export interface ScrapbookCollageState {
  photos: ScrapbookPhotoItem[];
  cutouts: ScrapbookCutoutItem[];
}

export const SCRAPBOOK_CONFIG = {
  corners: {
    topLeftLocation: "ATELIER · BY THE WINDOW",
    topRightTitle: "XIAOJU TRAVEL & LINE DIARY · VOL. 04",
  },
  editorialBanner: {
    backgroundImage: "/assets/aistudio/image_c1b51603.png",
    line1Prefix: "your",
    line1Circled: "thoughts",
    line2Prefix: "create your",
    line2Underlined: "reality.",
    descriptionZh:
      "把慢慢经过的字句、窗台微风与手写笔迹，收藏进这一页只属于你的安静风景里。所有书摘与图稿都只留存在当前浏览器，随时翻阅，也随时重写。",
    signature: "@xiaoju · 小句手账",
  },
  hero: {
    questionPrompt: "where do the quiet lines go when the afternoon slows down?",
    questionZh: "那些在午后慢下来的句子，后来都停在了哪里？",
    subtitleZh: "把喜欢的对白、旅途风声与手写字迹，慢慢折进同一本纸质手账里。",
  },
  photos: [
    {
      id: "cafe-table",
      src: windowCafeImg,
      alt: "窗边木桌上的笔记本与茶杯",
      title: "Afternoon by the Window",
      location: "旧窗台 · 下午三点",
      dateLabel: "35MM · PORTRA",
      handwrittenCaption: "阳光刚刚好落在第 14 页，茶还没凉。",
      story:
        "那天在窗边翻完半本旧书，记下了三句喜欢的话。纸页上的树影一直动，像时间自己走得很慢。",
      rotateDeg: -2.4,
      tapeTone: "cream",
      arrowDirection: "right",
    },
    {
      id: "bicycle-alley",
      src: bicycleAlleyImg,
      alt: "阳光照进石板小巷与复古自行车",
      title: "Alleyway & Lavender",
      location: "南法小巷 · 午后微风",
      dateLabel: "FILM ROLL 07",
      handwrittenCaption: "车筐里装着风、薰衣草和没寄出的明信片。",
      story:
        "拐过石板巷口时正巧没有行人，只有风把墙面上的叶子影子吹得轻轻晃动，很想把那一刻做成一张剧照。",
      rotateDeg: 2.1,
      tapeTone: "sage",
      arrowDirection: "left",
    },
  ] satisfies ScrapbookPhotoItem[],
  diaryLetter: {
    id: "main-letter",
    kicker: "Dear slow days,",
    paragraphs: [
      "有时候我们收藏一句话，并不是为了记住某段大道理，只是想留住当时听见它的那阵风、那盏灯，和站在街角的自己。",
      "写不完的长信可以先折成纸飞机，遇见的电影台词和别人手写的字迹，也都一并贴进这页纸上。",
    ],
    highlightedPhrase: "留住当时听见它的那阵风",
    signature: "— kept slowly in XiaoJu",
  } satisfies ScrapbookDiaryBlock,
  cutouts: [
    {
      id: "paper-airplane",
      src: paperAirplaneImg,
      alt: "手工牛皮纸折叠纸飞机",
      title: "Folded Paper Airplane",
      caption: "airmail · 折一架慢递纸飞机",
      story:
        "每当你随手写下一句碎碎念，它就像折好的一架纸飞机，不必急着飞去哪里，停在桌面就很轻盈。",
      rotateDeg: -3.2,
    },
    {
      id: "watercolor-hills",
      src: watercolorHillsImg,
      alt: "海岸山丘水彩风景画",
      title: "Coastal Hills Watercolor",
      caption: "watercolour study · 远处的山海与淡雾",
      story:
        "在棉纸上留下一点淡淡的苔绿与灰蓝。旅途最让人安心的，往往不是抵达，而是路上安静望见风景的那几分钟。",
      rotateDeg: 1.8,
    },
  ] satisfies ScrapbookCutoutItem[],
  noteBlock: {
    label: "NOTE",
    heading: "一份只保存在你当前浏览器里的私人手账",
    body: "这里所有的书摘、手写笔迹、主页拼贴照片与手写图摘，都只留存在本地。你可以点击主页上的任意拼贴直接更换照片，也可以随时翻进全部句集。",
    footerTag: "PRIVATE ARCHIVE · LOCAL ONLY",
  },
  footer: {
    scriptBrand: "XiaoJu · 小句",
    subtitle: "COLLECTING SLOW LINES, HANDWRITING & QUIET FRAMES",
  },
};

const HOME_COLLAGE_STORAGE_KEY = "xiaoju.home_collage.v1";

const DEFAULT_BUNDLED_SRCS = new Set([
  windowCafeImg,
  bicycleAlleyImg,
  paperAirplaneImg,
  watercolorHillsImg,
]);

export function isValidHomeMediaSource(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (DEFAULT_BUNDLED_SRCS.has(trimmed)) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return isSafeImageSource(trimmed);
}

interface StoredCollageOverrides {
  photos?: Record<string, Partial<ScrapbookPhotoItem>>;
  cutouts?: Record<string, Partial<ScrapbookCutoutItem>>;
}

function getDefaultCollageState(): ScrapbookCollageState {
  return {
    photos: SCRAPBOOK_CONFIG.photos.map((item) => ({ ...item })),
    cutouts: SCRAPBOOK_CONFIG.cutouts.map((item) => ({ ...item })),
  };
}

export function loadScrapbookCollageState(): ScrapbookCollageState {
  const defaults = getDefaultCollageState();
  try {
    const raw = window.localStorage.getItem(HOME_COLLAGE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as StoredCollageOverrides | null;
    if (!parsed || typeof parsed !== "object") return defaults;

    const photos = defaults.photos.map((base) => {
      const patch = parsed.photos?.[base.id];
      if (!patch || typeof patch !== "object") return base;
      const nextSrc =
        typeof patch.src === "string" && isValidHomeMediaSource(patch.src) ? patch.src : base.src;
      return {
        ...base,
        src: nextSrc,
        alt: typeof patch.alt === "string" && patch.alt.trim() ? patch.alt : base.alt,
        title: typeof patch.title === "string" && patch.title.trim() ? patch.title : base.title,
        location:
          typeof patch.location === "string" && patch.location.trim()
            ? patch.location
            : base.location,
        dateLabel:
          typeof patch.dateLabel === "string" && patch.dateLabel.trim()
            ? patch.dateLabel
            : base.dateLabel,
        handwrittenCaption:
          typeof patch.handwrittenCaption === "string" && patch.handwrittenCaption.trim()
            ? patch.handwrittenCaption
            : base.handwrittenCaption,
        story: typeof patch.story === "string" && patch.story.trim() ? patch.story : base.story,
        rotateDeg:
          typeof patch.rotateDeg === "number" && Number.isFinite(patch.rotateDeg)
            ? Math.max(-12, Math.min(12, patch.rotateDeg))
            : base.rotateDeg,
      };
    });

    const cutouts = defaults.cutouts.map((base) => {
      const patch = parsed.cutouts?.[base.id];
      if (!patch || typeof patch !== "object") return base;
      const nextSrc =
        typeof patch.src === "string" && isValidHomeMediaSource(patch.src) ? patch.src : base.src;
      return {
        ...base,
        src: nextSrc,
        alt: typeof patch.alt === "string" && patch.alt.trim() ? patch.alt : base.alt,
        title: typeof patch.title === "string" && patch.title.trim() ? patch.title : base.title,
        caption:
          typeof patch.caption === "string" && patch.caption.trim()
            ? patch.caption
            : base.caption,
        story: typeof patch.story === "string" && patch.story.trim() ? patch.story : base.story,
        rotateDeg:
          typeof patch.rotateDeg === "number" && Number.isFinite(patch.rotateDeg)
            ? Math.max(-12, Math.min(12, patch.rotateDeg))
            : base.rotateDeg,
      };
    });

    return { photos, cutouts };
  } catch {
    return defaults;
  }
}

export function saveScrapbookCollageState(state: ScrapbookCollageState): boolean {
  try {
    const photos: Record<string, Partial<ScrapbookPhotoItem>> = {};
    for (const item of state.photos) {
      photos[item.id] = {
        src: item.src,
        alt: item.alt,
        title: item.title,
        location: item.location,
        dateLabel: item.dateLabel,
        handwrittenCaption: item.handwrittenCaption,
        story: item.story,
        rotateDeg: item.rotateDeg,
      };
    }

    const cutouts: Record<string, Partial<ScrapbookCutoutItem>> = {};
    for (const item of state.cutouts) {
      cutouts[item.id] = {
        src: item.src,
        alt: item.alt,
        title: item.title,
        caption: item.caption,
        story: item.story,
        rotateDeg: item.rotateDeg,
      };
    }

    window.localStorage.setItem(
      HOME_COLLAGE_STORAGE_KEY,
      JSON.stringify({ photos, cutouts } satisfies StoredCollageOverrides),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearScrapbookCollageStorage(): void {
  try {
    window.localStorage.removeItem(HOME_COLLAGE_STORAGE_KEY);
  } catch {
    // Ignore storage removal failure
  }
}
