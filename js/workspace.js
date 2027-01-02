/* ==============================================================
   ระบบหน้าต่างงานกลางของ Learning Hub
   - รายวิชาส่งเพียง toolId ที่อนุญาตไว้ด้านล่าง
   - หน้าต่างยังอยู่เมื่อเปลี่ยนแท็บวิชา
   - รองรับเปิดหลายงาน ย่อ เรียกกลับ ขยาย และปิด
================================================================ */

import {
  createHubContextMessage,
} from "./content-context.js";
import { createContentTool } from "./content-tool.js";
import { createBankTool } from "./question-bank-tools.js";
import { createTopicReviewTool, reviewSelection } from "./topic-review-tools.js";
import { bankKeyPattern } from "../public/shared/question-bank-model.js";
import { pdfLinkEntry } from "./pdf-link.js";
import { videoLinkEntry } from "./video-link.js";
import { htmlLinkEntry, simulationLinkEntry } from "./html-link.js";
import { renderHtmlMath } from "./html-math.js";
import { openHtmlPrint } from "./html-print.js";
import { toolCatalog } from "./legacy-tool-catalog.js";
import { languageLabel } from "../public/shared/language-mode.js";
import { applyContentLanguage } from "./content-language.js";
import { attachLearningSheet } from "./learning-sheet.js";
import { isExitTicketRevision } from "./exit-ticket-revision.js";
import { createLearningGuide } from "./learning-guide.js";
import { createSimulationGuideTool, simulationGuideFor } from "./simulation-guide-model.js";
import { mountSimulationGuide, createSimulationGuideHighlighter } from "./simulation-guide.js";

// Only live Quiz windows created by this workspace may use its storage bridge.
const quizStorageFrames = new Set();
const simulationStorageFrames = new Map();
export function getWorkspaceSimulationContentId(source) {
  for (const [frame, contentId] of simulationStorageFrames) if (frame.isConnected && frame.contentWindow === source) return contentId;
  return null;
}
const homeworkFrames = new Map();
export function getWorkspaceHomework(source) {
  for (const [frame, homework] of homeworkFrames) if (frame.isConnected && frame.contentWindow === source) return homework;
  return null;
}

export function isWorkspaceQuizSource(source) {
  if (!source) return false;
  return [...quizStorageFrames].some(
    (frame) => frame.isConnected && frame.contentWindow === source,
  );
}


function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum));
}

function formatElapsedTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const twoDigits = (value) => String(value).padStart(2, "0");
  return hours > 0
    ? `${twoDigits(hours)}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${twoDigits(minutes)}:${twoDigits(seconds)}`;
}

const clockFormatters = {
  th: {
    date: new Intl.DateTimeFormat("th-TH", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    }),
    time: new Intl.DateTimeFormat("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }),
  },
  en: {
    date: new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    }),
    time: new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }),
  },
};

function updateText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

