import { useEffect, useState } from "react";

const MONTHS_EN = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const MONTHS_FULL_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const WEEKDAYS_ZH = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
];

const LUNAR_DAYS = [
  "",
  "初一",
  "初二",
  "初三",
  "初四",
  "初五",
  "初六",
  "初七",
  "初八",
  "初九",
  "初十",
  "十一",
  "十二",
  "十三",
  "十四",
  "十五",
  "十六",
  "十七",
  "十八",
  "十九",
  "二十",
  "廿一",
  "廿二",
  "廿三",
  "廿四",
  "廿五",
  "廿六",
  "廿七",
  "廿八",
  "廿九",
  "三十",
];

function formatLunarZh(date: Date): string {
  try {
    const formatter = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      month: "long",
      day: "numeric",
    });
    const parts = formatter.formatToParts(date);
    const monthPart = parts.find((p) => p.type === "month")?.value ?? "";
    const dayPart = parts.find((p) => p.type === "day")?.value ?? "";

    const cleanMonth = monthPart.replace(/月$/, "");
    const dayNum = Number.parseInt(dayPart, 10);
    const cleanDay =
      Number.isFinite(dayNum) && dayNum >= 1 && dayNum <= 30
        ? LUNAR_DAYS[dayNum]
        : dayPart;

    if (cleanMonth && cleanDay) {
      return `${cleanMonth} · ${cleanDay}`;
    }
    return formatter.format(date);
  } catch {
    return "";
  }
}

export interface WeekDayInfo {
  label: string;
  dayNum: string;
  isToday: boolean;
  isPast: boolean;
}

export interface CalendarInfo {
  day: string;
  monthEn: string;
  year: number;
  weekdayZh: string;
  weekdayIndex: number; // 0 = Mon .. 6 = Sun
  fullEn: string;
  lunarZh: string;
  shortDate: string;
  weekDays: WeekDayInfo[];
}

export function formatShortDate(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}.${day}`;
}

export function formatCalendarInfo(date: Date): CalendarInfo {
  const day = String(date.getDate()).padStart(2, "0");
  const monthIdx = date.getMonth();
  const year = date.getFullYear();
  const jsDay = date.getDay(); // 0 = Sun .. 6 = Sat
  const weekdayIndex = (jsDay + 6) % 7; // 0 = Mon .. 6 = Sun

  const labels = ["一", "二", "三", "四", "五", "六", "日"];
  const startOfWeek = new Date(date);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(date.getDate() - weekdayIndex);

  const weekDays: WeekDayInfo[] = labels.map((label, index) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + index);
    return {
      label,
      dayNum: String(d.getDate()),
      isToday: index === weekdayIndex,
      isPast: index < weekdayIndex,
    };
  });

  return {
    day,
    monthEn: MONTHS_EN[monthIdx] ?? "JAN",
    year,
    weekdayZh: WEEKDAYS_ZH[jsDay] ?? "",
    weekdayIndex,
    fullEn: `${WEEKDAYS_EN[jsDay]}, ${MONTHS_FULL_EN[monthIdx]} ${date.getDate()}`,
    lunarZh: formatLunarZh(date),
    shortDate: formatShortDate(date),
    weekDays,
  };
}

export function useLiveDate(): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const sync = () => {
      const current = new Date();
      setNow((prev) =>
        prev.getFullYear() === current.getFullYear() &&
        prev.getMonth() === current.getMonth() &&
        prev.getDate() === current.getDate()
          ? prev
          : current,
      );
    };

    const interval = window.setInterval(sync, 30_000);
    const onFocus = () => sync();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  return now;
}
