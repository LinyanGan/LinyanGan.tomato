import { useRef, useState } from "react";
import type { AppController } from "../controller";
import type { ThemePreference } from "../types";
import { Icon } from "../components/Icon";
import { PageHeader, Panel, SectionHeading, StatLine } from "../components/shared";

export function SettingsPage({ app }: { app: AppController }) {
  const { settings, tasks, focusRecords } = app.data;
  const fileInput = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState(false);
  const notificationLabel =
    app.notificationStatus === "granted"
      ? "已授权"
      : app.notificationStatus === "denied"
        ? "已被浏览器阻止"
        : app.notificationStatus === "unsupported"
          ? "当前浏览器不支持"
          : "等待授权";

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setImportMessage("正在检查文件……");
    setImportError(false);
    try {
      await app.importData(file);
      setImportMessage("数据已导入，并已恢复当前工作状态。");
    } catch (error) {
      setImportError(true);
      setImportMessage(error instanceof Error ? error.message : "导入失败，请检查文件。");
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="SETTINGS / LOCAL FIRST"
        title="设置"
        description="所有偏好与记录只保存在当前浏览器。需要迁移时，导出 JSON 留作备份。"
        aside={
          <div className="local-badge">
            <span />
            本地数据
            <small>不上传服务器</small>
          </div>
        }
      />

      <div className="settings-grid">
        <Panel className="settings-section">
          <SectionHeading title="计时节奏" note="修改后，空闲中的当前计时会同步更新" />
          <div className="settings-number-grid">
            <SettingNumber
              label="专注时长"
              value={settings.focusMinutes}
              unit="分钟"
              min={1}
              max={180}
              onChange={(value) => app.updateSetting("focusMinutes", value)}
            />
            <SettingNumber
              label="短休息"
              value={settings.shortBreakMinutes}
              unit="分钟"
              min={1}
              max={60}
              onChange={(value) => app.updateSetting("shortBreakMinutes", value)}
            />
            <SettingNumber
              label="长休息"
              value={settings.longBreakMinutes}
              unit="分钟"
              min={1}
              max={120}
              onChange={(value) => app.updateSetting("longBreakMinutes", value)}
            />
            <SettingNumber
              label="长休息间隔"
              value={settings.longBreakInterval}
              unit="个番茄"
              min={2}
              max={12}
              onChange={(value) => app.updateSetting("longBreakInterval", value)}
            />
          </div>
          <div className="settings-toggle-list">
            <SettingToggle
              title="完成专注后自动开始休息"
              description="专注记录写入后，休息计时立即运行。"
              checked={settings.autoStartBreak}
              onChange={(checked) => app.updateSetting("autoStartBreak", checked)}
            />
            <SettingToggle
              title="休息结束后自动开始下一轮"
              description="适合连续深度工作，请按自己的节奏选择。"
              checked={settings.autoStartFocus}
              onChange={(checked) => app.updateSetting("autoStartFocus", checked)}
            />
          </div>
        </Panel>

        <Panel className="settings-section">
          <SectionHeading title="提醒与声音" note="通知只在计时完成时发送" />
          <SettingToggle
            title="提示音"
            description="一轮计时完成时播放简短提示音。"
            checked={settings.soundEnabled}
            onChange={(checked) => app.updateSetting("soundEnabled", checked)}
          />
          <div className={`volume-control ${!settings.soundEnabled ? "disabled" : ""}`}>
            <label htmlFor="volume">音量</label>
            <input
              id="volume"
              type="range"
              min="0"
              max="100"
              value={Math.round(settings.volume * 100)}
              onChange={(event) =>
                app.updateSetting("volume", Number(event.target.value) / 100)
              }
              disabled={!settings.soundEnabled}
            />
            <span>{Math.round(settings.volume * 100)}%</span>
            <button
              type="button"
              className="button button-quiet"
              onClick={app.testSound}
              disabled={!settings.soundEnabled}
            >
              <Icon name="sound" size={15} />
              测试声音
            </button>
          </div>
          <div className="notification-setting">
            <div>
              <Icon name="bell" size={18} />
              <span>
                <strong>浏览器通知</strong>
                <small>需要由你主动授权。被阻止后请在浏览器站点设置中修改。</small>
              </span>
            </div>
            <span className={`permission-pill permission-${app.notificationStatus}`}>
              {notificationLabel}
            </span>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                if (settings.notificationsEnabled) {
                  app.updateSetting("notificationsEnabled", false);
                } else {
                  app.requestNotificationPermission();
                }
              }}
              disabled={app.notificationStatus === "unsupported"}
            >
              {settings.notificationsEnabled ? "关闭通知" : "开启通知"}
            </button>
          </div>
        </Panel>

        <Panel className="settings-section">
          <SectionHeading title="外观" note="跟随系统会实时响应系统明暗设置" />
          <div className="theme-grid">
            {[
              { key: "dark", label: "深色", icon: "moon" as const },
              { key: "light", label: "浅色", icon: "sun" as const },
              { key: "system", label: "跟随系统", icon: "monitor" as const },
            ].map((theme) => (
              <button
                key={theme.key}
                type="button"
                className={`theme-option ${settings.theme === theme.key ? "active" : ""}`}
                onClick={() =>
                  app.updateSetting("theme", theme.key as ThemePreference)
                }
              >
                <span className={`theme-preview theme-preview-${theme.key}`}>
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <Icon name={theme.icon} size={16} />
                  {theme.label}
                </span>
              </button>
            ))}
          </div>
          <label className="field week-start-field">
            <span>每周开始日</span>
            <select
              value={settings.weekStartsOn}
              onChange={(event) =>
                app.updateSetting("weekStartsOn", Number(event.target.value) as 0 | 1)
              }
            >
              <option value={1}>星期一</option>
              <option value={0}>星期日</option>
            </select>
          </label>
        </Panel>

        <Panel className="settings-section">
          <SectionHeading title="你的数据" note="导出文件包含任务、专注、复盘、设置与当前计时" />
          <div className="data-summary">
            <StatLine label="任务" value={`${tasks.length} 项`} />
            <StatLine label="专注记录" value={`${focusRecords.length} 条`} />
            <StatLine label="一日总结" value={`${Object.keys(app.data.dailyReviews).length} 篇`} />
            <StatLine
              label="周期总结"
              value={`${Object.keys(app.data.weeklyReviews).length + Object.keys(app.data.monthlyReviews).length} 篇`}
            />
          </div>
          <div className="data-actions">
            <button type="button" className="button button-secondary" onClick={app.exportData}>
              <Icon name="download" size={16} />
              导出 JSON
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => fileInput.current?.click()}
            >
              <Icon name="upload" size={16} />
              导入 JSON
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => void handleImport(event.target.files?.[0])}
            />
          </div>
          {importMessage && (
            <p className={`import-message ${importError ? "error" : ""}`}>
              {importMessage}
            </p>
          )}
          <div className="storage-note">
            <Icon name="note" size={16} />
            <p>
              数据保存在此浏览器的 localStorage 中。清理浏览器站点数据会同时删除记录；
              JSON 导出是唯一的外部备份。
            </p>
          </div>
        </Panel>

        <Panel className="settings-section danger-section">
          <SectionHeading title="清空本地数据" note="这个操作会删除此浏览器中的全部记录" />
          <p>
            任务、专注记录、复盘和计时状态都会被永久清除。清空前请确认已有可用的 JSON
            备份。
          </p>
          <button type="button" className="button button-danger" onClick={app.requestClearData}>
            <Icon name="trash" size={16} />
            清空全部数据
          </button>
        </Panel>
      </div>
    </div>
  );
}

function SettingNumber({
  label,
  value,
  unit,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="setting-number">
      <span>{label}</span>
      <div>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
          }}
        />
        <small>{unit}</small>
      </div>
    </label>
  );
}

function SettingToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="setting-toggle">
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <i aria-hidden="true" />
    </label>
  );
}
