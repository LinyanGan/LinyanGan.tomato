import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const baseUrl = process.env.TOMATO_URL || "http://127.0.0.1:5174/tomato.html";
const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const STORAGE_KEY = "liubai-tomato-standalone:v1";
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

const readState = () => page.evaluate((key) =>
  JSON.parse(localStorage.getItem(key)),
  STORAGE_KEY,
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
  await page.waitForTimeout(350);
  await page.locator("#primaryButton").click();
  state = await readState();
  assert.equal(state.timer.status, "paused");
  const firstRemaining = state.timer.remainingSeconds;
  const firstActual = state.timer.actualFocusSeconds;
  assert.ok(firstRemaining < 59.95 && firstRemaining > 0, "pause keeps fractional remaining time");
  assert.ok(firstActual > 0);
  await page.waitForTimeout(300);
  state = await readState();
  assert.equal(state.timer.remainingSeconds, firstRemaining);
  assert.equal(state.timer.actualFocusSeconds, firstActual);

  await page.locator("#primaryButton").click();
  await page.waitForTimeout(1000);
  await page.locator("#primaryButton").click();
  state = await readState();
  const pausedActual = state.timer.actualFocusSeconds;
  const pausedRemaining = state.timer.remainingSeconds;
  assert.ok(pausedActual >= 1);
  assert.ok(pausedRemaining < firstRemaining - 0.5, "resume does not round up the remaining time");
  await page.waitForTimeout(900);
  state = await readState();
  assert.equal(state.timer.actualFocusSeconds, pausedActual);
  assert.equal(state.timer.remainingSeconds, pausedRemaining);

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

  // Multi-tab merge and storage synchronization
  const multiContext = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const multiErrors = [];
  const watchPage = (target) => {
    target.on("console", (message) => {
      if (message.type() === "error") multiErrors.push(message.text());
    });
    target.on("pageerror", (error) => multiErrors.push(error.message));
  };
  try {
    const tabA = await multiContext.newPage();
    watchPage(tabA);
    await tabA.goto(baseUrl, { waitUntil: "networkidle" });
    await tabA.evaluate(() => localStorage.clear());
    await tabA.reload({ waitUntil: "networkidle" });

    const tabB = await multiContext.newPage();
    watchPage(tabB);
    await tabB.goto(baseUrl, { waitUntil: "networkidle" });

    await tabB.evaluate((key) => {
      const remote = JSON.parse(localStorage.getItem(key));
      const endedAt = new Date();
      const pad = (value) => String(value).padStart(2, "0");
      const date = endedAt.getFullYear() + "-" + pad(endedAt.getMonth() + 1) + "-" + pad(endedAt.getDate());
      remote.records.push({
        id: "focus-sync-merge",
        sessionId: "sync-merge",
        startedAt: new Date(endedAt.getTime() - 5000).toISOString(),
        endedAt: endedAt.toISOString(),
        plannedSeconds: 60,
        actualFocusSeconds: 5,
        status: "ended",
        date
      });
      localStorage.setItem(key, JSON.stringify(remote));
    }, STORAGE_KEY);
    await tabA.waitForFunction((key) => {
      const stored = JSON.parse(localStorage.getItem(key));
      return stored.records.some((record) => record.sessionId === "sync-merge");
    }, STORAGE_KEY);

    await tabB.locator("#openSettings").click();
    await tabB.locator("#soundEnabled").setChecked(false);
    await tabB.waitForTimeout(120);
    const merged = await tabB.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
    assert.equal(merged.records.some((record) => record.sessionId === "sync-merge"), true);
    assert.equal(merged.settings.soundEnabled, false);
    await tabB.locator("#closeSettings").click();

    await tabA.locator(".main-nav [data-nav=history]").click();
    await tabA.waitForFunction(() => document.querySelectorAll(".record-row").length === 1);
    assert.equal(await tabA.locator(".record-row").count(), 1);
    await tabA.locator(".main-nav [data-nav=timer]").click();
    await tabA.locator("#primaryButton").click();
    await tabB.waitForFunction(() => document.querySelector("#primaryButton").textContent === "暂停");
    await tabB.locator("#primaryButton").click();
    await tabA.waitForFunction(() => document.querySelector("#primaryButton").textContent === "继续");
    assert.equal(
      await tabA.evaluate((key) => JSON.parse(localStorage.getItem(key)).timer.status, STORAGE_KEY),
      "paused",
    );

    await tabA.locator("#openSettings").click();
    await tabA.locator("#clearRecordsButton").click();
    await tabA.locator("#acceptConfirm").click();
    await tabA.locator("#acceptConfirm").click();
    await tabA.waitForTimeout(100);
    const cleared = await tabA.evaluate((key) => JSON.parse(localStorage.getItem(key)).records, STORAGE_KEY);
    assert.equal(cleared.length, 0);
    assert.deepEqual(multiErrors, []);
  } finally {
    await multiContext.close();
  }

  // Corrupt storage is backed up and never overwritten automatically
  const corruptContext = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const corruptErrors = [];
  try {
    const corruptPage = await corruptContext.newPage();
    corruptPage.on("console", (message) => {
      if (message.type() === "error") corruptErrors.push(message.text());
    });
    corruptPage.on("pageerror", (error) => corruptErrors.push(error.message));
    await corruptPage.goto(baseUrl, { waitUntil: "networkidle" });
    await corruptPage.evaluate((key) => localStorage.setItem(key, "{broken-json"), STORAGE_KEY);
    await corruptPage.reload({ waitUntil: "networkidle" });
    const preserved = await corruptPage.evaluate((key) => ({
      raw: localStorage.getItem(key),
      backup: localStorage.getItem(key + ":recovery"),
      digits: document.querySelector("#timerDigits").textContent
    }), STORAGE_KEY);
    assert.equal(preserved.raw, "{broken-json");
    assert.equal(preserved.backup, "{broken-json");
    assert.equal(preserved.digits, "25:00");

    await corruptPage.locator("#primaryButton").click();
    await corruptPage.waitForTimeout(300);
    assert.equal(await corruptPage.evaluate((key) => localStorage.getItem(key), STORAGE_KEY), "{broken-json");
    assert.equal(await corruptPage.evaluate((key) => localStorage.getItem(key + ":recovery"), STORAGE_KEY), "{broken-json");
    assert.deepEqual(corruptErrors, []);
  } finally {
    await corruptContext.close();
  }

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    status: "ok",
    checks: [
      "two navigation items only",
      "no removed dashboard features",
      "idle duration adjustment updates defaults",
      "pause time excluded from focus",
      "pause/resume preserves fractional remaining time",
      "manual end saves actual focus seconds",
      "normal completion saves planned focus once and survives reload",
      "history row and totals match stored records",
      "multiple tabs merge records and synchronize timer state",
      "corrupt storage is backed up and protected from overwrite",
      "Document Picture-in-Picture timer, pause, resume and confirmed end stay in sync",
      "mobile has no horizontal overflow",
      "no console errors",
    ],
  }, null, 2));
} finally {
  await browser.close();
}
