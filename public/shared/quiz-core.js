import * as practiceTools from './quiz-practice.js?v=paper-score1';
import { assistLive } from './classroom-assist-model.js';
import { configureQuizReviewLink } from './quiz-review-link.js?v=sheet-review-20261102';
import { gradeHomework, homeworkStorageKey } from './classroom-submission-model.js?v=emergency-work-20261102';
import { readHomeworkQuiz } from './classroom-submission-quiz.js';
import { captureVariantSource, receiveTemporaryQuiz } from './quiz-variant-model.js?v=practice-20261028';
import { QuizEvidenceManager } from "./quiz-evidence.js?v=working-pair1";
import { createWorkingPane } from "./quiz-working.js?v=working-pair1";
import { createNotebookBackupUi } from "./notebook-backup-ui.js?v=6c-backup-2";
import { readQuizContent } from "./quiz-content-adapter.js?v=lenses1";
import { hasAnswer, isCorrectAnswer, isStoredAnswer, parseNumericAnswer, requiresReasoning } from "./quiz-question-model.js?v=lenses1";
import { mountNumericAnswer, hideMathKeyboard } from "./quiz-math-input.js";
import { mountDragAnswer, createDragEvidenceBody } from "./quiz-drag-view.js?v=lenses1";
import { dragAnswerSummary } from "./quiz-drag-model.js?v=lenses1";
import { readBankSelection, loadBankQuiz } from "./question-bank-player.js?v=bank-svg-2-20261026";
import { resolveAuthoredPdfLinks } from "./pdf-content-model.js";
import { warmQuizEngine } from "./quiz-refresh.js";
import { createTopicReviewBrowser } from "./topic-review.js?v=exam-review-20261031";

/* ==============================================================
   Quiz Engine กลางของ Learning Hub
   ไฟล์เนื้อหามีเฉพาะสรุป โจทย์ Hint และเฉลย ส่วนพฤติกรรมอยู่ที่นี่
================================================================ */

