import { useMemo, useState } from "react";
import type { AppController } from "../controller";
import {
  currentStreak,
  metricsForDate,
  metricsForRange,
  weekRange,
} from "../lib/analytics";
import {
  addDays,
  formatLongDate,
  formatShortDate,
  todayKey,
  toMonthKey,
  weekDays,
} from "../lib/date";
import { Heatmap } from "../components/Heatmap";
import { Icon } from "../components/Icon";
import { MiniBarChart } from "../components/MiniBarChart";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  Panel,
  SectionHeading,
  StatLine,
  TaskRow,
} from "../components/shared";
import { TimerFace } from "../components/TimerFace";

export function TodayPage({ app }: { app: AppController }) {
  const { data } = app;
  const today = todayKey();
  const [quickTitle, setQuickTitle] = useState("");
  const [quickTime, setQuickTime] = useState("");
  const metrics = metricsForDate(today, data.tasks, data.focusRecords);
  const streak = currentStreak(data.focusRecords);
  const range = weekRange(today, data.settings.weekStartsOn);
  const weekMetrics = metricsForRange(
    range.start,
    range.end,
    data.tasks,
    data.focusRecords,
  );
  const plannedTasks = data.tasks
    .filter((task) => task.plannedDate === today)
    .sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      if (a.plannedTime && b.plannedTime) return a.plannedTime.localeCompare(b.plannedTime);
      if (a.plannedTime) return -1;
      if (b.plannedTime) return 1;
      return a.order - b.order;
    });
  const unscheduledTasks = data.tasks
    .filter((task) => !task.completed && !task.plannedDate)
    .sort((a, b) => a.order - b.order)
    .slice(0, 4);
  const todayTaskCount = data.tasks.filter((task) => task.plannedDate === today).length;
  const completedTodayTaskCount = getCompletedPlannedCount(today, data.tasks);
  const progress =
    todayTaskCount > 0 ? Math.round((completedTodayTaskCount / todayTaskCount) * 100) : 0;
  const weekChart = useMemo(() => {
    const days = weekDays(range.start);
    return days.map((day) => {
      const minutes = data.focusRecords
        .filter((record) => record.date === day.key)
        .reduce((sum, record) => sum + record.durationMinutes, 0);
      return { label: day.short, value: minutes };
    });
  }, [data.focusRecords, range.start]);
  const recentDays = useMemo(
    () =>
      data.focusRecords.filter((record) => record.date >= addDays(today, -6)).length,
    [data.focusRecords, today],
  );

  const addQuickTask = () => {
    if (!quickTitle.trim()) return;
    app.saveTaskDraft({
      title: quickTitle.trim(),
      notes: "",
      priority: "medium",
      tagsText: "",
      dueDate: "",
      plannedDate: today,
      plannedTime: quickTime,
      estimatedPomodoros: 1,
    });
    setQuickTitle("");
    setQuickTime("");
  };

  return (
    <div className="page today-page">
      <PageHeader
        eyebrow="TODAY / DAILY DESK"
        title="今日计划"
        description="把今天变清晰：安排真正重要的事，然后一次只专注一件。"
        aside={
          <div className="date-summary">
            <span>{formatLongDate(today)}</span>
            <strong>
              已完成 {metrics.completedTasks}
              <small> / {todayTaskCount} 项</small>
            </strong>
          </div>
        }
      />

      <div className="metric-grid">
        <MetricCard
          icon="clock"
          label="今日专注"
          value={metrics.focusMinutes}
          unit="MIN"
          note={metrics.pomodoros ? `来自 ${metrics.pomodoros} 个完整番茄` : "从第一个番茄开始"}
          accent
        />
        <MetricCard
          icon="focus"
          label="完成番茄"
          value={metrics.pomodoros}
          unit="轮"
          note={metrics.pomodoros ? "真实完成的专注轮次" : "暂无专注记录"}
        />
        <MetricCard
          icon="check"
          label="完成任务"
          value={metrics.completedTasks}
          unit="项"
          note={metrics.unfinishedTasks ? `今日仍有 ${metrics.unfinishedTasks} 项待办` : "今日任务已清空"}
        />
        <MetricCard
          icon="flame"
          label="连续专注"
          value={streak}
          unit="天"
          note={streak ? "保持节奏，不在数量" : "今天即可建立新的连续记录"}
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <Panel className="timeline-panel">
            <SectionHeading
              title="今日时间线"
              note={`${todayTaskCount} 项计划 · ${completedTodayTaskCount} 项完成`}
              action={
                <button
                  type="button"
                  className="text-button"
                  onClick={() => app.openTaskEditor(null, today)}
                >
                  <Icon name="plus" size={14} />
                  添加任务
                </button>
              }
            />
            <form
              className="quick-add"
              onSubmit={(event) => {
                event.preventDefault();
                addQuickTask();
              }}
            >
              <Icon name="plus" size={17} />
              <input
                value={quickTitle}
                onChange={(event) => setQuickTitle(event.target.value)}
                placeholder="快速添加今天的任务，按回车确认"
                aria-label="快速添加今日任务标题"
              />
              <input
                type="time"
                className="quick-time"
                value={quickTime}
                onChange={(event) => setQuickTime(event.target.value)}
                aria-label="计划时间"
              />
              <button
                className="button button-secondary quick-submit"
                type="submit"
                disabled={!quickTitle.trim()}
              >
                添加
              </button>
            </form>

            <div className="timeline-list">
              {plannedTasks.length ? (
                plannedTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    records={data.focusRecords}
                    onEdit={(item) => app.openTaskEditor(item)}
                    onToggle={app.toggleTask}
                    onFocus={app.startTaskFocus}
                  />
                ))
              ) : (
                <EmptyState
                  title="今天的纸面还很干净"
                  text="先写下一件最值得完成的事。任务会自动出现在这里。"
                  action={
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => app.openTaskEditor(null, today)}
                    >
                      安排第一项任务
                    </button>
                  }
                />
              )}
            </div>
          </Panel>

          <Panel>
            <SectionHeading
              title="待安排"
              note="尚未放入具体日期的任务"
              action={
                <button
                  type="button"
                  className="text-button muted"
                  onClick={() => app.setPage("tasks")}
                >
                  查看全部
                  <Icon name="arrowRight" size={14} />
                </button>
              }
            />
            {unscheduledTasks.length ? (
              <div className="backlog-grid">
                {unscheduledTasks.map((task) => (
                  <article className="backlog-item" key={task.id}>
                    <div>
                      <span className={`backlog-priority priority-${task.priority}`} />
                      <h3>{task.title}</h3>
                      <p>{task.tags.length ? task.tags.map((tag) => `#${tag}`).join(" ") : "未分类"}</p>
                    </div>
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => app.moveTaskToToday(task)}
                    >
                      移到今天
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <p className="inline-empty">没有待安排任务。所有事项都已放进计划。</p>
            )}
          </Panel>
        </div>

        <aside className="dashboard-side">
          <Panel className={`current-timer-panel mode-${app.data.timer.mode}`}>
            <SectionHeading
              title="当前专注"
              note={app.data.timer.status === "running" ? "计时正在后台保持准确" : "准备好时再开始"}
              action={<span className="live-badge">{app.data.timer.status === "running" ? "LIVE" : "READY"}</span>}
            />
            <TimerFace
              compact
              mode={app.data.timer.mode}
              status={app.data.timer.status}
              remainingSeconds={app.timerRemaining}
              durationSeconds={app.data.timer.durationSeconds}
              task={app.timerTask}
              onStart={() => app.startTimer()}
              onPause={app.toggleTimer}
              onReset={app.resetTimer}
              onSkip={app.skipTimer}
            />
          </Panel>

          <Panel className="progress-panel">
            <SectionHeading title="今日完成进度" note={`${completedTodayTaskCount} / ${todayTaskCount || 0} 项任务`} />
            <div className="large-progress">
              <div className="large-progress-head">
                <strong>{progress}<small>%</small></strong>
                <span>{progress === 100 && todayTaskCount ? "今日计划已完成" : "按自己的节奏推进"}</span>
              </div>
              <div className="progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="stat-lines">
              <StatLine label="本周专注" value={`${weekMetrics.focusMinutes} 分钟`} />
              <StatLine label="近 7 天记录" value={`${recentDays} 个番茄`} />
            </div>
          </Panel>

          <Panel>
            <SectionHeading
              title="本周专注"
              note={`${formatShortDate(range.start)} — ${formatShortDate(range.end)}`}
              action={
                <button className="text-button muted" type="button" onClick={() => app.setPage("stats")}>
                  统计
                  <Icon name="arrowRight" size={14} />
                </button>
              }
            />
            <MiniBarChart data={weekChart} />
          </Panel>

          <Panel>
            <SectionHeading title="本月专注热力" note={`${toMonthKey(new Date()).replace("-", " / ")}`} />
            <Heatmap
              compact
              monthKey={toMonthKey(new Date())}
              records={data.focusRecords}
              weekStartsOn={data.settings.weekStartsOn}
              onSelectDay={() => app.setPage("stats")}
            />
            <div className="heat-legend">
              <span>少</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <i key={level} className={`legend-cell level-${level}`} />
              ))}
              <span>多</span>
            </div>
          </Panel>

          <button
            type="button"
            className="review-cta"
            onClick={() => app.setPage("review")}
          >
            <span>
              <Icon name="review" size={18} />
              <strong>给今天留几句话</strong>
              <small>{data.dailyReviews[today] ? "今日复盘已保存，可继续编辑" : "整理成果、阻碍与明天重点"}</small>
            </span>
            <Icon name="arrowRight" size={18} />
          </button>
        </aside>
      </div>
    </div>
  );
}

function getCompletedPlannedCount(today: string, tasks: AppController["data"]["tasks"]): number {
  return tasks.filter((task) => task.plannedDate === today && task.completed).length;
}
