import type {
  AppData,
  DailyReview,
  MonthlyReview,
  Page,
  Settings,
  Task,
  TaskDraft,
  TimerMode,
  WeeklyReview,
} from "./types";

export interface AppController {
  page: Page;
  setPage: (page: Page) => void;
  data: AppData;
  timerRemaining: number;
  timerTask: Task | null;
  notificationStatus: NotificationPermission | "unsupported";
  openTaskEditor: (task?: Task | null, defaultDate?: string) => void;
  saveTaskDraft: (draft: TaskDraft) => void;
  requestDeleteTask: (task: Task) => void;
  toggleTask: (task: Task) => void;
  moveTaskToToday: (task: Task) => void;
  moveTaskOrder: (
    taskId: string,
    direction: -1 | 1,
    visibleTaskIds?: string[],
  ) => void;
  startTaskFocus: (task: Task) => void;
  startTimer: (taskId?: string) => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  skipTimer: () => void;
  changeTimerMode: (mode: TimerMode) => void;
  selectTimerTask: (taskId: string | null) => void;
  setTimerNote: (note: string) => void;
  saveDailyReview: (review: DailyReview) => void;
  saveWeeklyReview: (review: WeeklyReview) => void;
  saveMonthlyReview: (review: MonthlyReview) => void;
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  requestNotificationPermission: () => void;
  testSound: () => void;
  exportData: () => void;
  importData: (file: File) => Promise<void>;
  requestClearData: () => void;
}
