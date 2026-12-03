import { formatShortDate } from "../utils/date";

export type BackgroundKind =
  | "gradient"
  | "solid"
  | "klein"
  | "film"
  | "paper"
  | "custom";

export type GradientKind =
  | "diffused"
  | "linear"
  | "radial"
  | "conic"
  | "horizon";

export type CardAspectRatio = "4:5" | "1:1" | "3:4" | "3:2" | "16:9" | "9:16";

export type BrushKind =
  | "cursive"
  | "dry"
  | "geometric"
  | "thread"
  | "running"
  | "wild"
  | "typewriter"
  | "seal"
  | "neon"
  | "cutout";

export type FontFamilyKind =
  | "auto"
  | "serif"
  | "sans"
  | "mashanzheng"
  | "zhimang"
  | "longcang"
  | "liujian"
  | "xiaowei"
  | "display";

export type BgArtEffect =
  | "none"
  | "engraving"
  | "halftone"
  | "duotone"
  | "film-fade"
  | "vignette";

export type TextAlignKind = "left" | "center" | "right";
export type TextFinishKind =
  | "none"
  | "holo-prism"
  | "gradient-aurora"
  | "gradient-sunset"
  | "whitegold"
  | "platinum"
  | "diamond";
export type QuoteTag = "电影台词" | "碎碎念" | "治愈";

export interface StrokePoint {
  x: number;
  y: number;
  t: number;
}

export interface HandwrittenStroke {
  id: string;
  brush: BrushKind;
  color: string;
  width: number;
  points: StrokePoint[];
}

export interface Quote {
  id: string;
  text: string;
  source: string;
  tag: QuoteTag;
  date: string;
  favorite: boolean;
  background: BackgroundKind;
  brush: BrushKind;
  wander: number;
  density: number;
  thickness: number;
  grain: number;
  x: number;
  y: number;
  paperArt?: "plant" | "moon";
  aspectRatio?: CardAspectRatio;

  // Background solid & gradient settings
  bgColor1?: string;
  bgColor2?: string;
  bgColor3?: string;
  bgGradientType?: GradientKind;
  bgGradientAngle?: number;

  // Custom image & background artistic adjustments
  customBgUrl?: string;
  bgBrightness?: number; // 50 - 150, default 100
  bgContrast?: number; // 50 - 150, default 100
  bgBlur?: number; // 0 - 24 px, default 0
  bgArtEffect?: BgArtEffect;

  // Typography settings
  fontFamily?: FontFamilyKind;
  fontSize?: number; // 0 = auto, or 16 - 72
  letterSpacing?: number; // -6 - 40 (unit: 0.01em), 0 = brush default
  lineHeight?: number; // 0 = brush default, or 10 - 26 (unit: 0.1)
  fontWeight?: number; // 0 = brush default, or 300 | 400 | 500 | 600 | 700
  textColor?: string; // "" = auto contrast
  textAlign?: TextAlignKind;
  scatter?: number; // 0 - 100

  // Advanced text effects
  textFinish?: TextFinishKind;
  effectTextShimmer?: number; // 0 - 100
  effectFeibai?: number; // 0 - 100
  effectRoughness?: number; // 0 - 100
  effectInkBleed?: number; // 0 - 100
  effectGlow?: number; // 0 - 100
  effectGhost?: number; // 0 - 100
  effectMisprint?: number; // 0 - 100
  effectStroke?: number; // 0 - 100

  // Freehand brush handwriting strokes
  handwritingStrokes?: HandwrittenStroke[];
  hideTypedText?: boolean;
}

export const TAGS: QuoteTag[] = ["电影台词", "碎碎念", "治愈"];

export const ASPECT_RATIOS: {
  id: CardAspectRatio;
  label: string;
  css: string;
  desc: string;
}[] = [
  { id: "4:5", label: "4:5", css: "4 / 5", desc: "剧照竖卡" },
  { id: "1:1", label: "1:1", css: "1 / 1", desc: "正方形" },
  { id: "3:4", label: "3:4", css: "3 / 4", desc: "经典书摘" },
  { id: "3:2", label: "3:2", css: "3 / 2", desc: "胶片横幅" },
  { id: "16:9", label: "16:9", css: "16 / 9", desc: "宽屏电影" },
  { id: "9:16", label: "9:16", css: "9 / 16", desc: "手机壁纸" },
];

const PRESET_ASPECTS: Record<string, string> = {
  bionic: "4 / 5",
  river: "4 / 4.8",
  sunrain: "5 / 4",
  truth: "4 / 5",
  moon: "1 / 1.05",
  sugar: "1 / 1.02",
};

export function resolveAspectCss(quote: Quote): string {
  if (quote.aspectRatio) {
    const found = ASPECT_RATIOS.find((a) => a.id === quote.aspectRatio);
    if (found) return found.css;
  }
  return PRESET_ASPECTS[quote.id] ?? "4 / 5";
}

