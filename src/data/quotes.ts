export type BackgroundKind = "gradient" | "klein" | "film" | "paper";
export type BrushKind = "cursive" | "dry" | "geometric" | "thread";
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
      "linear-gradient(to bottom, #faf9f6 0 42%, transparent 42%), url('/images/lawn.jpg') center/cover",
  },
  {
    id: "paper",
    label: "棉纸留白",
    en: "Cotton paper",
    swatch:
      "linear-gradient(180deg, #faf9f6, #f6f5f1), radial-gradient(ellipse at 50% 60%, #dfe8db 0%, transparent 55%)",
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
    brush: "cursive",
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
    date: "11.28",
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
  };
}

export const NAV_ITEMS = [
  { id: "all", label: "全部小句", en: "All quotes" },
  { id: "starred", label: "我的星标", en: "Starred" },
  { id: "film", label: "电影切片", en: "From films" },
  { id: "random", label: "随机翻阅", en: "Shuffle" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];
