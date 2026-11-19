export type Page =
  | "today"
  | "tasks"
  | "focus"
  | "review"
  | "stats"
  | "settings";

export type Priority = "high" | "medium" | "low";
export type TimerMode = "focus" | "shortBreak" | "longBreak";
export type TimerStatus = "idle" | "running" | "paused";
export type ThemePreference = "dark" | "light" | "system";
export type Mood = "great" | "good" | "neutral" | "low" | "bad";
export type Energy = "high" | "medium" | "low";

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  tags: string[];
  dueDate: string;
  plannedDate: string;
  plannedTime: string;
  estimatedPomodoros: number;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  order: number;
}

export interface FocusRecord {
  id: string;
  sessionId: string;
  taskId: string | null;
  taskTitle: string;
  tags: string[];
  note: string;
  startedAt: string;
  completedAt: string;
  durationMinutes: number;
  date: string;
}

export interface DailyReview {
  date: string;
  topAchievement: string;
  blockers: string;
  mood: Mood | "";
  energy: Energy | "";
  tomorrowTop3: [string, string, string];
  notes: string;
  updatedAt: string;
}

export interface WeeklyReview {
  weekKey: string;
  biggestWin: string;
  mainProblem: string;
  nextFocus: string;
  updatedAt: string;
}

export interface MonthlyReview {
  monthKey: string;
  achievements: string;
  mainProblem: string;
  nextFocus: string;
  updatedAt: string;
}

export interface Settings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  volume: number;
  notificationsEnabled: boolean;
  theme: ThemePreference;
  weekStartsOn: 0 | 1;
}

export interface TimerState {
  mode: TimerMode;
  durationSeconds: number;
  remainingSeconds: number;
  status: TimerStatus;
  endsAt: number | null;
  sessionId: string | null;
  sessionStartedAt: string | null;
  taskId: string | null;
  note: string;
  completedFocusSessions: number;
}

export interface AppData {
  schemaVersion: 1;
  tasks: Task[];
  focusRecords: FocusRecord[];
  dailyReviews: Record<string, DailyReview>;
  weeklyReviews: Record<string, WeeklyReview>;
  monthlyReviews: Record<string, MonthlyReview>;
  settings: Settings;
  timer: TimerState;
  lastSavedAt: string;
}

export interface DayMetrics {
  focusMinutes: number;
  pomodoros: number;
  completedTasks: number;
  unfinishedTasks: number;
}

export interface TaskDraft {
  id?: string;
  title: string;
  notes: string;
  priority: Priority;
  tagsText: string;
  dueDate: string;
  plannedDate: string;
  plannedTime: string;
  estimatedPomodoros: number;
}