export const BACKGROUNDS: {
  id: BackgroundKind;
  label: string;
  en: string;
  swatch: string;
}[] = [
  {
    id: "gradient",
    label: "渐变背景",
    en: "Gradient",
    swatch:
      "radial-gradient(circle at 22% 28%, #f4c5ce 0%, transparent 58%), radial-gradient(circle at 76% 26%, #c8d7ef 0%, transparent 60%), radial-gradient(circle at 50% 82%, #f1e0cb 0%, transparent 65%), #f3eef1",
  },
  {
    id: "solid",
    label: "自定义色",
    en: "Solid color",
    swatch: "linear-gradient(135deg, #2C3E50 0%, #2C3E50 50%, #D9CFC1 50%, #D9CFC1 100%)",
  },
  {
    id: "klein",
    label: "克莱因印",
    en: "Klein print",
    swatch:
      "radial-gradient(circle at 24% 16%, #33509f 0%, transparent 60%), #1d3587",
  },
  {
    id: "film",
    label: "胶片照片",
    en: "Film photo",
    swatch:
      "linear-gradient(to bottom, #faf9f6 0 42%, transparent 42%), url('/images/lawn.jpg') center/cover, linear-gradient(155deg, #6e8a60 0%, #3d5437 100%)",
  },
  {
    id: "paper",
    label: "棉纸留白",
    en: "Cotton paper",
    swatch:
      "linear-gradient(180deg, #faf9f6, #f6f5f1), radial-gradient(ellipse at 50% 60%, #dfe8db 0%, transparent 55%)",
  },
  {
    id: "custom",
    label: "自定义图",
    en: "Custom photo",
    swatch:
      "linear-gradient(135deg, #eceae4 0%, #f8f7f3 50%, #dfe4ec 100%)",
  },
];

export const GRADIENT_TYPES: {
  id: GradientKind;
  label: string;
  en: string;
}[] = [
  { id: "diffused", label: "弥散渐变", en: "Mesh" },
  { id: "linear", label: "线性渐变", en: "Linear" },
  { id: "radial", label: "环形渐变", en: "Radial" },
  { id: "conic", label: "锥形渐变", en: "Conic" },
  { id: "horizon", label: "对称光晕", en: "Horizon" },
];

export const SOLID_COLOR_PRESETS: { color: string; label: string }[] = [
  { color: "#FAF9F6", label: "宣纸白" },
  { color: "#ECE8DF", label: "暖砂灰" },
  { color: "#DCE3E8", label: "冷雾蓝" },
  { color: "#E6DDD3", label: "燕麦米" },
  { color: "#1C1917", label: "墨炭黑" },
  { color: "#1D3587", label: "克莱因" },
  { color: "#354834", label: "深苔绿" },
  { color: "#5B2333", label: "勃艮第" },
];

export const GRADIENT_PALETTES: {
  name: string;
  c1: string;
  c2: string;
  c3: string;
}[] = [
  { name: "晨雾粉蓝", c1: "#F5BEC9", c2: "#BACDEB", c3: "#F3E4C9" },
  { name: "日落琥珀", c1: "#F6B89E", c2: "#E77C6C", c3: "#F8E5C8" },
  { name: "薄荷青苔", c1: "#CFE0D1", c2: "#9DBBAE", c3: "#F1EFE7" },
  { name: "午夜克莱因", c1: "#1D3587", c2: "#3B5998", c3: "#111C44" },
  { name: "焦糖胶片", c1: "#D9B99B", c2: "#9E6B4B", c3: "#F2E6D8" },
  { name: "月光靛紫", c1: "#2A324B", c2: "#767B91", c3: "#E1E5EE" },
];

export const BG_ART_EFFECTS: {
  id: BgArtEffect;
  label: string;
  en: string;
}[] = [
  { id: "none", label: "原色", en: "Original" },
  { id: "engraving", label: "版刻", en: "Engraving" },
  { id: "halftone", label: "网点", en: "Halftone" },
  { id: "duotone", label: "双色印", en: "Duotone" },
  { id: "film-fade", label: "褪色", en: "Faded" },
  { id: "vignette", label: "暗角", en: "Vignette" },
];