export function createWorkspace({
  windowLayer,
  taskbar,
  taskbarItems,
  countElement,
  getLanguage,
  getLanguageMode = getLanguage,
  getIdentity,
  getRole,
  canOpen = () => true,
  getHomeworkStatus = () => null,
  onToolClosed = () => {},
  onToolActivated = () => {},
  onWorkspaceIdle = () => {},
  onShare = () => {},
  onLanguageChange = () => {},
  onReviewBack = () => {},
  onQuizVariant = () => {},
}) {
  const records = new Map();
  let highestZIndex = 30;
  let cascadeIndex = 0;
  let splitPair = null;
  let pendingSplit = null;
  let layoutDialog = null;
  let layoutOwner = null;
  let pendingBanner = null;

  function language() {
    return getLanguage() === "en" ? "en" : "th";
  }

  function label(thai, english) {
    return language() === "th" ? thai : english;
  }

  function renderWindowTime(record, now = Date.now()) {
    const activeLanguage = language();
    const clockTick = Math.floor(now / 1000);
    if (
      record.clockTick !== clockTick ||
      record.clockLanguage !== activeLanguage
    ) {
      const formatters = clockFormatters[activeLanguage];
      updateText(record.clockDate, formatters.date.format(now));
      updateText(record.clockTime, formatters.time.format(now));
      record.clockTick = clockTick;
      record.clockLanguage = activeLanguage;
    }

    const elapsed = record.stopwatch.running
      ? record.stopwatch.elapsed + now - record.stopwatch.startedAt
      : record.stopwatch.elapsed;
    updateText(record.stopwatchOutput, formatElapsedTime(elapsed));
    record.stopwatchButton.classList.toggle(
      "is-running",
      record.stopwatch.running,
    );
    updateText(record.stopwatchIcon, record.stopwatch.running ? "Ⅱ" : "▶");

    let timerRemaining = record.timer.running
      ? record.timer.remaining - (now - record.timer.startedAt)
      : record.timer.remaining;
    if (record.timer.running && timerRemaining <= 0) {
      timerRemaining = 0;
      record.timer.remaining = 0;
      record.timer.startedAt = null;
      record.timer.running = false;
      record.timer.finished = true;
      updateRecordText(record);
    }
    updateText(record.timerOutput, formatElapsedTime(timerRemaining));
    record.timerButton.classList.toggle("is-running", record.timer.running);
    record.timerButton.classList.toggle("is-finished", record.timer.finished);
    updateText(
      record.timerIcon,
      record.timer.running ? "Ⅱ" : record.timer.finished ? "↺" : "▶",
    );
  }

  function toggleStopwatch(record) {
    const now = Date.now();
    if (record.stopwatch.running) {
      record.stopwatch.elapsed += now - record.stopwatch.startedAt;
      record.stopwatch.startedAt = null;
      record.stopwatch.running = false;
    } else {
      record.stopwatch.startedAt = now;
      record.stopwatch.running = true;
    }
    updateRecordText(record);
    renderWindowTime(record, now);
  }

  function resetStopwatch(record) {
    record.stopwatch.elapsed = 0;
    record.stopwatch.startedAt = null;
    record.stopwatch.running = false;
    updateRecordText(record);
    renderWindowTime(record);
  }

  function toggleTimer(record) {
    const now = Date.now();
    if (record.timer.running) {
      record.timer.remaining = Math.max(
        0,
        record.timer.remaining - (now - record.timer.startedAt),
      );
      record.timer.startedAt = null;
      record.timer.running = false;
    } else {
      if (record.timer.remaining <= 0) {
        record.timer.remaining = record.timer.duration;
      }
      record.timer.startedAt = now;
      record.timer.running = true;
      record.timer.finished = false;
    }
    updateRecordText(record);
    renderWindowTime(record, now);
  }

  function adjustTimer(record, minuteDelta) {
    if (record.timer.running) return;
    const nextDuration = clamp(
      record.timer.remaining + minuteDelta * 60_000,
      60_000,
      60 * 60_000,
    );
    record.timer.duration = nextDuration;
    record.timer.remaining = nextDuration;
    record.timer.finished = false;
    updateRecordText(record);
    renderWindowTime(record);
  }

  function resetTimer(record) {
    record.timer.remaining = record.timer.duration;
    record.timer.startedAt = null;
    record.timer.running = false;
    record.timer.finished = false;
    updateRecordText(record);
    renderWindowTime(record);
  }

  function setTaskbarVisibility() {
    countElement.textContent = String(records.size);
    taskbar.hidden = records.size === 0;
  }

  function syncMaximizedState() {
    const hasMaximizedWindow = [...records.values()].some(
      (record) =>
        !record.minimized && record.element.classList.contains("is-maximized"),
    );
    document.body.classList.toggle(
      "has-maximized-workspace",
      hasMaximizedWindow,
    );
    document.body.classList.toggle("has-split-workspace", Boolean(splitPair));
    records.forEach(record => {
      if (record.simulationGuideButton) {
        const guide = records.get(`simulation-guide-${record.tool.id}`);
        record.simulationGuideButton.setAttribute('aria-expanded', String(Boolean(guide && !guide.minimized)));
      }
    });
  }

  function endSplit() {
    if (!splitPair) return;
    const previous = splitPair;
    splitPair = null;
    const windows = previous.filter(record => !record.workingOwner);
    for (const record of windows) {
      delete record.element.dataset.windowSnap;
      updateRecordText(record);
    }
    const working = previous.find(record => record.workingOwner);
    if (working) {
      try { working.onEnd(); }
      finally { working.element.remove(); }
    }
    syncMaximizedState();
    windows.forEach(constrainWindow);
  }

  // A notebook is a second view owned by a live quiz, never a second quiz
  // session, catalog entry or task. The quiz owns its DOM and all persistence.
  function openQuizWorking(owner, onEnd) {
    if (!canOpen() || records.get(owner.tool.id) !== owner || owner.minimized ||
        owner.closing || typeof onEnd !== "function") return null;
    const element = document.createElement("aside");
    element.className = "workspace-window quiz-working-window";
    element.style.gridTemplateRows = "minmax(0, 1fr)";
    const frame = document.createElement("iframe");
    frame.className = "workspace-tool-frame";
    frame.title = label("สมุดทดและวิธีทำ", "Working notebook");
    element.append(frame);
    windowLayer.append(element);
    const working = { element, workingOwner: owner, ownerDocument: owner.frame.contentDocument, onEnd };
    if (!pairWindows(owner, working)) {
      element.remove();
      return null;
    }
    const doc = frame.contentDocument;
    doc.addEventListener("pointerdown", () => {
      if (!owner.element.classList.contains("is-active")) focus(owner);
    }, true);
    return {
      document: doc,
      close() {
        if (!splitPair?.includes(working)) return;
        endSplit();
        owner.element.classList.add("is-maximized");
        syncMaximizedState();
        updateRecordText(owner);
        focus(owner);
      },
    };
  }

  function pairWindows(first, second, active = first) {
    const validPartner = second.workingOwner
      ? second.workingOwner === first : records.get(second.tool.id) === second;
    if (first === second || records.get(first.tool.id) !== first || !validPartner) return false;
    endSplit();
    cancelPendingSplit(false);
    records.forEach(record => record.element.classList.remove("is-maximized"));
    splitPair = [first, second];
    for (const [index, record] of splitPair.entries()) {
      record.element.dataset.windowSnap = index ? "right" : "left";
      record.element.style.zIndex = String(++highestZIndex);
      if (record.workingOwner) continue;
      record.minimized = false;
      record.element.hidden = false;
      record.taskButton.classList.remove("is-minimized");
      postVideoVisibility(record, true);
    }
    syncMaximizedState();
    records.forEach(updateRecordText);
    focus(active);
    return true;
  }

  function completePendingSplit(record) {
    return Boolean(pendingSplit && pendingSplit !== record && pairWindows(pendingSplit, record, record));
  }

  function cancelPendingSplit(restoreWindow = true) {
    const record = pendingSplit;
    pendingSplit = null;
    if (pendingBanner) pendingBanner.hidden = true;
    if (restoreWindow && record && records.has(record.tool.id)) restore(record);
  }

  function renderPendingSplit() {
    if (!pendingSplit) return;
    if (!pendingBanner) {
      pendingBanner = document.createElement("aside");
      pendingBanner.className = "workspace-split-pending";
      pendingBanner.setAttribute("role", "status");
      pendingBanner.innerHTML = '<span></span><button type="button"></button>';
      pendingBanner.querySelector("button").addEventListener("click", () => cancelPendingSplit());
      document.body.append(pendingBanner);
    }
    const title = language() === "th" ? pendingSplit.tool.titleTh : pendingSplit.tool.titleEn;
    pendingBanner.querySelector("span").textContent = label(`เลือกงานอีกชิ้นจากเมนู เพื่อเปิดคู่กับ ${title}`, `Choose another activity from the menu to open beside ${title}`);
    pendingBanner.querySelector("button").textContent = label("ยกเลิก", "Cancel");
    pendingBanner.hidden = false;
  }

  function chooseSecondWindow(record) {
    layoutDialog?.close();
    showMenu();
    onWorkspaceIdle();
    pendingSplit = record;
    renderPendingSplit();
    pendingBanner.querySelector("button").focus();
  }

  function openLayoutMenu(record) {
    if (!layoutDialog) {
      layoutDialog = document.createElement("dialog");
      layoutDialog.className = "workspace-layout-dialog";
      layoutDialog.setAttribute("aria-labelledby", "workspace-layout-heading");
      layoutDialog.innerHTML = '<h2 id="workspace-layout-heading"></h2><p></p><div data-layout-choices></div><div class="workspace-layout-actions"><button type="button" data-layout-action="swap"></button><button type="button" data-layout-action="float"></button><button type="button" data-layout-action="choose"></button><button type="button" data-layout-action="close"></button></div>';
      layoutDialog.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button || !layoutOwner) return;
        const owner = layoutOwner;
        if (button.dataset.layoutPartner) {
          const partner = records.get(button.dataset.layoutPartner);
          if (partner) pairWindows(owner, partner);
          layoutDialog.close();
        } else if (button.dataset.layoutAction === "choose") chooseSecondWindow(owner);
        else if (button.dataset.layoutAction === "float") {
          endSplit();
          owner.element.classList.remove("is-maximized");
          syncMaximizedState();
          constrainWindow(owner);
          updateRecordText(owner);
          focus(owner);
          layoutDialog.close();
        } else if (button.dataset.layoutAction === "swap" && splitPair?.includes(owner)) {
          if (splitPair.some(pane => pane.workingOwner)) {
            // Reposition the live panes without tearing down the notebook.
            splitPair.reverse().forEach((pane, index) => {
              pane.element.dataset.windowSnap = index ? "right" : "left";
            });
            focus(owner);
          } else pairWindows(splitPair[1], splitPair[0], owner);
          layoutDialog.close();
        } else if (button.dataset.layoutAction === "close") layoutDialog.close();
      });
      layoutDialog.addEventListener("close", () => {
        if (layoutDialog.open) return;
        if (layoutOwner && !layoutOwner.minimized && records.has(layoutOwner.tool.id)) layoutOwner.splitButton.focus();
        layoutOwner = null;
      });
      document.body.append(layoutDialog);
    }
    layoutOwner = record;
    layoutDialog.querySelector("h2").textContent = label("แบ่งจอทำงาน", "Split view");
    layoutDialog.querySelector("p").textContent = label("เลือกงานที่เปิดไว้เพื่อใช้คู่กัน หรือเปิดงานอีกชิ้นจากเมนู", "Choose an open activity to use alongside this one, or open another from the menu.");
    const choices = layoutDialog.querySelector("[data-layout-choices]");
    choices.replaceChildren();
    [...records.values()].filter(candidate => candidate !== record && !candidate.closing)
      .sort((a, b) => Number(b.element.style.zIndex) - Number(a.element.style.zIndex))
      .forEach(candidate => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.layoutPartner = candidate.tool.id;
        button.textContent = language() === "th" ? candidate.tool.titleTh : candidate.tool.titleEn;
        choices.append(button);
      });
    const swap = layoutDialog.querySelector('[data-layout-action="swap"]');
    swap.hidden = !splitPair?.includes(record);
    swap.textContent = label("สลับตำแหน่ง", "Swap sides");
    layoutDialog.querySelector('[data-layout-action="float"]').textContent = label("หน้าต่างลอย", "Floating windows");
    layoutDialog.querySelector('[data-layout-action="choose"]').textContent = label("เปิดงานอีกชิ้นจากเมนู", "Open another activity");
    layoutDialog.querySelector('[data-layout-action="close"]').textContent = label("ยกเลิก", "Cancel");
    layoutDialog.showModal();
  }

  function updateRecordText(record) {
    const mode = record.tool.context.toolKind === 'pdf' ? record.pdfMode || getLanguageMode()
      : record.isLearningSheet ? getLanguageMode() : language();
    const windowLabel = (thai, english) => languageLabel(mode, thai, english);
    const title = windowLabel(record.tool.titleTh, record.tool.titleEn);
    const isMaximized = record.element.classList.contains("is-maximized");
    updateCompactWindow(record);

    if (mode === "both" && record.tool.titleTh && record.tool.titleEn && record.tool.titleTh !== record.tool.titleEn) {
      const lines = ["th", "en"].map(lang => {
        const line = document.createElement("span");
        line.lang = lang;
        line.textContent = lang === "th" ? record.tool.titleTh : record.tool.titleEn;
        return line;
      });
      record.title.replaceChildren(...lines);
    } else {
      record.title.textContent = title;
    }
    record.title.title = title;
    record.frame.title = title;
    const isSplit = Boolean(splitPair?.includes(record));
    const splitLabel = isSplit ? windowLabel("จัดหน้าต่าง", "Arrange") : windowLabel("แบ่งจอ", "Split view");
    record.splitButton.querySelector("span").textContent = splitLabel;
    record.splitButton.title = `${splitLabel} · ${windowLabel("เลือกงานเปิดคู่ / กลับเป็นหน้าต่างลอย", "Choose a split-view partner / return to floating windows")}`;
    record.splitButton.setAttribute("aria-label", record.splitButton.title);
    record.splitButton.setAttribute("aria-pressed", String(isSplit));
    record.element.classList.toggle('is-toolbar-collapsed', record.toolbarCollapsed);
    record.trailingTools.hidden = record.toolbarCollapsed;
    record.toolbarToggle.setAttribute('aria-expanded', String(!record.toolbarCollapsed));
    record.toolbarToggle.title = record.toolbarCollapsed ? windowLabel('แสดงแถบเครื่องมือ', 'Show window tools') : windowLabel('ซ่อนแถบเครื่องมือ', 'Hide window tools');
    record.toolbarToggle.setAttribute('aria-label', record.toolbarToggle.title);
    record.resizeHandle.title = windowLabel("ลากมุมเพื่อปรับขนาด หรือใช้ปุ่มลูกศรเมื่อเลือกมุมนี้", "Drag to resize, or use arrow keys when this handle is focused");
    record.resizeHandle.setAttribute("aria-label", record.resizeHandle.title);
    for (const [code, button] of [["th", record.languageTh], ["en", record.languageEn], ["both", record.languageBoth]]) {
      if (!button) continue;
      button.setAttribute("aria-pressed", String((record.pdfMode || getLanguageMode()) === code));
      button.title = code === "both" ? "ไทยและอังกฤษ / Thai and English" : code === "th" ? "ภาษาไทย" : "English";
    }
    record.shareButton.title = windowLabel("แชร์ลิงก์งานนี้", "Share this activity");
    record.shareButton.setAttribute("aria-label", record.shareButton.title);
    record.shareButton.querySelector("span").textContent = windowLabel("แชร์", "Share");
    if (record.printButton) {
      record.printButton.title = record.isLearningSheet
        ? windowLabel("พิมพ์ฉบับว่าง / ฉบับเฉลย", "Print blank / answer edition")
        : windowLabel("พิมพ์ / บันทึก PDF", "Print / Save PDF");
      record.printButton.setAttribute("aria-label", record.printButton.title);
      record.printButton.querySelector('.window-print-label').textContent = windowLabel("พิมพ์ / PDF", "Print / PDF");
    }
    if (record.revisionAnswers && !record.revisionAnswers.hidden) {
      const shown = record.sheetAnswersInWindow
        ? record.sheet?.allAnswersShown
        : record.frame.contentDocument?.body.classList.contains('answers-on');
      record.revisionAnswers.textContent = shown ? windowLabel('ปิดเฉลย', 'Hide answers') : windowLabel('เปิดเฉลย', 'Show answers');
      record.revisionAnswers.setAttribute('aria-pressed', String(Boolean(shown)));
    }
    record.guide?.setLanguage(mode);
    record.simulationGuide?.setLanguage(language());
    if (record.simulationGuideButton) {
      const guide = records.get(`simulation-guide-${record.tool.id}`);
      const active = Boolean(guide && !guide.minimized);
      record.simulationGuideButton.querySelector('span').textContent = label('คู่มือเล่น', 'Play guide');
      record.simulationGuideButton.title = label('เปิดคู่มือเล่นคู่กับ simulation', 'Open the play guide beside this simulation');
      record.simulationGuideButton.setAttribute('aria-label', record.simulationGuideButton.title);
      record.simulationGuideButton.setAttribute('aria-expanded', String(active));
    }
    record.taskTitle.textContent = title;
    record.closeButton.setAttribute("aria-label", label("ปิดงาน", "Close tool"));
    record.closeButton.title = label("ปิด", "Close");
    record.minimizeButton.setAttribute("aria-label", label("ย่อเก็บในแถบล่าง", "Minimize to taskbar"));
    record.minimizeButton.title = label("ย่อ", "Minimize");
    record.maximizeButton.setAttribute(
      "aria-label",
      isMaximized ? label("คืนขนาดหน้าต่าง", "Restore window size") : label("ขยายหน้าต่าง", "Maximize window"),
    );
    record.maximizeButton.title = isMaximized
      ? label("คืนขนาด", "Restore")
      : label("ขยาย", "Maximize");
    record.maximizeButton.querySelector("span").textContent = isMaximized
      ? "↙"
      : "↗";
    record.clock.setAttribute(
      "aria-label",
      label("วันที่และเวลาปัจจุบัน", "Current date and time"),
    );
    record.stopwatchButton.setAttribute(
      "aria-label",
      record.stopwatch.running
        ? label("พักนาฬิกาจับเวลา", "Pause stopwatch")
        : label("เริ่มนาฬิกาจับเวลา", "Start stopwatch"),
    );
    record.stopwatchButton.title = record.stopwatch.running
      ? label("พักจับเวลา", "Pause stopwatch")
      : label("เริ่มจับเวลา", "Start stopwatch");
    record.stopwatchReset.setAttribute(
      "aria-label",
      label("รีเซ็ตนาฬิกาจับเวลา", "Reset stopwatch"),
    );
    record.stopwatchReset.title = label("รีเซ็ตจับเวลา", "Reset stopwatch");
    record.timerButton.setAttribute(
      "aria-label",
      record.timer.running
        ? label("พักตัวจับเวลา", "Pause timer")
        : record.timer.finished
          ? label("เริ่มตัวจับเวลาใหม่", "Restart timer")
          : label("เริ่มตัวจับเวลา", "Start timer"),
    );
    record.timerButton.title = record.timer.running
      ? label("พักนับถอยหลัง", "Pause timer")
      : label("เริ่มนับถอยหลัง", "Start timer");
    record.timerDecrease.setAttribute(
      "aria-label",
      label("ลดตัวจับเวลาหนึ่งนาที", "Decrease timer by one minute"),
    );
    record.timerDecrease.title = label("ลด 1 นาที", "Decrease 1 minute");
    record.timerIncrease.setAttribute(
      "aria-label",
      label("เพิ่มตัวจับเวลาหนึ่งนาที", "Increase timer by one minute"),
    );
    record.timerIncrease.title = label("เพิ่ม 1 นาที", "Increase 1 minute");
    record.timerReset.setAttribute(
      "aria-label",
      label("รีเซ็ตตัวจับเวลา", "Reset timer"),
    );
    record.timerReset.title = label("รีเซ็ตตัวจับเวลา", "Reset timer");
    record.timerDecrease.disabled = record.timer.running;
    record.timerIncrease.disabled = record.timer.running;
    record.taskButton.setAttribute(
      "aria-label",
      record.minimized
        ? label(`เรียก ${title} กลับ`, `Restore ${title}`)
        : label(`ย่อหรือเรียก ${title}`, `Minimize or focus ${title}`),
    );
  }

  function postContext(record) {
    if (record.tool.context.toolKind === 'review') {
      if (!record.reviewReady) return;
      const signature = JSON.stringify([record.tool.reviewSelection, record.tool.reviewQuizContext, record.tool.reviewPreferred, Boolean(record.tool.reviewHomeworkId), language()]);
      if (record.reviewLastSent === signature) return;
      record.reviewLastSent = signature;
      record.reviewCommand = (record.reviewCommand || 0) + 1;
      record.frame.contentWindow?.postMessage({ type: 'learning-hub-review-select',
        commandId: record.reviewCommand, selection: record.tool.reviewSelection, language: language(),
        quizContext: record.tool.reviewQuizContext || null, preferred: record.tool.reviewPreferred || [],
        returnToHomework: Boolean(record.tool.reviewHomeworkId) }, location.origin);
      return;
    }
    if (record.tool.context.toolKind === 'pdf') {
      // Only a presentation hint. The file provider must enforce its own ACL.
      const root = record.frame.contentDocument?.documentElement;
      if (root?.dataset) {
        root.toggleAttribute("data-pdf-collapsed", record.toolbarCollapsed);
        const teacher = String(['teacher', 'admin'].includes(getRole()));
        const mode = record.pdfMode || getLanguageMode();
        const lang = mode === 'en' ? 'en' : 'th';
        if (root.lang !== lang) root.lang = lang;
        // A page-local storage namespace only. Never put the identity in a URL or attribute.
        const identity = getIdentity?.();
        const owner = identity?.status === 'signed-in' && identity.uid ? 'account:' + identity.uid : 'guest';
        if (record.pdfOwner !== owner || !root.pdfNotebookScope) {
          record.pdfOwner = owner;
          let scope;
          root.pdfNotebookScope = () => scope ??= crypto.subtle.digest('SHA-256',
            new TextEncoder().encode('hub-pdf-v1/' + owner)).then(bytes =>
              Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join(''));
          root.dispatchEvent(new Event('pdf-owner-change'));
        }
        if (root.dataset.pdfTeacher !== teacher) root.dataset.pdfTeacher = teacher;
        if (root.dataset.hubLanguageMode !== mode) root.dataset.hubLanguageMode = mode;
      }
      return;
    }
    // Read-only HTML does not need the learner's identity or privileged bridges.
    if (["html", "video", "simulation-guide"].includes(record.tool.context.toolKind)) return;
    const targetOrigin = location.origin === "null" ? "*" : location.origin;
    record.frame.contentWindow?.postMessage(
      { ...createHubContextMessage({
        language: language(),
        role: getRole(),
        identity: getIdentity(),
        content: record.tool.context,
      }), bilingual: getLanguageMode() === "both", ...(record.tool.homework ? { homework: record.tool.homework, homeworkStatus: getHomeworkStatus(record.tool.homework) } : {}) },
      targetOrigin,
    );
  }

  function focus(record) {
    if (!record || record.minimized) return;
    const wasActive = record.element.classList.contains("is-active");
    highestZIndex += 1;
    record.element.style.zIndex = String(highestZIndex);
    records.forEach((candidate) => {
      const isActive = candidate === record;
      candidate.element.classList.toggle("is-active", isActive);
      candidate.taskButton.classList.toggle("is-active", isActive);
      candidate.taskButton.setAttribute("aria-pressed", String(isActive));
    });
    // A guide is a utility owned by the simulation, not a new navigation route.
    if (!wasActive && !record.tool.simulationGuideOwnerId) onToolActivated(record.tool);
  }

  function positionNewWindow(record) {
    const layerBounds = windowLayer.getBoundingClientRect();
    const windowBounds = record.element.getBoundingClientRect();
    const offset = (cascadeIndex % 5) * 24;
    cascadeIndex += 1;

    record.element.style.left = `${clamp(
      (layerBounds.width - windowBounds.width) / 2 + offset - 48,
      8,
      layerBounds.width - windowBounds.width - 8,
    )}px`;
    record.element.style.top = `${clamp(
      20 + offset,
      8,
      layerBounds.height - windowBounds.height - 8,
    )}px`;
  }

  function restore(record) {
    if (!record) return;
    if (completePendingSplit(record)) return;
    record.minimized = false;
    record.element.hidden = false;
    postVideoVisibility(record, true);
    record.taskButton.classList.remove("is-minimized");
    updateRecordText(record);
    syncMaximizedState();
    constrainWindow(record);
    focus(record);
    requestAnimationFrame(() => record.element.focus());
  }

  function postVideoVisibility(record, visible) {
    if (record.tool.context.toolKind === "video") record.frame.contentWindow?.postMessage({
      type: "learning-hub-tool-visibility", visible,
    }, location.origin);
  }

  function minimize(record) {
    if (!record) return;
    if (splitPair?.includes(record)) endSplit();
    postVideoVisibility(record, false);
    record.minimized = true;
    record.element.hidden = true;
    record.element.classList.remove("is-active");
    record.taskButton.classList.remove("is-active");
    record.taskButton.classList.add("is-minimized");
    record.taskButton.setAttribute("aria-pressed", "false");
    updateRecordText(record);
    syncMaximizedState();

    const nextRecord = [...records.values()]
      .filter((candidate) => !candidate.minimized)
      .sort((first, second) => Number(second.element.style.zIndex) - Number(first.element.style.zIndex))[0];
    if (nextRecord) focus(nextRecord);
    else onWorkspaceIdle();
    record.taskButton.focus();
  }

  function applyFrameLanguage(record) {
    // Quiz owns its translated questions and answer DOM through its context bridge.
    if (["quiz", "review", "simulation-guide", "pdf"].includes(record.tool.context.toolKind)) return;
    try {
      const doc = record.frame.contentDocument;
      // On first load the frame is ready before record.isLearningSheet is set.
      const mode = doc?.documentElement.hasAttribute("data-learning-sheet") ? getLanguageMode() : language();
      const result = applyContentLanguage(doc, mode);
      record.sheet?.setLanguage(mode);
      if (record.tool.context.toolKind === "html") void renderHtmlMath(doc, {
        refresh: result.changedText,
        isCurrent: () => record.frame.isConnected && record.frame.contentDocument === doc,
      }).catch(error => console.warn("HTML equation rendering failed", error));
    } catch { /* Foreign-origin frames cannot use the Hub's DOM language helper. */ }
  }

  // Back to a menu must not destroy frames, answers, or notebook strokes.
  function showMenu() {
    endSplit();
    records.forEach(record => {
      postVideoVisibility(record, false);
      record.minimized = true;
      record.element.hidden = true;
      record.element.classList.remove("is-active");
      record.taskButton.classList.remove("is-active");
      record.taskButton.classList.add("is-minimized");
      record.taskButton.setAttribute("aria-pressed", "false");
      updateRecordText(record);
    });
    syncMaximizedState();
  }

  function toggleMaximize(record) {
    if (!record) return;
    endSplit();
    record.element.classList.toggle("is-maximized");
    syncMaximizedState();
    constrainWindow(record);
    updateRecordText(record);
    focus(record);
  }

  function close(record) {
    if (!record) return;
    const quiz = getQuiz(record);
    if (quiz?.prepareClose) {
      if (record.closing) return;
      record.closing = true;
      record.closeButton.disabled = true;
      return quiz.prepareClose().then((ready) => {
        if (ready && records.get(record.tool.id) === record) removeRecord(record);
      }).catch((error) => {
        console.warn("Learning Hub kept the quiz open because saving failed.", error);
      }).finally(() => {
        record.closing = false;
        record.closeButton.disabled = false;
      });
    }
    if (flushLocalBeforeRemoval(record) === false) return;
    removeRecord(record);
  }

  function removeRecord(record, linkedRemoval = false) {
    if (!records.has(record.tool.id)) return;
    const linkedGuide = records.get(`simulation-guide-${record.tool.id}`);
    if (linkedGuide?.tool.simulationGuideOwnerId === record.tool.id) removeRecord(linkedGuide, true);
    if (splitPair?.includes(record)) endSplit();
    if (pendingSplit === record) cancelPendingSplit(false);
    if (layoutOwner === record) layoutDialog?.close();
    record.sheet?.dispose();
    record.guide?.dispose();
    record.simulationGuide?.dispose();
    record.simulationGuideHighlighter?.dispose();
    quizStorageFrames.delete(record.frame);
    simulationStorageFrames.delete(record.frame);
    homeworkFrames.delete(record.frame);
    const taskButton = record.taskButton;
    record.element.remove();
    record.taskButton.remove();
    records.delete(record.tool.id);
    const returnedToOwner = !record.tool.simulationGuideOwnerId && onToolClosed(record.tool.id, record.tool) === true;
    setTaskbarVisibility();
    syncMaximizedState();
    if (linkedRemoval) return;
    const simulationOwner = records.get(record.tool.simulationGuideOwnerId);
    if (simulationOwner) {
      restore(simulationOwner);
      simulationOwner.simulationGuideButton?.focus();
      return;
    }

    // The owner can restore its own menu (Classroom homework) without a later
    // window-focus/idle callback replacing that navigation with a subject menu.
    if (returnedToOwner) return;

    const nextRecord = [...records.values()]
      .filter((candidate) => !candidate.minimized)
      .sort((first, second) => Number(second.element.style.zIndex) - Number(first.element.style.zIndex))[0];
    if (nextRecord) {
      focus(nextRecord);
      nextRecord.element.focus();
    } else if (records.size) {
      [...records.values()][0].taskButton.focus();
    } else {
      taskButton.blur();
    }
    if (!nextRecord) onWorkspaceIdle();
    const opener = record.htmlOpener;
    if (opener?.node.isConnected) {
      if (opener.record && records.has(opener.record.tool.id)) {
        if (!opener.record.minimized) focus(opener.record);
      }
      opener.node.focus({ preventScroll: true });
    }
  }

  function getQuiz(record) {
    if (record.tool.context.toolKind !== "quiz") return null;
    try { return record.frame.contentWindow?.LearningHubQuiz; }
    catch { return null; }
  }

  function applyReviewQuestion(record) {
    if (!record?.reviewQuestion) return;
    const quiz = getQuiz(record);
    const saved = quiz?.getState?.();
    // The first ready handshake may precede bank loading. The final one retries.
    if (saved?.contentId !== record.tool.context.contentId || !saved?.currentQuestionId) return;
    if (quiz.returnToQuestion?.(record.reviewQuestion - 1)) delete record.reviewQuestion;
  }

  function returnToHomework(record, questionNumber) {
    const owner = toolCatalog[record.tool.reviewHomeworkId];
    const identity = getIdentity();
    if (!owner?.homework || identity?.status !== 'signed-in' || identity.uid !== (owner.homework.actorUid || owner.homework.uid)) return false;
    // Restore this assignment's frame, never a separate practice attempt in its bank.
    // Reopening a closed frame uses the normal authorized homework load bridge.
    if (!open(owner.id)) return false;
    if (questionNumber) {
      const quizRecord = records.get(owner.id);
      quizRecord.reviewQuestion = questionNumber;
      applyReviewQuestion(quizRecord);
    }
    return true;
  }

  function flushLocalBeforeRemoval(record) {
    if (["html", "pdf", "video"].includes(record.tool.context.toolKind)) return;
    try {
      // Synchronous: removing an iframe cancels its pending debounce timers.
      return record.tool.context.toolKind === "simulation"
        ? record.frame.contentWindow?.LearningHubSimulation?.flushLocal?.()
        : record.frame.contentWindow?.LearningHubQuiz?.flushLocal?.();
    } catch (error) {
      // A separately hosted tool cannot be inspected by the Hub.
      console.warn("Learning Hub could not flush the quiz before closing.", error);
    }
  }

  function enableDragging(record) {
    let drag = null;

    record.bar.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.target.closest("button")) return;
      if (record.element.classList.contains("is-maximized") || record.element.dataset.windowSnap) return;

      const layerBounds = windowLayer.getBoundingClientRect();
      const windowBounds = record.element.getBoundingClientRect();
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: windowBounds.left - layerBounds.left,
        startTop: windowBounds.top - layerBounds.top,
      };
      record.bar.setPointerCapture(event.pointerId);
      record.element.classList.add("is-dragging");
      focus(record);
      event.preventDefault();
    });

    record.bar.addEventListener("pointermove", (event) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const layerBounds = windowLayer.getBoundingClientRect();
      const windowBounds = record.element.getBoundingClientRect();
      record.element.style.left = `${clamp(
        drag.startLeft + event.clientX - drag.startX,
        8,
        layerBounds.width - windowBounds.width - 8,
      )}px`;
      record.element.style.top = `${clamp(
        drag.startTop + event.clientY - drag.startY,
        8,
        layerBounds.height - windowBounds.height - 8,
      )}px`;
    });

    const stopDragging = (event) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      record.element.classList.remove("is-dragging");
      if (record.bar.hasPointerCapture(event.pointerId)) {
        record.bar.releasePointerCapture(event.pointerId);
      }
      drag = null;
    };

    record.bar.addEventListener("pointerup", stopDragging);
    record.bar.addEventListener("pointercancel", stopDragging);
    record.bar.addEventListener("lostpointercapture", stopDragging);
  }

  function constrainWindow(record) {
    updateCompactWindow(record);
    if (record.minimized || record.element.classList.contains("is-maximized") || record.element.dataset.windowSnap) return;
    const layer = windowLayer.getBoundingClientRect();
    const bounds = record.element.getBoundingClientRect();
    if (!layer.width || !layer.height) return;
    const width = Math.min(bounds.width, Math.max(0, layer.width - 16));
    const height = Math.min(bounds.height, Math.max(0, layer.height - 16));
    if (width < bounds.width) record.element.style.width = `${width}px`;
    if (height < bounds.height) record.element.style.height = `${height}px`;
    record.element.style.left = `${clamp(bounds.left - layer.left, 8, layer.width - width - 8)}px`;
    record.element.style.top = `${clamp(bounds.top - layer.top, 8, layer.height - height - 8)}px`;
    updateCompactWindow(record);
  }

  function updateCompactWindow(record) {
    record.element.classList.toggle("is-compact-window", record.element.getBoundingClientRect().width <= 1100);
  }

  function enableResizing(record) {
    let drag = null;
    const handle = record.resizeHandle;
    function size(width, height) {
      const layer = windowLayer.getBoundingClientRect();
      const bounds = record.element.getBoundingClientRect();
      const maxWidth = Math.max(0, layer.width - (bounds.left - layer.left) - 8);
      const maxHeight = Math.max(0, layer.height - (bounds.top - layer.top) - 8);
      record.element.style.width = `${clamp(width, Math.min(360, maxWidth), maxWidth)}px`;
      record.element.style.height = `${clamp(height, Math.min(260, maxHeight), maxHeight)}px`;
      updateCompactWindow(record);
    }
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0 || record.element.classList.contains("is-maximized") || record.element.dataset.windowSnap) return;
      const bounds = record.element.getBoundingClientRect();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: bounds.width, height: bounds.height };
      handle.setPointerCapture(event.pointerId);
      record.element.classList.add("is-resizing");
      focus(record);
      event.preventDefault();
    });
    handle.addEventListener("pointermove", event => {
      if (drag?.id === event.pointerId) size(drag.width + event.clientX - drag.x, drag.height + event.clientY - drag.y);
    });
    function stop(event) {
      if (drag?.id !== event.pointerId) return;
      record.element.classList.remove("is-resizing");
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      drag = null;
    }
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
    handle.addEventListener("lostpointercapture", stop);
    handle.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      const bounds = record.element.getBoundingClientRect(), step = event.shiftKey ? 40 : 16;
      size(bounds.width + (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0),
        bounds.height + (event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0));
      event.preventDefault();
    });
  }

  function createRecord(tool) {
    const element = document.createElement("article");
    element.className = `workspace-window accent-${tool.accent}`;
    const isPdf = tool.context.toolKind === "pdf";
    if (isPdf) element.classList.add("is-pdf-window");
    element.dataset.toolId = tool.id;
    if (tool.simulationGuideOwnerId) element.id = tool.id;
    element.tabIndex = -1;
    element.innerHTML = `
      <header class="workspace-window-bar">
        <div class="window-leading-tools">
          <div class="window-controls">
            <button class="window-control is-close" type="button"><span aria-hidden="true">×</span></button>
            <button class="window-control is-minimize" type="button"><span aria-hidden="true">−</span></button>
            <button class="window-control is-maximize" type="button"><span aria-hidden="true">↗</span></button>
          </div>
          <div class="window-clock">
            <span class="window-clock-date"></span>
            <time class="window-clock-time"></time>
          </div>
          <div class="window-stopwatch-controls">
            <button class="window-stopwatch-toggle" type="button">
              <span class="window-stopwatch-icon" aria-hidden="true">▶</span>
              <output>00:00</output>
            </button>
            <button class="window-stopwatch-reset" type="button"><span aria-hidden="true">↺</span></button>
          </div>
          <div class="window-timer-controls">
            <button class="window-timer-adjust is-decrease" type="button"><span aria-hidden="true">−</span></button>
            <button class="window-timer-toggle" type="button">
              <span class="window-timer-icon" aria-hidden="true">▶</span>
              <output>05:00</output>
            </button>
            <button class="window-timer-adjust is-increase" type="button"><span aria-hidden="true">＋</span></button>
            <button class="window-timer-reset" type="button"><span aria-hidden="true">↺</span></button>
          </div>
        </div>
        <div class="window-identity">
          <span class="window-icon" aria-hidden="true">${tool.icon}</span>
          <strong class="window-title"></strong>
          <button class="window-toolbar-toggle" type="button" aria-controls="window-tools-${tool.id}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 15 6-6 6 6"/></svg></button>
        </div>
        <div class="window-trailing-tools" id="window-tools-${tool.id}">
          <div class="window-language" role="group" aria-label="ภาษา / Language"><button type="button" data-window-language="th" lang="th">TH</button><button type="button" data-window-language="en" lang="en">EN</button><button type="button" data-window-language="both">TH+EN</button></div>
          ${tool.context.toolKind === "simulation" ? '<button class="window-simulation-guide" type="button"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4zm16 0h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h3z"/></svg><span></span></button>' : ''}
          <button class="window-split" type="button" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></svg><span></span></button>
          ${tool.context.toolKind === "html" ? '<button class="window-sheet-guide" type="button" hidden><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4zm16 0h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h3z"/></svg><span></span></button>' : ''}
          <button class="window-share" type="button"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/></svg><span></span></button>
          ${tool.context.toolKind === "html" ? '<button class="window-html-print" type="button" disabled><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/></svg><span class="window-print-label"></span></button>' : ''}
          ${tool.context.toolKind === "html" ? '<button class="window-revision-answers" type="button" aria-pressed="false" hidden></button>' : ''}
          <span class="window-drag-hint" aria-hidden="true">•••</span>
        </div>
      </header>
      ${tool.context.toolKind === "html" ? '<div class="sheet-reading-stage">' : ''}<iframe class="workspace-tool-frame" src="${tool.page}" loading="eager"></iframe>${tool.context.toolKind === "html" ? '</div>' : ''}
      <button class="window-resize-handle" type="button"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 20 12-12M14 20l6-6"/></svg></button>
    `;

    if (isPdf) {
      const bar = element.querySelector(".workspace-window-bar");
      bar.append(element.querySelector(".window-toolbar-toggle"));
    }

    if (tool.context.toolKind === "video") element.querySelector("iframe").setAttribute("allow", "autoplay; fullscreen; picture-in-picture");

    const taskButton = document.createElement("button");
    taskButton.className = `taskbar-item accent-${tool.accent}`;
    taskButton.type = "button";
    taskButton.innerHTML = `
      <span class="taskbar-item-icon" aria-hidden="true">${tool.icon}</span>
      <span class="taskbar-item-title"></span>
      <span class="taskbar-state" aria-hidden="true">●</span>
    `;

    // Static chapter overviews cannot run scripts or access the parent/account.
    if (["html", "simulation-guide"].includes(tool.context.toolKind)) {
      const opensExamPdfs = tool.context.toolKind === "html"
        && tool.context.contentId === "physics-ipst-wave-optics-10-2-exit-ticket-revision"
        && new URL(tool.page, location.href).pathname.endsWith("/content/physics/ipst/wave-optics/10-2-double-slit-exit-ticket-revision-v1-3.html");
      const opensLabForm = tool.context.toolKind === "html"
        && tool.context.contentId === "chemistry-acid-base-lab-sheet"
        && new URL(tool.page, location.href).pathname.endsWith("/content/chemistry/ipst/acid-base/10-7-10-8-acid-base-lab-sheet.html");
      const sandbox = ["allow-same-origin"];
      if (opensExamPdfs) sandbox.push("allow-popups", "allow-popups-to-escape-sandbox");
      // The sheet's native link can open the registered Hub form even when
      // WebKit does not dispatch the iframe click to the parent's listener.
      if (opensLabForm) sandbox.push("allow-top-navigation-by-user-activation");
      element.querySelector("iframe").setAttribute("sandbox", sandbox.join(" "));
    }

    const record = {
      tool,
      element,
      bar: element.querySelector(".workspace-window-bar"),
      title: element.querySelector(".window-title"),
      frame: element.querySelector(".workspace-tool-frame"),
      closeButton: element.querySelector(".is-close"),
      minimizeButton: element.querySelector(".is-minimize"),
      maximizeButton: element.querySelector(".is-maximize"),
      splitButton: element.querySelector(".window-split"),
      toolbarToggle: element.querySelector('.window-toolbar-toggle'),
      trailingTools: element.querySelector('.window-trailing-tools'),
      toolbarCollapsed: false,
      resizeHandle: element.querySelector(".window-resize-handle"),
      shareButton: element.querySelector(".window-share"),
      simulationGuideButton: element.querySelector('.window-simulation-guide'),
      simulationGuideProgress: { example: false, stepId: null },
      languageTh: element.querySelector('[data-window-language="th"]'),
      languageBoth: element.querySelector('[data-window-language="both"]'),
      languageEn: element.querySelector('[data-window-language="en"]'),
      printButton: tool.context.toolKind === "html" ? element.querySelector(".window-html-print") : null,
      revisionAnswers: element.querySelector('.window-revision-answers'),
      clock: element.querySelector(".window-clock"),
      clockDate: element.querySelector(".window-clock-date"),
      clockTime: element.querySelector(".window-clock-time"),
      clockTick: -1,
      clockLanguage: "",
      stopwatchButton: element.querySelector(".window-stopwatch-toggle"),
      stopwatchIcon: element.querySelector(".window-stopwatch-icon"),
      stopwatchOutput: element.querySelector(".window-stopwatch-toggle output"),
      stopwatchReset: element.querySelector(".window-stopwatch-reset"),
      stopwatch: {
        elapsed: 0,
        startedAt: null,
        running: false,
      },
      timerButton: element.querySelector(".window-timer-toggle"),
      timerIcon: element.querySelector(".window-timer-icon"),
      timerOutput: element.querySelector(".window-timer-toggle output"),
      timerDecrease: element.querySelector(".window-timer-adjust.is-decrease"),
      timerIncrease: element.querySelector(".window-timer-adjust.is-increase"),
      timerReset: element.querySelector(".window-timer-reset"),
      timer: {
        duration: 5 * 60_000,
        remaining: 5 * 60_000,
        startedAt: null,
        running: false,
        finished: false,
      },
      taskButton,
      taskTitle: taskButton.querySelector(".taskbar-item-title"),
      minimized: false,
    };

    if (tool.context.toolKind === "html") {
      record.guide = createLearningGuide({
        frame: record.frame, stage: element.querySelector('.sheet-reading-stage'),
        button: element.querySelector('.window-sheet-guide'),
        contentId: tool.context.contentId, language: language(),
      });
    }
    if (isPdf) record.pdfMode = tool.pdfMode;
    record.closeButton.addEventListener("click", () => close(record));
    record.minimizeButton.addEventListener("click", () => minimize(record));
    record.maximizeButton.addEventListener("click", () => toggleMaximize(record));
    record.toolbarToggle.addEventListener('click', () => {
      record.toolbarCollapsed = !record.toolbarCollapsed;
      if (isPdf) record.frame.contentDocument?.documentElement.toggleAttribute("data-pdf-collapsed", record.toolbarCollapsed);
      updateRecordText(record); constrainWindow(record);
    });
    record.splitButton.addEventListener("click", () => openLayoutMenu(record));
    record.simulationGuideButton?.addEventListener('click', () => openSimulationGuide(record));
    record.shareButton.addEventListener("click", () => {
      const owner = records.get(record.tool.simulationGuideOwnerId);
      const shareTool = isPdf ? { ...record.tool, pdfMode: record.pdfMode || getLanguageMode(),
        pdfEdition: record.frame.contentDocument?.documentElement.dataset.pdfEdition } : owner?.tool || record.tool;
      onShare(shareTool, record.shareButton);
    });
    for (const [mode, button] of [['th', record.languageTh], ['en', record.languageEn], ['both', record.languageBoth]]) {
      button.addEventListener('click', () => {
        if (!isPdf) return onLanguageChange(mode);
        record.pdfMode = mode;
        updateRecordText(record);
        postContext(record);
      });
    }
    record.revisionAnswers?.addEventListener('click', () => {
      if (record.sheetAnswersInWindow) {
        record.sheet?.toggleAllAnswers();
        return;
      }
      const doc = record.frame.contentDocument;
      if (!isExitTicketRevision(doc)) return;
      doc.body.classList.toggle('answers-on');
      updateRecordText(record);
    });
    record.printButton?.addEventListener("click", () => openHtmlPrint({
      frame: record.frame,
      title: language() === 'en' ? record.tool.titleEn : record.tool.titleTh,
      language: language(), opener: record.printButton,
      context: record.tool.context,
    }));
    record.stopwatchButton.addEventListener("click", () =>
      toggleStopwatch(record),
    );
    record.stopwatchReset.addEventListener("click", () =>
      resetStopwatch(record),
    );
    record.timerButton.addEventListener("click", () => toggleTimer(record));
    record.timerDecrease.addEventListener("click", () =>
      adjustTimer(record, -1),
    );
    record.timerIncrease.addEventListener("click", () =>
      adjustTimer(record, 1),
    );
    record.timerReset.addEventListener("click", () => resetTimer(record));
    record.element.addEventListener("pointerdown", () => focus(record));
    if (tool.context.toolKind === "quiz") {
      record.frame.openQuizWorking = onEnd => openQuizWorking(record, onEnd);
    }
    record.frame.addEventListener("load", () => {
      // A player refresh replaces the owner document and its evidence manager.
      if (splitPair?.some(pane => pane.workingOwner === record && pane.ownerDocument !== record.frame.contentDocument)) endSplit();
      delete record.reviewRequestId;
      record.sheet?.dispose();
      record.sheet = null;
      record.simulationGuide?.dispose();
      record.simulationGuide = null;
      if (record.tool.simulationGuideOwnerId) mountGuideWindow(record);
      applyFrameLanguage(record);
      postContext(record);
      postVideoVisibility(record, !record.minimized);
      // Scripts remain disabled in read-only HTML; only the parent installs this handler.
      try {
        bindHtmlLinks(record.frame.contentDocument, record);
        record.frame.contentDocument?.addEventListener("pointerdown", () => focus(record), true);
      } catch { /* Cross-origin content stays isolated. */ }
      if (record.tool.context.toolKind === "html") {
        const doc = record.frame.contentDocument;
        record.isLearningSheet = Boolean(doc?.documentElement.hasAttribute('data-learning-sheet'));
        record.sheetAnswersInWindow = record.isLearningSheet && doc.documentElement.dataset.sheetAnswerToolbar === 'window';
        record.element.classList.toggle('is-learning-sheet', record.isLearningSheet);
        record.guide.setDocument(doc);
        record.printButton.disabled = !doc?.documentElement.hasAttribute('data-learning-html');
        record.revisionAnswers.hidden = record.sheetAnswersInWindow || !isExitTicketRevision(doc);
        updateRecordText(record);
        void attachLearningSheet(doc, {
          stylesheetUrl: new URL('shared/learning-sheet.css?v=paired-20261231', location.href).href,
          language: getLanguageMode(),
          isCurrent: () => record.frame.isConnected && record.frame.contentDocument === doc,
          mountToolbar: !record.sheetAnswersInWindow,
          onAnswerStateChange: () => {
            if (record.sheetAnswersInWindow) updateRecordText(record);
          },
        }).then(controller => {
          if (!record.frame.isConnected || record.frame.contentDocument !== doc) { controller?.dispose(); return; }
          record.sheet = controller;
          controller?.setLanguage(getLanguageMode());
          if (controller && record.sheetAnswersInWindow) {
            record.revisionAnswers.hidden = false;
            updateRecordText(record);
          }
        }).catch(error => {
          if (!record.frame.isConnected || record.frame.contentDocument !== doc) return;
          const notice = doc.createElement('p');
          notice.dataset.sheetError = ''; notice.setAttribute('role', 'alert');
          notice.textContent = `เปิดเครื่องมือใบเรียนรู้ไม่สำเร็จ เนื้อหายังอ่านได้ / Learning sheet controls unavailable; content remains readable. ${error.message}`;
          doc.body.prepend(notice);
        });
      }
    });
    record.taskButton.addEventListener("click", () => {
      const isFrontmost = record.element.classList.contains("is-active");
      if (record.minimized) restore(record);
      else if (isFrontmost) minimize(record);
      else focus(record);
    });

    enableDragging(record);
    enableResizing(record);
    updateRecordText(record);
    renderWindowTime(record);
    return record;
  }

  function open(toolId) {
    if (!canOpen()) return false;
    const tool = toolCatalog[toolId];
    if (!tool) return false;
    if (tool.simulationGuideOwnerId && !records.has(tool.simulationGuideOwnerId)) return false;

    const existingRecord = records.get(toolId);
    if (existingRecord) {
      restore(existingRecord);
      return true;
    }

    const record = createRecord(tool);
    records.set(toolId, record);
    windowLayer.append(record.element);
    if (tool.context.toolKind === "quiz") quizStorageFrames.add(record.frame);
    if (tool.context.toolKind === "simulation") simulationStorageFrames.set(record.frame, tool.context.contentId);
    if (tool.homework) homeworkFrames.set(record.frame, tool.homework);
    taskbarItems.append(record.taskButton);
    positionNewWindow(record);
    setTaskbarVisibility();
    if (!completePendingSplit(record)) focus(record);
    requestAnimationFrame(() => record.element.focus());
    return true;
  }

  function openContent(entry) {
    const tool = createContentTool(entry, location.href);
    if (!tool || tool.preparing) return false;
    // A copied quiz must receive a new ID; do not silently reuse another file's window.
    const previous = toolCatalog[tool.id];
    if (previous && previous.source !== tool.source) return false;
    toolCatalog[tool.id] = tool;
    return open(tool.id);
  }

  function mountGuideWindow(record) {
    const owner = records.get(record.tool.simulationGuideOwnerId);
    if (!owner) return;
    record.simulationGuideHighlighter ||= createSimulationGuideHighlighter();
    try {
      record.simulationGuide = mountSimulationGuide({
        document: record.frame.contentDocument, contentId: owner.tool.context.contentId,
        title: { th: owner.tool.titleTh, en: owner.tool.titleEn },
        state: owner.simulationGuideProgress, language: language(),
        guide: simulationGuideFor(owner.tool, location.href),
        onLocate: target => {
          if (!records.has(owner.tool.id) || !canOpen()) return 'missing';
          restore(owner);
          return record.simulationGuideHighlighter.locate(owner, target);
        },
        onReturn: () => { if (records.has(owner.tool.id) && canOpen()) { restore(owner); owner.frame.focus(); } },
      });
    } catch { /* A guide document may be in the middle of loading. */ }
  }

  function openSimulationGuide(owner) {
    if (!canOpen() || !records.has(owner.tool.id) || owner.tool.context.toolKind !== 'simulation') return false;
    const tool = createSimulationGuideTool(owner.tool, location.href);
    if (!tool) return false;
    toolCatalog[tool.id] = tool;
    if (!open(tool.id)) return false;
    const guide = records.get(tool.id);
    if (!guide) return false;
    const paired = pairWindows(owner, guide, guide);
    owner.simulationGuideButton.setAttribute('aria-controls', tool.id);
    updateRecordText(owner);
    return paired;
  }

  function openBank(entry) {
    const tool = createBankTool(entry, location.href);
    if (!tool) return false;
    const previous = toolCatalog[tool.id];
    if (previous && previous.source !== tool.source) return false;
    toolCatalog[tool.id] = tool;
    return open(tool.id);
  }

  function openHomework(homework) {
    const page = new URL('pages/tools/quiz-player.html', location.href);
    page.searchParams.set('homework', '1'); page.searchParams.set('v', 'emergency-work-20261102');
    const tool = { id: `homework-${homework.roomId}-${homework.id}-${homework.uid}${homework.assistId ? "-"+homework.assistId : ""}`, page: page.href,
      source: page.href, homework, icon: '✓', accent: 'blue', titleTh: homework.assistId ? `${homework.studentName} · ${homework.title}` : homework.title, titleEn: homework.assistId ? `${homework.studentName} · ${homework.title}` : homework.title,
      context: { subjectId: 'classroom', chapterId: 'homework', contentId: homework.contentId, toolKind: 'quiz', itemId: 'main', pageId: 'page-001' } };
    toolCatalog[tool.id] = tool;
    return open(tool.id);
  }

  function openReview(selection, { quizContext = null, preferred = [], homeworkId = null } = {}) {
    if (!canOpen()) return false;
    const tool = createTopicReviewTool(selection, location.href);
    if (!tool) return false;
    tool.reviewQuizContext = quizContext; tool.reviewPreferred = preferred;
    if (homeworkId) tool.reviewHomeworkId = homeworkId;
    toolCatalog[tool.id] = tool;
    const record = records.get(tool.id);
    if (record) {
      record.tool = tool;
      updateRecordText(record);
      restore(record);
      postContext(record);
      return true;
    }
    return open(tool.id);
  }

  const htmlLinkDocuments = new WeakSet();
  function bindHtmlLinks(doc, ownerRecord = null) {
    if (!doc || htmlLinkDocuments.has(doc)) return;
    htmlLinkDocuments.add(doc);
    doc.addEventListener("click", event => {
      const node = event.target?.closest?.("a[data-hub-html], button[data-hub-html], a[data-hub-pdf], button[data-hub-pdf], a[data-hub-video], button[data-hub-video], a[data-hub-simulation], button[data-hub-simulation]");
      if (!node || node.disabled || event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!canOpen()) return; // Menus may be visible while the account is restoring.
      const subject = doc.querySelector("[data-subject-id]")?.dataset.subjectId;
      const isPdf = node.hasAttribute("data-hub-pdf");
      const isVideo = node.hasAttribute("data-hub-video");
      const isSimulation = node.hasAttribute("data-hub-simulation");
      const entry = (isVideo ? videoLinkEntry : isPdf ? pdfLinkEntry : isSimulation ? simulationLinkEntry : htmlLinkEntry)(node, doc.URL, ownerRecord?.tool.context || { subjectId: subject });
      const tool = createContentTool(entry, location.href);
      if (!tool || tool.preparing || !openContent(entry)) {
        let notice = doc.querySelector("[data-html-link-error]");
        if (!notice) {
          notice = doc.createElement("p"); notice.dataset.htmlLinkError = "";
          notice.setAttribute("role", "alert"); node.after(notice);
        }
        notice.textContent = tool?.preparing ? (language() === "en" ? (isVideo ? "Video in preparation." : "Document in preparation.") : (isVideo ? "กำลังเตรียมวิดีโอ" : "กำลังเตรียมเอกสาร"))
          : language() === "en"
            ? (isVideo ? "Cannot open video. Check its content ID and YouTube link." : isPdf ? "Cannot open PDF. Check its content ID and PDF links." : "Cannot open HTML. Check the content ID and local HTML file path.")
            : (isVideo ? "เปิดวิดีโอไม่ได้ กรุณาตรวจรหัสเนื้อหาและลิงก์ YouTube" : isPdf ? "เปิด PDF ไม่ได้ กรุณาตรวจรหัสเนื้อหาและลิงก์ PDF" : "เปิด HTML ไม่ได้ กรุณาตรวจรหัสเนื้อหาและลิงก์ไฟล์ HTML ภายในเว็บ");
        return;
      }
      doc.querySelector("[data-html-link-error]")?.remove();
      const opened = records.get(tool.id);
      if (opened && opened !== ownerRecord) {
        opened.htmlOpener = { node, record: ownerRecord };
        if (!isPdf && !isVideo && node.dataset.htmlPair === 'true' && ownerRecord?.tool.context.toolKind === 'quiz')
          pairWindows(ownerRecord, opened, opened);
      }
    });
  }

  function setLanguage() {
    records.forEach((record) => {
      updateRecordText(record);
      renderWindowTime(record);
      applyFrameLanguage(record);
      postContext(record);
    });
    renderPendingSplit();
  }

  function setContext() {
    records.forEach((record) => postContext(record));
  }

  function clear() {
    endSplit();
    cancelPendingSplit(false);
    layoutDialog?.close();
    records.forEach((record) => {
      flushLocalBeforeRemoval(record);
      record.sheet?.dispose();
      record.guide?.dispose();
      record.simulationGuide?.dispose();
      record.simulationGuideHighlighter?.dispose();
      quizStorageFrames.delete(record.frame);
      simulationStorageFrames.delete(record.frame);
      homeworkFrames.delete(record.frame);
      record.element.remove();
      record.taskButton.remove();
    });
    records.clear();
    setTaskbarVisibility();
    syncMaximizedState();
  }

  async function prepareAllForClose() {
    for (const record of records.values()) {
      const quiz = getQuiz(record);
      if (quiz?.prepareClose) {
        if (!await quiz.prepareClose()) return false;
      } else if (flushLocalBeforeRemoval(record) === false) return false;
    }
    return true;
  }

  window.addEventListener("message", (event) => {
    if (event.data?.type === 'learning-hub-quiz-review-request') {
      if (event.origin !== location.origin || !isWorkspaceQuizSource(event.source)) return;
      const record = [...records.values()].find(item => item.frame.contentWindow === event.source);
      const data = event.data, saved = getQuiz(record)?.getState?.(), context = record?.tool.context;
      if (!record || record.minimized || !record.element.classList.contains('is-active') ||
          !Number.isSafeInteger(data.requestId) || data.requestId < 1 || data.requestId <= (record.reviewRequestId || 0) ||
          data.contentId !== context.contentId || saved?.contentId !== context.contentId || !saved.currentQuestionId ||
          !Number.isInteger(data.questionNumber) || data.questionNumber < 1 || data.questionNumber > 1000 ||
          data.questionNumber !== saved.currentIndex + 1) return;
      record.reviewRequestId = data.requestId;
      const preferred = Array.isArray(data.topicIds) ? [...new Set(data.topicIds.filter(key =>
        typeof key === 'string' && bankKeyPattern.test(key)))].slice(0, 20) : [];
      const homework = record.tool.homework;
      if (homework && (getIdentity()?.status !== 'signed-in' || getIdentity().uid !== (homework.actorUid || homework.uid))) return;
      const source = homework ? reviewSelection(homework.reviewSource) :
        reviewSelection({ subjectId: context.subjectId, bankKey: bankKeyPattern.test(context.topicId || '') ? context.topicId : null });
      const bankKey = source?.bankKey;
      const selection = source && { subjectId: source.subjectId, bankKey: bankKey || preferred[0] || null };
      const quizContext = bankKey ? { bankKey, questionNumber: data.questionNumber, requestId: data.requestId } : null;
      const opened = openReview(selection, { quizContext, preferred, homeworkId: homework ? record.tool.id : null });
      const review = records.get('topic-review-library');
      const paired = Boolean(opened && review && pairWindows(record, review, review));
      event.source.postMessage({ type: 'learning-hub-quiz-review-result', requestId: data.requestId,
        contentId: data.contentId, opened: paired }, location.origin);
      return;
    }
    if (event.data?.type === 'learning-hub-quiz-variant-request') {
      if (event.origin !== location.origin || !isWorkspaceQuizSource(event.source)) return;
      const record = [...records.values()].find(item => item.frame.contentWindow === event.source);
      if (!record || record.minimized || !record.element.classList.contains('is-active')) return;
      onQuizVariant(event.data.source, record.tool.id); return;
    }
    if (typeof event.data?.type === 'string' && event.data.type.startsWith('learning-hub-review-')) {
      if (event.origin !== location.origin) return;
      const record = [...records.values()].find(candidate => candidate.frame.isConnected &&
        candidate.frame.contentWindow === event.source && candidate.tool.context.toolKind === 'review');
      if (!record) return;
      if (event.data.type === 'learning-hub-review-ready') {
        record.reviewReady = true;
        record.reviewLastSent = null;
        postContext(record);
        return;
      }
      if (event.data.commandId !== record.reviewCommand) return;
      if (event.data.type === 'learning-hub-review-practice') {
        const selection = record.tool.reviewSelection, requested = event.data.selection, number = event.data.questionNumber;
        if (record.minimized || !record.element.classList.contains('is-active') || !Number.isInteger(number) || number < 1 || number > 1000 ||
            !selection.bankKey || requested?.subjectId !== selection.subjectId || requested?.bankKey !== selection.bankKey) return;
        if (record.tool.reviewHomeworkId) {
          const homework = toolCatalog[record.tool.reviewHomeworkId]?.homework;
          if (getIdentity()?.status !== 'signed-in' || getIdentity().uid !== (homework?.actorUid || homework?.uid)) return;
          if (homework.reviewSource?.subjectId === selection.subjectId && homework.reviewSource?.bankKey === selection.bankKey) {
            returnToHomework(record, number); return;
          }
        }
        const target = createBankTool({ ...selection, toolKey: 'quiz' }, location.href);
        if (!target || !openBank({ ...selection, toolKey: 'quiz' })) return;
        const quizRecord = records.get(target.id);
        if (quizRecord) { quizRecord.reviewQuestion = number; applyReviewQuestion(quizRecord); }
        return;
      }
      if (event.data.type === 'learning-hub-review-back') {
        if (record.minimized || !record.element.classList.contains('is-active')) return;
        if (record.tool.reviewHomeworkId) returnToHomework(record);
        else onReviewBack(record.tool.reviewSelection);
        return;
      }
      if (event.data.type !== 'learning-hub-review-selection' || record.minimized ||
          !record.element.classList.contains('is-active')) return;
      const tool = createTopicReviewTool(event.data.selection, location.href);
      if (!tool || tool.reviewRoute === record.tool.reviewRoute) return;
      if (record.tool.reviewHomeworkId) tool.reviewHomeworkId = record.tool.reviewHomeworkId;
      record.tool = tool;
      toolCatalog[tool.id] = tool;
      record.reviewLastSent = JSON.stringify([tool.reviewSelection, language()]);
      updateRecordText(record);
      onToolActivated(tool);
      return;
    }
    if (event.origin === location.origin && event.data?.type === "learning-hub-language-request" &&
        ["th", "en", "both"].includes(event.data.language)) {
      const record = [...records.values()].find(candidate => candidate.frame.isConnected && candidate.frame.contentWindow === event.source);
      if (record) onLanguageChange(event.data.language);
      return;
    }
    if (event.data?.type !== "learning-hub-quiz-ready") return;
    const trustedOrigin = location.origin === "null" || event.origin === location.origin;
    if (!trustedOrigin || !isWorkspaceQuizSource(event.source)) return;
    const record = [...records.values()].find(
      (candidate) => candidate.frame.contentWindow === event.source,
    );
    if (record) { postContext(record); applyReviewQuestion(record); }
  });

  window.setInterval(() => {
    const now = Date.now();
    records.forEach((record) => renderWindowTime(record, now));
  }, 250);

  const constrainWindows = () => records.forEach(constrainWindow);
  window.addEventListener("resize", constrainWindows);
  if (typeof ResizeObserver === "function") new ResizeObserver(constrainWindows).observe(windowLayer);

  function refreshHomework() { for (const record of records.values()) if(record.tool.homework) postContext(record); }
  function removeFinishedHomework(binding) { for(const record of records.values()) if(record.tool.homework?.assistId===binding.assistId && binding.assistId && getIdentity()?.uid===(binding.actorUid || binding.uid)) removeRecord(record); }
  return { refreshHomework, removeFinishedHomework, open, openContent, openBank, openHomework, openReview, bindHtmlLinks, showMenu, setLanguage, setContext, clear, prepareAllForClose };
}
