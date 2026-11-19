const pad = (value: number) => String(value).padStart(2, "0");

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function localDateKeyFromIso(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : toDateKey(date);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(dateKey: string, amount: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

export function startOfWeek(dateKey: string, weekStartsOn: 0 | 1): string {
  const date = parseDateKey(dateKey);
  const day = date.getDay();
  const distance = weekStartsOn === 1 ? (day + 6) % 7 : day;
  date.setDate(date.getDate() - distance);
  return toDateKey(date);
}

export function endOfWeek(dateKey: string, weekStartsOn: 0 | 1): string {
  return addDays(startOfWeek(dateKey, weekStartsOn), 6);
}

export function weekDays(
  weekKey: string,
): Array<{ key: string; short: string; date: number }> {
  const labels = ["日", "一", "二", "三", "四", "五", "六"];
  return Array.from({ length: 7 }, (_, index) => {
    const key = addDays(weekKey, index);
    const date = parseDateKey(key);
    return { key, short: labels[date.getDay()], date: date.getDate() };
  });
}

export function shiftWeek(weekKey: string, amount: number): string {
  return addDays(weekKey, amount * 7);
}

export function shiftMonth(monthKey: string, amount: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1 + amount, 1);
  return toMonthKey(date);
}

export function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-");
  return `${year} 年 ${Number(month)} 月`;
}

export function formatLongDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const weekday = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
    date.getDay()
  ];
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${weekday}`;
}

export function formatShortDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} 分钟`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours} 小时 ${rest} 分钟` : `${hours} 小时`;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function monthGrid(
  monthKey: string,
  weekStartsOn: 0 | 1 = 1,
): Array<string | null> {
  const [year, month] = monthKey.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const offset =
    weekStartsOn === 1 ? (first.getDay() + 6) % 7 : first.getDay();
  const count = new Date(year, month, 0).getDate();
  const cells: Array<string | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${monthKey}-${pad(day)}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function isDateInRange(
  dateKey: string,
  startKey: string,
  endKey: string,
): boolean {
  return dateKey >= startKey && dateKey <= endKey;
}

export function relativeDateLabel(dateKey: string): string {
  const today = todayKey();
  if (dateKey === today) return "今天";
  if (dateKey === addDays(today, -1)) return "昨天";
  return formatShortDate(dateKey);
}