export const FONT_FAMILIES: {
  id: FontFamilyKind;
  label: string;
  stack: string;
  sample: string;
}[] = [
  { id: "auto", label: "随笔迹", stack: "", sample: "默" },
  {
    id: "serif",
    label: "思源宋体",
    stack: '"Noto Serif SC", "Songti SC", "STSong", serif',
    sample: "宋",
  },
  {
    id: "sans",
    label: "思源黑体",
    stack: '"Noto Sans SC", "Plus Jakarta Sans", "PingFang SC", sans-serif',
    sample: "黑",
  },
  {
    id: "mashanzheng",
    label: "马善政楷",
    stack: '"Ma Shan Zheng", "STKaiti", cursive',
    sample: "楷",
  },
  {
    id: "zhimang",
    label: "志莽行书",
    stack: '"Zhi Mang Xing", "Ma Shan Zheng", cursive',
    sample: "行",
  },
  {
    id: "longcang",
    label: "龙藏草书",
    stack: '"Long Cang", "Ma Shan Zheng", cursive',
    sample: "草",
  },
  {
    id: "liujian",
    label: "流江毛草",
    stack: '"Liu Jian Mao Cao", "Ma Shan Zheng", cursive',
    sample: "狂",
  },
  {
    id: "xiaowei",
    label: "小薇碑体",
    stack: '"ZCOOL XiaoWei", "Noto Serif SC", serif',
    sample: "碑",
  },
  {
    id: "display",
    label: "杂志衬线",
    stack: '"Cormorant Garamond", "Noto Serif SC", Georgia, serif',
    sample: "Aa",
  },
];

export const TEXT_COLOR_PRESETS: { color: string; label: string }[] = [
  { color: "", label: "自动" },
  { color: "#1C1917", label: "墨黑" },
  { color: "#FAF9F6", label: "宣白" },
  { color: "#1D3587", label: "克莱因" },
  { color: "#4B6149", label: "苔绿" },
  { color: "#9B2C2C", label: "朱砂" },
  { color: "#78552B", label: "焦茶" },
];

export const TEXT_FINISHES: {
  id: TextFinishKind;
  label: string;
  swatch: string;
  desc: string;
}[] = [
  {
    id: "none",
    label: "纯色墨迹",
    swatch: "linear-gradient(135deg, #292524 0%, #57534e 100%)",
    desc: "保留单色手写墨迹质感",
  },
  {
    id: "holo-prism",
    label: "全息镭射字",
    swatch: "linear-gradient(135deg, #67e8f9 0%, #f472b6 36%, #fde047 68%, #6ee7b7 100%)",
    desc: "随卡面倾角折射流动虹彩",
  },
  {
    id: "gradient-aurora",
    label: "极光霓虹字",
    swatch: "linear-gradient(135deg, #38bdf8 0%, #34d399 48%, #a78bfa 100%)",
    desc: "青蓝与极光绿紫多色柔和渐变",
  },
  {
    id: "gradient-sunset",
    label: "晚霞流彩字",
    swatch: "linear-gradient(135deg, #fb7185 0%, #fbbf24 52%, #f472b6 100%)",
    desc: "玫瑰暖金日落渐变文字光泽",
  },
  {
    id: "whitegold",
    label: "白金烫印字",
    swatch: "linear-gradient(135deg, #d6b66f 0%, #fffbeb 48%, #b78d3c 100%)",
    desc: "温润香槟白金金属烫印光泽",
  },
  {
    id: "platinum",
    label: "铂金拉丝字",
    swatch: "linear-gradient(135deg, #64748b 0%, #f8fafc 48%, #475569 100%)",
    desc: "冷冽高反差银白钛铂金属字",
  },
  {
    id: "diamond",
    label: "碎钻晶闪字",
    swatch: "linear-gradient(135deg, #e0f2fe 0%, #ffffff 36%, #f5d0fe 68%, #bae6fd 100%)",
    desc: "冷白晶体高光切面折光字效",
  },
];

export const BRUSHES: {
  id: BrushKind;
  label: string;
  en: string;
  sample: string;
  desc: string;
}[] = [
  {
    id: "cursive",
    label: "随性连笔",
    en: "Cursive",
    sample: "春",
    desc: "像随手写在便签上的字，有一点歪，才像生活。",
  },
  {
    id: "dry",
    label: "干枯飞白",
    en: "Dry brush",
    sample: "风",
    desc: "墨色在纸面断开，留下呼吸的空隙。",
  },
  {
    id: "geometric",
    label: "几何折线",
    en: "Geometric",
    sample: "山",
    desc: "克制的宋体与细折线，安静、有秩序。",
  },
  {
    id: "thread",
    label: "毛线缠绕",
    en: "Thread",
    sample: "念",
    desc: "一根线绕着句子打转，像没说完的想念。",
  },
  {
    id: "running",
    label: "行云行书",
    en: "Running",
    sample: "云",
    desc: "行云流水般自然流淌的毛笔行书，带一点手写落款感。",
  },
  {
    id: "wild",
    label: "狂草飞墨",
    en: "Wild grass",
    sample: "梦",
    desc: "跌宕自由的草书节奏，带着墨点飞溅的情绪。",
  },
  {
    id: "typewriter",
    label: "旧式铅字",
    en: "Letterpress",
    sample: "影",
    desc: "复古活字印刷的疏朗间距与轻微压痕错落。",
  },
  {
    id: "seal",
    label: "金石篆刻",
    en: "Seal stamp",
    sample: "印",
    desc: "端严方正的印章框线与金石气息，像盖在纸上的落款。",
  },
  {
    id: "neon",
    label: "夜色灯管",
    en: "Luminous",
    sample: "光",
    desc: "极简无衬线搭配微光灯带，适合夜幕与深色剧照。",
  },
  {
    id: "cutout",
    label: "拼贴剪报",
    en: "Collage",
    sample: "诗",
    desc: "每个字像从旧书报上剪下来贴上纸面，带有手工折角。",
  },
];

