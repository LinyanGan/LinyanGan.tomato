import type { ReactNode } from "react";
import type { FocusRecord, Task } from "../types";
import { taskPomodoroCount } from "../lib/analytics";
import { formatClock, formatDuration } from "../lib/date";
import { Icon, type IconName } from "./Icon";

export function PageHeader({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {aside && <div className="page-header-aside">{aside}</div>}
    </header>
  );
}

export function SectionHeading({
  title,
  note,
  action,
}: {
  title: string;
  note?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export function MetricCard({
  icon,
  label,
  value,
  unit,
  note,
  accent,
}: {
  icon: IconName;
  label: string;
  value: string | number;
  unit?: string;
  note: string;
  accent?: boolean;
}) {
  return (
    <article className={`metric-card ${accent ? "metric-accent" : ""}`}>
      <div className="metric-top">
        <span>{label}</span>
        <Icon name={icon} size={17} />
      </div>
      <div className="metric-value">
        <strong>{value}</strong>
        {unit && <small>{unit}</small>}
      </div>
      <p>{note}</p>
    </article>
  );
}

export function EmptyState({
  title,
  text,
  action,
  compact,
}: {
  title: string;
  text: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? "empty-compact" : ""}`}>
      <span className="empty-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      {action}
    </div>
  );
}

export function PriorityMark({
  priority,
}: {
  priority: Task["priority"];
}) {
  return (
    <span className={`priority-mark priority-${priority}`}>
      {priority === "high" ? "高" : priority === "medium" ? "中" : "低"}
    </span>
  );
}

export function TaskRow({
  task,
  records,
  onEdit,
  onToggle,
  onFocus,
  compact,
}: {
  task: Task;
  records: FocusRecord[];
  onEdit: (task: Task) => void;
  onToggle: (task: Task) => void;
  onFocus: (task: Task) => void;
  compact?: boolean;
}) {
  const completedPomodoros = taskPomodoroCount(task.id, records);
  const progress = Math.min(
    100,
    Math.round((completedPomodoros / Math.max(1, task.estimatedPomodoros)) * 100),
  );
  return (
    <article
      className={`task-row ${task.completed ? "task-completed" : ""} ${
        compact ? "task-row-compact" : ""
      }`}
    >
      <span className="timeline-dot" aria-hidden="true">
        <i />
      </span>
      <div className="task-time">
        <strong>{task.plannedTime || "待定"}</strong>
        <span>{task.estimatedPomodoros} 番茄</span>
      </div>
      <div className="task-main">
        <div className="task-title-line">
          <h3>{task.title}</h3>
          <PriorityMark priority={task.priority} />
        </div>
        {task.notes && <p className="task-note">{task.notes}</p>}
        <div className="task-meta">
          {task.tags.length > 0 && (
            <span className="tag-list">
              {task.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </span>
          )}
          {task.dueDate && (
            <span className="meta-item">
              <Icon name="calendar" size={13} />
              截止 {task.dueDate.slice(5).replace("-", "/")}
            </span>
          )}
          <span className="meta-item">
            {completedPomodoros}/{task.estimatedPomodoros} 已完成
          </span>
        </div>
        <div className="task-progress" aria-label={`任务进度 ${progress}%`}>
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="task-actions">
        {!task.completed && (
          <button
            type="button"
            className="task-action focus-action"
            onClick={() => onFocus(task)}
          >
            <Icon name="play" size={13} />
            开始专注
          </button>
        )}
        <button
          type="button"
          className={`task-action ${task.completed ? "restore-action" : ""}`}
          onClick={() => onToggle(task)}
        >
          <Icon name={task.completed ? "reset" : "check"} size={14} />
          {task.completed ? "恢复" : "完成"}
        </button>
        <button
          type="button"
          className="icon-button subtle"
          onClick={() => onEdit(task)}
          aria-label={`编辑任务：${task.title}`}
        >
          <Icon name="edit" size={15} />
        </button>
      </div>
    </article>
  );
}

export function StatLine({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="stat-line">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function TimerValue({
  seconds,
  large,
}: {
  seconds: number;
  large?: boolean;
}) {
  return (
    <span className={`timer-value ${large ? "timer-value-large" : ""}`}>
      {formatClock(seconds)}
    </span>
  );
}

export function formatMinutes(minutes: number): string {
  return formatDuration(minutes);
}
