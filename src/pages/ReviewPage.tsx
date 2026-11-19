import { useEffect, useMemo, useState } from "react";
import type { AppController } from "../controller";
import type {
  DailyReview,
  Energy,
  Mood,
  MonthlyReview,
  WeeklyReview,
} from "../types";
import {
  mainFocusPeriod,
  metricsForDate,
  metricsForRange,
  monthRange,
  topTags,
  topTasks,
  weekRange,
} from "../lib/analytics";
import {
  formatLongDate,
  formatShortDate,
  monthLabel,
  shiftMonth,
  shiftWeek,
  startOfWeek,
  todayKey,
  toMonthKey,
  weekDays,
} from "../lib/date";
import { Heatmap } from "../components/Heatmap";
import { Icon } from "../components/Icon";
import { MiniBarChart } from "../components/MiniBarChart";
import {
  PageHeader,
  Panel,
  SectionHeading,
  StatLine,
} from "../components/shared";

type ReviewTab = "daily" | "weekly" | "monthly";

const moods: Array<{ key: Mood; label: string }> = [
  { key: "great", label: "充实" },
  { key: "good", label: "平稳" },
  { key: "neutral", label: "一般" },
  { key: "low", label: "低落" },
  { key: "bad", label: "糟糕" },
];

const energies: Array<{ key: Energy; label: string }> = [
  { key: "high", label: "充沛" },
  { key: "medium", label: "正常" },
  { key: "low", label: "疲惫" },
];

export function ReviewPage({ app }: { app: AppController }) {
  const [tab, setTab] = useState<ReviewTab>("daily");
  const [dateKey, setDateKey] = useState(todayKey());
  const [weekKey, setWeekKey] = useState(
    startOfWeek(todayKey(), app.data.settings.weekStartsOn),
  );
  const [monthKey, setMonthKey] = useState(toMonthKey(new Date()));

  return (
    <div className="page review-page">
      <PageHeader
        eyebrow="REVIEW / REFLECTION"
        title="复盘"
        description="先看事实，再写判断。记录发生了什么，也留下下一步要去哪里。"
        aside={
          <div className="review-tab-aside">
            <span>记录周期</span>
            <strong>{tab === "daily" ? "日" : tab === "weekly" ? "周" : "月"}</strong>
          </div>
        }
      />

      <div className="review-tabs" role="tablist" aria-label="复盘范围">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "daily"}
          className={tab === "daily" ? "active" : ""}
          onClick={() => setTab("daily")}
        >
          <span>01</span>
          一日总结
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "weekly"}
          className={tab === "weekly" ? "active" : ""}
          onClick={() => setTab("weekly")}
        >
          <span>02</span>
          每周总结
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "monthly"}
          className={tab === "monthly" ? "active" : ""}
          onClick={() => setTab("monthly")}
        >
          <span>03</span>
          月度总结
        </button>
      </div>

      {tab === "daily" && (
        <DailyReviewPanel
          app={app}
          dateKey={dateKey}
          setDateKey={setDateKey}
        />
      )}
      {tab === "weekly" && (
        <WeeklyReviewPanel
          app={app}
          weekKey={weekKey}
          setWeekKey={setWeekKey}
        />
      )}
      {tab === "monthly" && (
        <MonthlyReviewPanel
          app={app}
          monthKey={monthKey}
          setMonthKey={setMonthKey}
          openDay={(key) => {
            setDateKey(key);
            setTab("daily");
          }}
        />
      )}
    </div>
  );
}

function ReviewPeriodControl({
  label,
  children,
  onPrevious,
  onNext,
  nextDisabled,
}: {
  label: string;
  children: React.ReactNode;
  onPrevious: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
}) {
  return (
    <div className="period-control">
      <span>{label}</span>
      <div>
        <button className="icon-button subtle" type="button" onClick={onPrevious} aria-label="上一个周期">
          <Icon name="arrowLeft" size={15} />
        </button>
        {children}
        <button
          className="icon-button subtle"
          type="button"
          onClick={onNext}
          aria-label="下一个周期"
          disabled={nextDisabled}
        >
          <Icon name="arrowRight" size={15} />
        </button>
      </div>
    </div>
  );
}

