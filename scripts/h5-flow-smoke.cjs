const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "outputs");
const fileUrl = pathToFileURL(path.join(root, "index.html")).href;
const port = 9400 + Math.floor(Math.random() * 500);
const profileDir = path.join(outDir, "h5-flow-smoke-chrome-profile");

const chromeCandidates = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findBrowser() {
  const browserPath = chromeCandidates.find((candidate) => candidate && fs.existsSync(candidate));
  if (!browserPath) {
    throw new Error("Chrome or Edge executable was not found.");
  }
  return browserPath;
}

async function waitForJson(url, attempts = 80) {
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      // Chrome starts the debugging endpoint asynchronously.
    }
    await sleep(150);
  }
  throw new Error(`Chrome debugging endpoint did not become ready: ${url}`);
}

function createCdpClient(wsUrl) {
  const socket = new WebSocket(wsUrl);
  let messageId = 0;
  const pending = new Map();

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });

  return new Promise((resolve, reject) => {
    socket.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          messageId += 1;
          socket.send(JSON.stringify({ id: messageId, method, params }));
          return new Promise((resolveCommand, rejectCommand) => {
            pending.set(messageId, { resolve: resolveCommand, reject: rejectCommand });
          });
        },
        close() {
          socket.close();
        },
      });
    });
    socket.addEventListener("error", reject);
  });
}

async function evaluate(client, expression) {
  const result = await client.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    const detail = result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Runtime.evaluate failed";
    throw new Error(detail);
  }
  return result.result.value;
}

async function click(client, selector) {
  const missingMessage = JSON.stringify(`Missing selector: ${selector}`);
  await evaluate(
    client,
    `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) throw new Error(${missingMessage});
      el.click();
      return true;
    })()`,
  );
  await sleep(250);
}

