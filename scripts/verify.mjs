import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const appUrl = "http://127.0.0.1:4173/";
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const outputDir = path.resolve("artifacts");
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1080 },
  acceptDownloads: true,
});
const page = await context.newPage();
const consoleErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(error.message));

try {
  await page.goto(appUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "今日计划" }).waitFor();
  assert.equal(await page.locator("html").evaluate((node) => node.scrollWidth <= node.clientWidth), true);
  await page.screenshot({
    path: path.join(outputDir, "today-desktop.png"),
    fullPage: true,
  });

  const quickTask = page.getByPlaceholder("快速添加今天的任务，按回车确认");
  await quickTask.fill("整理产品说明初稿");
  await page.getByLabel("计划时间").fill("09:30");
  await quickTask.press("Enter");
  await page.getByRole("heading", { name: "整理产品说明初稿" }).waitFor();

  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "整理产品说明初稿" }).waitFor();

  await page
    .locator(".task-row")
    .filter({ hasText: "整理产品说明初稿" })
    .getByRole("button", { name: "开始专注" })
    .click();
  await page.getByText("专注进行中").waitFor();
  assert.match(await page.title(), /专注 \| 留白刻度/);
  await page.waitForTimeout(1200);
  const beforeReload = await page.locator(".timer-digits").innerText();
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1300);
  const afterReload = await page.locator(".timer-digits").innerText();
  const clockSeconds = (value) => {
    const [minutes, seconds] = value.split(":").map(Number);
    return minutes * 60 + seconds;
  };
  assert.ok(clockSeconds(beforeReload) <= 1500);
  assert.ok(clockSeconds(afterReload) <= 1500);
  assert.ok(
    clockSeconds(afterReload) < clockSeconds(beforeReload),
    "刷新后应继续按真实结束时间计时",
  );

  await page.evaluate(() => {
    const key = "liubai-focus-review:v1";
    const state = JSON.parse(localStorage.getItem(key));
    state.timer.durationSeconds = 60;
    state.timer.endsAt = Date.now() - 2000;
    state.timer.remainingSeconds = 0;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(500);

  let state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.focusRecords.length, 1, "一个完成番茄只应写入一条记录");
  assert.equal(state.focusRecords[0].taskTitle, "整理产品说明初稿");
  assert.equal(
    state.focusRecords[0].date,
    new Date().toLocaleDateString("sv-SE"),
    "专注记录应使用本地日期",
  );
  assert.equal(state.timer.mode, "shortBreak");

  await page.reload({ waitUntil: "networkidle" });
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.focusRecords.length, 1, "刷新后不得重复写入专注记录");

  const dashboardTask = page
    .locator(".task-row")
    .filter({ hasText: "整理产品说明初稿" });
  await dashboardTask.getByRole("button", { name: "开始专注" }).click();
  await page.evaluate(() => {
    const key = "liubai-focus-review:v1";
    const state = JSON.parse(localStorage.getItem(key));
    const previousDay = new Date();
    previousDay.setDate(previousDay.getDate() - 1);
    previousDay.setHours(23, 50, 0, 0);
    state.timer.durationSeconds = 60;
    state.timer.endsAt = previousDay.getTime();
    state.timer.remainingSeconds = 0;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(450);
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.focusRecords.length, 2);
  assert.equal(
    state.focusRecords[1].date,
    new Date(Date.now() - 86400000).toLocaleDateString("sv-SE"),
    "跨午夜完成时应归入实际完成日期",
  );
  await page.reload({ waitUntil: "networkidle" });
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.focusRecords.length, 2);

  const todayTaskRow = page
    .locator(".task-row")
    .filter({ hasText: "整理产品说明初稿" });
  await todayTaskRow.getByRole("button", { name: "完成" }).click();
  await page.reload({ waitUntil: "networkidle" });
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  const taskId = state.focusRecords[0].taskId;
  assert.equal(state.tasks.find((task) => task.id === taskId).completed, true);

  await page.getByLabel("编辑任务：整理产品说明初稿").click();
  await page.getByRole("textbox", { name: "任务标题", exact: true }).fill("整理产品说明终稿");
  await page.getByLabel("标签").fill("写作, 产品");
  await page.getByRole("button", { name: "保存修改" }).click();
  await page.getByRole("heading", { name: "整理产品说明终稿" }).waitFor();

  await page.locator(".main-nav").getByRole("button", { name: "任务" }).click();
  await page.getByRole("tab", { name: /已完成/ }).click();
  await page.getByRole("heading", { name: "整理产品说明终稿" }).waitFor();

  await page.locator(".main-nav").getByRole("button", { name: "复盘" }).click();
  await page.getByLabel("今天最重要的成果").fill("完成了说明文档的核心结构。");
  await page.getByRole("button", { name: "充实" }).click();
  await page.locator(".tomorrow-list input").first().fill("补齐数据说明");
  await page.getByRole("button", { name: "保存今日复盘" }).click();
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(Object.values(state.dailyReviews)[0].topAchievement, "完成了说明文档的核心结构。");
  await page.screenshot({
    path: path.join(outputDir, "review-desktop.png"),
    fullPage: true,
  });

  await page.locator(".main-nav").getByRole("button", { name: "统计" }).click();
  await page.getByRole("heading", { name: "统计" }).waitFor();
  await page.getByRole("tab", { name: "本周" }).click();
  assert.equal(await page.getByText("投入分布").isVisible(), true);
  await page.screenshot({
    path: path.join(outputDir, "stats-desktop.png"),
    fullPage: true,
  });

  await page.locator(".main-nav").getByRole("button", { name: "设置" }).click();
  await page.getByRole("button", { name: "浅色" }).click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.waitForTimeout(180);
  assert.notEqual(
    await page
      .locator(".app-header")
      .evaluate((node) => getComputedStyle(node).backgroundColor),
    "rgb(18, 16, 13)",
    "浅色主题应同步更新导航背景",
  );
  await page.screenshot({
    path: path.join(outputDir, "settings-light-desktop.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "深色" }).click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出 JSON" }).click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /^liubai-focus-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const downloadPath = await download.path();
  const exported = JSON.parse(await readFile(downloadPath, "utf8"));
  assert.equal(exported.schemaVersion, 1);
  assert.equal(exported.focusRecords.length, 2);

  exported.tasks[0].title = "导入后的任务标题";
  const importPath = path.join(outputDir, "import-test.json");
  await writeFile(importPath, JSON.stringify(exported), "utf8");
  await page.locator(".main-nav").getByRole("button", { name: "设置" }).click();
  const invalidImportPath = path.join(outputDir, "invalid-import.json");
  await writeFile(invalidImportPath, JSON.stringify({ broken: true }), "utf8");
  await page.locator('input[type="file"]').setInputFiles(invalidImportPath);
  await page.getByText("文件缺少任务或专注记录数组。").waitFor();
  await page.locator('input[type="file"]').setInputFiles(importPath);
  await page.getByRole("heading", { name: "导入后的任务标题" }).waitFor();

  await page.getByLabel("编辑任务：导入后的任务标题").click();
  await page.getByRole("button", { name: "删除任务" }).click();
  await page.getByRole("heading", { name: "删除这项任务？" }).waitFor();
  await page.getByRole("button", { name: "确认删除" }).click();
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.tasks.length, 0);

  await page.locator(".main-nav").getByRole("button", { name: "设置" }).click();
  await page.getByRole("button", { name: "清空全部数据" }).click();
  await page.getByRole("heading", { name: "清空全部本地数据？" }).waitFor();
  await page.getByRole("button", { name: "继续清空" }).click();
  await page.getByRole("heading", { name: "最后确认：此操作无法恢复" }).waitFor();
  await page.getByRole("button", { name: "永久清空数据" }).click();
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.tasks.length, 0);
  assert.equal(state.focusRecords.length, 0);

  await page.locator(".main-nav").getByRole("button", { name: "设置" }).click();
  await page.locator('input[type="file"]').setInputFiles(importPath);
  await page.getByRole("heading", { name: "导入后的任务标题" }).waitFor();
  state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("liubai-focus-review:v1")),
  );
  assert.equal(state.tasks.length, 1);
  assert.equal(state.focusRecords.length, 2);

  await page.getByRole("heading", { name: "今日计划" }).click();
  await page.keyboard.press("n");
  await page.getByRole("heading", { name: "添加一项任务" }).waitFor();
  await page.getByRole("button", { name: "关闭" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  for (const label of ["今日", "任务", "专注", "复盘", "统计", "设置"]) {
    await page.locator(".main-nav").getByRole("button", { name: label }).click();
    await page.waitForTimeout(120);
    assert.equal(
      await page.locator("html").evaluate((node) => node.scrollWidth <= node.clientWidth),
      true,
      `手机端“${label}”页面不应横向溢出`,
    );
  }
  await page.locator(".main-nav").getByRole("button", { name: "今日" }).click();
  await page.waitForTimeout(180);
  await page.screenshot({
    path: path.join(outputDir, "today-mobile.png"),
    fullPage: true,
  });

  assert.deepEqual(consoleErrors, [], `控制台出现错误：${consoleErrors.join("\n")}`);
  const bodyText = await page.locator("body").innerText();
  assert.equal(/年度总结|年度目标|年度趋势|年度报告|敬请期待/.test(bodyText), false);

  console.log(
    JSON.stringify(
      {
        status: "ok",
        screenshots: [
          "artifacts/today-desktop.png",
          "artifacts/review-desktop.png",
          "artifacts/stats-desktop.png",
          "artifacts/settings-light-desktop.png",
          "artifacts/today-mobile.png",
        ],
        checks: [
          "desktop layout",
          "task persistence",
          "single focus record",
          "refresh and timestamp recovery",
          "local-date midnight attribution",
          "task completion and editing",
          "task delete confirmation",
          "daily review persistence",
          "theme switching",
          "JSON export and import",
          "two-step clear and restore",
          "keyboard shortcut",
          "mobile no horizontal overflow",
        ],
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
