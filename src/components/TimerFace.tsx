import type { Task, TimerMode, TimerStatus } from "../types";
import { formatClock } from "../lib/date";
import { Icon } from "./Icon";

const modeLabels: Record<TimerMode, { short: string; title: string; helper: string }> = {
  focus: {
    short: "专注",
    title: "专注进行中",
    helper: "把注意力留给眼前这一件事",
  },
  shortBreak: {
    short: "短休息",
    title: "短暂离开",
    helper: "起身、喝水，让视线离开屏幕",
  },
  longBreak: {
    short: "长休息",
    title: "充分休息",
    helper: "这一轮已经结束，慢一点再回来",
  },
};

interface TimerFaceProps {
  mode: TimerMode;
  status: TimerStatus;
  remainingSeconds: number;
  durationSeconds: number;
  task?: Task | null;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  compact?: boolean;
}

export function TimerFace({
  mode,
  status,
  remainingSeconds,
  durationSeconds,
  task,
  onStart,
  onPause,
  onReset,
  onSkip,
  compact,
}: TimerFaceProps) {
  const progress =
    durationSeconds > 0
      ? Math.max(0, Math.min(1, remainingSeconds / durationSeconds))
      : 0;
  const labels = modeLabels[mode];
  const actionLabel =
    status === "running"
      ? "暂停"
      : status === "paused"
        ? "继续"
        : mode === "focus"
          ? "开始专注"
          : "开始休息";
  return (
    <div
      className={`timer-face timer-face-${mode} ${compact ? "timer-face-compact" : ""}`}
    >
      <div className="timer-status">
        <span className="status-dot" />
        {status === "running"
          ? labels.title
          : status === "paused"
            ? "计时已暂停"
            : labels.helper}
      </div>
      <div
        className="timer-orbit"
        style={{ "--timer-progress": `${progress * 360}deg` } as React.CSSProperties}
      >
        <div className="timer-orbit-inner">
          <span className="timer-mode-label">{labels.short}</span>
          <time className="timer-digits" dateTime={`PT${remainingSeconds}S`}>
            {formatClock(remainingSeconds)}
          </time>
          <span className="timer-session-task">
            {mode === "focus"
              ? task?.title || "不关联任务"
              : "休息计时"}
          </span>
        </div>
      </div>
      <div className="timer-controls">
        <button
          type="button"
          className="button button-primary timer-primary"
          onClick={status === "running" ? onPause : onStart}
          aria-label={actionLabel}
        >
          <Icon name={status === "running" ? "pause" : "play"} size={15} />
          {actionLabel}
        </button>
        <button
          type="button"
          className="icon-button timer-secondary"
          onClick={onReset}
          aria-label="重置当前计时"
          title="重置 (R)"
        >
          <Icon name="reset" size={17} />
        </button>
        <button
          type="button"
          className="icon-button timer-secondary"
          onClick={onSkip}
          aria-label="跳过本轮"
          title="跳过本轮"
        >
          <Icon name="skip" size={17} />
        </button>
      </div>
      {!compact && (
        <p className="timer-shortcut">
          空格键开始或暂停
          <span />
          R 重置
        </p>
      )}
    </div>
  );
}
