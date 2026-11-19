import type {
  DayMetrics,
  FocusRecord,
  Task,
} from "../types";
import {
  addDays,
  endOfWeek,
  isDateInRange,
  localDateKeyFromIso,
  parseDateKey,
  startOfWeek,
  todayKey,
} from "./date";

export function metricsForDate(
  dateKey: string,
  tasks: Task[],
  records: FocusRecord[],
): DayMetrics {
  const dayRecords = records.filter((record) => record.date === dateKey);
  return {
    focusMinutes: dayRecords.reduce(
      (total, record) => total + record.durationMinutes,
      0,
    ),
    pomodoros: dayRecords.length,
    completedTasks: tasks.filter(
      (task) =>
        task.completed &&
        task.completedAt &&
        localDateKeyFromIso(task.completedAt) === dateKey,
    ).length,
    unfinishedTasks: tasks.filter(
      (task) => !task.completed && task.plannedDate === dateKey,
    ).length,
  };
}

export function metricsForRange(
  startKey: string,
  endKey: string,
  tasks: Task[],
  records: FocusRecord[],
): DayMetrics & { completionRate: number } {
  const rangeRecords = records.filter((record) =>
    isDateInRange(record.date, startKey, endKey),
  );
  const completedTasks = tasks.filter(
    (task) =>
      task.completed &&
      task.completedAt &&
      isDateInRange(localDateKeyFromIso(task.completedAt), startKey, endKey),
  ).length;
  const relevantTasks = tasks.filter(
    (task) =>
      (task.plannedDate &&
        isDateInRange(task.plannedDate, startKey, endKey)) ||
      (task.completedAt &&
        isDateInRange(localDateKeyFromIso(task.completedAt), startKey, endKey)),
  );
  return {
    focusMinutes: rangeRecords.reduce(
      (total, record) => total + record.durationMinutes,
      0,
    ),
    pomodoros: rangeRecords.length,
    completedTasks,
    unfinishedTasks: relevantTasks.filter((task) => !task.completed).length,
    completionRate:
      relevantTasks.length === 0
        ? 0
        : Math.round((completedTasks / relevantTasks.length) * 100),
  };
}

export function weekRange(
  dateKey: string,
  weekStartsOn: 0 | 1,
): { start: string; end: string } {
  return {
    start: startOfWeek(dateKey, weekStartsOn),
    end: endOfWeek(dateKey, weekStartsOn),
  };
}

export function monthRange(monthKey: string): { start: string; end: string } {
  const [year, month] = monthKey.split("-").map(Number);
  const endDate = new Date(year, month, 0);
  return {
    start: `${monthKey}-01`,
    end: `${monthKey}-${String(endDate.getDate()).padStart(2, "0")}`,
  };
}

export function currentStreak(records: FocusRecord[]): number {
  const days = new Set(records.map((record) => record.date));
  if (days.size === 0) return 0;
  let cursor = todayKey();
  if (!days.has(cursor)) cursor = addDays(cursor, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function taskPomodoroCount(
  taskId: string,
  records: FocusRecord[],
): number {
  return records.filter((record) => record.taskId === taskId).length;
}

export function topTags(
  records: FocusRecord[],
  limit = 4,
): Array<{ label: string; minutes: number; count: number }> {
  const values = new Map<string, { minutes: number; count: number }>();
  records.forEach((record) => {
    const labels = record.tags.length ? record.tags : ["未分类"];
    labels.forEach((label) => {
      const current = values.get(label) ?? { minutes: 0, count: 0 };
      values.set(label, {
        minutes: current.minutes + record.durationMinutes,
        count: current.count + 1,
      });
    });
  });
  return [...values.entries()]
    .map(([label, value]) => ({ label, ...value }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, limit);
}

export function topTasks(
  records: FocusRecord[],
  limit = 4,
): Array<{ label: string; minutes: number; count: number }> {
  const values = new Map<string, { minutes: number; count: number }>();
  records.forEach((record) => {
    const label = record.taskTitle || "未关联任务";
    const current = values.get(label) ?? { minutes: 0, count: 0 };
    values.set(label, {
      minutes: current.minutes + record.durationMinutes,
      count: current.count + 1,
    });
  });
  return [...values.entries()]
    .map(([label, value]) => ({ label, ...value }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, limit);
}

export function mainFocusPeriod(records: FocusRecord[]): string {
  if (!records.length) return "暂无记录";
  const buckets = [
    { label: "清晨 06–09", count: 0 },
    { label: "上午 09–12", count: 0 },
    { label: "下午 12–18", count: 0 },
    { label: "夜晚 18–24", count: 0 },
  ];
  records.forEach((record) => {
    const hour = new Date(record.startedAt || record.completedAt).getHours();
    if (hour < 6) buckets[3].count += 1;
    else if (hour < 9) buckets[0].count += 1;
    else if (hour < 12) buckets[1].count += 1;
    else if (hour < 18) buckets[2].count += 1;
    else buckets[3].count += 1;
  });
  return [...buckets].sort((a, b) => b.count - a.count)[0].label;
}

export function heatLevel(minutes: number): number {
  if (minutes <= 0) return 0;
  if (minutes < 25) return 1;
  if (minutes < 50) return 2;
  if (minutes < 100) return 3;
  return 4;
}

export function dayName(dateKey: string): string {
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
    parseDateKey(dateKey).getDay()
  ];
}
