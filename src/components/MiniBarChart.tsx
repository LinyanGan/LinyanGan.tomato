interface MiniBarChartProps {
  data: Array<{ label: string; value: number; detail?: string }>;
  unit?: string;
  emptyText?: string;
  onSelect?: (index: number) => void;
}

export function MiniBarChart({
  data,
  unit = "分钟",
  emptyText = "暂无专注记录",
  onSelect,
}: MiniBarChartProps) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <div className="bar-chart">
      <div className="bar-lines" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="bar-items">
        {data.map((item, index) => (
          <button
            type="button"
            className={`bar-item ${onSelect ? "bar-interactive" : ""}`}
            key={`${item.label}-${index}`}
            onClick={() => onSelect?.(index)}
            title={`${item.label}：${item.value} ${unit}`}
            aria-label={`${item.label}，${item.value} ${unit}`}
          >
            <span
              className="bar-fill"
              style={{
                height: item.value === 0 ? "2px" : `${Math.max(8, (item.value / max) * 100)}%`,
              }}
            >
              <span className="bar-tooltip">
                {item.value}
                <small>{unit}</small>
              </span>
            </span>
            <span className="bar-label">{item.label}</span>
          </button>
        ))}
      </div>
      {max === 1 && data.every((item) => item.value === 0) && (
        <span className="chart-empty">{emptyText}</span>
      )}
    </div>
  );
}
