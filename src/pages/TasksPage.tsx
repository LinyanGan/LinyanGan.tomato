import { useMemo, useState } from "react";
import type { AppController } from "../controller";
import { formatShortDate, localDateKeyFromIso, todayKey } from "../lib/date";
import { Icon } from "../components/Icon";
import {
  EmptyState,
  PageHeader,
  Panel,
  SectionHeading,
  TaskRow,
} from "../components/shared";

type TaskFilter = "today" | "unscheduled" | "all" | "completed";
type TaskSort = "priority" | "created" | "manual";

const filterLabels: Array<{ key: TaskFilter; label: string }> = [
  { key: "today", label: "今天" },
  { key: "unscheduled", label: "待安排" },
  { key: "all", label: "全部" },
  { key: "completed", label: "已完成" },
];

export function TasksPage({ app }: { app: AppController }) {
  const today = todayKey();
  const [filter, setFilter] = useState<TaskFilter>("today");
  const [sort, setSort] = useState<TaskSort>("manual");
  const tasks = app.data.tasks;
  const overdue = tasks.filter(
    (task) => !task.completed && task.plannedDate && task.plannedDate < today,
  );

  const counts = {
    today: tasks.filter((task) => task.plannedDate === today).length,
    unscheduled: tasks.filter((task) => !task.completed && !task.plannedDate).length,
    all: tasks.length,
    completed: tasks.filter((task) => task.completed).length,
  };

  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter((task) => {
      if (filter === "today") return task.plannedDate === today;
      if (filter === "unscheduled") return !task.completed && !task.plannedDate;
      if (filter === "completed") return task.completed;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sort === "priority") {
        const priority = { high: 0, medium: 1, low: 2 };
        return priority[a.priority] - priority[b.priority] || a.order - b.order;
      }
      if (sort === "created") {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return a.order - b.order;
    });
  }, [filter, sort, tasks, today]);

  return (
    <div className="page tasks-page">
      <PageHeader
        eyebrow="TASKS / BACKLOG"
        title="任务"
        description="把脑中的杂事放到纸面：安排日期、估计投入，再从第一项开始。"
        aside={
          <div className="header-stat">
            <span>全部任务</span>
            <strong>{tasks.length}</strong>
            <small>{tasks.filter((task) => !task.completed).length} 项未完成</small>
          </div>
        }
      />

      {overdue.length > 0 && filter !== "completed" && (
        <div className="notice-strip">
          <div>
            <Icon name="calendar" size={17} />
            <span>
              有 {overdue.length} 项历史未完成任务。选择真正仍需要的，移到今天。
            </span>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => overdue.forEach(app.moveTaskToToday)}
          >
            全部移到今天
          </button>
        </div>
      )}

      <Panel className="task-library">
        <div className="task-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="任务筛选">
            {filterLabels.map((item) => (
              <button
                type="button"
                key={item.key}
                className={filter === item.key ? "active" : ""}
                onClick={() => setFilter(item.key)}
                role="tab"
                aria-selected={filter === item.key}
              >
                {item.label}
                <span>{counts[item.key]}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-actions">
            <label className="sort-select">
              <span>排序</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as TaskSort)}>
                <option value="manual">手动顺序</option>
                <option value="priority">优先级</option>
                <option value="created">创建时间</option>
              </select>
            </label>
            <button
              type="button"
              className="button button-primary"
              onClick={() => app.openTaskEditor(null, filter === "today" ? today : "")}
            >
              <Icon name="plus" size={15} />
              新建任务
            </button>
          </div>
        </div>

        <div className="library-heading">
          <SectionHeading
            title={filterLabels.find((item) => item.key === filter)?.label ?? "任务"}
            note={`${visibleTasks.length} 项 · 按${sort === "manual" ? "手动顺序" : sort === "priority" ? "优先级" : "创建时间"}查看`}
          />
          <p className="keyboard-hint">按 N 快速新增</p>
        </div>

        <div className="library-list">
          {visibleTasks.length ? (
            visibleTasks.map((task, index) => (
              <div className="library-task-wrap" key={task.id}>
                <TaskRow
                  task={task}
                  records={app.data.focusRecords}
                  onEdit={(item) => app.openTaskEditor(item)}
                  onToggle={app.toggleTask}
                  onFocus={app.startTaskFocus}
                />
                <div className="library-row-foot">
                  <span>
                    {task.completed && task.completedAt
                      ? `完成于 ${formatShortDate(localDateKeyFromIso(task.completedAt))} ${new Date(task.completedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`
                      : task.plannedDate
                        ? `安排于 ${formatShortDate(task.plannedDate)}`
                        : "尚未安排日期"}
                  </span>
                  {sort === "manual" && (
                    <span className="reorder-actions">
                      <button
                        type="button"
                        className="icon-button subtle"
                        disabled={index === 0}
                        onClick={() =>
                          app.moveTaskOrder(
                            task.id,
                            -1,
                            visibleTasks.map((item) => item.id),
                          )
                        }
                        aria-label="上移任务"
                      >
                        <Icon name="arrowUp" size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-button subtle"
                        disabled={index === visibleTasks.length - 1}
                        onClick={() =>
                          app.moveTaskOrder(
                            task.id,
                            1,
                            visibleTasks.map((item) => item.id),
                          )
                        }
                        aria-label="下移任务"
                      >
                        <Icon name="arrowDown" size={14} />
                      </button>
                    </span>
                  )}
                  {!task.completed && task.plannedDate !== today && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => app.moveTaskToToday(task)}
                    >
                      移到今天
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              title={emptyCopy(filter).title}
              text={emptyCopy(filter).text}
              action={
                filter !== "completed" ? (
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => app.openTaskEditor(null, filter === "today" ? today : "")}
                  >
                    添加任务
                  </button>
                ) : undefined
              }
            />
          )}
        </div>
      </Panel>
    </div>
  );
}

function emptyCopy(filter: TaskFilter): { title: string; text: string } {
  if (filter === "completed")
    return { title: "还没有完成记录", text: "完成的任务会留在这里，方便你回看已经推进的事情。" };
  if (filter === "unscheduled")
    return { title: "没有待安排任务", text: "暂时不决定日期的想法，可以先收在这里。" };
  if (filter === "today")
    return { title: "今天还没有任务", text: "从一件真正重要的事开始，不必一次填满整天。" };
  return { title: "任务库是空的", text: "新增第一项任务，安排日期或用它开始专注。" };
}
