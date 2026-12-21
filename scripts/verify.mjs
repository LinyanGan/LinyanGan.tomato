import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const baseUrl = process.env.TOMATO_URL || "http://127.0.0.1:5174/tomato.html";
const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const browser = await chromium.launch({ executablePath: chromePath, headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));
context.on("page", (child) => {
  if (child === page) return;
  child.on("console", (message) => {
    if (message.type() === "error") errors.push(`floating: ${message.text()}`);
  });
  child.on("pageerror", (error) => errors.push(`floating: ${error.message}`));
});

const readState = () => page.evaluate(() =>
  JSON.parse(localStorage.getItem("liubai-tomato-standalone:v1")),
);

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });

  assert.deepEqual(await page.locator(".main-nav button").allTextContents(), ["计时", "历史"]);
  const visibleText = await page.locator("body").innerText();
  assert.equal(/今日计划|待办|复盘|统计|热力图|关联任务|主题切换|导入 JSON|导出 JSON|短休息|长休息|休息间隔/.test(visibleText), false);
  assert.equal(await page.locator("#timerDigits").innerText(), "25:00");

  await page.locator("#openDuration").click();
  await page.locator("#durationMinutes").fill("1");
  await page.locator("#durationMinutes").press("Enter");
  let state = await readState();
  assert.equal(state.settings.focusMinutes, 1);
  assert.equal(state.timer.durationSeconds, 60);
  assert.equal(state.timer.status, "idle");

  await page.locator("#primaryButton").click();
  await page.waitForTimeout(1200);
  await page.locator("#primaryButton").click();
  const pausedActual = (await readState()).timer.actualFocusSeconds;
  assert.ok(pausedActual >= 1);
  await page.waitForTimeout(900);
  assert.equal((await readState()).timer.actualFocusSeconds, pausedActual);

  await page.locator("#primaryButton").click();
  await page.waitForTimeout(400);
  await page.locator("#resetButton").click();
  await page.locator("#acceptConfirm").click();
  await page.waitForTimeout(80);
  state = await readState();
  assert.equal(state.records.length, 1);
  assert.equal(state.records[0].status, "ended");
  assert.ok(state.records[0].actualFocusSeconds >= 1);
  assert.ok(state.records[0].actualFocusSeconds < state.records[0].plannedSeconds);

  await page.locator(".main-nav [data-nav=history]").click();
  await page.locator(".record-row").waitFor();
  assert.equal(await page.locator(".record-row").count(), 1);
  assert.match(await page.locator(".history-group-total").innerText(), /合计/);
  const stateTotal = state.records.reduce(
    (total, record) => total + record.actualFocusSeconds,
    0,
  );
  assert.equal(
    await page.locator("#todayTotal").innerText(),
    stateTotal < 60 ? `${stateTotal} 秒` : `${Math.floor(stateTotal / 60)} 分钟${stateTotal % 60 ? ` ${stateTotal % 60} 秒` : ""}`,
  );

  await page.locator(".main-nav [data-nav=timer]").click();
  await page.locator("#primaryButton").click();
  await page.evaluate(() => {
    const key = "liubai-tomato-standalone:v1";
    const current = JSON.parse(localStorage.getItem(key));
    current.timer.endsAt = Date.now() - 500;
    current.timer.activeStartedAt = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(current));
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(100);
  state = await readState();
  assert.equal(state.records.length, 2);
  assert.equal(state.records[1].status, "completed");
  assert.equal(state.records[1].actualFocusSeconds, 60);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal((await readState()).records.length, 2);

  await page.locator(".main-nav [data-nav=history]").click();
  assert.equal(await page.locator(".record-row").count(), 2);

  await page.setViewportSize({ width: 1280, height: 860 });
  await page.locator(".main-nav [data-nav=timer]").click();
  assert.equal(await page.locator("#openFloating").isVisible(), true);
  const floatingEvent = context.waitForEvent("page");
  await page.locator("#openFloating").click();
  const floating = await floatingEvent;
  await floating.setViewportSize({ width: 320, height: 180 });
  await floating.locator("#pipPrimary").waitFor();
  assert.equal(await floating.locator("#pipStatusText").innerText(), "待开始");
  assert.equal(
    await floating.evaluate((node) => document.documentElement.scrollWidth <= document.documentElement.clientWidth && document.documentElement.scrollHeight <= document.documentElement.clientHeight),
    true,
  );
  await floating.locator("#pipPrimary").click();
  await page.waitForTimeout(1200);
  await floating.locator("#pipPrimary").click();
  assert.equal(await page.locator("#primaryButton").innerText(), "继续");
  assert.equal(await floating.locator("#pipStatusText").innerText(), "已暂停");
  await floating.locator("#pipPrimary").click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#primaryButton").innerText(), "暂停");
  await floating.locator("#pipEnd").click();
  assert.equal(await floating.evaluate(() => document.activeElement.id), "pipContinue");
  assert.match(await floating.locator("#pipConfirmText").innerText(), /^结束本轮并记录已完成的 .+ 分钟吗？$/);
  await floating.locator("#pipContinue").click();
  assert.equal((await readState()).records.length, 2);
  await floating.locator("#pipEnd").click();
  await floating.locator("#pipConfirmEnd").click();
  await page.waitForTimeout(80);
  state = await readState();
  assert.equal(state.records.length, 3);
  assert.equal(state.records[2].status, "ended");
  assert.ok(state.records[2].actualFocusSeconds >= 1);
  assert.ok(state.records[2].actualFocusSeconds < state.records[2].plannedSeconds);
  await page.locator(".main-nav [data-nav=history]").click();
  assert.equal(await page.locator(".record-row").count(), 3);
  await floating.close();
  await page.waitForTimeout(120);
  assert.equal(await page.locator("#openFloating").innerText(), "打开浮窗");
  assert.equal(await page.locator("#openFloating").isEnabled(), true);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(80);
  assert.equal(
    await page.locator("html").evaluate((node) => node.scrollWidth <= node.clientWidth),
    true,
  );
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    status: "ok",
    checks: [
      "two navigation items only",
      "no removed dashboard features",
      "idle duration adjustment updates defaults",
      "pause time excluded from focus",
      "manual end saves actual focus seconds",
      "normal completion saves planned focus once and survives reload",
      "history row and totals match stored records",
      "Document Picture-in-Picture timer, pause, resume and confirmed end stay in sync",
      "mobile has no horizontal overflow",
      "no console errors",
    ],
  }, null, 2));
} finally {
  await browser.close();
}
