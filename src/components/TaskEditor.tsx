import { useEffect, useState } from "react";
import type { Task, TaskDraft } from "../types";
import { todayKey } from "../lib/date";
import { Modal } from "./Modal";

interface TaskEditorProps {
  open: boolean;
  task: Task | null;
  defaultDate?: string;
  onClose: () => void;
  onSave: (draft: TaskDraft) => void;
  onDelete?: (task: Task) => void;
}

const emptyDraft = (date: string): TaskDraft => ({
  title: "",
  notes: "",
  priority: "medium",
  tagsText: "",
  dueDate: "",
  plannedDate: date,
  plannedTime: "",
  estimatedPomodoros: 1,
});

export function TaskEditor({
  open,
  task,
  defaultDate,
  onClose,
  onSave,
  onDelete,
}: TaskEditorProps) {
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft(defaultDate ?? todayKey()));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (task) {
      setDraft({
        id: task.id,
        title: task.title,
        notes: task.notes,
        priority: task.priority,
        tagsText: task.tags.join(", "),
        dueDate: task.dueDate,
        plannedDate: task.plannedDate,
        plannedTime: task.plannedTime,
        estimatedPomodoros: task.estimatedPomodoros,
      });
    } else {
      setDraft(emptyDraft(defaultDate ?? todayKey()));
    }
  }, [defaultDate, open, task]);

  const patch = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const submit = () => {
    if (!draft.title.trim()) {
      setError("请填写任务标题。");
      return;
    }
    onSave(draft);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={task ? "EDIT TASK" : "NEW TASK"}
      title={task ? "编辑任务" : "添加一项任务"}
      wide
      footer={
        <>
          {task && onDelete && (
            <button
              className="button button-danger button-ghost"
              type="button"
              onClick={() => onDelete(task)}
            >
              删除任务
            </button>
          )}
          <span className="modal-footer-spacer" />
          <button className="button button-secondary" type="button" onClick={onClose}>
            取消
          </button>
          <button className="button button-primary" type="button" onClick={submit}>
            {task ? "保存修改" : "添加任务"}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <label className="field field-full">
          <span>任务标题</span>
          <input
            autoFocus
            value={draft.title}
            maxLength={160}
            onChange={(event) => patch("title", event.target.value)}
            placeholder="例如：完成季度方案初稿"
          />
        </label>
        {error && <p className="form-error field-full">{error}</p>}
        <label className="field">
          <span>优先级</span>
          <select
            value={draft.priority}
            onChange={(event) =>
              patch("priority", event.target.value as TaskDraft["priority"])
            }
          >
            <option value="high">高</option>
            <option value="medium">中</option>
            <option value="low">低</option>
          </select>
        </label>
        <label className="field">
          <span>预计番茄数</span>
          <input
            type="number"
            min="1"
            max="99"
            value={draft.estimatedPomodoros}
            onChange={(event) =>
              patch("estimatedPomodoros", Number(event.target.value))
            }
          />
        </label>
        <label className="field">
          <span>安排日期</span>
          <input
            type="date"
            value={draft.plannedDate}
            onChange={(event) => patch("plannedDate", event.target.value)}
          />
          <small>留空会进入“待安排”。</small>
        </label>
        <label className="field">
          <span>计划时间</span>
          <input
            type="time"
            value={draft.plannedTime}
            onChange={(event) => patch("plannedTime", event.target.value)}
          />
        </label>
        <label className="field">
          <span>截止日期</span>
          <input
            type="date"
            value={draft.dueDate}
            onChange={(event) => patch("dueDate", event.target.value)}
          />
        </label>
        <label className="field">
          <span>标签</span>
          <input
            value={draft.tagsText}
            onChange={(event) => patch("tagsText", event.target.value)}
            placeholder="工作, 写作"
          />
          <small>多个标签用逗号分隔。</small>
        </label>
        <label className="field field-full">
          <span>备注</span>
          <textarea
            rows={4}
            value={draft.notes}
            onChange={(event) => patch("notes", event.target.value)}
            placeholder="补充目标、上下文或完成标准……"
          />
        </label>
      </div>
    </Modal>
  );
}