function AutoStat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="review-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function DailyReviewPanel({
  app,
  dateKey,
  setDateKey,
}: {
  app: AppController;
  dateKey: string;
  setDateKey: (value: string) => void;
}) {
  const { tasks, focusRecords } = app.data;
  const saved = app.data.dailyReviews[dateKey];
  const metrics = metricsForDate(dateKey, tasks, focusRecords);
  const dayRecords = focusRecords.filter((record) => record.date === dateKey);
  const [draft, setDraft] = useState<DailyReview>(emptyDaily(dateKey));
  const [status, setStatus] = useState("未保存");

  useEffect(() => {
    setDraft(saved ?? emptyDaily(dateKey));
    setStatus(saved ? `上次保存于 ${formatSavedTime(saved.updatedAt)}` : "尚未填写");
  }, [dateKey, saved]);

  const patch = <K extends keyof DailyReview>(key: K, value: DailyReview[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setStatus("有未保存的修改");
  };
  const save = () => {
    app.saveDailyReview({ ...draft, date: dateKey, updatedAt: new Date().toISOString() });
    setStatus("已保存");
  };
  const today = todayKey();

  return (
    <div className="review-layout">
      <div className="review-main">
        <Panel>
          <div className="review-panel-head">
            <SectionHeading title="今日事实" note="以下数据由真实记录自动计算" />
            <ReviewPeriodControl
              label="选择日期"
              onPrevious={() => setDateKey(shiftDate(dateKey, -1))}
              onNext={() => setDateKey(shiftDate(dateKey, 1))}
              nextDisabled={dateKey >= today}
            >
              <input
                type="date"
                value={dateKey}
                max={today}
                onChange={(event) => event.target.value && setDateKey(event.target.value)}
                aria-label="选择复盘日期"
              />
            </ReviewPeriodControl>
          </div>
          <div className="auto-label">
            <span>AUTO</span>
            自动统计
          </div>
          <div className="review-stat-grid">
            <AutoStat label="专注时长" value={`${metrics.focusMinutes} 分钟`} />
            <AutoStat label="完成番茄" value={`${metrics.pomodoros} 个`} />
            <AutoStat label="完成任务" value={`${metrics.completedTasks} 项`} />
            <AutoStat label="未完成任务" value={`${metrics.unfinishedTasks} 项`} />
            <AutoStat label="主要专注时段" value={mainFocusPeriod(dayRecords)} />
            <AutoStat
              label="主要投入"
              value={topTasks(dayRecords, 1)[0]?.label || "暂无记录"}
            />
          </div>
          <p className="review-date-caption">
            {formatLongDate(dateKey)}
            <span>·</span>
            {dayRecords.length ? "事实来自当天已完成的专注记录" : "当天没有完成的番茄记录"}
          </p>
        </Panel>

        <Panel>
          <div className="review-panel-head">
            <SectionHeading title="日终书写" note="把事实整理成可以继续行动的判断" />
            <span className="save-status">{status}</span>
          </div>
          <div className="manual-label">
            <span>MANUAL</span>
            手动记录
          </div>
          <div className="form-grid review-form">
            <label className="field field-full">
              <span>今天最重要的成果</span>
              <textarea
                rows={3}
                value={draft.topAchievement}
                onChange={(event) => patch("topAchievement", event.target.value)}
                placeholder="今天真正推动了什么？"
              />
            </label>
            <label className="field field-full">
              <span>分心原因或遇到的阻碍</span>
              <textarea
                rows={3}
                value={draft.blockers}
                onChange={(event) => patch("blockers", event.target.value)}
                placeholder="哪里被打断了？下次可以怎样减少摩擦？"
              />
            </label>
            <fieldset className="choice-field">
              <legend>今天的心情</legend>
              <div className="choice-row">
                {moods.map((mood) => (
                  <button
                    type="button"
                    key={mood.key}
                    className={draft.mood === mood.key ? "active" : ""}
                    onClick={() => patch("mood", mood.key)}
                  >
                    {mood.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="choice-field">
              <legend>今天的精力</legend>
              <div className="choice-row">
                {energies.map((energy) => (
                  <button
                    type="button"
                    key={energy.key}
                    className={draft.energy === energy.key ? "active" : ""}
                    onClick={() => patch("energy", energy.key)}
                  >
                    {energy.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="field field-full tomorrow-list">
              <legend>明天最重要的三件事</legend>
              {draft.tomorrowTop3.map((item, index) => (
                <label key={index}>
                  <span>0{index + 1}</span>
                  <input
                    value={item}
                    onChange={(event) => {
                      const next = [...draft.tomorrowTop3] as DailyReview["tomorrowTop3"];
                      next[index] = event.target.value;
                      patch("tomorrowTop3", next);
                    }}
                    placeholder={index === 0 ? "最重要的一件事" : "可以留空"}
                  />
                </label>
              ))}
            </fieldset>
            <label className="field field-full">
              <span>自由记录</span>
              <textarea
                rows={5}
                value={draft.notes}
                onChange={(event) => patch("notes", event.target.value)}
                placeholder="任何值得留下的想法……"
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="button button-primary" onClick={save}>
              <Icon name="check" size={15} />
              {saved ? "保存修改" : "保存今日复盘"}
            </button>
          </div>
        </Panel>
      </div>
      <aside className="review-side">
        <Panel className="review-side-card">
          <span className="side-number">{String(metrics.pomodoros).padStart(2, "0")}</span>
          <strong>个完整专注</strong>
          <p>{metrics.focusMinutes ? `共计 ${metrics.focusMinutes} 分钟投入。` : "从事实开始，不急着评价。"}</p>
        </Panel>
        <Panel>
          <SectionHeading title="当天记录" note="只展示已完成的番茄" />
          {dayRecords.length ? (
            <div className="mini-record-list">
              {dayRecords.map((record) => (
                <div key={record.id}>
                  <span>{formatLongClock(record.startedAt)}</span>
                  <p>{record.taskTitle}</p>
                  <small>{record.durationMinutes} 分钟</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="inline-empty">今天还没有完成番茄，复盘也可以从任务和感受写起。</p>
          )}
        </Panel>
        <Panel>
          <SectionHeading title="书写提示" />
          <ul className="prompt-list">
            <li>只写一件真正推动了结果的事。</li>
            <li>把“分心”改写成一个可规避的条件。</li>
            <li>明天三件事只保留必要选项。</li>
          </ul>
        </Panel>
      </aside>
    </div>
  );
}

function WeeklyReviewPanel({
  app,
  weekKey,
  setWeekKey,
}: {
  app: AppController;
  weekKey: string;
  setWeekKey: (value: string) => void;
}) {
  const { tasks, focusRecords, settings } = app.data;
  const range = weekRange(weekKey, settings.weekStartsOn);
  const saved = app.data.weeklyReviews[weekKey];
  const metrics = metricsForRange(range.start, range.end, tasks, focusRecords);
  const records = focusRecords.filter(
    (record) => record.date >= range.start && record.date <= range.end,
  );
  const [draft, setDraft] = useState<WeeklyReview>(emptyWeekly(weekKey));
  const [status, setStatus] = useState("未保存");
  useEffect(() => {
    setDraft(saved ?? emptyWeekly(weekKey));
    setStatus(saved ? `上次保存于 ${formatSavedTime(saved.updatedAt)}` : "尚未填写");
  }, [saved, weekKey]);
  const patch = <K extends keyof WeeklyReview>(key: K, value: WeeklyReview[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setStatus("有未保存的修改");
  };
  const trend = weekDays(range.start).map((day) => ({
    label: day.short,
    value: focusRecords
      .filter((record) => record.date === day.key)
      .reduce((sum, record) => sum + record.durationMinutes, 0),
  }));
  const topTask = topTasks(records, 1)[0];
  const topTag = topTags(records, 1)[0];
  const currentWeekStart = startOfWeek(todayKey(), settings.weekStartsOn);

  return (
    <div className="review-layout">
      <div className="review-main">
        <Panel>
          <div className="review-panel-head">
            <SectionHeading
              title="本周事实"
              note={`${formatShortDate(range.start)} — ${formatShortDate(range.end)}`}
            />
            <ReviewPeriodControl
              label="选择周"
              onPrevious={() => setWeekKey(shiftWeek(weekKey, -1))}
              onNext={() => setWeekKey(shiftWeek(weekKey, 1))}
              nextDisabled={weekKey >= currentWeekStart}
            >
              <input
                type="date"
                value={weekKey}
                max={currentWeekStart}
                onChange={(event) =>
                  event.target.value &&
                  setWeekKey(startOfWeek(event.target.value, settings.weekStartsOn))
                }
                aria-label="选择周"
              />
            </ReviewPeriodControl>
          </div>
          <div className="auto-label"><span>AUTO</span>自动统计</div>
          <div className="review-stat-grid week-stats">
            <AutoStat label="专注时长" value={`${metrics.focusMinutes} 分钟`} />
            <AutoStat label="完成番茄" value={`${metrics.pomodoros} 个`} />
            <AutoStat label="完成任务" value={`${metrics.completedTasks} 项`} />
            <AutoStat label="任务完成率" value={`${metrics.completionRate}%`} />
          </div>
          <div className="review-chart-block">
            <SectionHeading title="每日专注趋势" note="单位：分钟" />
            <MiniBarChart data={trend} />
          </div>
        </Panel>

        <Panel>
          <div className="review-panel-head">
            <SectionHeading title="本周判断" note="把一周的经验压缩成下一步行动" />
            <span className="save-status">{status}</span>
          </div>
          <div className="manual-label"><span>MANUAL</span>手动记录</div>
          <div className="form-grid review-form">
            <label className="field field-full">
              <span>本周最大收获</span>
              <textarea
                rows={5}
                value={draft.biggestWin}
                onChange={(event) => patch("biggestWin", event.target.value)}
                placeholder="哪件事真正产生了结果？"
              />
            </label>
            <label className="field field-full">
              <span>主要问题</span>
              <textarea
                rows={5}
                value={draft.mainProblem}
                onChange={(event) => patch("mainProblem", event.target.value)}
                placeholder="反复消耗你的是什么？"
              />
            </label>
            <label className="field field-full">
              <span>下周重点</span>
              <textarea
                rows={5}
                value={draft.nextFocus}
                onChange={(event) => patch("nextFocus", event.target.value)}
                placeholder="只留下最值得推进的方向……"
              />
            </label>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                app.saveWeeklyReview({
                  ...draft,
                  weekKey,
                  updatedAt: new Date().toISOString(),
                });
                setStatus("已保存");
              }}
            >
              <Icon name="check" size={15} />
              {saved ? "保存修改" : "保存每周总结"}
            </button>
          </div>
        </Panel>
      </div>
      <aside className="review-side">
        <Panel>
          <SectionHeading title="投入方向" note="按已完成专注时间排序" />
          <div className="investment-list">
            <div>
              <span>最多任务</span>
              <strong>{topTask?.label || "暂无记录"}</strong>
              <small>{topTask ? `${topTask.minutes} 分钟 · ${topTask.count} 个番茄` : "完成专注后显示"}</small>
            </div>
            <div>
              <span>最多标签</span>
              <strong>{topTag?.label || "暂无记录"}</strong>
              <small>{topTag ? `${topTag.minutes} 分钟 · ${topTag.count} 个番茄` : "为任务添加标签后显示"}</small>
            </div>
          </div>
        </Panel>
        <Panel className="review-side-card review-side-card-alt">
          <span className="side-number">{metrics.completionRate}<small>%</small></span>
          <strong>本周任务完成率</strong>
          <p>{metrics.completedTasks} 项完成，{metrics.unfinishedTasks} 项仍未完成。</p>
        </Panel>
        <Panel>
          <SectionHeading title="一周摘要" />
          <div className="stat-lines">
            <StatLine label="周起始" value={formatShortDate(range.start)} />
            <StatLine label="周结束" value={formatShortDate(range.end)} />
            <StatLine label="专注天数" value={`${new Set(records.map((record) => record.date)).size} 天`} />
          </div>
        </Panel>
      </aside>
    </div>
  );
}

function MonthlyReviewPanel({
  app,
  monthKey,
  setMonthKey,
  openDay,
}: {
  app: AppController;
  monthKey: string;
  setMonthKey: (value: string) => void;
  openDay: (key: string) => void;
}) {
  const { tasks, focusRecords } = app.data;
  const range = monthRange(monthKey);
  const saved = app.data.monthlyReviews[monthKey];
  const metrics = metricsForRange(range.start, range.end, tasks, focusRecords);
  const records = focusRecords.filter(
    (record) => record.date >= range.start && record.date <= range.end,
  );
  const daysInMonth = Number(range.end.slice(-2));
  const elapsedDays = monthKey === toMonthKey(new Date()) ? new Date().getDate() : daysInMonth;
  const [draft, setDraft] = useState<MonthlyReview>(emptyMonthly(monthKey));
  const [status, setStatus] = useState("未保存");
  useEffect(() => {
    setDraft(saved ?? emptyMonthly(monthKey));
    setStatus(saved ? `上次保存于 ${formatSavedTime(saved.updatedAt)}` : "尚未填写");
  }, [monthKey, saved]);
  const patch = <K extends keyof MonthlyReview>(key: K, value: MonthlyReview[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setStatus("有未保存的修改");
  };
  const highest = useMemo(() => {
    const totals = new Map<string, number>();
    records.forEach((record) =>
      totals.set(record.date, (totals.get(record.date) ?? 0) + record.durationMinutes),
    );
    return [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
  }, [records]);
  const direction = topTags(records, 1)[0] ?? topTasks(records, 1)[0];

  return (
    <div className="review-layout">
      <div className="review-main">
        <Panel>
          <div className="review-panel-head">
            <SectionHeading title="本月事实" note={monthLabel(monthKey)} />
            <ReviewPeriodControl
              label="选择月"
              onPrevious={() => setMonthKey(shiftMonth(monthKey, -1))}
              onNext={() => setMonthKey(shiftMonth(monthKey, 1))}
              nextDisabled={monthKey >= toMonthKey(new Date())}
            >
              <input
                type="month"
                value={monthKey}
                max={toMonthKey(new Date())}
                onChange={(event) => event.target.value && setMonthKey(event.target.value)}
                aria-label="选择月份"
              />
            </ReviewPeriodControl>
          </div>
          <div className="auto-label"><span>AUTO</span>自动统计</div>
          <div className="review-stat-grid">
            <AutoStat label="专注时长" value={`${metrics.focusMinutes} 分钟`} />
            <AutoStat label="完成番茄" value={`${metrics.pomodoros} 个`} />
            <AutoStat label="完成任务" value={`${metrics.completedTasks} 项`} />
            <AutoStat
              label="平均每日专注"
              value={`${Math.round(metrics.focusMinutes / Math.max(1, elapsedDays))} 分钟`}
            />
          </div>
          <div className="review-chart-block heatmap-review">
            <SectionHeading title="当月专注热力" note="点击有记录的日期查看一天复盘" />
            <Heatmap
              monthKey={monthKey}
              records={records}
              weekStartsOn={app.data.settings.weekStartsOn}
              onSelectDay={openDay}
            />
            <div className="heat-legend">
              <span>少</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <i key={level} className={`legend-cell level-${level}`} />
              ))}
              <span>多</span>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="review-panel-head">
            <SectionHeading title="本月判断" note="让事实沉淀为下个月的起点" />
            <span className="save-status">{status}</span>
          </div>
          <div className="manual-label"><span>MANUAL</span>手动记录</div>
          <div className="form-grid review-form">
            <label className="field field-full">
              <span>本月成果</span>
              <textarea
                rows={5}
                value={draft.achievements}
                onChange={(event) => patch("achievements", event.target.value)}
                placeholder="这个月真正留下了什么？"
              />
            </label>
            <label className="field field-full">
              <span>主要问题</span>
              <textarea
                rows={5}
                value={draft.mainProblem}
                onChange={(event) => patch("mainProblem", event.target.value)}
                placeholder="哪种模式值得调整？"
              />
            </label>
            <label className="field field-full">
              <span>下月重点</span>
              <textarea
                rows={5}
                value={draft.nextFocus}
                onChange={(event) => patch("nextFocus", event.target.value)}
                placeholder="下个月最重要的一件事……"
              />
            </label>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                app.saveMonthlyReview({
                  ...draft,
                  monthKey,
                  updatedAt: new Date().toISOString(),
                });
                setStatus("已保存");
              }}
            >
              <Icon name="check" size={15} />
              {saved ? "保存修改" : "保存月度总结"}
            </button>
          </div>
        </Panel>
      </div>
      <aside className="review-side">
        <Panel>
          <SectionHeading title="月度坐标" note="来自当月真实记录" />
          <div className="investment-list">
            <div>
              <span>专注最高日期</span>
              <strong>{highest ? formatShortDate(highest[0]) : "暂无记录"}</strong>
              <small>{highest ? `${highest[1]} 分钟专注` : "完成第一个番茄后显示"}</small>
            </div>
            <div>
              <span>主要投入方向</span>
              <strong>{direction?.label || "暂无记录"}</strong>
              <small>{direction ? `${direction.minutes} 分钟` : "添加标签或关联任务后显示"}</small>
            </div>
          </div>
        </Panel>
        <Panel className="review-side-card">
          <span className="side-number">{Math.floor(metrics.focusMinutes / 60)}<small>h</small></span>
          <strong>本月专注时长</strong>
          <p>平均每天 {Math.round(metrics.focusMinutes / Math.max(1, elapsedDays))} 分钟。</p>
        </Panel>
        <Panel>
          <SectionHeading title="书写提示" />
          <ul className="prompt-list">
            <li>先找这个月最有复利的一件事。</li>
            <li>不要用数量替代对结果的判断。</li>
            <li>下月重点只写一个方向。</li>
          </ul>
        </Panel>
      </aside>
    </div>
  );
}

function emptyDaily(date: string): DailyReview {
  return {
    date,
    topAchievement: "",
    blockers: "",
    mood: "",
    energy: "",
    tomorrowTop3: ["", "", ""],
    notes: "",
    updatedAt: "",
  };
}

function emptyWeekly(weekKey: string): WeeklyReview {
  return { weekKey, biggestWin: "", mainProblem: "", nextFocus: "", updatedAt: "" };
}

function emptyMonthly(monthKey: string): MonthlyReview {
  return { monthKey, achievements: "", mainProblem: "", nextFocus: "", updatedAt: "" };
}

function shiftDate(dateKey: string, amount: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day + amount);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatSavedTime(iso: string): string {
  if (!iso) return "刚刚";
  const date = new Date(iso);
  return `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatLongClock(iso: string): string {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
