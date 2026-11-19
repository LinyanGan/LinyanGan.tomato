import { useState } from "react";
import type { AppController } from "../controller";
import type { FocusRecord } from "../types";
import {
  currentStreak,
  dayName,
  metricsForDate,
  metricsForRange,
  monthRange,
  topTags,
  weekRange,
} from "../lib/analytics";
import {
  addDays,
  formatLongDate,
  formatShortDate,
  formatTime,
  localDateKeyFromIso,
  monthGrid,
  monthLabel,
  shiftMonth,
  shiftWeek,
  startOfWeek,
  todayKey,
  weekDays,
} from "../lib/date";
import { Heatmap } from "../components/Heatmap";
import { Icon } from "../components/Icon";
import { MiniBarChart } from "../components/MiniBarChart";
import { Modal } from "../components/Modal";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  Panel,
  SectionHeading,
  StatLine,
} from "../components/shared";

type StatsRange = "today" | "weekly" | "monthly";

export function StatsPage({ app }: { app: AppController }) {
  const { tasks, focusRecords, settings } = app.data;
  const [range, setRange] = useState<StatsRange>("weekly");
  const [anchor, setAnchor] = useState(todayKey());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const today = todayKey();
  const currentWeekStart = startOfWeek(today, settings.weekStartsOn);
  const currentMonth = anchor.slice(0, 7);

  const bounds =
    range === "today"
      ? { start: anchor, end: anchor }
      : range === "weekly"
        ? weekRange(anchor, settings.weekStartsOn)
        : monthRange(currentMonth);
  const metrics = metricsForRange(bounds.start, bounds.end, tasks, focusRecords);
  const rangeRecords = focusRecords.filter(
    (record) => record.date >= bounds.start && record.date <= bounds.end,
  );
  const streak = currentStreak(focusRecords);
  const tags = topTags(rangeRecords, 5);
  const chartData = buildChartData(range, anchor, focusRecords, settings.weekStartsOn);
  const rangeLabel =
    range === "today"
      ? formatLongDate(anchor)
      : `${formatShortDate(bounds.start)} — ${formatShortDate(bounds.end)}`;
  const nextDisabled =
    range === "today"
      ? anchor >= today
      : range === "weekly"
        ? startOfWeek(anchor, settings.weekStartsOn) >= currentWeekStart
        : currentMonth >= today.slice(0, 7);

  const navigate = (direction: -1 | 1) => {
    setAnchor((current) =>
      range === "today"
        ? addDays(current, direction)
        : range === "weekly"
          ? shiftWeek(current, direction)
          : `${shiftMonth(current.slice(0, 7), direction)}-01`,
    );
  };
  const selectRange = (next: StatsRange) => {
    setRange(next);
    setAnchor(today);
  };

  return (
    <div className="page stats-page">
      <PageHeader
        eyebrow="DATA / TRUE RECORDS"
        title="统计"
        description="数字只回答已经发生的事。看见节奏，再决定下一步调整什么。"
        aside={
          <div className="range-switcher" role="tablist" aria-label="统计范围">
            {[
              ["today", "今日"],
              ["weekly", "本周"],
              ["monthly", "本月"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={range === key}
                className={range === key ? "active" : ""}
                onClick={() => selectRange(key as StatsRange)}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <div className="period-bar">
        <button
          type="button"
          className="icon-button"
          onClick={() => navigate(-1)}
          aria-label="上一个周期"
        >
          <Icon name="arrowLeft" />
        </button>
        <div>
          <span>{range === "today" ? "DAY" : range === "weekly" ? "WEEK" : "MONTH"}</span>
          <strong>{rangeLabel}</strong>
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={() => navigate(1)}
          disabled={nextDisabled}
          aria-label="下一个周期"
        >
          <Icon name="arrowRight" />
        </button>
      </div>

      <div className="metric-grid">
        <MetricCard
          icon="clock"
          label="专注时长"
          value={metrics.focusMinutes}
          unit="MIN"
          note={`${metrics.pomodoros} 个完整番茄`}
          accent
        />
        <MetricCard
          icon="focus"
          label="完成番茄"
          value={metrics.pomodoros}
          unit="轮"
          note={metrics.pomodoros ? "仅统计已完成轮次" : "当前范围无专注记录"}
        />
        <MetricCard
          icon="check"
          label="完成任务"
          value={metrics.completedTasks}
          unit="项"
          note={`${metrics.unfinishedTasks} 项仍未完成`}
        />
        <MetricCard
          icon="flame"
          label="连续专注"
          value={streak}
          unit="天"
          note="截至今天或昨天连续"
        />
      </div>

      <div className="stats-grid">
        <Panel className="trend-panel">
          <SectionHeading
            title={range === "today" ? "时段专注分布" : range === "weekly" ? "每日专注趋势" : "本月每日专注"}
            note="单位：分钟 · 点击柱形查看当天"
            action={<span className="chart-total">{metrics.focusMinutes} MIN</span>}
          />
          <MiniBarChart
            data={chartData}
            emptyText="当前范围还没有完成的专注记录"
            onSelect={(index) => setSelectedDay(chartData[index].dateKey)}
          />
          <div className="chart-caption">
            <span>峰值</span>
            <strong>
              {Math.max(...chartData.map((item) => item.value), 0)} 分钟
            </strong>
            <span>·</span>
            <span>有记录天数</span>
            <strong>{new Set(rangeRecords.map((record) => record.date)).size} 天</strong>
          </div>
        </Panel>

        <Panel className="distribution-panel">
          <SectionHeading
            title="投入分布"
            note={`${range === "today" ? "今天" : range === "weekly" ? "本周" : "本月"}按任务标签汇总`}
          />
          {tags.length ? (
            <div className="distribution-list">
              {tags.map((tag, index) => {
                const max = tags[0].minutes || 1;
                return (
                  <div className="distribution-item" key={tag.label}>
                    <div>
                      <span className="distribution-index">0{index + 1}</span>
                      <strong>{tag.label}</strong>
                      <small>{tag.count} 个番茄</small>
                      <span>{tag.minutes} 分钟</span>
                    </div>
                    <div className="distribution-track">
                      <i style={{ width: `${Math.max(4, (tag.minutes / max) * 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              compact
              title="还没有可分布的记录"
              text="完成任务时添加标签，或给专注关联带标签的任务，统计会更具体。"
            />
          )}
        </Panel>

        <Panel className="task-rate-panel">
          <SectionHeading title="任务完成率" note="按计划日期与完成日期计算" />
          <div className="rate-visual">
            <div
              className="rate-ring"
              style={{ "--rate": `${metrics.completionRate * 3.6}deg` } as React.CSSProperties}
            >
              <div>
                <strong>{metrics.completionRate}<small>%</small></strong>
                <span>完成率</span>
              </div>
            </div>
            <div className="stat-lines">
              <StatLine label="已完成" value={`${metrics.completedTasks} 项`} />
              <StatLine label="未完成" value={`${metrics.unfinishedTasks} 项`} />
              <StatLine label="专注记录" value={`${metrics.pomodoros} 条`} />
            </div>
          </div>
        </Panel>

        <Panel className="stats-heat-panel">
          <SectionHeading
            title="当月专注热力"
            note={monthLabel(currentMonth)}
            action={<span className="heat-note">颜色越亮，投入越多</span>}
          />
          <Heatmap
            monthKey={currentMonth}
            records={focusRecords}
            weekStartsOn={settings.weekStartsOn}
            onSelectDay={setSelectedDay}
          />
          <div className="heat-legend">
            <span>少</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <i key={level} className={`legend-cell level-${level}`} />
            ))}
            <span>多</span>
          </div>
        </Panel>
      </div>

      <DayDetailModal
        app={app}
        dateKey={selectedDay}
        onClose={() => setSelectedDay(null)}
      />
    </div>
  );
}

function buildChartData(
  range: StatsRange,
  anchor: string,
  records: FocusRecord[],
  weekStartsOn: 0 | 1,
) {
  if (range === "today") {
    const buckets = [
      { label: "06", start: 6, end: 9 },
      { label: "09", start: 9, end: 12 },
      { label: "12", start: 12, end: 15 },
      { label: "15", start: 15, end: 18 },
      { label: "18", start: 18, end: 21 },
      { label: "21", start: 21, end: 30 },
    ];
    const todayRecords = records.filter((record) => record.date === anchor);
    return buckets.map((bucket) => ({
      label: bucket.label,
      dateKey: anchor,
      value: todayRecords
        .filter((record) => {
          const hour = new Date(record.startedAt).getHours();
          const adjusted = hour < 6 ? hour + 24 : hour;
          return adjusted >= bucket.start && adjusted < bucket.end;
        })
        .reduce((sum, record) => sum + record.durationMinutes, 0),
    }));
  }
  if (range === "weekly") {
    const start = startOfWeek(anchor, weekStartsOn);
    return weekDays(start).map((day) => ({
      label: day.short,
      dateKey: day.key,
      value: records
        .filter((record) => record.date === day.key)
        .reduce((sum, record) => sum + record.durationMinutes, 0),
    }));
  }
  const monthKey = anchor.slice(0, 7);
  return monthGrid(monthKey)
    .filter((key): key is string => Boolean(key))
    .map((key) => ({
      label: String(Number(key.slice(-2))),
      dateKey: key,
      value: records
        .filter((record) => record.date === key)
        .reduce((sum, record) => sum + record.durationMinutes, 0),
    }));
}

function DayDetailModal({
  app,
  dateKey,
  onClose,
}: {
  app: AppController;
  dateKey: string | null;
  onClose: () => void;
}) {
  if (!dateKey) return null;
  const metrics = metricsForDate(dateKey, app.data.tasks, app.data.focusRecords);
  const records = app.data.focusRecords
    .filter((record) => record.date === dateKey)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const completedTasks = app.data.tasks.filter(
    (task) =>
      task.completed &&
      task.completedAt &&
      localDateKeyFromIso(task.completedAt) === dateKey,
  );
  const plannedTasks = app.data.tasks.filter(
    (task) => task.plannedDate === dateKey && !task.completed,
  );

  return (
    <Modal
      open
      title="当天记录"
      eyebrow={`${formatLongDate(dateKey)} · ${dayName(dateKey)}`}
      onClose={onClose}
      wide
    >
      <div className="day-detail-stats">
        <div><span>专注</span><strong>{metrics.focusMinutes} 分钟</strong></div>
        <div><span>番茄</span><strong>{metrics.pomodoros} 个</strong></div>
        <div><span>完成任务</span><strong>{metrics.completedTasks} 项</strong></div>
        <div><span>未完成计划</span><strong>{metrics.unfinishedTasks} 项</strong></div>
      </div>
      <div className="day-detail-grid">
        <section>
          <h3>专注记录</h3>
          {records.length ? (
            <div className="detail-records">
              {records.map((record) => (
                <div key={record.id}>
                  <span>{formatTime(record.startedAt)} — {formatTime(record.completedAt)}</span>
                  <strong>{record.taskTitle}</strong>
                  <small>{record.durationMinutes} 分钟{record.note ? ` · ${record.note}` : ""}</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="inline-empty">当天没有完整的专注记录。</p>
          )}
        </section>
        <section>
          <h3>任务变化</h3>
          {completedTasks.length ? (
            <div className="detail-task-list">
              {completedTasks.map((task) => (
                <div key={task.id}><Icon name="check" size={14} /><span>{task.title}</span></div>
              ))}
            </div>
          ) : (
            <p className="inline-empty">当天没有完成的任务。</p>
          )}
          {plannedTasks.length > 0 && (
            <p className="detail-unfinished">另有 {plannedTasks.length} 项计划未完成。</p>
          )}
        </section>
      </div>
    </Modal>
  );
}
