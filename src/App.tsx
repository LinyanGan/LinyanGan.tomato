import { useEffect, useMemo, useRef, useState } from "react";
import type { AppController } from "./controller";
import type {
  AppData,
  DailyReview,
  FocusRecord,
  MonthlyReview,
  Page,
  Settings,
  Task,
  TaskDraft,
  TimerMode,
  TimerState,
  WeeklyReview,
} from "./types";
import {
  createInitialData,
  loadData,
  saveData,
  validateImportedData,
} from "./lib/storage";
import {
  formatClock,
  formatLongDate,
  todayKey,
  toDateKey,
} from "./lib/date";
import { Icon, type IconName } from "./components/Icon";
import { Modal } from "./components/Modal";
import { TaskEditor } from "./components/TaskEditor";
import { TodayPage } from "./pages/TodayPage";
import { TasksPage } from "./pages/TasksPage";
import { FocusPage } from "./pages/FocusPage";
import { ReviewPage } from "./pages/ReviewPage";
import { StatsPage } from "./pages/StatsPage";
import { SettingsPage } from "./pages/SettingsPage";

const navItems: Array<{ page: Page; label: string; icon: IconName }> = [
  { page: "today", label: "今日", icon: "today" },
  { page: "tasks", label: "任务", icon: "tasks" },
  { page: "focus", label: "专注", icon: "focus" },
  { page: "review", label: "复盘", icon: "review" },
  { page: "stats", label: "统计", icon: "stats" },
  { page: "settings", label: "设置", icon: "settings" },
];