(function initializeLearningHubQuiz() {
  if (window.LearningHubQuiz) return;

  const shell = document.querySelector("[data-quiz-shell]");
  const app = document.querySelector("[data-quiz-app]");
  const loading = document.querySelector("[data-quiz-loading]");
  const errorBox = document.querySelector("[data-quiz-error]");
  const printSource = document.querySelector("[data-quiz-print-source]");
  const summaryDialog = document.querySelector("[data-summary-dialog]");
  const summaryContent = document.querySelector("[data-summary-content]");
  const summaryTitle = document.querySelector("[data-summary-title]");
  const topicReviewDialog = document.querySelector("[data-topic-review-dialog]");
  const navigationDialog = document.querySelector("[data-navigation-dialog]");
  const printPanel = document.querySelector("[data-print-selection-panel]");
  const printToggle = document.querySelector("[data-print-selection-toggle]");
  const pendingStorageRequests = new Map();
  const temporary = new URLSearchParams(location.search).get('temporary') === '1';
  const homeworkMode = !temporary && new URLSearchParams(location.search).get('homework') === '1';
  let homework = null, homeworkResult = null, homeworkGrade = null, homeworkClosed = false;
  let homeworkStorageRevision = 0, homeworkInitialLoad = null, homeworkSending = false, homeworkFeedback = '';
  let homeworkSubmissionId = '', homeworkBaseSubmissionId = '', homeworkAssistEpoch = '';
  let homeworkLocked=false, pendingCloudWrite=null, homeworkLastSavedAt=0;
  let homeworkBanner = null;
  if (homeworkMode) {
    homeworkBanner = document.createElement('aside'); homeworkBanner.className = 'quiz-homework-banner'; homeworkBanner.dataset.homeworkBanner = '';
    homeworkBanner.setAttribute('aria-label', 'Homework'); loading?.before(homeworkBanner);
    document.querySelectorAll('[data-restart-latest]').forEach(node => { node.hidden = true; });
  }
  let variantSources = new Map();
  if (temporary) {
    document.body.dataset.temporaryQuiz = '';
    document.querySelectorAll('[data-restart-latest], [data-notebook-backup-open], [data-summary-open]').forEach(node => { node.hidden = true; });
  }

  if (!shell || !app || !loading || !printSource) return;

  const state = {
    contentId: "",
    questions: [],
    currentIndex: 0,
    answers: {},
    giveUps: {},
    hintLevels: {},
    masteredIds: [],
    skippedIds: [],
    attempt: 1,
    view: "exam",
    startedAt: Date.now(),
    elapsedBeforeMs: 0,
    latestScore: null,
    savedAt: 0,
    storageStatus: "local",
    identityKey: "guest",
    evidenceSnapshot: null,
  };

  let contentRoot = null;
  const practiceMode = !homeworkMode && !temporary;
  let practice = practiceTools.emptyPractice();
  let bilingual = false;
  const languageMode = () => bilingual ? "both" : language();
  let tickQuestion = null;
  let navigatorOpen;
  const studyDialog = document.querySelector('[data-practice-study]');
  let timerHandle = null;
  let localSaveHandle = null;
  let cloudSaveHandle = null;
  let evidenceManager = null;
  let workingPane = null;
  let submissionBusy = false;
  let contentReady = false;
  let latestHubContext = null;
  let identityEpoch = 0;
  let changeRevision = 0;
  let cloudReady = false;
  let cloudLoadPending = false;
  let writeSequence = 0;
  let localSaveFailed = false;
  let syncBase = null;
  let unsyncedChanges = false;
  let pendingRemote = null;
  let navigationRevision = 0;
  let closing = false;
  let dragAnswerUi = null;
  let pendingNavigation = null;
  let actionsExpanded = true;
  let reviewSplitRequest = null, reviewSplitSerial = 0;
  let bankSelection = null, bankReplacementBase;
  let bankContextWaiter = null, contentLoadVersion = 0, bankReloadBusy = false;
  try { bankSelection = temporary ? null : readBankSelection(location.search); }
  catch (error) { loading.hidden = true; errorBox.hidden = false; errorBox.textContent = error.message; return; }

  const topicReviewBrowser = topicReviewDialog && createTopicReviewBrowser({
    root: topicReviewDialog.querySelector('[data-topic-review-browser]'),
    content: topicReviewDialog.querySelector('[data-topic-review-content]'),
    printButton: topicReviewDialog.querySelector('[data-topic-review-print]'),
    language,
    onExamQuestion({ subjectId, bankKey, questionNumber }) {
      if (!topicReviewDialog.open || subjectId !== bankSelection?.subjectId || bankKey !== bankSelection?.bankKey || navigationBusy()) return;
      topicReviewDialog.close();
      returnToQuestion(questionNumber - 1);
    },
  });

  const notebookBackupUi = createNotebookBackupUi({
    getManager: () => evidenceManager,
    language,
    getTitle: () => contentRoot?.querySelector("[data-activity-title]")?.dataset[language()] || state.contentId,
    canOpen: () => contentReady && !submissionBusy && !closing,
    onClose: () => { if (contentReady && !closing) render(); },
  });

  function language() {
    return document.documentElement.lang === "en" ? "en" : "th";
  }

  function label(thai, english, separator = " / ") {
    if (bilingual && thai && english && thai !== english) return thai + separator + english;
    return language() === "en" ? english : thai;
  }

  // The six navigation buttons have limited space on split and mobile screens.
  const actionLabel = (th, en) => label(th, en, "\n");

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function resolveContentSource() {
    const params = new URLSearchParams(location.search);
    return params.get("content") || shell.dataset.contentSrc;
  }

  function currentQuestion() {
    return state.questions[state.currentIndex] || null;
  }

  function elapsedMs() {
    return state.elapsedBeforeMs + Math.max(0, Date.now() - state.startedAt);
  }

  function formatDuration(milliseconds) {
    const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return hours > 0
      ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
      : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  const isPlacement = question => question?.type === "drag-drop" || question?.type === "grid";

  function questionStatus(question) {
    if (state.masteredIds.includes(question.id)) return "mastered";
    if (state.giveUps[question.id]) return "giveup";
    if (practice.confirmed.includes(question.id)) return "confirmed";
    if (state.skippedIds.includes(question.id)) return "skipped";
    if (isPlacement(question) && hasAnswer(state.answers[question.id]) && !dragAnswerSummary(question, state.answers[question.id]).complete) return "partial";
    if (hasAnswer(state.answers[question.id])) return "answered";
    return "empty";
  }

  function validateContent(root) {
    return readQuizContent(root);
  }

  function preparePrintSource(root) {
    root.classList.add("activity-content", "quiz-print-content");
    root.querySelector("[data-activity-intro]")?.classList.add("activity-intro");
    root.querySelector("[data-activity-summary]")?.classList.add("activity-summary");
    root.querySelector("[data-activity-questions]")?.classList.add("activity-questions");
    root.querySelectorAll("[data-question]").forEach((question, index) => {
      question.classList.add("activity-question");
      question.dataset.printIndex = String(index + 1);
      question.querySelector("[data-question-solution]")?.classList.add("activity-question-solution");
    });
  }

  function storageKey() {
    return homeworkMode && homework ? homeworkStorageKey(state.identityKey, homework) : `learning-hub-quiz:v1:${state.identityKey}:${state.contentId}`;
  }

  function snapshot({ includeLocalEvidence = false } = {}) {
    return {
      version: 2,
      identityKey: state.identityKey,
      contentId: state.contentId,
      ...(homeworkMode ? { homeworkBaseSubmissionId, ...(homeworkAssistEpoch ? {homeworkAssistEpoch} : {}) } : {}),
      ...(state.bankRevision ? { bankRevision: state.bankRevision } : {}),
      answers: { ...state.answers },
      giveUps: { ...state.giveUps },
      hintLevels: { ...state.hintLevels },
      masteredIds: [...state.masteredIds],
      skippedIds: [...state.skippedIds],
      currentIndex: state.currentIndex,
      currentQuestionId: currentQuestion()?.id || null,
      attempt: state.attempt,
      view: state.view,
      elapsedMs: elapsedMs(),
      savedAt: state.savedAt,
      latestScore: state.latestScore ? { ...state.latestScore } : null,
      evidence: evidenceManager
        ? includeLocalEvidence
          ? evidenceManager.serializeLocal()
          : evidenceManager.serializeCloud()
        : state.evidenceSnapshot,
      ...(includeLocalEvidence && practiceMode ? { practice } : {}),
      ...(includeLocalEvidence ? { localSync: { base: syncBase, dirty: unsyncedChanges,
        ...(bankReplacementBase !== undefined ? { bankReplacementBase } : {}) } } : {}),
    };
  }

  function validSnapshot(saved) {
    if (!saved || ![1, 2].includes(saved.version)) return false;
    // Reject malformed records before touching the current attempt. Old v1/v2
    // records without these optional identity fields remain readable.
    if (saved.identityKey && saved.identityKey !== state.identityKey) return false;
    if (saved.contentId && saved.contentId !== state.contentId) return false;
    if (state.bankRevision && saved.bankRevision !== state.bankRevision) return false;
    const isMap = (value) => value == null || (typeof value === "object" && !Array.isArray(value));
    if (![saved.answers, saved.giveUps, saved.hintLevels].every(isMap)) return false;
    if (saved.masteredIds != null && !Array.isArray(saved.masteredIds)) return false;
    if (saved.skippedIds != null && (!Array.isArray(saved.skippedIds) || saved.skippedIds.some(id => typeof id !== "string"))) return false;
    if (saved.evidence != null && (!isMap(saved.evidence) || !isMap(saved.evidence.entries))) return false;
    if (saved.latestScore != null && (
      !isMap(saved.latestScore) ||
      !Number.isFinite(saved.latestScore.score) ||
      !Number.isFinite(saved.latestScore.maxScore) ||
      saved.latestScore.score < 0 || saved.latestScore.maxScore < saved.latestScore.score
    )) return false;
    for (const field of ["currentIndex", "attempt", "elapsedMs", "savedAt"]) {
      if (saved[field] != null && (!Number.isFinite(Number(saved[field])) || Number(saved[field]) < 0)) return false;
    }
    for (const field of ["currentIndex", "attempt"]) {
      if (saved[field] != null && !Number.isInteger(Number(saved[field]))) return false;
    }
    const questionsById = new Map(state.questions.map((question) => [question.id, question]));
    if (Object.entries(saved.answers || {}).some(([id, answer]) => {
      const question = questionsById.get(id);
      return question && !isStoredAnswer(question, answer);
    })) return false;
    if (Object.values(saved.giveUps || {}).some((value) => typeof value !== "boolean")) return false;
    if (Object.values(saved.hintLevels || {}).some((value) => !Number.isInteger(value) || value < 0)) return false;
    return true;
  }

  function applySnapshot(saved, { localEvidence = false } = {}) {
    if (!validSnapshot(saved)) return false;
    closeNavigationDialog();
    if (homeworkMode) { homeworkBaseSubmissionId = saved.homeworkBaseSubmissionId || ''; homeworkAssistEpoch=saved.homeworkAssistEpoch || ''; }
    const sameAnswers = !localEvidence && progressSignature(saved) === progressSignature(state);
    const validIds = new Set(state.questions.map((question) => question.id));
    // Unmount before replacing evidence, so the old canvas cannot flush into
    // the freshly restored metadata when render() mounts the next question.
    evidenceManager?.unmount();
    state.answers = Object.fromEntries(
      Object.entries(saved.answers || {}).filter(([id]) => validIds.has(id)),
    );
    state.giveUps = Object.fromEntries(
      Object.entries(saved.giveUps || {}).filter(([id]) => validIds.has(id)),
    );
    state.hintLevels = Object.fromEntries(
      Object.entries(saved.hintLevels || {}).filter(([id]) => validIds.has(id)),
    );
    state.masteredIds = [...new Set(saved.masteredIds || [])].filter((id) => validIds.has(id));
    state.skippedIds = [...new Set(saved.skippedIds || [])].filter(id => validIds.has(id) && !state.masteredIds.includes(id) && !state.giveUps[id]);
    const savedQuestionIndex = state.questions.findIndex((question) => question.id === saved.currentQuestionId);
    state.currentIndex = Math.min(
      Math.max(0, savedQuestionIndex >= 0 ? savedQuestionIndex : Math.floor(Number(saved.currentIndex) || 0)),
      Math.max(0, state.questions.length - 1),
    );
    state.attempt = Math.max(1, Math.floor(Number(saved.attempt) || 1));
    state.view = saved.view === "results" ? "results" : "exam";
    state.elapsedBeforeMs = Math.max(0, Number(saved.elapsedMs) || 0);
    state.startedAt = Date.now();
    state.latestScore = saved.latestScore || null;
    state.savedAt = Math.max(0, Number(saved.savedAt) || 0);
    state.evidenceSnapshot = saved.evidence || null;
    if (practiceMode && !sameAnswers) {
      practice = practiceTools.restorePractice(localEvidence ? saved.practice : null, state);
    }
    if (localEvidence) {
      syncBase = typeof saved.localSync?.base === "string" ? saved.localSync.base : null;
      unsyncedChanges = saved.localSync?.dirty === true;
    }
    if (evidenceManager) {
      evidenceManager.restore(saved.evidence, { merge: !localEvidence });
    }
    return true;
  }

  // Navigation and elapsed time are not answers. Merely opening another
  // question must never make an empty draft overwrite a completed cloud quiz.
  function progressSignature(value) {
    const ordered = (map) => Object.entries(map || {}).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => [key, value && typeof value === "object" && !Array.isArray(value) ? ordered(value) : value]);
    return JSON.stringify({
      ...(value.bankRevision ? { bankRevision: value.bankRevision } : {}),
      answers: ordered(value.answers), giveUps: ordered(value.giveUps),
      hintLevels: ordered(value.hintLevels), masteredIds: [...(value.masteredIds || [])].sort(),
      // Preserve pre-skip baseline signatures when reading an older dirty draft.
      ...((value.skippedIds || []).length ? { skippedIds: [...value.skippedIds].sort() } : {}),
      attempt: value.attempt || 1, latestScore: value.latestScore ? ordered(value.latestScore) : null,
    });
  }

  function loadLocal() {
    if (temporary) return false;
    try {
      return applySnapshot(JSON.parse(localStorage.getItem(storageKey()) || "null"), {
        localEvidence: true,
      });
    } catch {
      return false;
    }
  }

  function saveLocalNow() {
    if (temporary) return true;
    if (!contentReady) return false;
    try {
      localStorage.setItem(
        storageKey(),
        JSON.stringify(snapshot({ includeLocalEvidence: true })),
      );
      localSaveFailed = false;
      return true;
    } catch {
      localSaveFailed = true;
      state.storageStatus = "memory";
      renderStorageStatus();
      return false;
    }
  }

  function requestCloud(type, value) {
    if (homeworkMode && type === "learning-hub-quiz-load" && homeworkInitialLoad) { const initial = homeworkInitialLoad; homeworkInitialLoad = null; return Promise.resolve(initial); }
    if (temporary) return null;
    if (parent === window || state.identityKey === "guest") return Promise.resolve(null);
    const requestId = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    const targetOrigin = location.origin === "null" ? "*" : location.origin;
    const uid = state.identityKey;
    const contentId = state.contentId;
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        pendingStorageRequests.delete(requestId);
        resolve({ ok: false, code: "quiz-progress/timeout" });
      }, 8000);
      pendingStorageRequests.set(requestId, {
        uid, contentId,
        resolve(result) {
          clearTimeout(timeout);
          resolve(result);
        },
      });
      parent.postMessage({ type: homeworkMode ? ({ 'learning-hub-quiz-load': 'learning-hub-homework-load', 'learning-hub-quiz-save': 'learning-hub-homework-save' })[type] || type : type, requestId, uid, contentId, value,
        ...(homeworkMode ? { assistEpoch:homeworkAssistEpoch, storageRevision: homeworkStorageRevision, submissionId: homeworkSubmissionId, previousSubmissionId: homeworkBaseSubmissionId } : {}),
        ...(bankSelection && type === 'learning-hub-quiz-save' ? { bankExpectedRevision: bankReplacementBase ?? state.bankRevision } : {}) }, targetOrigin);
    });
  }

  async function loadCloud() {
    if (temporary) return undefined;
    if (!contentReady || state.identityKey === "guest" || parent === window || cloudLoadPending) return;
    const epoch = identityEpoch;
    const navigationAtStart = navigationRevision;
    cloudReady = false;
    cloudLoadPending = true;
    state.storageStatus = "syncing";
    renderStorageStatus();
    const result = await requestCloud("learning-hub-quiz-load");
    if (epoch !== identityEpoch) return;
    cloudLoadPending = false;
    if (!result?.ok) {
      state.storageStatus = localSaveFailed ? "memory" : "cloud-error";
      renderStorageStatus();
      return;
    }
    if(homeworkMode && (result.assistEpoch || '')!==homeworkAssistEpoch) {
      if(result.value && !applySnapshot(result.value,{localEvidence:false})) { state.storageStatus='cloud-error';renderStorageStatus();return; }
      homeworkAssistEpoch=result.assistEpoch || '';pendingRemote=null;cloudReady=true;unsyncedChanges=false;
      if(!result.value && homeworkResult)applyHomeworkResult();
      syncBase=result.value?progressSignature(result.value):null;saveLocalNow();state.storageStatus='cloud';updateHomeworkLock();render();return;
    }
    updateHomeworkLock();
    if (homeworkMode && homeworkResult && (homeworkClosed || (!result.value && !(homeworkBaseSubmissionId === homeworkResult.submissionId && unsyncedChanges)))) {
      pendingRemote = null; cloudReady = true; unsyncedChanges = false;
      state.storageStatus = 'cloud'; applyHomeworkResult(); render(); return;
    }
    const remote = result.value;
    if (homeworkMode && homeworkResult && homeworkBaseSubmissionId !== homeworkResult.submissionId && remote) {
      if (!applySnapshot(remote, { localEvidence: false })) { state.storageStatus = 'cloud-error'; renderStorageStatus(); return; }
      pendingRemote = null; cloudReady = true; unsyncedChanges = false; syncBase = progressSignature(remote);
      saveLocalNow(); state.storageStatus = localSaveFailed ? 'memory' : 'cloud'; render(); return;
    }
    if (bankSelection && bankReplacementBase !== undefined) {
      if ((remote?.bankRevision || '') !== bankReplacementBase) {
        state.storageStatus = 'cloud-error'; renderStorageStatus(); return;
      }
      cloudReady = true; markEdited(); await saveCloudNow(); render(); return;
    }
    if (remote && !validSnapshot(remote)) {
      state.storageStatus = "cloud-error";
      renderStorageStatus();
      return;
    }
    const remoteSignature = remote ? progressSignature(remote) : null;
    const localSignature = progressSignature(snapshot());
    const localChanged = unsyncedChanges || (syncBase === null && state.savedAt > Number(remote?.savedAt || 0));
    // If both copies changed independently, keep both intact until the student
    // explicitly chooses. Timestamps alone are not proof of ownership/newness.
    if (remote && localChanged && remoteSignature !== localSignature && remoteSignature !== syncBase) {
      pendingRemote = remote;
      state.storageStatus = "conflict";
      renderStorageStatus();
      return;
    }
    pendingRemote = null;
    cloudReady = true;
    if (localChanged && remoteSignature !== localSignature) {
      syncBase = remoteSignature;
      await saveCloudNow();
      if (epoch !== identityEpoch) return;
    } else {
      if (remote) {
        const navigation = { currentIndex: state.currentIndex, view: state.view };
        applySnapshot(remote, { localEvidence: false });
        if (navigationRevision !== navigationAtStart) Object.assign(state, navigation);
      }
      syncBase = remoteSignature;
      unsyncedChanges = false;
      saveLocalNow();
      state.storageStatus = localSaveFailed ? "memory" : "cloud";
    }
    render();
  }

  async function resolveCloudConflict(choice) {
    if (!pendingRemote || closing) return;
    const epoch = identityEpoch;
    const remote = pendingRemote;
    if (choice === "cloud") {
      // Keep the local reasoning/ink. Only the attempt/score is selected here.
      if (!applySnapshot(remote, { localEvidence: false })) return;
      unsyncedChanges = false;
      syncBase = progressSignature(remote);
      cloudReady = true;
      pendingRemote = null;
      saveLocalNow();
      state.storageStatus = localSaveFailed ? "memory" : "cloud";
    } else if (choice === "local") {
      syncBase = progressSignature(remote);
      cloudReady = true;
      pendingRemote = null;
      markEdited();
      saveLocalNow();
      await saveCloudNow();
    }
    if (epoch === identityEpoch) render();
  }

  async function saveCloudNow() {
    if (homeworkMode && (homeworkClosed || homeworkLocked)) return null;
    if (temporary) return undefined;
    if (!contentReady || !cloudReady || cloudLoadPending || state.identityKey === "guest") return null;
    const epoch = identityEpoch;
    const revision = changeRevision;
    const sequence = ++writeSequence;
    const value = snapshot();
    const homeworkBaseAtStart = homeworkBaseSubmissionId;
    state.storageStatus = "syncing";
    renderStorageStatus();
    pendingCloudWrite=requestCloud("learning-hub-quiz-save", value);
    const result = await pendingCloudWrite;
    if (epoch !== identityEpoch || sequence !== writeSequence) return result;
    if (homeworkMode && homeworkBaseAtStart !== homeworkBaseSubmissionId) return result;
    if (result?.ok) {
      bankReplacementBase = undefined;
      syncBase = progressSignature(value);
      unsyncedChanges = revision !== changeRevision;
      saveLocalNow();
    }
    state.storageStatus = localSaveFailed ? "memory" : result?.ok
      ? (revision === changeRevision ? "cloud" : "syncing") : "cloud-error";
    renderStorageStatus();
    renderHomeworkBanner();
    return result;
  }

  function markEdited() {
    if (homeworkMode && !homeworkSending) homeworkSubmissionId = '';
    changeRevision += 1;
    unsyncedChanges = true;
    state.savedAt = Math.max(Date.now(), state.savedAt + 1);
  }

  function persist() {
    if (homeworkMode && (homeworkClosed || homeworkLocked)) return undefined;
    if (temporary) return undefined;
    markEdited();
    clearTimeout(localSaveHandle);
    clearTimeout(cloudSaveHandle);
    localSaveHandle = setTimeout(saveLocalNow, 120);
    if (state.identityKey !== "guest") {
      state.storageStatus = localSaveFailed ? "memory" : pendingRemote ? "conflict"
        : cloudReady || cloudLoadPending ? "syncing" : "cloud-error";
      renderStorageStatus();
      if (cloudReady) cloudSaveHandle = setTimeout(saveCloudNow, 650);
    }
  }

  function persistLocalOnly() {
    if (temporary) return undefined;
    clearTimeout(localSaveHandle);
    localSaveHandle = setTimeout(saveLocalNow, 120);
  }

  function persistNavigation() {
    if (temporary) return undefined;
    navigationRevision += 1;
    persistLocalOnly();
    // Once the answer snapshot is known, navigation can accompany it safely.
    if (cloudReady) {
      clearTimeout(cloudSaveHandle);
      cloudSaveHandle = setTimeout(saveCloudNow, 650);
    }
  }

  function retrySync() {
    clearTimeout(cloudSaveHandle);
    flushLocal();
    return loadCloud();
  }

  function renderStorageStatus() {
    const status = document.querySelector("[data-quiz-storage-status]");
    if (!status) return;
    if (temporary) {
      status.dataset.tone = 'temporary';
      status.textContent = label('ข้อฝึกชั่วคราว · ปิดแล้วหาย', 'Temporary practice · discarded on close');
      return;
    }
    const effectiveStatus = localSaveFailed ? "memory" : evidenceManager?.storageFailed ? "notebook-error" : state.storageStatus;
    const copy = {
      cloud: ["บันทึกบน Cloud แล้ว", "Saved to cloud"],
      syncing: ["กำลังบันทึก…", "Saving…"],
      local: ["บันทึกในเครื่องนี้", "Saved on this device"],
      "cloud-error": ["ยังซิงก์ Cloud ไม่สำเร็จ · เก็บในเครื่องนี้ก่อน", "Cloud sync failed · kept on this device"],
      memory: ["บันทึกในเครื่องไม่ได้ · อย่าเพิ่งปิดหน้านี้", "Device save failed · keep this page open"],
      conflict: ["งานในเครื่องกับ Cloud ต่างกัน · เลือกฉบับที่จะใช้ (แทนคำตอบและคะแนนอีกฉบับ)", "Device and cloud work differ · choose which answers and score to keep"],
      "notebook-error": ["บันทึกหรือโหลดสมุดไม่สำเร็จ · อย่าเพิ่งปิด", "Notebook save/load failed · keep this page open"],
    }[effectiveStatus];
    status.dataset.tone = effectiveStatus;
    status.textContent = label(copy[0], copy[1]);
    const action = (thai, english, handler) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-sync-action";
      button.textContent = label(thai, english);
      button.addEventListener("click", handler);
      status.append(button);
    };
    if (effectiveStatus === "notebook-error") {
      action("ลองเก็บลายมืออีกครั้ง", "Retry writing save", async () => {
        await evidenceManager.flushAll();
        renderStorageStatus();
      });
    } else if (effectiveStatus === "conflict") {
      action("ใช้ฉบับในเครื่อง", "Use device copy", () => void resolveCloudConflict("local"));
      action("ใช้ฉบับ Cloud", "Use cloud copy", () => void resolveCloudConflict("cloud"));
    } else if (effectiveStatus === "cloud-error") {
      action("ลองเชื่อมต่ออีกครั้ง", "Retry cloud sync", () => void retrySync());
    } else if (effectiveStatus === "memory") {
      action("ลองบันทึกในเครื่องอีกครั้ง", "Retry device save", () => {
        if (flushLocal()) {
          state.storageStatus = state.identityKey === "guest" ? "local" : "cloud-error";
          renderStorageStatus();
        }
      });
    }
  }

  function activeLanguageNode(source) {
    if (!source) return null;
    return (
      source.querySelector(`[data-quiz-language="${language()}"]`) ||
      source.querySelector("[data-quiz-language]") ||
      source
    );
  }

  function cloneInto(target, source, useLanguage = false) {
    target.replaceChildren();
    const selected = useLanguage && !bilingual ? activeLanguageNode(source) : source;
    if (selected) {
      const copy = selected.cloneNode(true);
      // Reveal the unlocked presentation clone, keeping the source and any
      // deliberately hidden descendants unchanged.
      copy.removeAttribute("hidden");
      if (bilingual) practiceTools.pairTranslations(copy);
      else if (useLanguage && !copy.children.length && selected.dataset?.[language()]) copy.textContent = selected.dataset[language()];
      target.append(copy);
    }
  }

  function typeset(target = app) {
    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetClear?.([target]);
      window.MathJax.typesetPromise([target]).catch(() => {});
    }
  }

  function lockHomeworkControls() {
    workingPane?.setLocked(submissionBusy || (homeworkMode && (homeworkClosed || homeworkLocked)));
    if (!homeworkMode || !(homeworkClosed || homeworkLocked)) return;
    app.querySelectorAll('input,textarea,.quiz-option,[data-submit-all],[data-edit-results],[data-retry],[data-restart],[data-giveup-button],[data-hint-button],[data-try-again],[data-generate-variant],[data-retry-giveup],[data-skip-button]').forEach(node => { node.disabled = true; });
  }
  function applyHomeworkResult() {
    if (!homeworkResult || homeworkGrade?.error) return;
    closeNavigationDialog();
    homeworkBaseSubmissionId = homeworkResult.submissionId; homeworkSubmissionId = '';
    state.answers = JSON.parse(homeworkResult.answersJson); state.giveUps = JSON.parse(homeworkResult.giveUpsJson);
    state.masteredIds = homeworkGrade.rows.filter(row => row.correct).map(row => row.id);
    state.skippedIds = state.skippedIds.filter(id => !state.masteredIds.includes(id) && !state.giveUps[id]);
    state.view = 'results'; state.latestScore = { score: homeworkGrade.score, maxScore: homeworkGrade.maxScore, submittedAt: homeworkResult.submittedAt, status: 'homework-submitted' };
    state.elapsedBeforeMs = homeworkResult.elapsedMs || 0; state.startedAt = Date.now();
    unsyncedChanges = false; syncBase = progressSignature(snapshot());
    saveLocalNow();
  }
  function updateHomeworkLock(context=latestHubContext) {
    if(!homeworkMode || !homework)return;
    const status=context?.homeworkStatus;
    homeworkLocked=homework.assistId ? status?.active===false : assistLive(status?.lease) || Boolean(status?.lease?.id && status.lease.id!==homeworkAssistEpoch);
  }
  async function finishAssistance() {
    if(!homework?.assistId || homeworkSending || submissionBusy)return;
    if(evidenceManager?.needsExport() && !window.confirm(label('ลายมืออยู่บนเครื่องนี้ ต้องการจบก่อนและกลับมาส่งออก PDF ภายหลังหรือไม่?','Notes remain on this device. Finish now and export PDF later?')))return;
    homeworkSending=true;clearTimeout(cloudSaveHandle);renderHomeworkBanner();
    try {
      if(!flushLocal() || (evidenceManager && !await evidenceManager.flushAll()))throw Error('homework/local-save-failed');
      if(pendingCloudWrite)await pendingCloudWrite;
      if(!homeworkLocked && !homeworkClosed) {const saved=await saveCloudNow();if(!saved?.ok)throw Error(saved?.code || 'homework/unconfirmed');}
      const done=await requestCloud('learning-hub-homework-finish');if(!done?.ok)throw Error(done?.code || 'homework/unconfirmed');
    }catch(failure){homeworkFeedback=failure.message;}
    finally{homeworkSending=false;renderHomeworkBanner();}
  }
  function renderHomeworkBanner() {
    if (!homeworkBanner) return;
    const make = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };
    homeworkBanner.replaceChildren(make('strong', homework?.title || label('การบ้าน', 'Homework')));
    if(homework?.assistId) {
      const who=make('p',label(`กำลังทำงานของ: ${homework.studentName} · ใช้เครื่องครู: ${homework.actorName}`, `Student: ${homework.studentName} · Teacher device: ${homework.actorName}`));who.dataset.assistedStudent='';homeworkBanner.append(who);
      homeworkBanner.append(make('small',homeworkLastSavedAt ? label('โหลดจากเซฟล่าสุด: ','Latest saved work: ')+new Date(homeworkLastSavedAt).toLocaleString(language()==='en'?'en-GB':'th-TH',{timeZone:'Asia/Bangkok'}) : label('ยังไม่มีเซฟเดิม เริ่มงานใหม่ในชื่อเด็กคนนี้','No earlier save. Starting work for this student.')));
      const finish=make('button',label('บันทึกและคืนการทำงานให้นักเรียน','Save and return to student'));finish.type='button';finish.className='quiz-quiet-button';finish.dataset.homeworkFinish='';finish.disabled=homeworkSending || submissionBusy;finish.onclick=()=>void finishAssistance();homeworkBanner.append(finish);
    }
    if(homeworkLocked) {
      homeworkBanner.append(make('p',homework?.assistId ? label('สิทธิ์ช่วยสิ้นสุดแล้ว คำตอบหยุดบันทึก ส่งออก PDF ที่จดบนเครื่องนี้ได้','Assistance ended. Answer saving is stopped. You can export this device’s notes as PDF.') : label('งานกำลังใช้เครื่องครู หรือมีเซฟใหม่ กรุณารับกลับและโหลดฉบับล่าสุดก่อนทำต่อ','A teacher is helping or a newer save is available. Reclaim and load the latest work to continue.')));
      if(!homework?.assistId) {const reclaim=make('button',label('กลับมาทำต่อบนเครื่องนี้','Continue on this device'));reclaim.type='button';reclaim.className='quiz-quiet-button';reclaim.dataset.homeworkReclaim='';reclaim.onclick=async()=>{reclaim.disabled=true;const r=await requestCloud('learning-hub-homework-reclaim');if(r?.ok)location.reload();else{homeworkFeedback=r?.code || 'homework/unconfirmed';renderHomeworkBanner();}};homeworkBanner.append(reclaim);}
    }

    const status = homeworkSending ? label('กำลังรอระบบยืนยันการส่งงาน…', 'Waiting for submission confirmation…')
      : homeworkResult ? homeworkGrade?.error ? label('ได้รับงานแล้ว แต่ยังตรวจคะแนนไม่ได้ ให้ติดต่อครู', 'Submission received. Ask your teacher to check the result.')
      : label(`ส่งงานสำเร็จ · คะแนนที่ส่งล่าสุด ${homeworkGrade.score}/${homeworkGrade.maxScore} · ครั้งที่ ${homeworkGrade.submissionRevision || 1}`, `Submitted · Latest submitted score ${homeworkGrade.score}/${homeworkGrade.maxScore} · Submission ${homeworkGrade.submissionRevision || 1}`)
      : homework?.preview ? label('ตัวอย่างชุดคำถามสำหรับครู · ไม่บันทึกคำตอบหรือส่งงาน', 'Teacher preview · Answers and submissions are not saved')
      : homeworkClosed ? label('ครูปิดงานแล้ว ยังไม่ได้ส่งงาน', 'Assignment closed. No submission received.')
      : label('ตรวจคำตอบและดูคะแนนก่อน แล้วกดส่งงานให้ครู แก้คำตอบและส่งซ้ำได้จนกว่าครูปิดงาน', 'Check your answers and review the score, then submit to your teacher. Edit and resubmit until your teacher closes the assignment.');
    const message = make('p', status); message.dataset.homeworkStatus = ''; message.setAttribute('role','status'); homeworkBanner.append(message);
    if (homeworkResult) homeworkBanner.append(make('small', new Date(homeworkResult.submittedAt).toLocaleString(language() === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok' }) + label(' น. (เวลาไทย)', ' (Thailand time)')));
    if (homeworkResult) homeworkBanner.append(make('p', homeworkClosed
      ? label('ครูปิดงานแล้ว · ดูผลที่ส่งล่าสุดได้', 'Assignment closed · You can view your latest submission')
      : label('กลับไปแก้คำตอบหรือทำข้อที่ยังไม่ผ่าน แล้วส่งใหม่ได้ คะแนนที่ส่งไว้จะเปลี่ยนเมื่อส่งรอบใหม่สำเร็จ', 'Edit answers or retry unmastered questions, then resubmit. Your submitted score changes only after the next submission succeeds.')));
    if (homeworkFeedback) {
      const feedback = make('p', homeworkFeedback === 'homework/conflict'
        ? label('มีการแก้หรือส่งงานจากอีกหน้าต่าง เปิดงานใหม่เพื่อตรวจผลล่าสุดก่อนส่งอีกครั้ง', 'Work changed in another window. Reopen the assignment to check the latest result before resubmitting.')
        : label('ยังไม่ยืนยันการส่งงาน ตรวจการเชื่อมต่อและลองอีกครั้ง คะแนนที่ส่งครั้งก่อนยังอยู่ หากงานปิดแล้วให้ติดต่อครู', 'Submission is not confirmed. Check your connection and retry. Your previous submitted score is retained. Contact your teacher if the assignment is closed.'));
      feedback.setAttribute('role','alert'); homeworkBanner.append(feedback);
    }
    if (contentReady && !homeworkClosed && !homeworkLocked && state.view === 'results' && state.latestScore && state.latestScore.status !== 'homework-submitted') {
      const send = make('button', homeworkResult ? label('ส่งงานอีกครั้ง', 'Resubmit to teacher') : label('ส่งงานให้ครู', 'Submit to teacher')); send.type = 'button'; send.className = 'quiz-submit-button'; send.dataset.homeworkSubmit = '';
      send.disabled = homeworkSending || submissionBusy || cloudLoadPending || Boolean(pendingRemote) || !cloudReady;
      send.addEventListener('click', () => void submitHomework()); homeworkBanner.append(send);
    }
    const back = make('button', label('กลับไปดูการบ้าน', 'Back to assignment')); back.type = 'button'; back.className = 'quiz-quiet-button'; back.dataset.homeworkBack = '';
    back.addEventListener('click', () => { if(homework?.assistId)void finishAssistance();else parent.postMessage({ type: 'learning-hub-homework-back', uid: state.identityKey }, location.origin); }); homeworkBanner.append(back);
  }
  async function submitHomework() {
    if (!homeworkMode || homeworkClosed || homeworkLocked || homeworkSending || submissionBusy || !cloudReady || pendingRemote || state.view !== 'results' || !state.latestScore || state.latestScore.status === 'homework-submitted') return;
    const epoch = identityEpoch;
    let grade;
    try { grade = gradeHomework(state.questions, state.answers, state.giveUps); }
    catch { homeworkFeedback = 'homework/invalid-answers'; renderHomeworkBanner(); return; }
    if(homework?.assistId && !window.confirm(label(`ส่งงานในชื่อ ${homework.studentName} ด้วยคะแนน ${grade.score}/${grade.maxScore} หรือไม่?`, `Submit for ${homework.studentName} with ${grade.score}/${grade.maxScore}?`))) return;
    if (!window.confirm(label(`ส่งงาน “${homework.title}” ให้ครูด้วยคะแนนรวม ${grade.score}/${grade.maxScore} หรือไม่? แก้คำตอบและส่งใหม่ได้จนกว่าครูปิดงาน`, `Submit “${homework.title}” with a total answer score of ${grade.score}/${grade.maxScore}? You can edit and resubmit until your teacher closes the assignment.`))) return;
    if (!homeworkSubmissionId) homeworkSubmissionId = crypto.randomUUID().replaceAll('-', '');
    homeworkSending = true; clearTimeout(cloudSaveHandle); homeworkFeedback = ''; app.inert = true; renderHomeworkBanner();
    try {
      flushLocal();
      if (evidenceManager && !await evidenceManager.flushAll()) throw Error('homework/local-save-failed');
      if (epoch !== identityEpoch) return;
      const result = await requestCloud('learning-hub-homework-submit', snapshot());
      if (epoch !== identityEpoch) return;
      if (!result?.ok || !result.result) throw Error(result?.code || 'homework/unconfirmed');
      applyHomeworkResult(); render();
    } catch (failure) { if (epoch === identityEpoch) homeworkFeedback = failure.message; }
    finally { if (epoch === identityEpoch) { homeworkSending = false; app.inert = false; renderHomeworkBanner(); lockHomeworkControls(); } }
  }

  function renderNavigation() {
    const navigation = document.querySelector("[data-question-navigation]");
    if (!navigation) return;
    navigation.replaceChildren();
    state.questions.forEach((question, index) => {
      const button = document.createElement("button");
      button.type = "button";
      const status = questionStatus(question);
      button.textContent = `${index + 1}${status === "skipped" ? " ↷" : status === "confirmed" ? " ✓" : ""}`;
      button.dataset.questionJump = String(index);
      button.dataset.status = questionStatus(question);
      if (index === state.currentIndex) button.dataset.current = "true";
      button.setAttribute("aria-label", label(`ไปข้อ ${index + 1}`, `Go to question ${index + 1}`));
      if (questionStatus(question) === "skipped") button.setAttribute("aria-description", label("ข้ามไว้ก่อน", "Skipped for now"));
      // A numbered jump browses the quiz without checking or marking the current answer.
      button.addEventListener("click", () => {
        if (!navigationBusy() && !pendingNavigation) goTo(index);
      });
      navigation.append(button);
    });
  }

  function renderQuestion() {
    hideMathKeyboard();
    dragAnswerUi?.destroy(); dragAnswerUi = null;
    const question = currentQuestion();
    if (!question) return;
    const promptTarget = document.querySelector("[data-current-prompt]");
    const contextTarget = document.querySelector("[data-current-context]");
    const optionTarget = document.querySelector("[data-current-options]");
    const hintTarget = document.querySelector("[data-current-hints]");
    const solutionTarget = document.querySelector("[data-current-solution]");
    const isMastered = state.masteredIds.includes(question.id);
    const isGivenUp = Boolean(state.giveUps[question.id]);

    const confirmed = practice.confirmed.includes(question.id);
    const variant = app.querySelector("[data-generate-variant]");
    if (variant) variant.hidden = Boolean(question.grid);
    const readOnly = isMastered || isGivenUp || confirmed;
    cloneInto(promptTarget, question.prompt, true);
    cloneInto(contextTarget, question.context);
    contextTarget.hidden = !contextTarget.childElementCount;
    optionTarget.replaceChildren();

    question.options.forEach((option, index) => {
      const optionId = option.dataset.choiceId;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-option";
      button.dataset.selected = String(state.answers[question.id] === optionId);
      button.disabled = readOnly;
      button.setAttribute("aria-pressed", String(state.answers[question.id] === optionId));
      button.innerHTML = `<span class="quiz-option-letter">${question.element.hasAttribute("data-numbered-choices") ? index + 1 : String.fromCharCode(65 + index)}</span><span class="quiz-option-copy"></span>`;
      const optionCopy = button.querySelector(".quiz-option-copy");
      if (bilingual) {
        const copy = option.cloneNode(true);
        practiceTools.pairTranslations(copy);
        optionCopy.append(...copy.childNodes);
      } else if (!option.children.length && option.dataset[language()]) optionCopy.textContent = option.dataset[language()];
      else [...option.childNodes].forEach((node) => optionCopy.append(node.cloneNode(true)));
      button.addEventListener("click", () => selectAnswer(question.id, optionId));
      optionTarget.append(button);
    });

    if (question.type === "number") {
      mountNumericAnswer(optionTarget, {
        value: state.answers[question.id] ?? "", disabled: readOnly,
        unit: question.unit[language()], language: language(),
        onInput(value) {
          if (!canAnswerQuestion(question.id)) return;
          if (state.answers[question.id] !== value) evidenceManager?.markContextChanged(question.id);
          state.answers[question.id] = value;
          persist();
          renderNavigation();
          renderStats();
        },
      });
    }

    if (isPlacement(question)) {
      dragAnswerUi = mountDragAnswer(optionTarget, {
        question, value: state.answers[question.id], disabled: readOnly,
        language: language(), bilingual, typeset, canEdit: () => canAnswerQuestion(question.id),
        onChange(value) {
          if (!canAnswerQuestion(question.id)) return;
          evidenceManager?.markContextChanged(question.id);
          state.answers[question.id] = value;
          persist(); renderNavigation(); renderStats();
        },
      });
    }

    hintTarget.replaceChildren();
    const visibleHintCount = Math.min(Number(state.hintLevels[question.id]) || 0, question.hints.length);
    question.hints.slice(0, visibleHintCount).forEach((hint, index) => {
      const item = document.createElement("article");
      item.className = "quiz-hint";
      item.innerHTML = `<strong>${label(`คำใบ้ ${index + 1}`, `Hint ${index + 1}`)}</strong>`;
      const copy = document.createElement("div");
      cloneInto(copy, hint, true);
      item.append(copy);
      hintTarget.append(item);
    });

    solutionTarget.replaceChildren();
    if (isGivenUp || isMastered || state.view === "results") {
      solutionTarget.hidden = false;
      const heading = document.createElement("strong");
      heading.textContent = label("เฉลยและวิธีคิด", "Solution and reasoning");
      const copy = document.createElement("div");
      cloneInto(copy, question.solution, true);
      solutionTarget.append(heading);
      if (isPlacement(question)) {
        // Show every correct placement as a readable passage. Do not write this
        // answer key into the student's answers, evidence or score.
        const correct = Object.fromEntries(question.slots.map(slot => [slot.id, slot.answer]));
        const completed = createDragEvidenceBody(question, correct, language(), { labels: false });
        completed.dataset.completedSolution = "";
        solutionTarget.append(completed);
      }
      solutionTarget.append(copy);
      if (isGivenUp) {
        const retryNote = document.createElement("p");
        retryNote.textContent = label(
          "ข้อนี้ยอมแพ้แล้ว จึงไม่ได้คะแนนในรอบนี้ จะตอบได้อีกครั้งเมื่อกด “เริ่มรอบถัดไป” จากหน้าผลคะแนน",
          "You gave up this question, so it earns no point this attempt. Choose “Start next attempt” on the results screen to answer it again.",
        );
        solutionTarget.append(retryNote);
      }
    } else {
      solutionTarget.hidden = true;
    }

    document.querySelector("[data-question-position]").textContent = `Q${state.currentIndex + 1}/${state.questions.length}`;
    document.querySelector(".quiz-question-number").textContent = String(state.currentIndex + 1);
    document.querySelector("[data-hint-button]").disabled =
      isMastered || isGivenUp || visibleHintCount >= question.hints.length;
    document.querySelector("[data-hint-count]").textContent = String(visibleHintCount + 1);
    const giveUpButton = document.querySelector("[data-giveup-button]");
    giveUpButton.disabled = readOnly;
    giveUpButton.textContent = isGivenUp
      ? "⚑ " + actionLabel("ยอมแพ้แล้ว", "Gave up")
      : "⚑ " + actionLabel("ยอมแพ้", "Give up");
    document.querySelector("[data-previous-button]").disabled = state.currentIndex === 0;
    const lastQuestion = state.currentIndex === state.questions.length - 1;
    const reviewable = needsDragReview(question);
    document.querySelector("[data-next-button]").disabled = lastQuestion && !reviewable;
    document.querySelector("[data-next-button]").textContent = lastQuestion && reviewable
      ? actionLabel("ตรวจและอ่านทวน", "Check and reread") : `${actionLabel("ถัดไป", "Next")} ›`;
    document.querySelector("[data-question-lock]").hidden = !isMastered;
    mountPractice(question, readOnly, confirmed);
    typeset(document.querySelector("[data-question-card]"));
    if (evidenceManager) {
      workingPane ??= createWorkingPane(app, evidenceManager, label, hideMathKeyboard);
      workingPane.mount(question, requiresReasoning(question));
    }
    lockHomeworkControls();
  }

  function mountPractice(question, readOnly, confirmed) {
    tickQuestion = null;
    const id = question.id;
    const clock = app.querySelector('[data-quiz-clock]');
    const controls = app.querySelector('[data-practice-actions]');
    const toggle = app.querySelector('[data-confirm-answer]');
    const reset = app.querySelector('[data-clear-answer]');
    const editable = () => !navigationBusy() && currentQuestion() === question && canAnswerQuestion(id);
    const repaint = () => { renderNavigation(); renderQuestion(); renderStats(); };
    controls.hidden = !practiceMode || (readOnly && !confirmed);
    app.querySelector(".quiz-sim-launch")?.remove();
    const { simId, simPreset } = question.element?.dataset || {};
    if (simId && parent !== window) {
      // Only the active card gets a launch button. The print source stays clean.
      const launch = document.createElement("button");
      launch.type = "button";
      launch.className = "quiz-secondary-button quiz-sim-launch";
      launch.dataset.hubSimulation = "";
      launch.dataset.simId = simId;
      if (simPreset) launch.dataset.simPreset = simPreset;
      launch.innerHTML = `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M2 6q5-4 10 0t10 0M2 12q5-4 10 0t10 0M2 18q5-4 10 0t10 0"/>
      </svg><span></span>`;
      launch.lastElementChild.textContent = label("เปิด Simulation", "Open simulation");
      // Homework and completed questions can hide the whole confirmation row.
      (controls.hidden ? controls : toggle).before(launch);
    }
    clock.hidden = !practiceMode || readOnly;
    if (!clock.hidden) tickQuestion = practiceTools.mountClock(clock, question, practice, label, persistLocalOnly, editable);
    if (practiceMode) app.querySelector('[data-skip-button]').disabled = readOnly;
    if (!controls.hidden) {
      // Only separately scored slots defer feedback until submission.
      toggle.hidden = isPlacement(question) && !practiceTools.markPerSlot(question);
      toggle.textContent = confirmed ? label('แก้คำตอบ', 'Edit answer') : label('ยืนยันคำตอบข้อนี้', 'Confirm answer');
      const note = controls.querySelector('[role=status]');
      note.textContent = confirmed ? label('ยืนยันแล้ว · รอตรวจเมื่อส่งทั้งชุด', 'Confirmed · graded on submission') : '';
      toggle.onclick = () => {
        if (navigationBusy() || currentQuestion() !== question) return;
        const timer = practice.clocks[id];
        if (confirmed) {
          practice.confirmed = practice.confirmed.filter(key => key !== id);
          if (timer) { timer.end = Date.now() + (timer.left ?? practiceTools.secondsLeft(timer)) * 1000; delete timer.left; }
        } else {
          if (!editable()) return;
          if (!hasAnswer(state.answers[id]) || (question.type === 'number' && parseNumericAnswer(state.answers[id]) === null) ||
              (practiceTools.markPerSlot(question) && !dragAnswerSummary(question, state.answers[id]).complete)) {
            note.textContent = label('กรุณาตอบให้ครบก่อนยืนยัน', 'Enter a valid answer before confirming.');
            return;
          }
          clearSkipped(question);
          practice.confirmed.push(id);
          if (timer) timer.left = practiceTools.secondsLeft(timer);
        }
        persistLocalOnly();
        repaint();
      };
      reset.hidden = confirmed;
      reset.onclick = () => {
        if (!editable()) return;
        if (hasAnswer(state.answers[id]) && !window.confirm(label('ล้างคำตอบข้อนี้หรือไม่? วิธีทำและคำใบ้ยังอยู่', 'Clear this answer? Working and hints are kept.'))) return;
        if (Object.hasOwn(state.answers, id)) evidenceManager?.markContextChanged(id);
        delete state.answers[id];
        delete practice.clocks[id];
        state.skippedIds = state.skippedIds.filter(key => key !== id);
        persist();
        repaint();
      };
    }
    const tally = app.querySelector('[data-round-progress]');
    if (practiceMode) tally.textContent = label(
      `รอบ ${state.attempt} · ยืนยันแล้ว ${practice.confirmed.length} ข้อ`,
      `Round ${state.attempt} · ${practice.confirmed.length} confirmed`);
    mountStudyButtons(question);
  }

  function mountStudyButtons(question) {
    const bar = app.querySelector('[data-study-buttons]');
    if (!bar || !practiceMode) return;
    const kinds = new Set(practiceTools.studyItems(contentRoot).map(item => item.kind));
    const fallback = !kinds.has('cards') && contentRoot.dataset.autoCards !== 'off' &&
      (state.masteredIds.length || Object.values(state.giveUps).some(Boolean));
    if (fallback) kinds.add('cards');
    bar.replaceChildren();
    for (const [kind, names] of Object.entries(practiceTools.resources)) {
      if (!kinds.has(kind)) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-quiet-button';
      button.dataset.studyKind = kind;
      if (kind === 'cards') button.dataset.quizStudy = '';
      button.textContent = fallback && kind === 'cards' ? label('ทวนข้อที่เปิดเฉลยแล้ว', 'Review unlocked questions') : label(...names);
      button.onclick = () => {
        if (navigationBusy()) return;
        hideMathKeyboard();
        practiceTools.openStudy(studyDialog, contentRoot, state, question, label, typeset, cloneInto, kind);
      };
      bar.append(button);
    }
  }

  function renderStats() {
    const answered = state.questions.filter(
      (question) => state.masteredIds.includes(question.id) || (isPlacement(question)
        ? dragAnswerSummary(question, state.answers[question.id]).complete : hasAnswer(state.answers[question.id])),
    ).length;
    const hints = Object.values(state.hintLevels).reduce((sum, count) => sum + Number(count || 0), 0);
    const giveUps = Object.values(state.giveUps).filter(Boolean).length;
    document.querySelector("[data-answered-count]").textContent = String(answered);
    document.querySelector("[data-hints-count]").textContent = String(hints);
    document.querySelector("[data-giveups-count]").textContent = String(giveUps);
    const skipped = document.querySelector("[data-skipped-count]");
    if (skipped) skipped.textContent = String(state.skippedIds.length);
    const progress = document.querySelector("[data-progress-fill]");
    if (progress) progress.style.width = `${(answered / state.questions.length) * 100}%`;
  }

  function resultFor(question) {
    const answer = state.answers[question.id] ?? "";
    const mastered = state.masteredIds.includes(question.id);
    const correct = mastered || (!state.giveUps[question.id] && isCorrectAnswer(question, answer));
    const status = correct
      ? "correct"
      : state.giveUps[question.id]
        ? "giveup"
        : hasAnswer(answer)
          ? "incorrect"
          : "unanswered";
    return { question, answer, correct, status };
  }

  // Optional exam marks are shown alongside mastery. Persisted progress remains per question.
  function paperScore(results) {
    if (!practiceMode || !contentRoot?.hasAttribute('data-paper-score')) return '';
    let earned = 0, total = 0;
    for (const { question, correct, status, answer } of results) {
      const marks = Number(question.element.dataset.parallelMarks);
      if (!Number.isSafeInteger(marks) || marks < 1) return '';
      total += marks;
      if (correct) earned += marks;
      else if (status === 'incorrect' && practiceTools.markPerSlot(question) && marks === question.slots.length) {
        earned += dragAnswerSummary(question, answer).correct;
      }
    }
    return '<p data-paper-result>' + label('คะแนนสอบ', 'Paper score') + ' ' + earned + '/' + total + '</p>';
  }

  function renderResults() {
    workingPane?.close();
    hideMathKeyboard();
    dragAnswerUi?.destroy(); dragAnswerUi = null;
    evidenceManager?.unmount();
    const results = state.questions.map(resultFor);
    const score = results.filter((result) => result.correct).length;
    const percent = Math.round((score / results.length) * 100);
    const perfect = score === results.length;
    app.innerHTML = `
      <section class="quiz-results">
        <header class="quiz-results-hero ${perfect ? "is-perfect" : ""}">
          <small>${perfect ? "MASTERY COMPLETE" : "MASTERY CHECK"}</small>
          <h1>${perfect ? label("ทำครบทุกข้อแล้ว!", "All questions mastered!") : label(`ผลการทำรอบที่ ${state.attempt}`, `Attempt ${state.attempt} results`)}</h1>
          <p>${label(`ได้ ${score} จาก ${results.length} ข้อ (${percent}%)`, `${score} of ${results.length} correct (${percent}%)`)}</p>
          ${paperScore(results)}
        </header>
        <div class="quiz-result-stats">
          <article><strong>${score}/${results.length}</strong><span>${label("คะแนนล่าสุด", "Latest score")}</span></article>
          <article><strong>${formatDuration(elapsedMs())}</strong><span>${label("เวลารวม", "Total time")}</span></article>
          <article><strong>${Object.values(state.hintLevels).reduce((sum, value) => sum + Number(value || 0), 0)}</strong><span>${label("คำใบ้", "Hints")}</span></article>
          <article><strong>${results.filter((result) => !result.correct).length}</strong><span>${label("ต้องทบทวน", "To review")}</span></article>
        </div>
        ${practiceMode ? `<section class="quiz-round-history"><div data-round-history></div>
          <div data-study-buttons></div>
          <button type="button" class="quiz-quiet-button" data-open-print>${label("ส่งออก PDF", "Export PDF")}</button></section>` : ''}
        <section class="quiz-result-list">
          <header>
            <div><small>${label("ตรวจรายข้อ", "Question review")}</small><h2>${label("ย้อนดูและแก้เฉพาะจุด", "Review and fix specific questions")}</h2></div>
            <span data-quiz-storage-status></span>
          </header>
          <div data-result-items></div>
        </section>
        <section class="quiz-evidence-gate" data-evidence-gate data-complete="${String(!evidenceManager?.needsExport())}">
          <div>
            <h2>${evidenceManager?.needsExport() ? label("ส่งออกหลักฐานเพื่อจบรอบ", "Export evidence to finish this attempt") : label("ส่งออกหลักฐานแล้ว", "Evidence export completed")}</h2>
            <p>${evidenceManager?.needsExport() ? label("PDF รวมโจทย์ คำตอบ เหตุผล สมุดทด และผลตรวจ AI ของข้อกา/ตัวเลข ส่วนลากวางและตารางแสดงผลตรวจคำตอบตามปกติ", "The PDF includes questions, answers, working and AI review stamps for choice/numeric questions. Drag-fill and grid questions show automatic answer results.") : label("หากกลับไปแก้คำตอบ เหตุผล หรือลายมือ ระบบจะขอให้ตรวจและส่งออกใหม่", "Editing an answer, reasoning, or notebook page will require a new check and export.")}</p>
          </div>
          <button type="button" class="quiz-export-evidence-button" data-export-evidence>${evidenceManager?.needsExport() ? label("ดาวน์โหลดหลักฐาน PDF", "Download evidence PDF") : label("ดาวน์โหลด PDF อีกครั้ง", "Download PDF again")}</button>
        </section>
        <footer class="quiz-results-actions">
          <button type="button" class="quiz-secondary-button" data-edit-results>${label("กลับไปแก้คำตอบ", "Edit answers")}</button>
          ${perfect ? `<button type="button" class="quiz-primary-button" data-restart>${label("เริ่มทำใหม่", "Start over")}</button>` : `<button type="button" class="quiz-primary-button" data-retry>${label("เริ่มรอบถัดไป · ทำข้อที่ยังไม่ผ่าน", "Start next attempt · retry unmastered questions")}</button>`}
        </footer>
      </section>`;

    if (temporary) document.querySelector("[data-evidence-gate]")?.remove();
    if (practiceMode) {
      const history = app.querySelector('[data-round-history]');
      const title = contentRoot.querySelector('[data-activity-title]')?.dataset[language()] || state.contentId;
      const rows = practice.history.length ? practice.history : [{ attempt: state.attempt, score, total: results.length }];
      practiceTools.mountHistory(history, rows, title, label);
      mountStudyButtons(null);
      app.querySelector('[data-open-print]').onclick = () => printToggle?.click();
    }
    const list = document.querySelector("[data-result-items]");
    results.forEach((result, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "quiz-result-item";
      item.dataset.status = result.status;
      const statusCopy = {
        correct: label("ถูก", "Correct"),
        incorrect: label("ผิด", "Incorrect"),
        giveup: label("ยอมแพ้", "Gave up"),
        unanswered: label("ยังไม่ตอบ", "Unanswered"),
      }[result.status];
      const aiStamp = evidenceManager?.statusFor(result.question.id, result.status);
      item.innerHTML = `<span class="quiz-result-number">${index + 1}</span><span class="quiz-result-copy"><span data-result-prompt></span><small class="quiz-result-ai-stamp"></small></span><strong>${statusCopy}</strong>`;
      const sourcePrompt = result.question.prompt;
      const prompt = (sourcePrompt?.dataset?.[language()] || activeLanguageNode(sourcePrompt)?.textContent)?.replace(/\s+/g, " ").trim();
      item.querySelector("[data-result-prompt]").textContent = prompt || `Q${index + 1}`;
      if (isPlacement(result.question)) {
        const detail = dragAnswerSummary(result.question, result.answer);
        if (!result.question.grid) item.querySelector("[data-result-prompt]").textContent += label(` · ถูก ${detail.correct}/${detail.total} ช่อง`, ` · ${detail.correct}/${detail.total} slots correct`);
      }
      item.querySelector(".quiz-result-ai-stamp").textContent = aiStamp
        ? language() === "en"
          ? aiStamp.en
          : aiStamp.th
        : "";
      item.addEventListener("click", () => {
        state.currentIndex = index;
        state.view = "exam";
        persistNavigation();
        render();
      });
      list.append(item);
    });

    document.querySelector("[data-edit-results]")?.addEventListener("click", editAnswers);
    document.querySelector("[data-retry]")?.addEventListener("click", startRetry);
    document.querySelector("[data-restart]")?.addEventListener("click", restart);
    document.querySelector("[data-export-evidence]")?.addEventListener("click", () => {
      void exportEvidence(results);
    });
    renderStorageStatus();
    typeset(app);
    lockHomeworkControls();
  }

  function renderExam() {
    const previousNav = app.querySelector('.quiz-navigator');
    if (previousNav) navigatorOpen = previousNav.open;
    const previousActions = app.querySelector('[data-action-dock-panel]');
    if (previousActions) actionsExpanded = previousActions.open;
    dragAnswerUi?.destroy(); dragAnswerUi = null;
    evidenceManager?.unmount();
    const title = contentRoot.querySelector("[data-quiz-title]");
    const titleCopy = title?.dataset[language()] || title?.textContent?.trim() || "Quiz";
    app.innerHTML = `
      <section class="quiz-stage">
        <header class="quiz-identity-card">
          <div class="quiz-title-row">
            <div><small>${label("แบบฝึก Mastery", "Mastery practice")}</small><h1>${escapeHtml(titleCopy)}</h1></div>
            <span class="quiz-question-badge" data-question-position></span>
          </div>
          <div class="quiz-meta-row">
            <span data-round-progress>${state.questions.length} ${label("ข้อ", "questions")}</span>
            <span>${label("ทำทีละข้อ · ตรวจคะแนนรวมเมื่อส่ง", "One at a time · Final score on submission")}</span>
            <span class="quiz-save-status" data-quiz-storage-status></span>
            <button type="button" class="quiz-print-menu-button" data-open-print>${label("ส่งออก PDF", "Export PDF")}</button>
          </div>
          <div class="quiz-progress-track"><span data-progress-fill></span></div>
        </header>

        <details class="quiz-navigator" ${(navigatorOpen ?? state.questions.length <= 12) ? 'open' : ''}>
          <summary><span>${label("เลือกหรือย้อนกลับไปยังข้อ", "Jump to any question")}</span><small>${label("✓ ยืนยัน · ↷ ข้าม", "✓ Confirmed · ↷ Skipped")}</small></summary>
          <nav data-question-navigation aria-label="Questions"></nav>
        </details>

        <article class="quiz-question-card" data-question-card>
          <div class="quiz-practice-bar">
            <div data-quiz-clock hidden>
              <span data-countdown role="timer"></span>
              <select aria-label="${label('เวลาฝึกข้อนี้', 'Time for this question')}"></select>
              <button type="button" class="quiz-quiet-button"></button><span role="status"></span>
            </div>
          <div data-study-buttons></div>
          ${!temporary ? `<button type="button" class="quiz-quiet-button quiz-variant-button" data-generate-variant>✨ ${label('สร้างแนวข้อสอบจากข้อนี้', 'Create practice from this question')}</button><p role="status" data-variant-status hidden></p>` : ''}
          </div>
          <div class="quiz-question-heading">
            <span class="quiz-question-number">${state.currentIndex + 1}</span>
            <div data-current-prompt></div>
          </div>
          <div class="quiz-mastered-note" data-question-lock hidden>✓ ${label("ข้อนี้ผ่านแล้ว คำตอบถูกล็อกไว้", "This question is mastered and locked")}</div>
          <div class="quiz-question-context" data-current-context hidden></div>
          <div class="quiz-options" data-current-options></div>

          <button type="button" class="quiz-working-toggle" data-working-toggle aria-expanded="false" hidden>
            <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16M5 9h4m-4 4h4"/>
            </svg>
            <span data-working-label></span><small data-working-status></small>
          </button>
          <div data-practice-actions hidden>
            <span role="status"></span>
            <button type="button" class="quiz-quiet-button" data-clear-answer>${label('ล้างคำตอบข้อนี้', 'Clear this answer')}</button>
            <button type="button" class="quiz-primary-button" data-confirm-answer></button>
          </div>
          <div class="quiz-hints" data-current-hints></div>
          <section class="quiz-solution" data-current-solution hidden></section>
        </article>

        <footer class="quiz-action-dock">
          <div class="quiz-action-grid quiz-main-controls">
            <button type="button" class="quiz-secondary-button" data-previous-button>‹ ${actionLabel("ก่อนหน้า", "Previous")}</button>
            <button type="button" class="quiz-skip-button" data-skip-button>↷ ${actionLabel("ข้ามไว้ก่อน", "Skip for now")}</button>
            <button type="button" class="quiz-next-button" data-next-button>${actionLabel("ถัดไป", "Next")} ›</button>
          </div>
          <button type="button" class="quiz-submit-button" data-submit-all>${label("ตรวจคำตอบทั้งหมด", "Submit all answers")}</button>
          <div class="quiz-ai-batch-status" data-ai-batch-status hidden></div>
        </footer>
        <details class="quiz-action-panel" data-action-dock-panel ${actionsExpanded ? 'open' : ''}>
          <summary class="quiz-action-toggle" aria-controls="quiz-action-dock-body">
            <span class="quiz-action-show">${label('เครื่องมือและสถิติ', 'Tools and stats')}</span>
            <span class="quiz-action-hide">${label('ซ่อนเครื่องมือและสถิติ', 'Hide tools and stats')}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
          </summary>
          <div id="quiz-action-dock-body">
          <div class="quiz-live-stats">
            <span>${label("ตอบแล้ว", "Answered")} <strong data-answered-count>0</strong>/${state.questions.length}</span>
            <span>${label("ยอมแพ้", "Give up")} <strong data-giveups-count>0</strong></span>
            <button type="button" class="quiz-skipped-summary" data-skipped-open>${label("ข้ามไว้ก่อน", "Skipped")} <strong data-skipped-count>0</strong> ↷</button>
            <span>${label("คำใบ้", "Hints")} <strong data-hints-count>0</strong></span>
            <span class="quiz-stopwatch">● <strong data-elapsed-time>${formatDuration(elapsedMs())}</strong></span>
          </div>
          <div class="quiz-action-grid">
            <button type="button" class="quiz-review-button" data-topic-review-open aria-haspopup="dialog" aria-controls="quiz-topic-review">📖 ${actionLabel("ทวนเนื้อหา", "Review topic")}</button>
            <button type="button" class="quiz-hint-button" data-hint-button>💡 ${actionLabel("คำใบ้", "Hint")} #<span data-hint-count>1</span></button>
            <button type="button" class="quiz-giveup-button" data-giveup-button>⚑ ${actionLabel("ยอมแพ้", "Give up")}</button>
          </div>
          </div>
        </details>
      </section>`;

    const intro = contentRoot.querySelector('[data-activity-description]');
    if (practiceMode && practiceTools.hasContent(intro)) {
      const details = document.createElement('details');
      details.className = 'quiz-paper-intro';
      const summary = document.createElement('summary');
      summary.textContent = label('คำชี้แจง', 'Instructions');
      const body = document.createElement('div');
      cloneInto(body, intro);
      details.append(summary, body);
      app.querySelector('.quiz-identity-card').append(details);
      details.ontoggle = () => { if (details.open) typeset(body); };
    }
    renderNavigation();
    renderQuestion();
    renderStats();
    renderStorageStatus();
    bindExamActions();
  }

  function render() {
    if (!contentRoot) return;
    closeNavigationDialog();
    tickQuestion = null;
    if (studyDialog?.open) studyDialog.close();
    const summaryButton = document.querySelector('[data-summary-open]');
    if (summaryButton && practiceMode) summaryButton.hidden = Boolean(bankSelection) ||
      !practiceTools.hasContent(contentRoot.querySelector('[data-quiz-summary-content]'));
    if (state.view === "results") renderResults();
    else renderExam();
    renderHomeworkBanner();
    lockHomeworkControls();
  }

  function canAnswerQuestion(questionId) {
    return !submissionBusy && !closing && !(homeworkMode && (homeworkClosed || homeworkLocked)) &&
      !practice.confirmed.includes(questionId) && !state.masteredIds.includes(questionId) && !state.giveUps[questionId];
  }

  function selectAnswer(questionId, optionId) {
    if (!canAnswerQuestion(questionId)) return;
    if (state.answers[questionId] !== optionId) {
      evidenceManager?.markContextChanged(questionId);
    }
    state.answers[questionId] = optionId;
    persist();
    renderNavigation();
    renderQuestion();
    renderStats();
  }

  function goTo(index) {
    closeNavigationDialog();
    state.currentIndex = Math.min(Math.max(0, index), state.questions.length - 1);
    persistNavigation();
    renderNavigation();
    renderQuestion();
    renderStats();
    const target = app.querySelector('[data-working-toggle][aria-expanded="true"]')
      ? ".quiz-question-heading" : "[data-question-card]";
    app.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function needsDragReview(question = currentQuestion()) {
    return isPlacement(question) && !practiceTools.markPerSlot(question) && !state.giveUps[question.id] &&
      !state.masteredIds.includes(question.id) && !(homeworkMode && (homeworkClosed || homeworkLocked));
  }

  function navigationBusy() {
    return !contentReady || submissionBusy || closing || homeworkSending || bankReloadBusy;
  }

  function closeNavigationDialog(accepted = false) {
    const previous = pendingNavigation;
    pendingNavigation = null;
    if (navigationDialog?.open) navigationDialog.close();
    previous?.resolve?.(accepted);
  }

  function clearSkipped(question) {
    if (!question || !state.skippedIds.includes(question.id)) return false;
    state.skippedIds = state.skippedIds.filter(id => id !== question.id);
    persist();
    return true;
  }

  function requestNavigation(index) {
    if (navigationBusy() || pendingNavigation || !Number.isInteger(index)) return;
    const question = currentQuestion();
    if (index > state.currentIndex && needsDragReview(question)) {
      openDragReview(index);
      return;
    }
    if (index > state.currentIndex && hasAnswer(state.answers[question?.id]) &&
        (question.type !== "number" || parseNumericAnswer(state.answers[question.id]) !== null)) clearSkipped(question);
    goTo(index);
  }

  function returnToQuestion(index) {
    if (navigationBusy() || pendingNavigation || !Number.isInteger(index) || index < 0 || index >= state.questions.length) return false;
    if (state.view !== 'exam') { state.view = 'exam'; persistNavigation(); render(); }
    requestNavigation(index);
    return true;
  }

  function openDragReview(index) {
    const question = currentQuestion();
    if (!question || !navigationDialog?.showModal) return;
    const answer = state.answers[question.id];
    const complete = dragAnswerSummary(question, answer).complete;
    const correct = complete && isCorrectAnswer(question, answer);
    pendingNavigation = { kind: "review", index, questionId: question.id, epoch: identityEpoch,
      contentId: state.contentId, attempt: state.attempt, signature: JSON.stringify(answer || {}), correct };
    navigationDialog.dataset.state = correct ? "correct" : "retry";
    navigationDialog.querySelector("[data-navigation-kicker]").textContent = label(`ข้อ ${state.currentIndex + 1} · อ่านทวนก่อนเดินต่อ`, `Question ${state.currentIndex + 1} · Reread before continuing`);
    navigationDialog.querySelector("[data-navigation-title]").textContent = correct
      ? label("ถูกต้องทั้งหมด", "All correct") : complete
        ? label("ยังไม่ถูกทั้งหมด", "Not all correct yet") : label("ยังวางคำตอบไม่ครบ", "Some answer slots are still empty");
    navigationDialog.querySelector("[data-navigation-copy]").textContent = correct
      ? label("อ่านบทความที่คุณเติมไว้อีกครั้ง แล้วกดยืนยันเพื่อไปต่อ", "Reread the passage you completed, then confirm to continue.")
      : label("อ่านบทความตามที่คุณเติมไว้ แล้วกลับไปทบทวนและแก้ไข ระบบยังไม่เปิดเฉลยหรือระบุช่องที่ผิด", "Reread your own completed passage, then return to review and edit. No answer key or incorrect slots are shown.");
    if (question.grid) {
      navigationDialog.querySelector("[data-navigation-kicker]").textContent = label("ตรวจภาพบนตาราง", "Review your drawing");
      navigationDialog.querySelector("[data-navigation-copy]").textContent = correct
        ? label("ตรวจภาพที่วาดแล้วกดยืนยันเพื่อไปต่อ", "Review your drawing and confirm to continue.")
        : label("ทบทวนตำแหน่งและทิศทางของทุกชิ้น", "Check the position and direction of every object.");
    }
    const body = navigationDialog.querySelector("[data-navigation-body]");
    body.replaceChildren();
    const prompt = document.createElement("div"); prompt.className = "quiz-navigation-prompt";
    cloneInto(prompt, question.prompt, true); body.append(prompt);
    if (question.context) {
      const context = document.createElement("div"); context.className = "quiz-question-context";
      cloneInto(context, question.context); body.append(context);
    }
    // Render only the student's selections. Never supply the correct-key map.
    body.append(createDragEvidenceBody(question, answer, language(), { labels: false }));
    const confirm = navigationDialog.querySelector("[data-navigation-confirm]");
    confirm.hidden = !correct;
    confirm.textContent = label("ยืนยันอ่านทวน · ไปต่อ", "Reviewed · Continue");
    navigationDialog.querySelector("[data-navigation-back]").textContent = label("กลับไปทบทวน / แก้ไข", "Return to review / edit");
    const skip = navigationDialog.querySelector("[data-navigation-skip]"); skip.hidden = false;
    skip.textContent = label("ข้ามไว้ก่อน", "Skip for now");
    hideMathKeyboard();
    if (!navigationDialog.open) navigationDialog.showModal();
    navigationDialog.querySelector("[data-navigation-content]").scrollTop = 0;
    typeset(navigationDialog);
  }

  function confirmNavigationReview() {
    const review = pendingNavigation, question = currentQuestion();
    if (review?.kind === "submit") {
      closeNavigationDialog(review.epoch === identityEpoch && review.contentId === state.contentId);
      return;
    }
    if (navigationBusy() || review?.kind !== "review" || !review.correct || !question ||
        review.epoch !== identityEpoch || review.contentId !== state.contentId || review.attempt !== state.attempt || review.questionId !== question.id) return;
    if (review.signature !== JSON.stringify(state.answers[question.id] || {}) || !isCorrectAnswer(question, state.answers[question.id])) {
      closeNavigationDialog(); openDragReview(review.index); return;
    }
    closeNavigationDialog(); clearSkipped(question);
    if (review.index >= state.questions.length) { renderNavigation(); renderStats(); openSkippedOverview(); }
    else goTo(review.index);
  }

  function skipCurrentQuestion() {
    if (navigationBusy() || (homeworkMode && (homeworkClosed || homeworkLocked))) return;
    const question = currentQuestion();
    if (!question) return;
    closeNavigationDialog();
    if (!state.masteredIds.includes(question.id) && !state.giveUps[question.id] && !state.skippedIds.includes(question.id)) {
      state.skippedIds.push(question.id); persist();
    }
    if (state.currentIndex < state.questions.length - 1) goTo(state.currentIndex + 1);
    else { renderNavigation(); renderStats(); openSkippedOverview(); }
  }

  function openSkippedOverview() {
    if (navigationBusy() || !navigationDialog?.showModal) return;
    closeNavigationDialog(); pendingNavigation = { kind: "overview" };
    navigationDialog.dataset.state = "overview";
    navigationDialog.querySelector("[data-navigation-kicker]").textContent = label("ภาพรวมก่อนส่งตรวจ", "Review before submitting");
    navigationDialog.querySelector("[data-navigation-title]").textContent = label("ข้อที่ข้ามไว้ก่อน", "Questions skipped for now");
    navigationDialog.querySelector("[data-navigation-copy]").textContent = state.skippedIds.length
      ? label("เลือกข้อเพื่อกลับไปทำต่อ คำตอบและวิธีทำที่มีอยู่ยังคงเดิม ยังไม่มีการส่งตรวจอัตโนมัติ", "Choose a question to resume. Existing answers and working are retained. Nothing has been submitted automatically.")
      : label("ไม่มีข้อที่ข้ามไว้ คุณยังย้อนดูคำตอบหรือกดตรวจคำตอบทั้งหมดได้ตามปกติ", "No questions are marked as skipped. You can review your answers or submit all answers as usual.");
    const body = navigationDialog.querySelector("[data-navigation-body]"); body.replaceChildren();
    state.questions.forEach((question, index) => {
      if (!state.skippedIds.includes(question.id)) return;
      const button = document.createElement("button"); button.type = "button"; button.className = "quiz-skipped-question";
      button.textContent = label(`↷ กลับไปข้อ ${index + 1}`, `↷ Return to question ${index + 1}`);
      button.addEventListener("click", () => {
        if (pendingNavigation?.kind === "submit") { closeNavigationDialog(); goTo(index); }
        else if (!navigationBusy()) goTo(index);
      }); body.append(button);
    });
    navigationDialog.querySelector("[data-navigation-confirm]").hidden = true;
    navigationDialog.querySelector("[data-navigation-skip]").hidden = true;
    navigationDialog.querySelector("[data-navigation-back]").textContent = label("กลับไปทำ Quiz", "Back to quiz");
    hideMathKeyboard(); navigationDialog.showModal();
    navigationDialog.querySelector("[data-navigation-content]").scrollTop = 0;
  }

  function confirmSkippedBeforeSubmit() {
    if (!state.skippedIds.length) return Promise.resolve(true);
    if (!navigationDialog?.showModal) return Promise.resolve(window.confirm(label(
      `ยังมีข้อที่ข้ามไว้ ${state.skippedIds.length} ข้อ ต้องการตรวจคำตอบที่มีอยู่หรือไม่?`,
      `${state.skippedIds.length} questions are marked as skipped. Grade the existing answers?`,
    )));
    openSkippedOverview();
    const confirm = navigationDialog.querySelector("[data-navigation-confirm]");
    confirm.hidden = false;
    confirm.textContent = label("ตรวจคำตอบที่มีอยู่", "Grade existing answers");
    return new Promise(resolve => {
      pendingNavigation = { kind: "submit", epoch: identityEpoch, contentId: state.contentId, resolve };
    });
  }

  function revealHint() {
    const question = currentQuestion();
    if (!question || state.giveUps[question.id]) return;
    const current = Number(state.hintLevels[question.id]) || 0;
    state.hintLevels[question.id] = Math.min(current + 1, question.hints.length);
    persist();
    renderQuestion();
    renderStats();
  }

  function giveUp() {
    const question = currentQuestion();
    if (!question || !canAnswerQuestion(question.id)) return;
    evidenceManager?.markContextChanged(question.id);
    delete practice.clocks[question.id];
    state.giveUps[question.id] = true;
    delete state.answers[question.id];
    state.skippedIds = state.skippedIds.filter(id => id !== question.id);
    persist();
    renderNavigation();
    renderQuestion();
    renderStats();
    document.querySelector("[data-current-solution]")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function editAnswers() {
    if (submissionBusy || closing || (homeworkMode && (homeworkClosed || homeworkLocked))) return;
    state.view = "exam";
    const firstEditable = state.questions.findIndex(question => canAnswerQuestion(question.id));
    const firstUnmastered = state.questions.findIndex(question => !state.masteredIds.includes(question.id));
    state.currentIndex = firstEditable < 0 ? Math.max(0, firstUnmastered) : firstEditable;
    persistNavigation();
    render();
  }

  function confirmMissingEvidence(questions) {
    if (!questions.length) return Promise.resolve(true);
    const dialog = document.querySelector("[data-evidence-warning-dialog]");
    if (!dialog?.showModal) {
      return Promise.resolve(
        window.confirm(
          label(
            `ข้อ ${questions.map((question) => question.index + 1).join(", ")} ยังไม่มีเหตุผลหรือกระดาษทด ต้องการตรวจต่อหรือไม่`,
            `Questions ${questions.map((question) => question.index + 1).join(", ")} have no reasoning or notebook work. Continue anyway?`,
          ),
        ),
      );
    }

    const title = dialog.querySelector("[data-evidence-warning-title]");
    const copy = dialog.querySelector("[data-evidence-warning-copy]");
    const list = dialog.querySelector("[data-evidence-warning-list]");
    const back = dialog.querySelector("[data-evidence-warning-back]");
    const proceed = dialog.querySelector("[data-evidence-warning-continue]");
    title.textContent = label(
      "บางข้อยังไม่มีเหตุผลหรือกระดาษทด",
      "Some questions have no reasoning evidence",
    );
    copy.textContent = label(
      "คะแนนยังตรวจจากคำตอบตามปกติได้ แต่ AI ยังไม่มีวิธีทำให้ตรวจ และ PDF จะระบุว่าไม่มีหลักฐานในข้อเหล่านี้ คุณกลับไปเพิ่มวิธีทำหรือดำเนินการตรวจคำตอบต่อได้",
      "Answer scoring is unchanged. AI has no working to review, and the PDF will mark these questions as having no evidence. Add working or continue grading the final answers.",
    );
    list.textContent = questions.map((question) => `Q${question.index + 1}`).join(" · ");
    back.textContent = label("กลับไปเพิ่มวิธีทำ", "Go back and add reasoning");
    proceed.textContent = label(
      "ตรวจต่อโดยไม่มีวิธีทำ",
      "Continue without reasoning",
    );

    return new Promise((resolve) => {
      const finish = (accepted) => {
        dialog.close();
        back.removeEventListener("click", onBack);
        proceed.removeEventListener("click", onProceed);
        dialog.removeEventListener("cancel", onCancel);
        resolve(accepted);
      };
      const onBack = () => finish(false);
      const onProceed = () => finish(true);
      const onCancel = (event) => {
        event.preventDefault();
        finish(false);
      };
      back.addEventListener("click", onBack);
      proceed.addEventListener("click", onProceed);
      dialog.addEventListener("cancel", onCancel);
      dialog.showModal();
    });
  }

  async function submitAll() {
    if (submissionBusy) return;
    const invalidIndex = state.questions.findIndex(question => question.type === "number" &&
      !state.giveUps[question.id] && !state.masteredIds.includes(question.id) &&
      hasAnswer(state.answers[question.id]) && parseNumericAnswer(state.answers[question.id]) === null);
    if (invalidIndex >= 0) {
      goTo(invalidIndex);
      window.alert(label("มีคำตอบตัวเลขที่ยังไม่สมบูรณ์ กรุณาแก้รูปแบบหรือเว้นว่างก่อนส่งตรวจ", "A numeric answer is incomplete. Fix its format or leave it blank before submitting."));
      return;
    }
    const epoch = identityEpoch;
    workingPane?.setLocked(true);
    const skippedConfirmation = confirmSkippedBeforeSubmit();
    submissionBusy = true;
    if (homeworkMode) app.inert = true;
    const skippedAccepted = await skippedConfirmation;
    if (epoch !== identityEpoch) return;
    if (!skippedAccepted) {
      submissionBusy = false;
      if (homeworkMode) app.inert = false;
      lockHomeworkControls();
      return;
    }
    const results = state.questions.map(resultFor);
    evidenceManager?.flushCurrent();
    const missing = evidenceManager?.missingForAnswered(results) || [];
    const accepted = await confirmMissingEvidence(missing);
    if (epoch !== identityEpoch) return;
    if (!accepted) {
      submissionBusy = false;
      if (homeworkMode) app.inert = false;
      lockHomeworkControls();
      if (missing[0]) goTo(missing[0].index);
      return;
    }

    submissionBusy = true;
    const submitButton = document.querySelector("[data-submit-all]");
    const batchStatus = document.querySelector("[data-ai-batch-status]");
    if (submitButton) submitButton.disabled = true;
    if (batchStatus) batchStatus.hidden = false;
    evidenceManager?.noteSubmission(results);

    const reviewableQuestions = results
      .filter((result) => result.status !== "unanswered" && result.status !== "giveup" && requiresReasoning(result.question))
      .map((result) => result.question);
    try {
      await evidenceManager?.reviewPending(reviewableQuestions, ({ current, total, done }) => {
        if (epoch !== identityEpoch || !batchStatus) return;
        batchStatus.textContent = done
          ? label("ตรวจวิธีทำเสร็จแล้ว", "Reasoning review complete")
          : label(
              `AI กำลังตรวจวิธีทำ ${current}/${total}`,
              `AI is checking reasoning ${current}/${total}`,
            );
      });
    } catch (error) {
      // AI availability never changes the deterministic answer score.
      evidenceManager?.reviewFailed?.(reviewableQuestions, error);
    } finally {
      if (epoch === identityEpoch) { submissionBusy = false; if (homeworkMode) app.inert = false; }
    }

    if (epoch !== identityEpoch) return;

    state.masteredIds = [
      ...new Set([...state.masteredIds, ...results.filter((result) => result.correct).map((result) => result.question.id)]),
    ];
    if (homeworkMode) state.masteredIds = gradeHomework(state.questions, state.answers, state.giveUps).rows.filter(row => row.correct).map(row => row.id);
    state.skippedIds = state.skippedIds.filter(id => !state.masteredIds.includes(id) && !state.giveUps[id]);
    const score = state.masteredIds.length;
    state.latestScore = {
      score,
      maxScore: state.questions.length,
      status: "awaiting-evidence-export",
      scoreStatus: score === state.questions.length ? "mastered" : "in-progress",
      submittedAt: Date.now(),
    };
    state.elapsedBeforeMs = elapsedMs();
    state.startedAt = Date.now();
    state.view = "results";
    if (practiceMode) {
      practiceTools.recordRound(practice, state.attempt, score, state.questions.length);
      practice.confirmed = [];
      practice.clocks = {};
    }
    if (temporary) state.latestScore.status = state.latestScore.scoreStatus;
    markEdited();
    saveLocalNow();
    void saveCloudNow();
    render();
  }

  async function exportEvidence(results = state.questions.map(resultFor)) {
    const button = document.querySelector("[data-export-evidence]");
    if (!evidenceManager || !button) return;
    const epoch = identityEpoch;
    const title =
      (homework?.assistId ? `${homework.studentName} · ${homework.title}` : '') || contentRoot.querySelector("[data-quiz-title]")?.dataset[language()] ||
      contentRoot.querySelector("[data-activity-title]")?.dataset[language()] ||
      "Quiz";
    const original = button.textContent;
    button.disabled = true;
    try {
      await window.LearningHubPrint.prepareMetadata();
      if (epoch !== identityEpoch) return;
      const files = await evidenceManager.exportPdf({
        title,
        filename: homework?.assistId ? globalThis.LearningHubPrintNames.buildPrintFilename({work:`${homework.studentName} ${homework.title}`,mode:'evidence',language:language()}) : window.LearningHubPrint.getFilename({ mode: 'evidence' }),
        results,
        onProgress: ({ current, total }) => {
          if (epoch !== identityEpoch) return;
          button.textContent = label(
            `กำลังสร้าง PDF ${current}/${total}`,
            `Creating PDF ${current}/${total}`,
          );
        },
      });
      if (epoch !== identityEpoch) return;
      if (state.latestScore) {
        state.latestScore.status =
          state.latestScore.scoreStatus ||
          (state.latestScore.score === state.latestScore.maxScore
            ? "mastered"
            : "in-progress");
        state.latestScore.evidenceExportedAt = Date.now();
        state.latestScore.evidenceFileCount = files.length;
      }
      markEdited();
      saveLocalNow();
      await saveCloudNow();
      if (epoch !== identityEpoch) return;
      renderResults();
    } catch (error) {
      if (epoch !== identityEpoch) return;
      window.alert(
        label(
          `สร้าง PDF ไม่สำเร็จ: ${error.message || error}`,
          `PDF export failed: ${error.message || error}`,
        ),
      );
      button.disabled = false;
      button.textContent = original;
    }
  }

  function startRetry() {
    if (submissionBusy || closing || (homeworkMode && (homeworkClosed || homeworkLocked))) return;
    closeNavigationDialog();
    state.skippedIds = [];
    state.questions.forEach((question) => {
      if (state.masteredIds.includes(question.id)) return;
      evidenceManager?.markContextChanged(question.id);
      delete state.answers[question.id];
      delete state.giveUps[question.id];
      delete state.hintLevels[question.id];
    });
    const first = state.questions.findIndex((question) => !state.masteredIds.includes(question.id));
    state.currentIndex = first < 0 ? 0 : first;
    practice.confirmed = [];
    practice.clocks = {};
    state.attempt += 1;
    state.view = "exam";
    persist();
    render();
  }

  function restart() {
    if (homeworkMode) {
      if (!contentReady || homeworkClosed || homeworkSending || submissionBusy || closing || pendingRemote || cloudLoadPending) return;
      if (!window.confirm(label('เริ่มทำชุดการบ้านนี้ใหม่หรือไม่? คะแนนที่ส่งไว้จะคงเดิมจนกว่าจะส่งรอบใหม่สำเร็จ สมุดจดยังอยู่', 'Restart this homework question set? Your submitted score stays unchanged until you successfully resubmit. Notebook work is retained.'))) return;
      state.questions.forEach(question => evidenceManager?.markContextChanged(question.id));
      Object.assign(state, { answers: {}, giveUps: {}, hintLevels: {}, masteredIds: [], skippedIds: [], currentIndex: 0, attempt: state.attempt + 1, view: 'exam', startedAt: Date.now(), elapsedBeforeMs: 0, latestScore: null });
      persist(); render(); return;
    }
    if (temporary) {
      if (submissionBusy) return;
      Object.assign(state, { answers: {}, giveUps: {}, hintLevels: {}, masteredIds: [], skippedIds: [], currentIndex: 0,
        attempt: 1, view: 'exam', startedAt: Date.now(), elapsedBeforeMs: 0, latestScore: null });
      render(); return;
    }
    if (!contentReady || submissionBusy || closing || bankReloadBusy || notebookBackupUi.busy) return;
    if (cloudLoadPending || pendingRemote) {
      window.alert(label("กรุณารอซิงก์หรือเลือกงานที่ต้องการเก็บก่อนเริ่มใหม่", "Finish syncing or resolve the saved-work conflict before restarting."));
      return;
    }
    if (!window.confirm(label(
      "เริ่มทำใหม่และโหลดฉบับล่าสุดหรือไม่? คำตอบ คำใบ้ คะแนน และเวลารอบนี้จะเริ่มใหม่ ระบบจะเก็บสำเนารอบเดิมในเครื่องก่อน ส่วนสมุดจดยังอยู่",
      "Restart and load the latest version? Answers, hints, score and timer will reset. A copy of this attempt will be kept on this device; notebook work is retained.",
    ))) return;
    return startLatestQuiz();
  }

  // Delegate from the stable app root: question navigation and MathJax can
  // remount card content without losing the per-question action.
  app.addEventListener('click', event => {
    if (event.target.closest('[data-generate-variant]')) requestVariant();
  });
  function requestVariant() {
      if (temporary || !contentReady || submissionBusy || closing) return;
      const status = document.querySelector('[data-variant-status]');
      const source = variantSources.get(`${language()}:${currentQuestion().id}`);
      if (!source || parent === window) {
        status.hidden = false;
        status.textContent = !source ? label('ข้อนี้ยาวเกินขอบเขตการส่ง AI กรุณาเลือกข้ออื่น', 'This question exceeds the AI context limit. Please choose another question.')
          : label('เปิดชุดนี้ผ่าน Learning Hub เพื่อคุยกับ AI', 'Open this quiz through Learning Hub to chat with AI.');
        return;
      }
      parent.postMessage({ type: 'learning-hub-quiz-variant-request', source }, location.origin);
  }

  function bindExamActions() {
    const actions = document.querySelector('[data-action-dock-panel]');
    actions?.addEventListener('toggle', () => { if (actions.isConnected) actionsExpanded = actions.open; });
    const reviewButton = document.querySelector('[data-topic-review-open]');
    if (!configureQuizReviewLink(reviewButton, contentRoot, {
      documentUrl: location.href, standalone: parent === window,
      openExternal: url => window.open(url, '_blank', 'noopener'),
    })) reviewButton?.addEventListener('click', openTopicReview);
    document.querySelector("[data-hint-button]")?.addEventListener("click", revealHint);
    document.querySelector("[data-giveup-button]")?.addEventListener("click", giveUp);
    document.querySelector("[data-previous-button]")?.addEventListener("click", () => requestNavigation(state.currentIndex - 1));
    document.querySelector("[data-next-button]")?.addEventListener("click", () => requestNavigation(state.currentIndex + 1));
    document.querySelector("[data-skip-button]")?.addEventListener("click", skipCurrentQuestion);
    document.querySelector("[data-skipped-open]")?.addEventListener("click", openSkippedOverview);
    document.querySelector("[data-submit-all]")?.addEventListener("click", () => {
      void submitAll();
    });
    document.querySelector("[data-open-print]")?.addEventListener("click", () => printToggle?.click());
  }

  function openTopicReviewDialog() {
    if (!topicReviewDialog.open) topicReviewDialog.showModal();
    const source = homework?.reviewSource || bankSelection;
    void topicReviewBrowser?.open({
      subjectId: source?.subjectId || contentRoot?.dataset.subjectId || latestHubContext?.content?.subjectId,
      preferred: [...(currentQuestion()?.topicIds || []), source?.bankKey],
      quizContext: source?.bankKey ? { bankKey: source.bankKey, questionNumber: state.currentIndex + 1 } : null,
    });
    topicReviewDialog.scrollTop = 0;
  }

  function finishReviewSplit(opened) {
    const request = reviewSplitRequest;
    if (!request) return;
    clearTimeout(request.timer); reviewSplitRequest = null;
    if (!opened && request.epoch === identityEpoch && request.contentId === state.contentId &&
        request.questionId === currentQuestion()?.id && !submissionBusy && !closing) openTopicReviewDialog();
  }

  function openTopicReview() {
    if (!currentQuestion() || submissionBusy || closing || !topicReviewDialog || reviewSplitRequest) return;
    hideMathKeyboard();
    if (parent !== window && latestHubContext?.content?.contentId === state.contentId) {
      const requestId = ++reviewSplitSerial;
      reviewSplitRequest = { requestId, epoch: identityEpoch, contentId: state.contentId, questionId: currentQuestion().id };
      reviewSplitRequest.timer = setTimeout(() => finishReviewSplit(false), 1200);
      parent.postMessage({ type: 'learning-hub-quiz-review-request', requestId, contentId: state.contentId,
        questionNumber: state.currentIndex + 1, topicIds: currentQuestion().topicIds || [] }, location.origin);
      return;
    }
    openTopicReviewDialog();
  }

  function openSummary() {
    if (!contentRoot || !summaryDialog) return;
    const source = contentRoot.querySelector("[data-quiz-summary-content]");
    const heading = contentRoot.querySelector("[data-activity-summary-title]");
    summaryTitle.textContent = heading?.dataset[language()] || heading?.textContent?.trim() || label("สรุป", "Review");
    cloneInto(summaryContent, source);
    if (!summaryDialog.open) summaryDialog.showModal();
    typeset(summaryContent);
  }

  function setLanguage(nextLanguage) {
    bilingual = nextLanguage === "both";
    if (studyDialog?.open) studyDialog.close();
    document.documentElement.lang = nextLanguage === "en" ? "en" : "th";
    document.querySelectorAll("[data-language-button]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.languageButton === languageMode()));
    });
    document.querySelectorAll("[data-th][data-en]:not([data-question-prompt]):not([data-question-solution]):not([data-choice-id])").forEach((element) => {
      if (element.children.length === 0 || (!printSource.contains(element) && element.matches("button, span, small, strong, p"))) {
        // Authored quiz text is paired on its display clone. Keep its source single-language.
        element.textContent = element.closest("[data-quiz-print-source], [data-quiz-app], [data-print-host]")
          ? element.dataset[language()] : label(element.dataset.th, element.dataset.en);
      }
    });
    render();
    topicReviewBrowser?.refreshLanguage();
    if (printPanel && !printPanel.hidden && contentRoot) showExportOptions();
  }

  function disposeEvidence() {
    workingPane?.close();
    workingPane = null;
    evidenceManager?.dispose();
    evidenceManager = null;
  }

  function initializeEvidenceManager() {
    if (temporary) return;
    disposeEvidence();
    const epoch = identityEpoch;
    evidenceManager = new QuizEvidenceManager({
      contentId: homeworkMode ? `homework-${homework.id}-r${homework.quizRevision}${homework.assistId ? "-"+homework.assistId : ""}` : state.bankRevision ? `${state.contentId}-r${state.bankRevision}` : state.contentId,
      identityKey: state.identityKey,
      exportContext:homework?.assistId ? ()=>label('งานใน Classroom','Classroom assignment') : null,
      questions: state.questions,
      language, label,
      workerUrl: shell.dataset.aiWorkerUrl,
      onChange(detail) {
        if (epoch !== identityEpoch) return;
        if (detail?.type === "notebook-storage") {
          renderStorageStatus();
          return;
        }
        workingPane?.refresh();
        state.evidenceSnapshot = evidenceManager.serializeLocal();
        if (detail?.type === "evidence" || (submissionBusy && detail?.type === "review")) {
          persistLocalOnly();
        }
        else persist();
      },
    });
    evidenceManager.configureContextAccessors({
      getAnswer: (questionId) => state.answers[questionId] || "",
      getHintLevel: (questionId) => state.hintLevels[questionId] || 0,
      getGiveUp: (questionId) => Boolean(state.giveUps[questionId]),
    });
    evidenceManager.restore(state.evidenceSnapshot);
  }

  async function startLatestQuiz() {
    if (!contentReady || submissionBusy || closing || bankReloadBusy || cloudLoadPending) return;
    bankReloadBusy = true;
    const epoch = identityEpoch;
    const banner = document.querySelector('[data-bank-version]');
    if (banner) banner.inert = true;
    app.inert = true;
    document.querySelectorAll('[data-restart-latest], [data-restart]').forEach(button => { button.disabled = true; });
    try {
      if (!flushLocal() || (evidenceManager && !await evidenceManager.flushAll())) throw Error(label('ยังเก็บงานรอบเดิมไม่ได้', 'Could not save the current work'));
      await saveCloudNow();
      if (epoch !== identityEpoch || closing) return;
      const destination = await warmQuizEngine(location.href);
      if (epoch !== identityEpoch || closing) return;
      clearTimeout(localSaveHandle); clearTimeout(cloudSaveHandle);
      if (!await loadContent({ fresh: true }) || epoch !== identityEpoch || closing) return;
      await saveCloudNow();
      if (epoch !== identityEpoch || closing) return;
      location.replace(destination);
    } catch (error) {
      window.alert(label(`โหลดฉบับล่าสุดไม่สำเร็จ: ${error.message} กรุณาลองอีกครั้ง`, `Could not load the latest version: ${error.message}. Please retry.`));
    } finally {
      bankReloadBusy = false;
      if (banner) banner.inert = false;
      if (!closing) app.inert = false;
      document.querySelectorAll('[data-restart-latest], [data-restart]').forEach(button => { button.disabled = !contentReady; });
    }
  }

  async function waitForBankContext() {
    if (parent === window) throw Error('กรุณาเปิดคลังผ่าน Learning Hub / Open the bank through Learning Hub');
    if (latestHubContext) return latestHubContext;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { bankContextWaiter = null; reject(Error('Hub context unavailable')); }, 8000);
      bankContextWaiter = context => { clearTimeout(timeout); bankContextWaiter = null; resolve(context); };
      parent.postMessage({ type: 'learning-hub-quiz-ready' }, location.origin);
    });
  }

  async function loadContent({ fresh = false } = {}) {
    const loadVersion = ++contentLoadVersion;
    const epoch = identityEpoch;
    try {
      let root, bankResult;
      if (homeworkMode) {
        const context = await waitForBankContext();
        homework = context.homework;
        if (!homework || context.identity?.uid !== (homework.actorUid || homework.uid) || context.identity?.status !== 'signed-in') throw Error('Homework account changed');
        state.identityKey = homework.uid; state.contentId = homework.contentId;
        const initial = await requestCloud('learning-hub-quiz-load');
        if (!initial?.ok) throw Error(initial?.code || 'Homework could not be loaded');
        homeworkInitialLoad = initial;
        root = readHomeworkQuiz(initial.quiz).root;
      } else if (temporary) {
        const received = await receiveTemporaryQuiz(); root = received.root;
        document.documentElement.lang = received.language;
      } else if (bankSelection) {
        const context = await waitForBankContext();
        if (!['signed-in', 'guest'].includes(context.identity?.status)) throw Error('Please sign in or choose Guest');
        state.identityKey = context.identity.uid || 'guest';
        state.contentId = bankSelection.contentId;
        const identity = state.identityKey;
        bankResult = await loadBankQuiz({ selection: bankSelection, identityKey: identity,
          loadCloud: () => requestCloud('learning-hub-quiz-load'), fresh });
        if ((latestHubContext?.identity?.uid || 'guest') !== identity) return loadContent();
        root = bankResult.root;
      } else {
        const source = resolveContentSource();
        if (!source) throw new Error("No content file was selected.");
        const url = new URL(source, location.href);
        if (fresh) url.searchParams.set('quizFresh', String(Date.now()));
        const response = await fetch(url, { cache: fresh ? 'reload' : 'no-cache' });
        if (!response.ok) throw new Error(`Content request failed (${response.status}).`);
        const documentCopy = new DOMParser().parseFromString(await response.text(), "text/html");
        root = documentCopy.querySelector("[data-learning-activity-content]");
        root?.querySelectorAll("img[src]").forEach(image => {
          image.src = new URL(image.getAttribute("src"), response.url || new URL(source, location.href)).href;
        });
        // Quiz fragments are copied into the player: preserve the authored PDF
        // descriptor's base before that move (including translated rich text).
        resolveAuthoredPdfLinks(root, response.url || new URL(source, location.href));
      }
      if (loadVersion !== contentLoadVersion || epoch !== identityEpoch) return false;
      const validation = validateContent(root);
      if (validation.errors.length) throw new Error(validation.errors.join(" "));

      if (fresh) {
        if (root.dataset.activityId !== state.contentId) throw Error('The quiz ID changed; the current attempt was kept.');
        // Archive before replacing anything. If storage is unavailable, leave
        // the active attempt intact. Never clear unrelated quizzes or history.
        const archiveKey = `learning-hub-quiz-restarts:v1:${state.identityKey}:${state.contentId}`;
        const archive = JSON.parse(localStorage.getItem(archiveKey) || '[]');
        if (!Array.isArray(archive)) throw Error('Cannot read the previous-attempt archive');
        archive.push({ archivedAt: Date.now(), ...snapshot({ includeLocalEvidence: true }) });
        localStorage.setItem(archiveKey, JSON.stringify(archive));
        const evidence = bankSelection ? null : evidenceManager?.serializeLocal();
        disposeEvidence();
        Object.assign(state, { answers: {}, giveUps: {}, hintLevels: {}, masteredIds: [], skippedIds: [], currentIndex: 0,
          attempt: 1, view: 'exam', startedAt: Date.now(), elapsedBeforeMs: 0, latestScore: null, savedAt: 0, evidenceSnapshot: evidence });
        practice = practiceTools.emptyPractice();
        if (bankSelection) { syncBase = null; unsyncedChanges = false; pendingRemote = null; cloudReady = false; }
      }
      if (bankResult) { state.bankRevision = bankResult.revision; bankReplacementBase = bankResult.replacementBase; }

      variantSources = new Map();
      if (!temporary) for (const lang of ['th', 'en']) for (const question of validation.questions) {
        if (question.grid) continue;
        try { variantSources.set(`${lang}:${question.id}`, captureVariantSource(question, {
          title: root.querySelector('[data-activity-title]')?.dataset[lang] || '', language: lang,
        })); } catch { /* Show a source-size error at the button, never truncate the question. */ }
      }
      contentRoot = root;
      state.contentId = root.dataset.activityId;
      state.questions = validation.questions;
      preparePrintSource(contentRoot);
      printSource.replaceChildren(contentRoot);
      contentReady = true;
      if (!fresh) loadLocal();
      initializeEvidenceManager();
      if (fresh && !bankSelection) {
        state.questions.forEach(question => evidenceManager?.markContextChanged(question.id));
        markEdited(); saveLocalNow();
      }
      if (latestHubContext) applyHubContext(latestHubContext);
      if (homeworkMode) await loadCloud();
      if (bankSelection) {
        document.querySelector('[data-summary-open]').hidden = true;
        document.querySelector('[data-print-mode="summary"]').hidden = true;
        let banner = document.querySelector('[data-bank-version]');
        if (!banner) { banner = document.createElement('aside'); banner.dataset.bankVersion = ''; banner.className = 'quiz-bank-version'; loading.before(banner); }
        banner.replaceChildren();
        const text = document.createElement('span'); text.dataset.th = 'ชุดข้อสอบนี้เก็บรุ่นที่เริ่มทำไว้แล้ว'; text.dataset.en = 'This attempt keeps its original questions.';
        text.textContent = text.dataset[language()];
        const button = document.createElement('button'); button.type = 'button'; button.className = 'quiz-quiet-button';
        button.dataset.th = 'เริ่มชุดล่าสุด'; button.dataset.en = 'Start latest set'; button.textContent = button.dataset[language()]; button.onclick = restart;
        banner.append(text, button);
        if (fresh) { markEdited(); saveLocalNow(); }
        if (state.identityKey !== 'guest') {
          if (fresh) await loadCloud();
          else void loadCloud();
        }
      }

      window.LearningHubPrint?.configure({
        getTitle: () => contentRoot.querySelector("[data-activity-title]")?.dataset[language()],
        getContent: () => contentRoot, quizPaper,
        getResource: kind => practiceMode && printPanel
          ? practiceTools.resourcePaper(contentRoot, kind, printPanel, label) : null,
        prepareQuizCopy: node => { if (bilingual) practiceTools.pairTranslations(node); },
      });

      loading.hidden = true;
      errorBox.hidden = true;
      app.hidden = false;
      const restartButton = document.querySelector('[data-restart-latest]');
      if (restartButton) restartButton.disabled = false;
      render();
      document.dispatchEvent(
        new CustomEvent("learning-hub-quiz-ready", { detail: { contentId: state.contentId, count: state.questions.length } }),
      );
      if (parent !== window) {
        parent.postMessage({ type: "learning-hub-quiz-ready" }, location.origin === "null" ? "*" : location.origin);
      }
      return true;
    } catch (error) {
      if (loadVersion !== contentLoadVersion) return;
      loading.hidden = true;
      errorBox.hidden = false;
      errorBox.textContent = label(`เปิด Quiz ไม่สำเร็จ: ${error.message}`, `Could not open quiz: ${error.message}`);
      if (bankSelection) {
        const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'quiz-quiet-button';
        retry.textContent = label('ลองโหลดอีกครั้ง', 'Retry loading');
        retry.onclick = () => { retry.disabled = true; void loadContent({ fresh }); };
        errorBox.append(document.createElement('br'), retry);
      }
      return false;
    }
  }

  function applyHubContext(context) {
    const nextMode = context?.bilingual ? "both" : context?.language;
    if (temporary) { if (nextMode) setLanguage(nextMode); return; }
    latestHubContext = context;
    bankContextWaiter?.(context);
    if (homeworkMode && contentReady && context.identity?.uid !== (homework?.actorUid || homework?.uid)) {
      closeNavigationDialog();
      identityEpoch++; clearTimeout(cloudSaveHandle); cloudReady = false;
      pendingStorageRequests.forEach(request => request.resolve({ ok: false, code: "homework/session-changed" })); pendingStorageRequests.clear();
      workingPane?.close();
      app.inert = true; homeworkFeedback = "homework/session-changed";
      renderHomeworkBanner(); return;
    }
    if(homeworkMode) {updateHomeworkLock(context);if(contentReady){renderHomeworkBanner();lockHomeworkControls();}}
    const nextIdentity = homeworkMode && homework ? homework.uid : context?.identity?.uid || "guest";
    if (nextMode && nextMode !== languageMode()) setLanguage(nextMode);
    if (!contentReady || nextIdentity === state.identityKey) return;
    closeNavigationDialog();
    if (bankSelection) { flushLocal(); location.reload(); return; }
    flushLocal();
    identityEpoch += 1;
    notebookBackupUi.invalidate();
    clearTimeout(cloudSaveHandle);
    pendingStorageRequests.forEach((request) => request.resolve({ ok: false, code: "quiz-progress/session-changed" }));
    pendingStorageRequests.clear();
    cloudReady = false;
    cloudLoadPending = false;
    changeRevision = 0;
    localSaveFailed = false;
    syncBase = null;
    unsyncedChanges = false;
    pendingRemote = null;
    navigationRevision = 0;
    closing = false;
    app.inert = false;
    submissionBusy = false;
    // No automatic guest/account transfer. Every identity loads only its own
    // attempt, including when its browser/cloud record does not exist yet.
    disposeEvidence();
    Object.assign(state, {
      answers: {}, giveUps: {}, hintLevels: {}, masteredIds: [], skippedIds: [],
      currentIndex: 0, attempt: 1, view: "exam", startedAt: Date.now(),
      elapsedBeforeMs: 0, latestScore: null, savedAt: 0,
      evidenceSnapshot: null, storageStatus: "local",
    });
    practice = practiceTools.emptyPractice();
    state.identityKey = nextIdentity;
    loadLocal();
    initializeEvidenceManager();
    if (nextIdentity !== "guest") void loadCloud();
    render();
  }

  window.addEventListener("message", (event) => {
    const trustedOrigin = location.origin === "null" || event.origin === location.origin;
    if (!trustedOrigin) return;
    if (event.source === parent && event.data?.type === 'learning-hub-quiz-review-result') {
      if (reviewSplitRequest && reviewSplitRequest.requestId === event.data.requestId && reviewSplitRequest.contentId === event.data.contentId)
        finishReviewSplit(event.data.opened === true);
      return;
    }
    if (event.source === parent && event.data?.type === "learning-hub-context") {
      applyHubContext(event.data);
      return;
    }
    if (event.source !== parent || event.data?.type !== "learning-hub-quiz-storage-result") return;
    const request = pendingStorageRequests.get(event.data.requestId);
    if (!request || event.data.uid !== request.uid || event.data.contentId !== request.contentId) return;
    pendingStorageRequests.delete(event.data.requestId);
    if (homeworkMode && !event.data.ok && event.data.code === 'homework/closed') { closeNavigationDialog(); homeworkClosed = true; renderHomeworkBanner(); lockHomeworkControls(); }
    if (homeworkMode && event.data.ok) {
      if (Number.isSafeInteger(event.data.storageRevision)) homeworkStorageRevision = event.data.storageRevision;
      if (event.data.action === 'load' || event.data.action === 'submit') {
        homeworkResult = event.data.result || null; homeworkGrade = event.data.grade || null;
        if (event.data.action === 'load') {homeworkClosed = event.data.closed === true;homeworkLastSavedAt=event.data.lastSavedAt || 0;}
      }
    }
    request.resolve(event.data);
  });

  document.addEventListener("learning-hub-context-change", (event) => {
    applyHubContext(event.detail);
  });

  document.querySelectorAll("[data-language-button]").forEach((button) => {
    button.addEventListener("click", () => {
      setLanguage(button.dataset.languageButton);
      if (parent !== window && location.origin !== 'null') parent.postMessage({
        type: 'learning-hub-language-request', language: languageMode(),
      }, location.origin);
    });
  });
  document.querySelector("[data-summary-open]")?.addEventListener("click", openSummary);
  navigationDialog?.querySelector("[data-navigation-confirm]")?.addEventListener("click", confirmNavigationReview);
  navigationDialog?.querySelector("[data-navigation-skip]")?.addEventListener("click", skipCurrentQuestion);
  navigationDialog?.querySelectorAll("[data-navigation-back], [data-navigation-close]").forEach(button => button.addEventListener("click", () => closeNavigationDialog()));
  navigationDialog?.addEventListener("cancel", event => { event.preventDefault(); closeNavigationDialog(); });
  navigationDialog?.addEventListener("close", () => { if (!navigationDialog.open) closeNavigationDialog(); });
  topicReviewDialog?.addEventListener("close", () => {
    topicReviewBrowser?.close();
    if (document.body.dataset.printMode === "topic-review") window.LearningHubPrint.restore();
  });
  document.querySelector("[data-topic-review-print]")?.addEventListener("click", async (event) => {
    if (!topicReviewDialog?.open || submissionBusy || closing) return;
    const button = event.currentTarget;
    button.disabled = true;
    topicReviewBrowser?.setPrinting(true);
    hideMathKeyboard();
    try {
      await window.LearningHubPrint.printReview({
        content: topicReviewDialog.querySelector("[data-topic-review-content]"),
        title: topicReviewDialog.querySelector("#quiz-topic-review-title")?.textContent,
        metadata: topicReviewBrowser.getPrintMetadata(),
      });
    } finally {
      topicReviewBrowser?.setPrinting(false);
      if (topicReviewDialog.open) button.focus({ preventScroll: true });
    }
  });
  document.querySelector("[data-restart-latest]")?.addEventListener("click", restart);
  document.querySelector("[data-notebook-backup-open]")?.addEventListener("click", () => {
    hideMathKeyboard();
    void notebookBackupUi.open();
  });
  document.querySelector("[data-print-dialog-close]")?.addEventListener("click", () => {
    printPanel.hidden = true;
    printToggle?.setAttribute("aria-expanded", "false");
  });
  const selectForPrint = predicate => {
    const ids = new Set(state.questions.filter(predicate).map(q => q.id));
    window.LearningHubPrint.selectQuestions(id => ids.has(id));
  };
  const parallel = q => Number(q.element.dataset.parallelNumber) > 0;
  document.querySelector('[data-print-current]')?.addEventListener('click', () => selectForPrint((_, i) => i === state.currentIndex));
  document.querySelector('[data-print-remaining]')?.addEventListener('click', () => selectForPrint(q => !state.masteredIds.includes(q.id)));
  document.querySelector('[data-print-parallel]')?.addEventListener('click', () => selectForPrint(parallel));
  const quizPaper = practiceTools.createQuizPaper({
    panel: printPanel, label,
    read: () => ({
      manager: evidenceManager, answers: state.answers, questions: state.questions, bilingual,
      token: [identityEpoch, contentLoadVersion, state.attempt, languageMode()].join('/'),
      graded: state.view === 'results' && Boolean(state.latestScore),
      validNumber: value => parseNumericAnswer(value) !== null,
      result: id => resultFor(state.questions.find(q => q.id === id)),
      matches(question, filter) {
        const { id, type } = question;
        const answer = state.answers[id];
        const started = hasAnswer(answer);
        const complete = started && (isPlacement(question) ? dragAnswerSummary(question, answer).complete
          : type !== 'number' || parseNumericAnswer(answer) !== null);
        switch (filter) {
          case 'answered': return complete;
          case 'partial': return started && !complete;
          case 'empty': return !started && !state.giveUps[id] && !state.skippedIds.includes(id);
          case 'unfinished': return !complete && !state.giveUps[id] && !state.masteredIds.includes(id);
          case 'skipped': return state.skippedIds.includes(id);
          case 'giveup': return Boolean(state.giveUps[id]);
          case 'incorrect': return state.view === 'results' && resultFor(question).status === 'incorrect';
          case 'ink': return evidenceManager?.state.entries[id]?.notebook?.strokeCount > 0;
          default: return false;
        }
      },
    }),
  });

  function showExportOptions() {
    practiceTools.mountExport(printPanel, {
      root: contentRoot, label, mode: languageMode, practice: practiceMode, quizPaper,
      current: state.view === 'exam' ? currentQuestion()?.id : null,
      summary: practiceMode && !bankSelection && practiceTools.hasContent(contentRoot.querySelector('[data-quiz-summary-content]')),
      changeMode: mode => document.querySelector('[data-language-button="' + mode + '"]').click(),
    });
  }
  printToggle?.addEventListener("click", () => {
    if (!printPanel.hidden) showExportOptions();
    printPanel.querySelector('[data-print-current]').hidden = state.view !== 'exam';
    printPanel.querySelector('[data-print-remaining]').disabled = state.masteredIds.length === state.questions.length;
    printPanel.querySelector('[data-print-parallel]').hidden = !state.questions.some(parallel);
    if (!printPanel.hidden) printPanel.querySelector("button")?.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !printPanel.hidden) {
      printPanel.hidden = true;
      printToggle?.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && contentReady) {
      flushLocal();
      void saveCloudNow();
    }
  });
  window.addEventListener("online", () => {
    if (state.identityKey !== "guest" && !closing) void retrySync();
  });
  window.addEventListener("beforeunload", (event) => {
    if (temporary) return;
    flushLocal();
    if (localSaveFailed || evidenceManager?.hasUnsavedNotebook() || (state.identityKey !== "guest" && unsyncedChanges) || (state.latestScore && evidenceManager?.needsExport())) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  function flushLocal() {
    if (temporary) return true;
    clearTimeout(localSaveHandle);
    evidenceManager?.flushCurrent();
    return saveLocalNow();
  }

  async function prepareClose() {
    if (temporary) return true;
    if (closing || notebookBackupUi.busy) return false;
    if (!contentReady) return true;
    closeNavigationDialog();
    closing = true;
    app.inert = true;
    const epoch = identityEpoch;
    try {
      const localOk = flushLocal();
      const notebookOk = evidenceManager ? await evidenceManager.flushAll() : true;
      if (epoch !== identityEpoch) return false;
      if (!localOk || !notebookOk) {
        window.alert(label("ยังบันทึกงานในเครื่องไม่สำเร็จ จึงยังไม่ปิด Quiz กรุณาลองบันทึกอีกครั้งหรือส่งออกหลักฐานก่อน", "Device saving failed. The quiz will stay open. Retry saving or export your work first."));
        return false;
      }
      if(homework?.assistId && !homeworkLocked && !homeworkClosed) {if(pendingCloudWrite)await pendingCloudWrite;const saved=await saveCloudNow();if(!saved?.ok){window.alert(label('ยังคืนงานไม่ได้ รอให้บันทึกขึ้นระบบสำเร็จก่อน','Cannot return work yet. Wait for a confirmed cloud save.'));return false;}}
      else if (cloudReady && unsyncedChanges) await saveCloudNow();
      if (epoch !== identityEpoch) return false;
      if (state.identityKey !== "guest" && (unsyncedChanges || pendingRemote) && !window.confirm(label(
        "งานเก็บในเครื่องนี้แล้ว แต่ยังไม่ยืนยันการซิงก์ Cloud หากปิด ให้กลับมาทำต่อบนเครื่องนี้ก่อน ต้องการปิดหรือไม่",
        "Work is saved on this device, but cloud sync is not confirmed. Resume on this device first. Close anyway?",
      ))) return false;
      if (state.latestScore && evidenceManager?.needsExport() && !window.confirm(label(
        "ยังไม่ได้ส่งออกหลักฐาน PDF ของงานล่าสุด ต้องการปิดและกลับมาส่งออกบนเครื่องนี้ภายหลังหรือไม่",
        "The latest evidence PDF has not been exported. Close and export it later on this device?",
      ))) return false;
      return true;
    } finally {
      if (epoch === identityEpoch) {
        closing = false;
        app.inert = false;
      }
    }
  }

  timerHandle = setInterval(() => {
    tickQuestion?.();
    const timer = document.querySelector("[data-elapsed-time]");
    if (timer) timer.textContent = formatDuration(elapsedMs());
  }, 1000);

  window.LearningHubQuiz = Object.freeze({
    getState: () => ({ ...snapshot(), contentId: state.contentId }),
    goToQuestion: requestNavigation,
    returnToQuestion,
    openSummary,
    restart,
    flushLocal,
    prepareClose,
    save: async () => {
      flushLocal();
      if (!cloudReady) return retrySync();
      return saveCloudNow();
    },
  });

  void loadContent();
})();
