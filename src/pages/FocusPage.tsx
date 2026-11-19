import { useMemo } from "react";
import type { AppController } from "../controller";
import type { TimerMode } from "../types";
import {
  formatTime,
  todayKey,
} from "../lib/date";
import { Icon } from "../components/Icon";
import {
  EmptyState,
  PageHeader,
  Panel,
  SectionHeading,
  StatLine,
} from "../components/shared";
import { TimerFace } from "../components/TimerFace";

const modes: Array<{ key: TimerMode; label: string; short: string }> = [
  { key: "focus", label: "专注", short: "FOCUS" },
  { key: "shortBreak", label: "短休息", short: "SHORT BREAK" },
  { key: "longBreak", label: "长休息", short: "LONG BREAK" },
];

export function FocusPage({ app }: { app: AppController }) {
  const { timer, settings, tasks, focusRecords } = app.data;
  const today = todayKey();
  const activeTasks = tasks.filter((task) => !task.completed);
  const todayRecords = useMemo(
    () =>
      focusRecords
        .filter((record) => record.date === today)
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [focusRecords, today],
  );
  const cycleProgress =
    timer.completedFocusSessions % settings.longBreakInterval;
  const modeDescription =
    timer.mode === "focus"
      ? "屏蔽通知，只做眼前这一件事。"
      : timer.mode === "shortBreak"
        ? "离开桌面几分钟，让注意力真正恢复。"
        : "完成了一组节奏，给自己一段完整的间隔。";

  return (
    <div className={`page focus-page mode-page-${timer.mode}`}>
      <PageHeader
        eyebrow="FOCUS / TIMER"
        title="专注"
        description="计时不是压力。它只是帮你在一个清晰边界内，只做一件事。"
        aside={
          <div className="focus-cycle-aside">
            <span>当前节奏</span>
            <div className="cycle-dots" aria-label={`本轮已完成 ${cycleProgress} 个番茄`}>
              {Array.from({ length: settings.longBreakInterval }, (_, index) => (
                <i
                  className={index < cycleProgress ? "done" : ""}
                  key={index}
                />
              ))}
            </div>
            <small>每 {settings.longBreakInterval} 个番茄进入长休息</small>
          </div>
        }
      />

      <div className="focus-layout">
        <Panel className="focus-stage">
          <div className="mode-tabs" role="tablist" aria-label="计时模式">
            {modes.map((mode) => (
              <button
                key={mode.key}
                type="button"
                className={timer.mode === mode.key ? "active" : ""}
                onClick={() => app.changeTimerMode(mode.key)}
                role="tab"
                aria-selected={timer.mode === mode.key}
                disabled={timer.status === "running"}
                title={timer.status === "running" ? "请先暂停当前计时再切换" : mode.label}
              >
                <span>{mode.short}</span>
                {mode.label}
              </button>
            ))}
          </div>
          <p className="focus-mode-description">{modeDescription}</p>
          <TimerFace
            mode={timer.mode}
            status={timer.status}
            remainingSeconds={app.timerRemaining}
            durationSeconds={timer.durationSeconds}
            task={app.timerTask}
            onStart={() => app.startTimer()}
            onPause={app.toggleTimer}
            onReset={app.resetTimer}
            onSkip={app.skipTimer}
          />
          <div className="focus-stage-footer">
            <StatLine
              label="本轮时长"
              value={`${Math.round(timer.durationSeconds / 60)} 分钟`}
            />
            <StatLine
              label="计时方式"
              value={timer.status === "running" ? "真实时间戳" : "等待开始"}
            />
            <StatLine
              label="下一轮"
              value={
                settings.autoStartBreak || settings.autoStartFocus
                  ? "自动衔接已开启"
                  : "手动开始"
              }
            />
          </div>
        </Panel>

        <aside className="focus-side">
          <Panel>
            <SectionHeading
              title="本轮上下文"
              note="专注记录会关联这里的任务与备注"
            />
            <label className="field">
              <span>关联任务</span>
              <select
                value={timer.taskId ?? ""}
                onChange={(event) =>
                  app.selectTimerTask(event.target.value || null)
                }
                disabled={timer.status === "running"}
              >
                <option value="">不关联任务</option>
                {activeTasks.map((task) => (
                  <option value={task.id} key={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>本次备注</span>
              <textarea
                rows={4}
                value={timer.note}
                onChange={(event) => app.setTimerNote(event.target.value)}
                placeholder="聚焦目标、完成标准，或记下被打断的原因……"
              />
            </label>
            <div className="focus-note-tip">
              <Icon name="note" size={15} />
              <span>备注会随完成的番茄写入当天专注记录。</span>
            </div>
          </Panel>

          <Panel>
            <SectionHeading
              title="今日专注记录"
              note={`${todayRecords.length} 个完整番茄`}
              action={
                <button
                  type="button"
                  className="text-button muted"
                  onClick={() => app.setPage("stats")}
                >
                  查看统计
                </button>
              }
            />
            {todayRecords.length ? (
              <div className="session-list">
                {todayRecords.slice(0, 6).map((record) => (
                  <article key={record.id} className="session-item">
                    <span className="session-index">
                      {todayRecords.length - todayRecords.indexOf(record)}
                    </span>
                    <div>
                      <div className="session-title">
                        <strong>{record.taskTitle}</strong>
                        <span>{record.durationMinutes} 分钟</span>
                      </div>
                      <p>
                        {formatTime(record.startedAt)} — {formatTime(record.completedAt)}
                        {record.note ? ` · ${record.note}` : ""}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                compact
                title="今天还没有完整番茄"
                text="完成一轮专注后，记录会自动出现在这里。跳过或重置不会生成记录。"
              />
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