function createAssertRecorder() {
  const checks = [];
  return {
    check(name, condition, details = {}) {
      checks.push({ name, passed: Boolean(condition), details });
    },
    result() {
      const failed = checks.filter((item) => !item.passed);
      return {
        passed: failed.length === 0,
        total: checks.length,
        failed: failed.length,
        checks,
      };
    },
  };
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  fs.rmSync(profileDir, { recursive: true, force: true });
  fs.mkdirSync(profileDir, { recursive: true });

  const browserPath = findBrowser();
  const chrome = spawn(browserPath, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    "--window-size=467,768",
    "about:blank",
  ]);

  const assert = createAssertRecorder();
  let client;

  try {
    await waitForJson(`http://127.0.0.1:${port}/json/version`);
    const createTarget = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(fileUrl)}`, { method: "PUT" });
    if (!createTarget.ok) throw new Error(`Failed to create browser target: ${createTarget.status}`);
    const createdPage = await createTarget.json();
    const tabs = await waitForJson(`http://127.0.0.1:${port}/json/list`);
    const tab =
      tabs.find((item) => item.id === createdPage.id) ||
      tabs.find((item) => item.type === "page" && item.url?.startsWith("file:") && item.webSocketDebuggerUrl) ||
      tabs.find((item) => item.type === "page" && item.webSocketDebuggerUrl);
    if (!tab?.webSocketDebuggerUrl) throw new Error("No debuggable browser page was found.");

    client = await createCdpClient(tab.webSocketDebuggerUrl);
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 467,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (let index = 0; index < 80; index += 1) {
      if ((await evaluate(client, "document.readyState")) === "complete") break;
      await sleep(100);
    }

    const bootState = await evaluate(client, `(() => ({
      href: location.href,
      title: document.title,
      hasStartEntry: Boolean(document.querySelector('[data-action="start-entry"]')),
    }))()`);
    assert.check("boot opens local H5 entry page", bootState.hasStartEntry && bootState.href.startsWith("file:"), bootState);

    await click(client, '[data-action="start-entry"]');
    await click(client, '[data-action="confirm-auth"]');

    const mapState = await evaluate(client, `(() => {
      const checkpoints = getCheckpoints();
      return {
        activeScreen: document.querySelector(".phone-frame")?.dataset.activeScreen,
        tabLabels: [...document.querySelectorAll(".h5-tabbar button")].map((button) => button.textContent.trim()),
        activeTab: document.querySelector(".h5-tabbar button.is-active")?.textContent.trim(),
        stageCount: getMapStages().length,
        checkpointCount: checkpoints.length,
        examCount: checkpoints.filter((checkpoint) => checkpoint.exam).length,
        firstState: checkpointUiState(checkpoints[0]).key,
        lockedCount: checkpoints.filter((checkpoint) => checkpointUiState(checkpoint).key === "locked").length,
      };
    })()`);
    assert.check("entry confirms identity and lands on map", mapState.activeScreen === "map", mapState);
    assert.check("bottom nav has no standalone learning tab", mapState.tabLabels.join("|") === "首页|地图|进度", mapState);
    assert.check("formal map has 6 stages, 21 checkpoints and 19 exams", mapState.stageCount === 6 && mapState.checkpointCount === 21 && mapState.examCount === 19, mapState);
    assert.check("new learner has first checkpoint available and later checkpoints locked", mapState.firstState !== "locked" && mapState.lockedCount > 0, mapState);

    const backState = await evaluate(client, `(() => {
      activateMobile("home");
      goBackMobile();
      const homeAfterBack = document.querySelector(".phone-frame")?.dataset.activeScreen;
      activateMobile("map");
      goBackMobile();
      const mapAfterBack = document.querySelector(".phone-frame")?.dataset.activeScreen;
      return { homeAfterBack, mapAfterBack };
    })()`);
    assert.check("root tabs do not navigate backward", backState.homeAfterBack === "home" && backState.mapAfterBack === "map", backState);

    const selectedExamCheckpoint = await evaluate(client, `(() => {
      const checkpoint = getCheckpoints().find((item) => item.exam);
      const checkpointIndex = getCheckpointIndex(checkpoint);
      getCheckpoints().slice(0, checkpointIndex).forEach((item) => {
        item.status = "passed";
        if (item.exam) item.exam.passed = true;
      });
      selectCheckpoint(checkpoint.id);
      checkpoint.resources.forEach((resource) => { resource.status = "not_started"; });
      checkpoint.status = "learning";
      renderAll();
      activateMobile("level");
      return { id: checkpoint.id, name: checkpoint.name, nextStatus: getNextCheckpoint(checkpoint)?.status || null };
    })()`);

    await evaluate(client, `beginExamFlow()`);
    await sleep(250);
    const blockedState = await evaluate(client, `(() => ({
      activeScreen: document.querySelector(".phone-frame")?.dataset.activeScreen,
      activeTab: document.querySelector(".h5-tabbar button.is-active")?.textContent.trim(),
      toast: document.querySelector(".prototype-toast")?.textContent.trim() || "",
    }))()`);
    assert.check("exam is blocked until required resources are complete", blockedState.activeScreen === "course" && blockedState.toast.includes("请先完成必学资料"), blockedState);
    assert.check("course page still belongs to map tab", blockedState.activeTab === "地图", blockedState);

    await click(client, '[data-screen="course"] .resource-card');
    const readerState = await evaluate(client, `(() => {
      const primary = document.querySelector('[data-screen="reader"] .reader-actions .primary-button');
      const style = primary ? getComputedStyle(primary) : null;
      const text = document.querySelector('[data-screen="reader"]')?.innerText || "";
      return {
        activeScreen: document.querySelector(".phone-frame")?.dataset.activeScreen,
        activeTab: document.querySelector(".h5-tabbar button.is-active")?.textContent.trim(),
        primaryText: primary?.textContent.trim(),
        primaryHeight: style?.minHeight || "",
        hasDeveloperCopy: /来源与签核说明|签核状态|外部资料|alidocs/.test(text),
      };
    })()`);
    assert.check("reader stays under map tab", readerState.activeScreen === "reader" && readerState.activeTab === "地图", readerState);
    assert.check("reader primary action is visible completion action", readerState.primaryText === "完成学习" && readerState.primaryHeight === "44px", readerState);
    assert.check("reader hides developer-facing source and signoff copy", !readerState.hasDeveloperCopy, readerState);

    const readyState = await evaluate(client, `(() => {
      const checkpoint = getCheckpointById(${JSON.stringify(selectedExamCheckpoint.id)});
      selectCheckpoint(checkpoint.id);
      checkpoint.resources.forEach((resource) => { resource.status = "completed"; });
      updateCheckpointAfterLearning(checkpoint);
      renderAll();
      return { status: checkpoint.status, uiState: checkpointUiState(checkpoint).key };
    })()`);
    assert.check("completing all required resources makes quiz ready", readyState.status === "pending_exam" && readyState.uiState === "quiz_ready", readyState);

    await evaluate(client, `beginExamFlow()`);
    await sleep(250);
    const incompleteSubmitState = await evaluate(client, `(async () => {
      appState.activeQuestionIndex = appState.activeAttempt.questions.length - 1;
      renderExam();
      await submitExamFlow();
      return {
        activeScreen: document.querySelector(".phone-frame")?.dataset.activeScreen,
        toast: document.querySelector(".prototype-toast")?.textContent.trim() || "",
      };
    })()`);
    assert.check("incomplete exam cannot be submitted", incompleteSubmitState.activeScreen === "exam" && incompleteSubmitState.toast.includes("还有题目未作答"), incompleteSubmitState);

    const failedState = await evaluate(client, `(async () => {
      const attempt = appState.activeAttempt;
      appState.examAnswers = Object.fromEntries(attempt.questions.map((question) => {
        const wrong = question.options.find((option) => !(question.correctOptionIds || []).includes(option.id)) || question.options[0];
        return [question.id, [wrong.id]];
      }));
      appState.activeQuestionIndex = attempt.questions.length - 1;
      renderExam();
      await submitExamFlow();
      const checkpoint = getCheckpointById(${JSON.stringify(selectedExamCheckpoint.id)});
      const next = getNextCheckpoint(checkpoint);
      return {
        activeScreen: document.querySelector(".phone-frame")?.dataset.activeScreen,
        status: checkpoint.status,
        passed: checkpoint.exam.passed,
        score: checkpoint.exam.lastScore,
        nextStatus: next?.status || null,
      };
    })()`);
    assert.check("failed exam shows result and does not unlock next checkpoint", failedState.activeScreen === "result" && failedState.status === "exam_failed" && failedState.passed === false && failedState.nextStatus === selectedExamCheckpoint.nextStatus, failedState);

    const passedState = await evaluate(client, `(async () => {
      await beginExamFlow();
      const attempt = appState.activeAttempt;
      appState.examAnswers = Object.fromEntries(attempt.questions.map((question) => [question.id, (question.correctOptionIds || []).slice()]));
      appState.activeQuestionIndex = attempt.questions.length - 1;
      renderExam();
      await submitExamFlow();
      const checkpoint = getCheckpointById(${JSON.stringify(selectedExamCheckpoint.id)});
      const next = getNextCheckpoint(checkpoint);
      const primary = document.querySelector('[data-screen="result"] .result-actions .primary-button');
      const primaryStyle = primary ? getComputedStyle(primary) : null;
      return {
        activeScreen: document.querySelector(".phone-frame")?.dataset.activeScreen,
        activeTab: document.querySelector(".h5-tabbar button.is-active")?.textContent.trim(),
        status: checkpoint.status,
        passed: checkpoint.exam.passed,
        score: checkpoint.exam.lastScore,
        nextStatus: next?.status || null,
        resultPrimaryText: primary?.textContent.trim(),
        resultPrimaryHeight: primaryStyle?.minHeight || "",
      };
    })()`);
    assert.check("passed exam unlocks next checkpoint", passedState.activeScreen === "result" && passedState.status === "passed" && passedState.passed === true && passedState.nextStatus === "learning", passedState);
    assert.check("result page stays under map and offers next checkpoint", passedState.activeTab === "地图" && passedState.resultPrimaryText === "学习下一关" && passedState.resultPrimaryHeight === "44px", passedState);

    const layoutState = await evaluate(client, `(() => {
      const frame = document.querySelector(".phone-frame");
      const bottomButtons = [...document.querySelectorAll(".h5-tabbar button")].map((button) => getComputedStyle(button).minHeight);
      return {
        frameScrollWidth: frame?.scrollWidth || 0,
        frameClientWidth: frame?.clientWidth || 0,
        bottomButtons,
      };
    })()`);
    assert.check("mobile frame has no horizontal overflow", layoutState.frameScrollWidth <= layoutState.frameClientWidth, layoutState);
    assert.check("bottom nav touch targets are at least 44px", layoutState.bottomButtons.every((height) => parseFloat(height) >= 44), layoutState);

    await evaluate(client, `document.querySelector(".mobile-preview")?.scrollIntoView({ block: "start" }); true`);
    await sleep(150);
    const screenshot = await client.send("Page.captureScreenshot", { format: "png", fromSurface: true });
    const screenshotPath = path.join(outDir, "h5-flow-smoke-result.png");
    fs.writeFileSync(screenshotPath, Buffer.from(screenshot.data, "base64"));

    const result = {
      generatedAt: new Date().toISOString(),
      fileUrl,
      browserPath,
      screenshotPath,
      ...assert.result(),
    };
    fs.writeFileSync(path.join(outDir, "h5-flow-smoke-result.json"), JSON.stringify(result, null, 2), "utf8");

    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } finally {
    if (client) client.close();
    chrome.kill();
    await sleep(300);
    try {
      fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // Chrome may still hold profile locks briefly on Windows; the ignored output
      // directory can be cleaned by the next run.
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
