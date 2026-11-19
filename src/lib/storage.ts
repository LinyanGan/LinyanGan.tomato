import type {
  AppData,
  DailyReview,
  FocusRecord,
  MonthlyReview,
  Settings,
  Task,
  TimerState,
  WeeklyReview,
} from "../types";

export const STORAGE_KEY = "liubai-focus-review:v1";

export const defaultSettings: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  soundEnabled: true,
  volume: 0.55,
  notificationsEnabled: false,
  theme: "dark",
  weekStartsOn: 1,
};

export const initialTimer: TimerState = {
  mode: "focus",
  durationSeconds: defaultSettings.focusMinutes * 60,
  remainingSeconds: defaultSettings.focusMinutes * 60,
  status: "idle",
  endsAt: null,
  sessionId: null,
  sessionStartedAt: null,
  taskId: null,
  note: "",
  completedFocusSessions: 0,
};

export function createInitialData(): AppData {
  return {
    schemaVersion: 1,
    tasks: [],
    focusRecords: [],
    dailyReviews: {},
    weeklyReviews: {},
    monthlyReviews: {},
    settings: { ...defaultSettings },
    timer: { ...initialTimer },
    lastSavedAt: new Date().toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeSettings(value: unknown): Settings {
  const source = isRecord(value) ? value : {};
  const number = (
    key: keyof Settings,
    fallback: number,
    min: number,
    max: number,
  ) => {
    const candidate = Number(source[key]);
    return Number.isFinite(candidate)
      ? Math.min(max, Math.max(min, Math.round(candidate)))
      : fallback;
  };
  const boolean = (key: keyof Settings, fallback: boolean) =>
    typeof source[key] === "boolean" ? (source[key] as boolean) : fallback;

  return {
    focusMinutes: number("focusMinutes", 25, 1, 180),
    shortBreakMinutes: number("shortBreakMinutes", 5, 1, 60),
    longBreakMinutes: number("longBreakMinutes", 15, 1, 120),
    longBreakInterval: number("longBreakInterval", 4, 2, 12),
    autoStartBreak: boolean("autoStartBreak", false),
    autoStartFocus: boolean("autoStartFocus", false),
    soundEnabled: boolean("soundEnabled", true),
    volume: Number.isFinite(Number(source.volume))
      ? Math.min(1, Math.max(0, Number(source.volume)))
      : 0.55,
    notificationsEnabled: boolean("notificationsEnabled", false),
    theme:
      source.theme === "light" ||
      source.theme === "system" ||
      source.theme === "dark"
        ? source.theme
        : "dark",
    weekStartsOn: source.weekStartsOn === 0 ? 0 : 1,
  };
}

function normalizeTimer(value: unknown, settings: Settings): TimerState {
  const source = isRecord(value) ? value : {};
  const fallbackMode =
    source.mode === "focus" ||
    source.mode === "shortBreak" ||
    source.mode === "longBreak"
      ? source.mode
      : "focus";
  const durationFromSettings =
    fallbackMode === "focus"
      ? settings.focusMinutes * 60
      : fallbackMode === "shortBreak"
        ? settings.shortBreakMinutes * 60
        : settings.longBreakMinutes * 60;
  const durationSeconds =
    Number(source.durationSeconds) > 0
      ? Math.round(Number(source.durationSeconds))
      : durationFromSettings;
  const status =
    source.status === "running" || source.status === "paused"
      ? source.status
      : "idle";
  return {
    mode: fallbackMode,
    durationSeconds,
    remainingSeconds:
      Number(source.remainingSeconds) >= 0
        ? Math.min(durationSeconds, Math.round(Number(source.remainingSeconds)))
        : durationSeconds,
    status,
    endsAt:
      status === "running" && Number(source.endsAt) > 0
        ? Number(source.endsAt)
        : null,
    sessionId:
      typeof source.sessionId === "string" ? source.sessionId : null,
    sessionStartedAt:
      typeof source.sessionStartedAt === "string"
        ? source.sessionStartedAt
        : null,
    taskId: typeof source.taskId === "string" ? source.taskId : null,
    note: typeof source.note === "string" ? source.note : "",
    completedFocusSessions:
      Number(source.completedFocusSessions) >= 0
        ? Math.round(Number(source.completedFocusSessions))
        : 0,
  };
}

function normalizeTask(value: unknown, index: number): Task | null {
  if (!isRecord(value) || typeof value.title !== "string" || !value.title.trim())
    return null;
  const priority =
    value.priority === "high" ||
    value.priority === "low" ||
    value.priority === "medium"
      ? value.priority
      : "medium";
  return {
    id:
      typeof value.id === "string" && value.id
        ? value.id
        : `task-import-${Date.now()}-${index}`,
    title: value.title.trim().slice(0, 160),
    notes: typeof value.notes === "string" ? value.notes.slice(0, 2000) : "",
    priority,
    tags: Array.isArray(value.tags)
      ? value.tags
          .filter((tag): tag is string => typeof tag === "string")
          .slice(0, 12)
      : [],
    dueDate: typeof value.dueDate === "string" ? value.dueDate : "",
    plannedDate:
      typeof value.plannedDate === "string" ? value.plannedDate : "",
    plannedTime:
      typeof value.plannedTime === "string" ? value.plannedTime : "",
    estimatedPomodoros: Number.isFinite(Number(value.estimatedPomodoros))
      ? Math.max(1, Math.min(99, Math.round(Number(value.estimatedPomodoros))))
      : 1,
    completed: value.completed === true,
    completedAt:
      typeof value.completedAt === "string" ? value.completedAt : null,
    createdAt:
      typeof value.createdAt === "string"
        ? value.createdAt
        : new Date().toISOString(),
    order: Number.isFinite(Number(value.order)) ? Number(value.order) : index,
  };
}

function normalizeFocusRecord(value: unknown, index: number): FocusRecord | null {
  if (!isRecord(value) || typeof value.completedAt !== "string") return null;
  const completedAt = new Date(value.completedAt);
  if (Number.isNaN(completedAt.getTime())) return null;
  return {
    id:
      typeof value.id === "string" && value.id
        ? value.id
        : `focus-import-${Date.now()}-${index}`,
    sessionId:
      typeof value.sessionId === "string"
        ? value.sessionId
        : `imported-session-${index}-${value.completedAt}`,
    taskId: typeof value.taskId === "string" ? value.taskId : null,
    taskTitle:
      typeof value.taskTitle === "string" ? value.taskTitle : "未关联任务",
    tags: Array.isArray(value.tags)
      ? value.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    note: typeof value.note === "string" ? value.note.slice(0, 2000) : "",
    startedAt:
      typeof value.startedAt === "string"
        ? value.startedAt
        : value.completedAt,
    completedAt: value.completedAt,
    durationMinutes: Math.max(1, Math.round(Number(value.durationMinutes) || 25)),
    date:
      typeof value.date === "string"
        ? value.date
        : `${completedAt.getFullYear()}-${String(completedAt.getMonth() + 1).padStart(2, "0")}-${String(completedAt.getDate()).padStart(2, "0")}`,
  };
}

function normalizeDailyReview(
  value: unknown,
  fallbackKey: string,
): DailyReview | null {
  if (!isRecord(value)) return null;
  const rawTop3 = Array.isArray(value.tomorrowTop3)
    ? value.tomorrowTop3
    : [];
  const tomorrowTop3: [string, string, string] = [
    typeof rawTop3[0] === "string" ? rawTop3[0].slice(0, 400) : "",
    typeof rawTop3[1] === "string" ? rawTop3[1].slice(0, 400) : "",
    typeof rawTop3[2] === "string" ? rawTop3[2].slice(0, 400) : "",
  ];
  const mood =
    value.mood === "great" ||
    value.mood === "good" ||
    value.mood === "neutral" ||
    value.mood === "low" ||
    value.mood === "bad"
      ? value.mood
      : "";
  const energy =
    value.energy === "high" ||
    value.energy === "medium" ||
    value.energy === "low"
      ? value.energy
      : "";
  return {
    date: typeof value.date === "string" ? value.date : fallbackKey,
    topAchievement:
      typeof value.topAchievement === "string"
        ? value.topAchievement.slice(0, 5000)
        : "",
    blockers:
      typeof value.blockers === "string" ? value.blockers.slice(0, 5000) : "",
    mood,
    energy,
    tomorrowTop3,
    notes: typeof value.notes === "string" ? value.notes.slice(0, 10000) : "",
    updatedAt:
      typeof value.updatedAt === "string"
        ? value.updatedAt
        : new Date().toISOString(),
  };
}

function normalizeWeeklyReview(
  value: unknown,
  fallbackKey: string,
): WeeklyReview | null {
  if (!isRecord(value)) return null;
  return {
    weekKey:
      typeof value.weekKey === "string" ? value.weekKey : fallbackKey,
    biggestWin:
      typeof value.biggestWin === "string" ? value.biggestWin.slice(0, 5000) : "",
    mainProblem:
      typeof value.mainProblem === "string"
        ? value.mainProblem.slice(0, 5000)
        : "",
    nextFocus:
      typeof value.nextFocus === "string" ? value.nextFocus.slice(0, 5000) : "",
    updatedAt:
      typeof value.updatedAt === "string"
        ? value.updatedAt
        : new Date().toISOString(),
  };
}

function normalizeMonthlyReview(
  value: unknown,
  fallbackKey: string,
): MonthlyReview | null {
  if (!isRecord(value)) return null;
  return {
    monthKey:
      typeof value.monthKey === "string" ? value.monthKey : fallbackKey,
    achievements:
      typeof value.achievements === "string"
        ? value.achievements.slice(0, 5000)
        : "",
    mainProblem:
      typeof value.mainProblem === "string"
        ? value.mainProblem.slice(0, 5000)
        : "",
    nextFocus:
      typeof value.nextFocus === "string" ? value.nextFocus.slice(0, 5000) : "",
    updatedAt:
      typeof value.updatedAt === "string"
        ? value.updatedAt
        : new Date().toISOString(),
  };
}

export function validateImportedData(raw: unknown): AppData {
  if (!isRecord(raw)) throw new Error("文件内容不是有效的数据对象。");
  if (!Array.isArray(raw.tasks) || !Array.isArray(raw.focusRecords)) {
    throw new Error("文件缺少任务或专注记录数组。");
  }
  if (raw.schemaVersion !== 1) {
    throw new Error("无法识别该文件版本，请导入本应用导出的 JSON 文件。");
  }

  const tasks = raw.tasks
    .map((task, index) => normalizeTask(task, index))
    .filter((task): task is Task => task !== null);
  const focusRecords = raw.focusRecords
    .map((record, index) => normalizeFocusRecord(record, index))
    .filter((record): record is FocusRecord => record !== null);
  const dailyReviews = Object.fromEntries(
    Object.entries(isRecord(raw.dailyReviews) ? raw.dailyReviews : {})
      .map(([key, value]) => {
        const review = normalizeDailyReview(value, key);
        return review ? [key, review] : null;
      })
      .filter(
        (entry): entry is [string, DailyReview] => entry !== null,
      ),
  );
  const weeklyReviews = Object.fromEntries(
    Object.entries(isRecord(raw.weeklyReviews) ? raw.weeklyReviews : {})
      .map(([key, value]) => {
        const review = normalizeWeeklyReview(value, key);
        return review ? [key, review] : null;
      })
      .filter(
        (entry): entry is [string, WeeklyReview] => entry !== null,
      ),
  );
  const monthlyReviews = Object.fromEntries(
    Object.entries(isRecord(raw.monthlyReviews) ? raw.monthlyReviews : {})
      .map(([key, value]) => {
        const review = normalizeMonthlyReview(value, key);
        return review ? [key, review] : null;
      })
      .filter(
        (entry): entry is [string, MonthlyReview] => entry !== null,
      ),
  );
  const settings = normalizeSettings(raw.settings);

  return {
    schemaVersion: 1,
    tasks,
    focusRecords,
    dailyReviews,
    weeklyReviews,
    monthlyReviews,
    settings,
    timer: normalizeTimer(raw.timer, settings),
    lastSavedAt:
      typeof raw.lastSavedAt === "string"
        ? raw.lastSavedAt
        : new Date().toISOString(),
  };
}

export function loadData(): AppData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return createInitialData();
    return validateImportedData(JSON.parse(stored));
  } catch (error) {
    console.warn("本地数据无法读取，已使用初始状态。", error);
    return createInitialData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...data, lastSavedAt: new Date().toISOString() }),
  );
}
