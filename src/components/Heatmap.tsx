import type { FocusRecord } from "../types";
import { heatLevel } from "../lib/analytics";
import { monthGrid, parseDateKey } from "../lib/date";

interface HeatmapProps {
  monthKey: string;
  records: FocusRecord[];
  compact?: boolean;
  weekStartsOn?: 0 | 1;
  onSelectDay?: (dateKey: string) => void;
}

export function Heatmap({
  monthKey,
  records,
  compact,
  weekStartsOn = 1,
  onSelectDay,
}: HeatmapProps) {
  const totals = new Map<string, number>();
  records.forEach((record) => {
    totals.set(record.date, (totals.get(record.date) ?? 0) + record.durationMinutes);
  });
  const cells = monthGrid(monthKey, weekStartsOn);
  const weekdays =
    weekStartsOn === 1
      ? ["一", "二", "三", "四", "五", "六", "日"]
      : ["日", "一", "二", "三", "四", "五", "六"];
  return (
    <div className={`heatmap ${compact ? "heatmap-compact" : ""}`}>
      <div className="heatmap-weekdays" aria-hidden="true">
        {weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="heatmap-grid">
        {cells.map((dateKey, index) => {
          if (!dateKey)
            return <span className="heat-cell heat-empty" key={`empty-${index}`} />;
          const minutes = totals.get(dateKey) ?? 0;
          return (
            <button
              type="button"
              className={`heat-cell level-${heatLevel(minutes)} ${
                onSelectDay ? "heat-interactive" : ""
              }`}
              key={dateKey}
              onClick={() => onSelectDay?.(dateKey)}
              title={`${parseDateKey(dateKey).getMonth() + 1} 月 ${parseDateKey(dateKey).getDate()} 日 · ${minutes} 分钟`}
              aria-label={`${dateKey}，专注 ${minutes} 分钟`}
            >
              <span>{parseDateKey(dateKey).getDate()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