type ConfirmState =
  | { kind: "task"; task: Task }
  | { kind: "clear-1" }
  | { kind: "clear-2" }
  | null;

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function modeDuration(mode: TimerMode, settings: Settings): number {
  if (mode === "focus") return settings.focusMinutes * 60;
  if (mode === "shortBreak") return settings.shortBreakMinutes * 60;
  return settings.longBreakMinutes * 60;
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [page, setPage] = useState<Page>("today");
  const [now, setNow] = useState(Date.now());
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true,
  );
  const [taskEditor, setTaskEditor] = useState<{
    open: boolean;
    task: Task | null;
    defaultDate: string;
  }>({ open: false, task: null, defaultDate: todayKey() });
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [toast, setToast] = useState("");
  const [notificationStatus, setNotificationStatus] = useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );
  const completionGuard = useRef<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const timerRemaining =
    data.timer.status === "running" && data.timer.endsAt
      ? Math.max(0, Math.ceil((data.timer.endsAt - now) / 1000))
      : Math.max(0, data.timer.remainingSeconds);
  const timerTask = data.timer.taskId
    ? data.tasks.find((task) => task.id === data.timer.taskId) ?? null
    : null;

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  };

  useEffect(() => {
    try {
      saveData(data);
    } catch (error) {
      console.warn("本地数据保存失败。", error);
    }
  }, [data]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    const sync = () => setNow(Date.now());
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return;
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const effectiveTheme =
    data.settings.theme === "system"
      ? systemDark
        ? "dark"
        : "light"
      : data.settings.theme;

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    document.documentElement.style.colorScheme = effectiveTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", effectiveTheme === "dark" ? "#12100d" : "#f1eadf");
  }, [effectiveTheme]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [page]);

  useEffect(() => {
    const modeLabel =
      data.timer.mode === "focus"
        ? "专注"
        : data.timer.mode === "shortBreak"
          ? "短休息"
          : "长休息";
    document.title =
      data.timer.status === "running"
        ? `${formatClock(timerRemaining)} · ${modeLabel} | 留白刻度`
        : "留白刻度 · 番茄钟与个人复盘";
  }, [data.timer.mode, data.timer.status, timerRemaining]);

  const playChime = (settings: Settings = data.settings) => {
    if (!settings.soundEnabled || settings.volume <= 0) return;
    try {
      const AudioContextClass = window.AudioContext;
      const context = new AudioContextClass();
      const gain = context.createGain();
      gain.gain.value = Math.min(0.18, settings.volume * 0.18);
      gain.connect(context.destination);
      [660, 880, 740].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        oscillator.connect(gain);
        oscillator.start(context.currentTime + index * 0.16);
        oscillator.stop(context.currentTime + index * 0.16 + 0.13);
      });
      window.setTimeout(() => void context.close(), 1000);
    } catch (error) {
      console.warn("提示音无法播放。", error);
    }
  };

  const sendNotification = (title: string, body: string) => {
    if (
      !data.settings.notificationsEnabled ||
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    )
      return;
    try {
      new Notification(title, { body, tag: "liubai-timer" });
    } catch (error) {
      console.warn("浏览器通知发送失败。", error);
    }
  };

  const finishTimer = (snapshot: TimerState) => {
    const completedAtMs = snapshot.endsAt ?? Date.now();
    const completedAt = new Date(completedAtMs).toISOString();
    if (snapshot.mode === "focus" && snapshot.sessionId) {
      if (completionGuard.current === snapshot.sessionId) return;
      completionGuard.current = snapshot.sessionId;
      const task = snapshot.taskId
        ? data.tasks.find((item) => item.id === snapshot.taskId)
        : null;
      const record: FocusRecord = {
        id: createId("focus"),
        sessionId: snapshot.sessionId,
        taskId: task?.id ?? null,
        taskTitle: task?.title ?? "未关联任务",
        tags: task?.tags ?? [],
        note: snapshot.note.trim(),
        startedAt:
          snapshot.sessionStartedAt ??
          new Date(completedAtMs - snapshot.durationSeconds * 1000).toISOString(),
        completedAt,
        durationMinutes: Math.max(1, Math.round(snapshot.durationSeconds / 60)),
        date: toDateKey(new Date(completedAtMs)),
      };
      const completedCount = snapshot.completedFocusSessions + 1;
      const nextMode: TimerMode =
        completedCount % data.settings.longBreakInterval === 0
          ? "longBreak"
          : "shortBreak";
      const nextDuration = modeDuration(nextMode, data.settings);
      const shouldAutoStart = data.settings.autoStartBreak;
      setData((current) => {
        if (
          current.focusRecords.some(
            (existing) => existing.sessionId === snapshot.sessionId,
          )
        )
          return current;
        return {
          ...current,
          focusRecords: [...current.focusRecords, record],
          timer: {
            ...current.timer,
            mode: nextMode,
            durationSeconds: nextDuration,
            remainingSeconds: shouldAutoStart ? nextDuration : nextDuration,
            status: shouldAutoStart ? "running" : "idle",
            endsAt: shouldAutoStart
              ? Date.now() + nextDuration * 1000
              : null,
            sessionId: null,
            sessionStartedAt: null,
            note: "",
            taskId: task?.id ?? null,
            completedFocusSessions: completedCount,
          },
        };
      });
      playChime();
      sendNotification(
        "一轮专注完成",
        `${task?.title ? `「${task.title}」` : "本次专注"}已经记录。${nextMode === "longBreak" ? "该做一次长休息了。" : "休息几分钟再回来。"}`,
      );
      showToast("专注已完成并写入记录，计时已切换到休息。");
      return;
    }

    const nextMode: TimerMode = "focus";
    const nextDuration = modeDuration(nextMode, data.settings);
    const shouldAutoStart = data.settings.autoStartFocus;
    const nextSessionId = shouldAutoStart ? createId("timer") : null;
    setData((current) => ({
      ...current,
      timer: {
        ...current.timer,
        mode: nextMode,
        durationSeconds: nextDuration,
        remainingSeconds: nextDuration,
        status: shouldAutoStart ? "running" : "idle",
        endsAt: shouldAutoStart ? Date.now() + nextDuration * 1000 : null,
        sessionId: nextSessionId,
        sessionStartedAt: shouldAutoStart ? new Date().toISOString() : null,
        note: "",
        completedFocusSessions: current.timer.completedFocusSessions,
      },
    }));
    playChime();
    sendNotification("休息结束", "准备好后，开始下一轮专注。");
    showToast("休息结束。准备好时开始下一轮专注。");
  };

  useEffect(() => {
    if (
      data.timer.status !== "running" ||
      !data.timer.endsAt ||
      timerRemaining > 0
    )
      return;
    finishTimer(data.timer);
    // The timer snapshot is guarded by session ID, and the effect intentionally
    // reacts only when the stored deadline has elapsed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.timer.endsAt, data.timer.status, timerRemaining]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, button, a, [contenteditable='true']",
        ) ||
        taskEditor.open ||
        confirmState
      )
        return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (event.code === "Space") {
        event.preventDefault();
        toggleTimer();
      } else if (key === "r") {
        resetTimer();
      } else if (key === "n") {
        event.preventDefault();
        openTaskEditor(null, page === "today" ? todayKey() : "");
        if (page !== "today" && page !== "tasks") setPage("tasks");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const startTimer = (taskId?: string) => {
    const startedAt = new Date().toISOString();
    setData((current) => {
      if (current.timer.status === "running") return current;
      const resuming = current.timer.status === "paused";
      const duration =
        current.timer.remainingSeconds > 0
          ? current.timer.remainingSeconds
          : current.timer.durationSeconds;
      const sessionId = resuming
        ? current.timer.sessionId ?? createId("timer")
        : createId("timer");
      completionGuard.current = null;
      return {
        ...current,
        timer: {
          ...current.timer,
          status: "running",
          remainingSeconds: duration,
          endsAt: Date.now() + duration * 1000,
          sessionId,
          sessionStartedAt: resuming
            ? current.timer.sessionStartedAt
            : startedAt,
          taskId:
            taskId !== undefined
              ? taskId || null
              : current.timer.taskId,
        },
      };
    });
    setNow(Date.now());
  };

  const toggleTimer = () => {
    if (data.timer.status === "running") {
      const currentRemaining = data.timer.endsAt
        ? Math.max(0, Math.ceil((data.timer.endsAt - Date.now()) / 1000))
        : data.timer.remainingSeconds;
      setData((current) => ({
        ...current,
        timer: {
          ...current.timer,
          status: "paused",
          remainingSeconds: currentRemaining,
          endsAt: null,
        },
      }));
      setNow(Date.now());
      return;
    }
    startTimer();
  };

  const resetTimer = () => {
    setData((current) => ({
      ...current,
      timer: {
        ...current.timer,
        status: "idle",
        remainingSeconds: current.timer.durationSeconds,
        endsAt: null,
        sessionId: null,
        sessionStartedAt: null,
      },
    }));
    completionGuard.current = null;
    setNow(Date.now());
  };

  const skipTimer = () => {
    setData((current) => {
      const nextMode: TimerMode =
        current.timer.mode === "focus"
          ? current.timer.completedFocusSessions > 0 &&
            current.timer.completedFocusSessions %
              current.settings.longBreakInterval ===
              0
            ? "longBreak"
            : "shortBreak"
          : "focus";
      const duration = modeDuration(nextMode, current.settings);
      return {
        ...current,
        timer: {
          ...current.timer,
          mode: nextMode,
          durationSeconds: duration,
          remainingSeconds: duration,
          status: "idle",
          endsAt: null,
          sessionId: null,
          sessionStartedAt: null,
          note: "",
        },
      };
    });
    completionGuard.current = null;
    setNow(Date.now());
  };

  const changeTimerMode = (mode: TimerMode) => {
    const duration = modeDuration(mode, data.settings);
    setData((current) => ({
      ...current,
      timer: {
        ...current.timer,
        mode,
        durationSeconds: duration,
        remainingSeconds: duration,
        status: "idle",
        endsAt: null,
        sessionId: null,
        sessionStartedAt: null,
      },
    }));
    completionGuard.current = null;
    setNow(Date.now());
  };

  const selectTimerTask = (taskId: string | null) => {
    setData((current) => ({
      ...current,
      timer: { ...current.timer, taskId },
    }));
  };

  const setTimerNote = (note: string) => {
    setData((current) => ({
      ...current,
      timer: { ...current.timer, note },
    }));
  };

  const openTaskEditor = (task?: Task | null, defaultDate?: string) => {
    setTaskEditor({
      open: true,
      task: task ?? null,
      defaultDate: defaultDate ?? todayKey(),
    });
  };

  const saveTaskDraft = (draft: TaskDraft) => {
    const tags = [
      ...new Set(
        draft.tagsText
          .split(/[,，]/)
          .map((tag) => tag.trim().replace(/^#/, ""))
          .filter(Boolean),
      ),
    ].slice(0, 12);
    setData((current) => {
      if (draft.id) {
        return {
          ...current,
          tasks: current.tasks.map((task) =>
            task.id === draft.id
              ? {
                  ...task,
                  title: draft.title.trim(),
                  notes: draft.notes.trim(),
                  priority: draft.priority,
                  tags,
                  dueDate: draft.dueDate,
                  plannedDate: draft.plannedDate,
                  plannedTime: draft.plannedTime,
                  estimatedPomodoros: Math.max(
                    1,
                    Math.round(draft.estimatedPomodoros),
                  ),
                }
              : task,
          ),
        };
      }
      const task: Task = {
        id: createId("task"),
        title: draft.title.trim(),
        notes: draft.notes.trim(),
        priority: draft.priority,
        tags,
        dueDate: draft.dueDate,
        plannedDate: draft.plannedDate,
        plannedTime: draft.plannedTime,
        estimatedPomodoros: Math.max(
          1,
          Math.round(draft.estimatedPomodoros),
        ),
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        order:
          current.tasks.reduce((highest, item) => Math.max(highest, item.order), 0) +
          1,
      };
      return { ...current, tasks: [...current.tasks, task] };
    });
    showToast(draft.id ? "任务已更新。" : "任务已添加。");
  };

  const toggleTask = (task: Task) => {
    const willComplete = !task.completed;
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((item) =>
        item.id === task.id
          ? {
              ...item,
              completed: willComplete,
              completedAt: willComplete ? new Date().toISOString() : null,
            }
          : item,
      ),
    }));
    showToast(willComplete ? "任务已标记完成。" : "任务已恢复为未完成。");
  };

  const moveTaskToToday = (task: Task) => {
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((item) =>
        item.id === task.id
          ? { ...item, plannedDate: todayKey(), completed: false, completedAt: null }
          : item,
      ),
    }));
    showToast("任务已移到今天。");
  };

  const moveTaskOrder = (
    taskId: string,
    direction: -1 | 1,
    visibleTaskIds?: string[],
  ) => {
    setData((current) => {
      const sorted = [...current.tasks].sort((a, b) => a.order - b.order);
      const scope = visibleTaskIds?.length
        ? visibleTaskIds
        : sorted.map((task) => task.id);
      const scopeIndex = scope.indexOf(taskId);
      const targetId = scope[scopeIndex + direction];
      if (scopeIndex < 0 || !targetId) return current;
      const index = sorted.findIndex((task) => task.id === taskId);
      const target = sorted.findIndex((task) => task.id === targetId);
      if (index < 0 || target < 0) return current;
      [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
      const orderMap = new Map(sorted.map((task, order) => [task.id, order]));
      return {
        ...current,
        tasks: current.tasks.map((task) => ({
          ...task,
          order: orderMap.get(task.id) ?? task.order,
        })),
      };
    });
  };

  const startTaskFocus = (task: Task) => {
    if (data.timer.status === "running") {
      showToast("当前计时仍在进行。请先暂停或重置，再切换任务。");
      setPage("focus");
      return;
    }
    const duration = modeDuration("focus", data.settings);
    const sessionId = createId("timer");
    completionGuard.current = null;
    setData((current) => ({
      ...current,
      timer: {
        ...current.timer,
        mode: "focus",
        durationSeconds: duration,
        remainingSeconds: duration,
        status: "running",
        endsAt: Date.now() + duration * 1000,
        sessionId,
        sessionStartedAt: new Date().toISOString(),
        taskId: task.id,
        note: "",
      },
    }));
    setNow(Date.now());
    setPage("focus");
  };

  const updateSetting = <K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ) => {
    setData((current) => {
      const settings = { ...current.settings, [key]: value };
      let timer = current.timer;
      if (current.timer.status === "idle") {
        const changedDurations =
          key === "focusMinutes" ||
          key === "shortBreakMinutes" ||
          key === "longBreakMinutes";
        if (changedDurations) {
          const duration = modeDuration(current.timer.mode, settings);
          timer = {
            ...current.timer,
            durationSeconds: duration,
            remainingSeconds: duration,
          };
        }
      }
      return { ...current, settings, timer };
    });
  };

  const requestNotificationPermission = () => {
    if (typeof Notification === "undefined") {
      setNotificationStatus("unsupported");
      showToast("当前浏览器不支持系统通知。");
      return;
    }
    if (Notification.permission === "granted") {
      setNotificationStatus("granted");
      updateSetting("notificationsEnabled", true);
      showToast("浏览器通知已开启。");
      return;
    }
    if (Notification.permission === "denied") {
      setNotificationStatus("denied");
      showToast("通知已被浏览器阻止，请在站点设置中重新允许。");
      return;
    }
    void Notification.requestPermission().then((permission) => {
      setNotificationStatus(permission);
      if (permission === "granted") {
        updateSetting("notificationsEnabled", true);
        showToast("浏览器通知已开启。");
      } else {
        updateSetting("notificationsEnabled", false);
        showToast("未获得通知权限，计时仍会正常完成。");
      }
    });
  };

  const requestDeleteTask = (task: Task) => setConfirmState({ kind: "task", task });

  const saveDailyReview = (review: DailyReview) => {
    setData((current) => ({
      ...current,
      dailyReviews: { ...current.dailyReviews, [review.date]: review },
    }));
    showToast("今日复盘已保存。");
  };

  const saveWeeklyReview = (review: WeeklyReview) => {
    setData((current) => ({
      ...current,
      weeklyReviews: { ...current.weeklyReviews, [review.weekKey]: review },
    }));
    showToast("每周总结已保存。");
  };

  const saveMonthlyReview = (review: MonthlyReview) => {
    setData((current) => ({
      ...current,
      monthlyReviews: { ...current.monthlyReviews, [review.monthKey]: review },
    }));
    showToast("月度总结已保存。");
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `liubai-focus-backup-${todayKey()}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("JSON 备份已导出。");
  };

  const importData = async (file: File) => {
    if (file.size > 12 * 1024 * 1024) {
      throw new Error("文件超过 12 MB，请确认选择的是正确的 JSON 备份。");
    }
    const text = await file.text();
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error("JSON 格式无法解析，请检查文件是否完整。");
    }
    const imported = validateImportedData(raw);
    setData(imported);
    setPage("today");
    setNow(Date.now());
    showToast("数据导入成功。");
  };

  const requestClearData = () => setConfirmState({ kind: "clear-1" });

  const confirmAction = () => {
    if (!confirmState) return;
    if (confirmState.kind === "task") {
      setData((current) => ({
        ...current,
        tasks: current.tasks.filter((task) => task.id !== confirmState.task.id),
        timer:
          current.timer.taskId === confirmState.task.id
            ? { ...current.timer, taskId: null }
            : current.timer,
      }));
      showToast("任务已删除。");
      setConfirmState(null);
    } else if (confirmState.kind === "clear-1") {
      setConfirmState({ kind: "clear-2" });
    } else {
      const initial = createInitialData();
      setData(initial);
      completionGuard.current = null;
      setConfirmState(null);
      setPage("today");
      showToast("本地数据已清空。");
    }
  };

  const app: AppController = {
    page,
    setPage,
    data,
    timerRemaining,
    timerTask,
    notificationStatus,
    openTaskEditor,
    saveTaskDraft,
    requestDeleteTask,
    toggleTask,
    moveTaskToToday,
    moveTaskOrder,
    startTaskFocus,
    startTimer,
    toggleTimer,
    resetTimer,
    skipTimer,
    changeTimerMode,
    selectTimerTask,
    setTimerNote,
    saveDailyReview,
    saveWeeklyReview,
    saveMonthlyReview,
    updateSetting,
    requestNotificationPermission,
    testSound: () => playChime(),
    exportData,
    importData,
    requestClearData,
  };

  const pageContent = useMemo(() => {
    if (page === "today") return <TodayPage app={app} />;
    if (page === "tasks") return <TasksPage app={app} />;
    if (page === "focus") return <FocusPage app={app} />;
    if (page === "review") return <ReviewPage app={app} />;
    if (page === "stats") return <StatsPage app={app} />;
    return <SettingsPage app={app} />;
  }, [app, page]);

  return (
    <div className="app-shell">
      <div className="top-accent" />
      <header className="app-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={() => setPage("today")}
            aria-label="返回今日工作台"
          >
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              <strong>留白刻度</strong>
              <small>FOCUS REVIEW</small>
            </span>
          </button>
          <nav className="main-nav" aria-label="主要导航">
            {navItems.map((item) => (
              <button
                type="button"
                key={item.page}
                className={page === item.page ? "active" : ""}
                onClick={() => setPage(item.page)}
                aria-current={page === item.page ? "page" : undefined}
              >
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="header-meta">
            <span>{formatLongDate(todayKey())}</span>
            <small>{data.settings.weekStartsOn === 1 ? "周一" : "周日"}起 · 本地记录</small>
          </div>
        </div>
      </header>

      <main>{pageContent}</main>

      <footer className="app-footer">
        <div>
          <p>把注意力留给真正重要的事。</p>
          <span>LESS NOISE / MORE INTENTION</span>
        </div>
        <span>v1.0 · LOCAL FIRST</span>
      </footer>

      <TaskEditor
        open={taskEditor.open}
        task={taskEditor.task}
        defaultDate={taskEditor.defaultDate}
        onClose={() => setTaskEditor((current) => ({ ...current, open: false }))}
        onSave={saveTaskDraft}
        onDelete={(task) => {
          setTaskEditor((current) => ({ ...current, open: false }));
          requestDeleteTask(task);
        }}
      />

      <Modal
        open={confirmState !== null}
        title={
          confirmState?.kind === "task"
            ? "删除这项任务？"
            : confirmState?.kind === "clear-1"
              ? "清空全部本地数据？"
              : "最后确认：此操作无法恢复"
        }
        eyebrow={
          confirmState?.kind === "task"
            ? "REMOVE TASK"
            : confirmState?.kind === "clear-1"
              ? "DELETE LOCAL DATA · 1 / 2"
              : "DELETE LOCAL DATA · 2 / 2"
        }
        onClose={() => setConfirmState(null)}
        footer={
          <>
            <span className="modal-footer-spacer" />
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setConfirmState(null)}
            >
              取消
            </button>
            <button
              type="button"
              className="button button-danger"
              onClick={confirmAction}
            >
              {confirmState?.kind === "task"
                ? "确认删除"
                : confirmState?.kind === "clear-1"
                  ? "继续清空"
                  : "永久清空数据"}
            </button>
          </>
        }
      >
        <div className="confirm-copy">
          <Icon
            name={confirmState?.kind === "task" ? "trash" : "bell"}
            size={24}
          />
          <div>
            <p>
              {confirmState?.kind === "task"
                ? `“${confirmState.task.title}”将从任务库中删除。已有专注记录会保留，但不再关联这项任务。`
                : confirmState?.kind === "clear-1"
                  ? "任务、专注记录、复盘、偏好设置和当前计时状态都会从当前浏览器中删除。建议先导出 JSON 备份。"
                  : "确认已经准备好不可恢复地清空全部数据？如果还没有备份，现在可以取消并先导出 JSON。"}
            </p>
            {confirmState?.kind === "clear-2" && (
              <p className="confirm-warning">清空后无法通过应用本身撤销。</p>
            )}
          </div>
        </div>
      </Modal>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Icon name="check" size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}
