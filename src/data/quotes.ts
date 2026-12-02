import { formatShortDate } from "../utils/date";

export type BackgroundKind = "gradient" | "klein" | "film" | "paper" | "custom";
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
export type QuoteTag = "电影台词" | "碎碎念" | "治愈";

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
  effectFeibai?: number; // 0 - 100
  effectRoughness?: number; // 0 - 100
  effectInkBleed?: number; // 0 - 100
  effectGlow?: number; // 0 - 100
  effectGhost?: number; // 0 - 100
  effectMisprint?: number; // 0 - 100
  effectStroke?: number; // 0 - 100
}

export const TAGS: QuoteTag[] = ["电影台词", "碎碎念", "治愈"];

export const BACKGROUNDS: {
  id: BackgroundKind;
  label: string;
  en: string;
  swatch: string;
}[] = [
  {
    id: "gradient",
    label: "弥散渐变",
    en: "Diffused gradient",
    swatch:
      "radial-gradient(circle at 22% 28%, #f4c5ce 0%, transparent 58%), radial-gradient(circle at 76% 26%, #c8d7ef 0%, transparent 60%), radial-gradient(circle at 50% 82%, #f1e0cb 0%, transparent 65%), #f3eef1",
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
    effectFeibai: 0,
    effectRoughness: 0,
    effectInkBleed: 0,
    effectGlow: 0,
    effectGhost: 0,
    effectMisprint: 0,
    effectStroke: 0,
  };
}

export const NAV_ITEMS = [
  { id: "all", label: "全部小句", en: "All quotes" },
  { id: "starred", label: "我的星标", en: "Starred" },
  { id: "film", label: "电影切片", en: "From films" },
  { id: "random", label: "随机翻阅", en: "Shuffle" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];