export const PRESET_QUOTES: Quote[] = [
  {
    id: "bionic",
    text: "仿生人可以喝草莓酸奶吗？",
    source: "《银翼杀手 2049》",
    tag: "碎碎念",
    date: "11.24",
    favorite: true,
    background: "gradient",
    brush: "cursive",
    wander: 44,
    density: 38,
    thickness: 4,
    grain: 32,
    x: 50,
    y: 45,
  },
  {
    id: "river",
    text: "沿着河走",
    source: "《路边野餐》",
    tag: "电影台词",
    date: "11.21",
    favorite: false,
    background: "paper",
    brush: "geometric",
    wander: 18,
    density: 30,
    thickness: 2,
    grain: 12,
    x: 50,
    y: 40,
    paperArt: "plant",
  },
  {
    id: "sunrain",
    text: "今天是太阳雨",
    source: "《言叶之庭》",
    tag: "治愈",
    date: "11.18",
    favorite: false,
    background: "klein",
    brush: "dry",
    wander: 34,
    density: 58,
    thickness: 5,
    grain: 44,
    x: 50,
    y: 43,
  },
  {
    id: "truth",
    text: "其中一个是真相",
    source: "《燃烧》· 2018",
    tag: "电影台词",
    date: "11.12",
    favorite: false,
    background: "film",
    brush: "running",
    wander: 32,
    density: 36,
    thickness: 3,
    grain: 58,
    x: 50,
    y: 70,
  },
  {
    id: "moon",
    text: "我们好像在池塘的水底，从一个月亮走向另一个月亮。",
    source: "王小波《绿毛水怪》",
    tag: "碎碎念",
    date: "11.09",
    favorite: true,
    background: "paper",
    brush: "geometric",
    wander: 12,
    density: 44,
    thickness: 2,
    grain: 8,
    x: 50,
    y: 52,
    paperArt: "moon",
  },
  {
    id: "sugar",
    text: "日落是宇宙给你的一小勺糖。",
    source: "@ 夜里散步的人",
    tag: "治愈",
    date: "11.03",
    favorite: false,
    background: "gradient",
    brush: "thread",
    wander: 52,
    density: 40,
    thickness: 2,
    grain: 22,
    x: 50,
    y: 52,
  },
];

export function createBlankQuote(): Quote {
  return {
    id: `q-${Date.now()}`,
    text: "",
    source: "",
    tag: "碎碎念",
    date: formatShortDate(new Date()),
    favorite: false,
    background: "gradient",
    brush: "cursive",
    wander: 40,
    density: 40,
    thickness: 4,
    grain: 28,
    x: 50,
    y: 48,
    paperArt: "plant",
    aspectRatio: "4:5",
    bgColor1: "#F5BEC9",
    bgColor2: "#BACDEB",
    bgColor3: "#F3E4C9",
    bgGradientType: "diffused",
    bgGradientAngle: 135,
    bgBrightness: 100,
    bgContrast: 100,
    bgBlur: 0,
    bgArtEffect: "none",
    fontFamily: "auto",
    fontSize: 0,
    letterSpacing: 0,
    lineHeight: 0,
    fontWeight: 0,
    textColor: "",
    textAlign: "center",
    scatter: 0,
    textFinish: "none",
    effectTextShimmer: 80,
    effectFeibai: 0,
    effectRoughness: 0,
    effectInkBleed: 0,
    effectGlow: 0,
    effectGhost: 0,
    effectMisprint: 0,
    effectStroke: 0,
    handwritingStrokes: [],
    hideTypedText: false,
  };
}

export const NAV_ITEMS = [
  { id: "home", label: "手账主页", en: "Diary home", path: "/" },
  { id: "all", label: "全部小句", en: "All quotes", path: "/quotes" },
  { id: "starred", label: "我的星标", en: "Starred", path: "/starred" },
  { id: "film", label: "电影切片", en: "From films", path: "/film" },
  { id: "manage", label: "句子管理", en: "Manage", path: "/manage" },
  { id: "clips", label: "手写图摘", en: "Saved images", path: "/clips" },
  { id: "random", label: "随机翻阅", en: "Shuffle", path: "/quotes" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];

