import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCQjvGNR-C_vSTlihkuFn9WIx31eQrjS_Q",
  authDomain: "selfsupportapp-web.firebaseapp.com",
  projectId: "selfsupportapp-web",
  storageBucket: "selfsupportapp-web.firebasestorage.app",
  messagingSenderId: "714557706189",
  appId: "1:714557706189:web:53fbfed35647ec89bd7e84"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const STORAGE_KEY = "selfSupportAppTrialStateV3";
const STORAGE_OWNER_UID_KEY = "selfSupportAppTrialStateV3_ownerUid";
const ONE_TIME_REOPEN_DATE_KEY = "2026-08-09";

function getUserLocalStorageStateKey(uid = "") {
  const normalizedUid = String(uid || "").trim();
  if (!normalizedUid) return STORAGE_KEY;
  return `${STORAGE_KEY}_${normalizedUid}`;
}

function getUserLocalStorageOwnerKey(uid = "") {
  const normalizedUid = String(uid || "").trim();
  if (!normalizedUid) return STORAGE_OWNER_UID_KEY;
  return `${STORAGE_OWNER_UID_KEY}_${normalizedUid}`;
}
const DEFAULT_MINUTES = 30;
const EXECUTION_SELECT_LIMIT = 5;
const TASK_NAME_NEW = "__new__";
const SUBMISSION_TEMPLATE_NONE = "";
const HOMEWORK_WORK_TYPE_WITH_WORK = "with-work";
const HOMEWORK_WORK_TYPE_NO_WORK = "no-work";
const STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID = "standard-homework-submission";
const NO_HOMEWORK_SUBMISSION_TEMPLATE_ID = "no-homework-submission";
const NO_HOMEWORK_FIRST_STEP_LABEL = "黒の手帳へ書いた";
const NO_HOMEWORK_FIRST_STEP_LABEL_LEGACY = "黒の手帳へ記録した";
const NO_HOMEWORK_SECOND_STEP_LABEL = "カバンへ入れた";
const NO_HOMEWORK_SECOND_STEP_LABEL_LEGACY = "かばんへ入れた";
const NO_HOMEWORK_THIRD_STEP_LABEL = "提出した";
const NO_HOMEWORK_FOURTH_STEP_LABEL = "報告した";
const NO_HOMEWORK_FOURTH_STEP_LABEL_LEGACY = "親へ報告した";
const CONTENT_ASSIST_EXACT_MATCH_WORDS = new Set([
  "問題集",
  "プリント",
  "教科書",
  "ワーク",
  "宿題",
  "提出",
  "確認",
  "質問",
  "勉強",
  "やる",
  "ノート",
  "テスト"
]);
const DEFAULT_SUBMISSION_TEMPLATES = [
  {
    id: STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID,
    name: "通常の提出",
    items: [
      { id: "standard-homework-1", label: "黒の手帳へ書いた" },
      { id: "standard-homework-2", label: "カバンへ入れた" },
      { id: "standard-homework-3", label: "提出した" },
      { id: "standard-homework-4", label: "報告した" }
    ]
  },
  {
    id: NO_HOMEWORK_SUBMISSION_TEMPLATE_ID,
    name: "書類提出・質問・確認（自宅での作業なし）",
    items: [
      { id: "no-homework-1", label: "黒の手帳へ書いた" },
      { id: "no-homework-2", label: "カバンへ入れた" },
      { id: "no-homework-3", label: "提出した" },
      { id: "no-homework-4", label: "報告した" }
    ]
  },
  {
    id: "school-submission",
    name: "学校提出物",
    items: [
      { id: "school-submission-1", label: "宿題を終えた" },
      { id: "school-submission-2", label: "やりなおしをした" },
      { id: "school-submission-3", label: "鞄へ入れた" },
      { id: "school-submission-4", label: "提出した" }
    ]
  },
  {
    id: "harada",
    name: "原田先生",
    items: [
      { id: "harada-1", label: "宿題を終えた" },
      { id: "harada-2", label: "やりなおしをした" },
      { id: "harada-3", label: "写真を提出した" }
    ]
  },
  {
    id: "iwamaru",
    name: "岩丸先生",
    items: [
      { id: "iwamaru-1", label: "宿題を終えた" },
      { id: "iwamaru-2", label: "やりなおしをした" },
      { id: "iwamaru-3", label: "チェックリストを確認した" },
      { id: "iwamaru-4", label: "父へ報告した" },
      { id: "iwamaru-5", label: "写真を提出した" }
    ]
  }
];
function normalizeDepartureNotificationSettings(raw) {
  const base = { ...createDepartureNotificationSettings(), ...(raw || {}) };
  if (base.leadMinutes === null || base.leadMinutes === "none") {
    base.leadMinutes = null;
    return base;
  }
  const leadMinutes = Number(base.leadMinutes);
  base.leadMinutes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(leadMinutes)
    ? leadMinutes
    : DEFAULT_DEPARTURE_NOTIFICATION_LEAD_MINUTES;
  return base;
}
const MINUTE_OPTIONS = [10, 20, 30, 40, 60];
const RECURRING_DAY_KEYS = ["daily", "mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const RECURRING_DAY_LABELS = {
  daily: "毎日",
  mon: "月",
  tue: "火",
  wed: "水",
  thu: "木",
  fri: "金",
  sat: "土",
  sun: "日"
};
const TOMORROW_PREP_FINAL_CHECK_TASK_NAME = "明日の準備・最終確認";
const TOMORROW_PREP_CHECK_ITEM_LABELS = ["ノート", "教科書・用具", "提出物"];
const TOMORROW_PREP_SCHEDULE_BY_WEEKDAY = {
  mon: ["書道", "数Ⅱ", "英Ⅰ", "技家", "理Ⅱ", "国Ⅱ"],
  tue: ["保体", "保体", "数Ⅰ", "社Ⅱ", "国Ⅰ", "社Ⅰ"],
  wed: ["国Ⅰ", "コン", "理科", "理科", "英Ⅱ", "教"],
  thu: ["社Ⅱ", "音楽", "英Ⅱ", "数Ⅰ", "社Ⅰ", "英Ⅰ"],
  fri: ["英Ⅰ", "美術", "国Ⅱ", "理Ⅰ", "社Ⅰ", "保体"],
  sat: ["数Ⅰ", "理Ⅱ", "国Ⅰ", "保体", "国Ⅱ", "教"],
  sun: []
};
const DEPARTURE_CHECK_READINESS_ITEMS = [
  "保湿クリーム（朝顔洗ったらすぐ）",
  "親からのLINEをチェック",
  "今日の予定（カレンダー・黒ノート・アプリ）",
  "コンタクト",
  "身だしなみ（寝ぐせ　歯磨き）",
  "日焼け止め（部活の日）",
  "テーブルに物は残っていないか"
];
const DEPARTURE_CHECK_BELONGINGS_ITEMS = [
  "教科書・ノート",
  "黒のノート（学校で課題宿題をメモ）",
  "宿題・提出物",
  "財布・定期",
  "水筒（蓋も確認）",
  "弁当",
  "箸ケース",
  "その他の持ち物",
  "部活用品（物理チェッカーで確認）"
];
const DEPARTURE_CHECK_FINAL_ITEM = "スマホを玄関へ置くか、バッグ等に入れたか";
const DEPARTURE_CHECK_ITEMS = [
  ...DEPARTURE_CHECK_READINESS_ITEMS,
  ...DEPARTURE_CHECK_BELONGINGS_ITEMS,
  DEPARTURE_CHECK_FINAL_ITEM
];
const PLANNING_COLLAPSE_SECTION_KEYS = [
  "timeSettings",
  "belongings"
];

const app = document.getElementById("app");
const todayLabel = document.getElementById("todayLabel");
const syncHeaderLabel = document.getElementById("syncHeaderLabel");
const headerHomeActions = document.getElementById("headerHomeActions");

let tickTimer = null;
let executionStatusBarTimer = null;
let phaseRefreshTimer = null;
let notificationAudioCtx = null;
let secondAlertTimeoutId = null;
let secondAlertScheduledKey = "";
let secondAlertActiveOscillators = [];
let secondAlertActiveGains = [];
let medicineReminderRefreshGeneration = 0;
let authReady = false;
let authErrorMessage = "";
let authLoading = false;
let currentUser = null;
let syncStatus = "syncing";
let syncReady = false;
let syncOwnerUid = null;
let syncUnsubscribe = null;
let syncSaveTimer = null;
let syncSaveInFlight = false;
let isApplyingRemoteState = false;
let lastSavedStateHash = "";
let lastSavedStateRevision = 0;
let lastSavedStateContentHash = "";
let syncWritesBlocked = false;
let localBootHasValidData = false;
let localBootRawExisted = false;
let localBootOwnerUid = "";
let isTextInputFocused = false;
let isComposingText = false;
let pendingRemoteState = null;
let pendingRemoteHash = "";
let pendingPassiveRender = false;
let deferredUiBlockUntil = 0;
let activeSaveActionKey = "";
let uiNotice = { type: "", text: "" };
let uiNoticeTimer = null;
let pendingSyncHash = "";
let syncDrainPromise = null;
let resolveSyncDrainPromise = null;
let lastPersistedContentHash = "";
let daySwitchTestSnapshot = null;
let daySwitchTestMessage = "";
let daySwitchTestTodayKeyOverride = "";
let daySwitchTestSyncWritesBlockedSnapshot = null;
let devAlertTestConfig = {
  volume: 5,
  toneType: "type1",
  durationSeconds: 5
};

const SECOND_ALERT_DELAY_MS = 30 * 1000;
const SECOND_ALERT_DURATION_SECONDS = 10;
const UNIFIED_ALERT_NOTIFICATION_CHANNEL_ID = "task-alert-v2";
const DEFAULT_ALARM_SOUND_MARKER = "__DEFAULT_ALARM__";
const DEFAULT_NOTIFICATION_SOUND_MARKER = "__DEFAULT_NOTIFICATION__";
const TASK_FINISH_CHANNEL_VIBRATION_PATTERN = [0, 500, 300, 500, 300, 500, 300, 500, 300, 500, 300, 500];
const LEGACY_ALERT_NOTIFICATION_CHANNEL_IDS = ["task-finish-test"];
const LOCAL_NOTIFICATION_TEST_NOTIFICATION_ID = 10001;
const TASK_FINISH_NOTIFICATION_ID_BASE = 20000;
const TASK_FINISH_NOTIFICATION_ID_RANGE = 60000;
const TASK_RECHECK_NOTIFICATION_ID_BASE = 260000;
const TASK_RECHECK_NOTIFICATION_ID_RANGE = 60000;
const DEPARTURE_NOTIFICATION_ID_BASE = 80000;
const DEPARTURE_NOTIFICATION_ID_RANGE = 60000;
const MEDICINE_REMINDER_NOTIFICATION_ID_BASE = 140000;
const MEDICINE_REMINDER_NOTIFICATION_ID_RANGE = 30000;
const MEDICINE_REMINDER_FIRST_HOUR = 18;
const MEDICINE_REMINDER_FIRST_MINUTE = 0;
const MEDICINE_REMINDER_INTERVAL_MINUTES = 15;
const MEDICINE_REMINDER_LAST_HOUR = 23;
const MEDICINE_REMINDER_LAST_MINUTE = 45;
const MEDICINE_TYPE_BLUE = "blue";
const MEDICINE_TYPE_RED = "red";
const HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED = "check_departure_completed";
const HISTORY_EVENT_TYPE_CHECK_RETURN_COMPLETED = "check_return_completed";
const HISTORY_EVENT_TYPE_CLUB_AFTER_CHECK_COMPLETED = "club_after_check_completed";
const HISTORY_EVENT_TYPE_MEDICINE_BLUE_COMPLETED = "medicine_blue_completed";
const HISTORY_EVENT_TYPE_MEDICINE_RED_COMPLETED = "medicine_red_completed";
const HISTORY_EVENT_TYPE_TASK_STARTED = "task_started";
const HISTORY_EVENT_TYPE_TASK_PAUSED = "task_paused";
const HISTORY_EVENT_TYPE_TASK_RESUMED = "task_resumed";
const HISTORY_EVENT_TYPE_TASK_COMPLETED = "task_completed";
const HISTORY_EVENT_TYPES = new Set([
  HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED,
  HISTORY_EVENT_TYPE_CHECK_RETURN_COMPLETED,
  HISTORY_EVENT_TYPE_CLUB_AFTER_CHECK_COMPLETED,
  HISTORY_EVENT_TYPE_MEDICINE_BLUE_COMPLETED,
  HISTORY_EVENT_TYPE_MEDICINE_RED_COMPLETED,
  HISTORY_EVENT_TYPE_TASK_STARTED,
  HISTORY_EVENT_TYPE_TASK_PAUSED,
  HISTORY_EVENT_TYPE_TASK_RESUMED,
  HISTORY_EVENT_TYPE_TASK_COMPLETED
]);
const HISTORY_EVENT_DISPLAYABLE_TYPES = new Set([
  HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED,
  HISTORY_EVENT_TYPE_CHECK_RETURN_COMPLETED,
  HISTORY_EVENT_TYPE_CLUB_AFTER_CHECK_COMPLETED,
  HISTORY_EVENT_TYPE_MEDICINE_BLUE_COMPLETED,
  HISTORY_EVENT_TYPE_MEDICINE_RED_COMPLETED,
  HISTORY_EVENT_TYPE_TASK_STARTED,
  HISTORY_EVENT_TYPE_TASK_PAUSED,
  HISTORY_EVENT_TYPE_TASK_RESUMED,
  HISTORY_EVENT_TYPE_TASK_COMPLETED
]);
const DEFAULT_DEPARTURE_NOTIFICATION_LEAD_MINUTES = 10;
const DAILY_SUPPORT_ID_VERIFY_SECONDS_BEFORE_START = "verify-seconds-before-start";
const CLUB_AFTER_CHECK_ITEM_LABELS = [
  "① グラウンドで靴の中や靴下の泥や砂をできるだけ落としてきた",
  "② 電柱付近で靴を脱ぎ、砂を落としてから家に入った",
  "③ 玄関に泥汚れがあれば掃き掃除をした",
  "④ 野球バッグを決めた場所へ置いた",
  "⑤ ユニフォーム・靴下の泥を風呂場で落とし、桶に入れた",
  "⑥ 泥や砂で家を汚さないため、頭・体をタオルで拭き、手足の爪を爪ブラシで洗った",
  "⑦ 水筒・弁当箱を出した",
  "⑧ プリントを出し、伝えることは親へ直ちに共有した"
];

const SYNC_SCHEMA_VERSION = 1;
const SYNC_SAVE_DEBOUNCE_MS = 700;
const SYNC_DEBUG = ["localhost", "127.0.0.1"].includes(window.location.hostname);

let localNotificationTestMessage = "";
let notificationChannelDebugMessage = "";
let localNotificationsPluginRef = null;
let ringtonePickerPluginRef = null;
let planningRecurringPickerOpen = false;
let gptImportPanel = { open: false, text: "", preview: null, error: "" };
let planningCollapseState = createPlanningCollapseState();
let localNotificationListenerRegistered = false;
let lastAppliedNotificationSoundConfigHash = "";
let exactAlarmPermissionState = "unknown";
let taskFinishExactAlarmPromptVisible = false;

const NOTIFICATION_SOUND_TARGET_DEPARTURE = "departure";
const NOTIFICATION_SOUND_TARGET_TASK_FINISH = "taskFinish";
const NOTIFICATION_SOUND_TARGET_TASK_RECHECK = "taskRecheck";
const FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START = "freshStart";
const FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE = "bicycle";
const FIXED_NOTIFICATION_SOUND_PRESETS = {
  [FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START]: {
    key: FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START,
    title: "フレッシュスタート",
    rawName: "fresh_start",
    toneType: "alarm"
  },
  [FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE]: {
    key: FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE,
    title: "バイシクル",
    rawName: "bicycle",
    toneType: "alarm"
  }
};
const DEFAULT_FIXED_PRESET_BY_TARGET = {
  [NOTIFICATION_SOUND_TARGET_DEPARTURE]: FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START,
  [NOTIFICATION_SOUND_TARGET_TASK_FINISH]: FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE,
  [NOTIFICATION_SOUND_TARGET_TASK_RECHECK]: FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE
};

function getNotificationSoundTargetPrefix(target) {
  if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) return "departure-alarm";
  if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) return "task-recheck-sound-v2";
  return "task-finish-alarm-v3";
}

function getNotificationSoundFallbackTitle(toneType) {
  return toneType === "alarm" ? "端末の既定アラーム" : "端末の既定通知";
}

function buildNotificationChannelId(target, toneType, uri) {
  const normalizedToneType = toneType === "alarm" ? "alarm" : "notification";
  const fallbackMarker = normalizedToneType === "alarm" ? DEFAULT_ALARM_SOUND_MARKER : DEFAULT_NOTIFICATION_SOUND_MARKER;
  const source = String(uri || fallbackMarker);
  const hash = hashStringToPositiveInt(`${target}::${normalizedToneType}::${source}`).toString(36).slice(0, 8);
  return `${getNotificationSoundTargetPrefix(target)}-${hash || "default"}`;
}

const state = loadState();
lastPersistedContentHash = hashStateContent(state);
trackLastSavedStateMetrics(state);
setupInputGuard();
initializeLocalNotificationTrial();
setupLocalNotificationActionListener();
restorePendingTaskFinishNotification();
restorePendingDepartureNotification();
requestMedicineReminderNotificationRefresh();
render();

window.addEventListener("online", () => {
  if (syncStatus === "offline") {
    syncStatus = syncReady ? "synced" : "syncing";
    requestPassiveRender();
  }
});

window.addEventListener("offline", () => {
  syncStatus = "offline";
  requestPassiveRender();
});

onAuthStateChanged(auth, async (user) => {
  authReady = true;
  authLoading = false;
  authErrorMessage = "";

  if (!user) {
    currentUser = null;
    teardownSyncSession();
    render();
    return;
  }

  currentUser = user;
  replaceState(loadStateForUser(user.uid));
  try {
    await startSyncSessionForUser(user);
  } catch (error) {
    reportFirestoreError("session-init", error);
    syncStatus = navigator.onLine ? "error" : "offline";
    syncOwnerUid = user.uid;
    syncReady = true;
  }
  render();
});

function getTodayKeyJst() {
  const overrideDateKey = normalizeTaskDateKey(daySwitchTestTodayKeyOverride);
  if (overrideDateKey) return overrideDateKey;
  const fmt = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  const parts = fmt.formatToParts(new Date());
  const y = parts.find((p) => p.type === "year").value;
  const m = parts.find((p) => p.type === "month").value;
  const d = parts.find((p) => p.type === "day").value;
  return `${y}-${m}-${d}`;
}

function getNowInJst() {
  const now = new Date();
  const text = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);
  return new Date(`${text.replace(" ", "T")}`);
}

function getTodayDisplayJst() {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(new Date());
}

function createDefaultPlanTimes() {
  return {
    wakeUp: "06:30",
    departure: "07:30",
    returnHome: "18:30",
    studyStart: "19:00"
  };
}

function createPlanningForm() {
  return {
    mode: "add",
    targetId: null,
    taskName: "",
    taskNameChoice: TASK_NAME_NEW,
    customTaskName: "",
    minutesChoice: String(DEFAULT_MINUTES),
    customMinutes: String(DEFAULT_MINUTES),
    content: "",
    submissionTemplateId: SUBMISSION_TEMPLATE_NONE
  };
}

function createPlanningCollapseState() {
  return {
    timeSettings: false,
    belongings: false
  };
}

function isPlanningSectionExpanded(sectionKey) {
  return Boolean(planningCollapseState?.[sectionKey]);
}

function togglePlanningSection(sectionKey) {
  if (!PLANNING_COLLAPSE_SECTION_KEYS.includes(sectionKey)) return;
  planningCollapseState[sectionKey] = !isPlanningSectionExpanded(sectionKey);
}

function renderPlanningCollapsibleSection(sectionKey, title, bodyHtml) {
  const expanded = isPlanningSectionExpanded(sectionKey);
  return `
    <div class="task-card planning-collapsible">
      <button type="button" class="btn-quiet planning-collapse-toggle" data-planning-collapse-toggle="${escapeHtml(sectionKey)}" aria-expanded="${expanded ? "true" : "false"}">
        ${expanded ? "▼" : "▶"} ${escapeHtml(title)}
      </button>
      <div class="${expanded ? "" : "hidden"}" data-planning-collapse-content="${escapeHtml(sectionKey)}">
        ${bodyHtml}
      </div>
    </div>
  `;
}

function createRecurringForm() {
  return {
    mode: "add",
    targetId: null,
    name: "",
    minutes: String(DEFAULT_MINUTES),
    content: "",
    belongings: [],
    belongingInput: "",
    submissionTemplateId: "",
    repeatType: "daily",
    days: [],
    googleSync: false
  };
}

function createHomeworkForm() {
  return {
    mode: "add",
    targetId: null,
    name: "",
    deadlineDate: "",
    content: "",
    homeworkWorkType: HOMEWORK_WORK_TYPE_WITH_WORK,
    googleSync: false,
    done: false,
    submissionTemplateId: STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID
  };
}

function createSubmissionTemplateEditorForm() {
  return {
    templateId: null,
    itemInput: ""
  };
}

function createRunningState() {
  return {
    taskId: null,
    startedAt: null,
    baseSeconds: 0,
    isPaused: false,
    confirmingComplete: false,
    awaitingStartSupportConfirmation: false,
    startSupportId: "",
    alertAtSeconds: null,
    taskFinishNotifyAtMs: null,
    nextAlertKind: "task-finish",
    alerting: false,
    lastAlertTarget: null
  };
}

function createDailySupportByDate() {
  return {};
}

function normalizeDailySupportByDate(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, value]) => {
    const normalizedDateKey = normalizeTaskDateKey(dateKey);
    if (!normalizedDateKey) return;
    const activeSupportId = String(value?.activeSupportId || "").trim();
    if (!activeSupportId) return;
    out[normalizedDateKey] = { activeSupportId };
  });
  return out;
}

function createReviewState() {
  return {
    pendingIds: [],
    index: 0,
    pendingAction: null,
    draftMemo: "",
    resumeFromCarryover: false,
    carryoverSourceDateKey: ""
  };
}

function getCarryoverReviewInfo() {
  const pending = state.previousDayPending;
  if (!pending) return null;
  const prevDateKey = normalizeTaskDateKey(pending.dateKey)
    || normalizeTaskDateKey(pending.summary?.dateKey)
    || "";
  const unfinished = Number(pending.summary?.unfinished || 0);
  if (!prevDateKey || unfinished <= 0) return null;
  return {
    prevDateKey,
    unfinished,
    total: Number(pending.summary?.total || 0)
  };
}

function getCarryoverReviewTaskIds() {
  const carryoverInfo = getCarryoverReviewInfo();
  const prevDateKey = carryoverInfo ? carryoverInfo.prevDateKey : normalizeTaskDateKey(state.review?.carryoverSourceDateKey) || "";
  if (!prevDateKey) return [];
  return getTasksForDate(prevDateKey)
    .filter((task) => task && ["pending", "paused"].includes(task.status))
    .map((task) => task.id);
}

function openCarryoverReviewFlow() {
  const carryoverInfo = getCarryoverReviewInfo();
  const reviewTaskIds = getCarryoverReviewTaskIds();
  const sourceDateKey = carryoverInfo ? carryoverInfo.prevDateKey : normalizeTaskDateKey(state.review?.carryoverSourceDateKey) || "";

  state.review = {
    ...createReviewState(),
    pendingIds: reviewTaskIds,
    index: 0,
    pendingAction: null,
    draftMemo: "",
    resumeFromCarryover: true,
    carryoverSourceDateKey: sourceDateKey
  };
  if (state.review.pendingIds.length === 0 && sourceDateKey) {
    const fallbackTasks = getTasksForDate(sourceDateKey)
      .filter((task) => task && ["pending", "paused"].includes(task.status))
      .map((task) => task.id);
    state.review.pendingIds = fallbackTasks;
  }
  state.phase = "review";
  saveState();
  render();
}

function createDepartureCheckState() {
  return {
    remainingIndices: [],
    completedIndices: [],
    activatedOnce: false,
    belongingChecked: {},
    answerMap: {},
    phoneChecked: false,
    dateKey: normalizeTaskDateKey(getTodayKeyJst()) || getTodayKeyJst(),
    lastAutoPromptAt: 0,
    done: false,
    completedAtMs: 0,
    completedAtTimeLabel: ""
  };
}

function createReturnCheckState() {
  return {
    done: false,
    answers: {
      homeworkStatus: "",
      printStatus: "",
      trouble: "",
      reply: "",
      delayReason: "",
      clubActivityDay: ""
    },
    homeworkAlerts: {},
    reminderPromptTriggered: false,
    reminderDeferred: false,
    reminderVisible: false,
    reminderSnoozeUntil: 0,
    reportText: "",
    copied: false,
    completedAtMs: 0,
    completedAtTimeLabel: ""
  };
}

function createClubAfterCheckState(dateKey = getTodayKeyJst()) {
  return {
    dateKey: normalizeTaskDateKey(dateKey) || getTodayKeyJst(),
    wasClubDay: false,
    checkedItems: CLUB_AFTER_CHECK_ITEM_LABELS.map(() => false),
    done: false,
    completedAtMs: 0,
    completedAtTimeLabel: ""
  };
}

function createHistoryEventsByDate() {
  return {};
}

function createHomeworkCompletionHistoryByDate() {
  return {};
}

function createDepartureNotificationSettings() {
  return {
    leadMinutes: DEFAULT_DEPARTURE_NOTIFICATION_LEAD_MINUTES
  };
}

function createNotificationSoundSettings() {
  const departurePreset = FIXED_NOTIFICATION_SOUND_PRESETS[DEFAULT_FIXED_PRESET_BY_TARGET[NOTIFICATION_SOUND_TARGET_DEPARTURE]];
  const taskFinishPreset = FIXED_NOTIFICATION_SOUND_PRESETS[DEFAULT_FIXED_PRESET_BY_TARGET[NOTIFICATION_SOUND_TARGET_TASK_FINISH]];
  const taskRecheckPreset = FIXED_NOTIFICATION_SOUND_PRESETS[DEFAULT_FIXED_PRESET_BY_TARGET[NOTIFICATION_SOUND_TARGET_TASK_RECHECK]];
  return {
    departure: {
      target: NOTIFICATION_SOUND_TARGET_DEPARTURE,
      uri: departurePreset.rawName,
      title: departurePreset.title,
      toneType: departurePreset.toneType,
      channelId: buildNotificationChannelId(NOTIFICATION_SOUND_TARGET_DEPARTURE, departurePreset.toneType, departurePreset.rawName)
    },
    taskFinish: {
      target: NOTIFICATION_SOUND_TARGET_TASK_FINISH,
      uri: taskFinishPreset.rawName,
      title: taskFinishPreset.title,
      toneType: taskFinishPreset.toneType,
      channelId: buildNotificationChannelId(NOTIFICATION_SOUND_TARGET_TASK_FINISH, taskFinishPreset.toneType, taskFinishPreset.rawName)
    },
    taskRecheck: {
      target: NOTIFICATION_SOUND_TARGET_TASK_RECHECK,
      uri: taskRecheckPreset.rawName,
      title: taskRecheckPreset.title,
      toneType: taskRecheckPreset.toneType,
      channelId: buildNotificationChannelId(NOTIFICATION_SOUND_TARGET_TASK_RECHECK, taskRecheckPreset.toneType, taskRecheckPreset.rawName)
    }
  };
}

function normalizeNotificationSoundEntry(raw, target, fallbackToneType) {
  const toneType = fallbackToneType === "alarm" ? "alarm" : "notification";
  const uri = typeof raw?.uri === "string" ? raw.uri.trim() : "";
  const title = typeof raw?.title === "string" && raw.title.trim()
    ? raw.title.trim()
    : getNotificationSoundFallbackTitle(toneType);
  const storedToneType = raw?.toneType === "alarm" ? "alarm" : raw?.toneType === "notification" ? "notification" : "";
  const storedChannelId = typeof raw?.channelId === "string" ? raw.channelId.trim() : "";
  const isLegacyTaskFinishChannel = target === NOTIFICATION_SOUND_TARGET_TASK_FINISH
    && storedChannelId.startsWith("task-finish-alarm-")
    && !storedChannelId.startsWith("task-finish-alarm-v3-");
  const isLegacyTaskRecheckChannel = target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK
    && storedChannelId.startsWith("task-recheck-sound-")
    && !storedChannelId.startsWith("task-recheck-sound-v2-");
  const shouldReuseStoredChannelId = storedToneType === toneType
    && Boolean(storedChannelId)
    && !isLegacyTaskFinishChannel
    && !isLegacyTaskRecheckChannel;
  const channelId = shouldReuseStoredChannelId
    ? storedChannelId
    : buildNotificationChannelId(target, toneType, uri);
  return {
    target,
    uri,
    title,
    toneType,
    channelId
  };
}

function normalizeNotificationSoundSettings(raw) {
  return {
    departure: normalizeNotificationSoundEntry(raw?.departure, NOTIFICATION_SOUND_TARGET_DEPARTURE, "alarm"),
    taskFinish: normalizeNotificationSoundEntry(raw?.taskFinish, NOTIFICATION_SOUND_TARGET_TASK_FINISH, "alarm"),
    taskRecheck: normalizeNotificationSoundEntry(raw?.taskRecheck, NOTIFICATION_SOUND_TARGET_TASK_RECHECK, "alarm")
  };
}

function createMedicineDoseState() {
  return {
    done: false,
    doneAt: ""
  };
}

function createMedicineReminderState(dateKey = getTodayKeyJst()) {
  return {
    dateKey: normalizeTaskDateKey(dateKey) || getTodayKeyJst(),
    blue: createMedicineDoseState(),
    red: createMedicineDoseState(),
    snoozeUntil: 0,
    forceOpen: false
  };
}

function createInitialState(dateKey, tasks = [], historyEventsByDate = null) {
  return {
    revision: 0,
    dateKey,
    resultTargetDateKey: "",
    phase: "planning",
    navHistory: [],
    homeTaskListExpanded: false,
    executionTaskListExpanded: false,
    homeViewMode: "current",
    homeDisplayDateKey: dateKey,
    previousDayArchive: null,
    pastTasksByDate: {},
    homeReturnPhase: "planning",
    planFor: "today",
    planningTargetDateKey: dateKey,
    planTimes: createDefaultPlanTimes(),
    tasks,
    planningForm: createPlanningForm(),
    submissionTemplates: createDefaultSubmissionTemplates(),
    submissionTemplateEditorForm: createSubmissionTemplateEditorForm(),
    submissionChecklistTarget: null,
    taskNameStats: [],
    recurringPlans: [],
    recurringForm: createRecurringForm(),
    recurringPlansAppliedByDate: {},
    recurringSyncDateKey: null,
    specialTaskChecksByDate: {},
    historyEventsByDate: normalizeHistoryEventsByDate(historyEventsByDate, dateKey),
    homeworkCompletionHistoryByDate: createHomeworkCompletionHistoryByDate(),
    dailySupportByDate: createDailySupportByDate(),
    dailySpecialBelongingsByDate: {},
    planningDailyBelongingInput: "",
    homeworkTasks: [],
    homeworkForm: createHomeworkForm(),
    confirmedPlan: null,
    running: createRunningState(),
    review: createReviewState(),
    departureCheck: createDepartureCheckState(),
    departureNotification: createDepartureNotificationSettings(),
    notificationSoundSettings: createNotificationSoundSettings(),
    medicineReminder: createMedicineReminderState(dateKey),
    returnCheck: createReturnCheckState(),
    clubAfterCheck: createClubAfterCheckState(dateKey),
    goPressedAt: null,
    dayClosed: false,
    reopenedTodayDateKey: "",
    previousDayPending: null,
    lastResultReportText: ""
  };
}

function applyOneTimeCurrentDayReopen(targetState, todayKey = getTodayKeyJst()) {
  return targetState;
}

function createRecurringPlan(name, plannedMinutes, content, repeatType, days, googleSync, belongings = [], submissionTemplateId = SUBMISSION_TEMPLATE_NONE) {
  return {
    id: crypto.randomUUID(),
    name,
    plannedMinutes,
    content,
    belongings: normalizeBelongingsList(belongings),
    repeatType: normalizeRecurringRepeatType(repeatType),
    days: normalizeRepeatDays(days),
    googleSync: Boolean(googleSync),
    submissionTemplateId: normalizeSubmissionTemplateId(submissionTemplateId)
  };
}

function createTask(name, plannedMinutes, content, meta = {}) {
  const targetDateKey = normalizeTaskDateKey(meta.targetDateKey) || normalizeTaskDateKey(meta.recurringDateKey);
  return {
    id: crypto.randomUUID(),
    name,
    plannedMinutes,
    content,
    targetDateKey: targetDateKey || null,
    recurringPlanId: typeof meta.recurringPlanId === "string" ? meta.recurringPlanId : null,
    recurringDateKey: typeof meta.recurringDateKey === "string" ? meta.recurringDateKey : null,
    homeworkId: typeof meta.homeworkId === "string" ? meta.homeworkId : null,
    plannedStartTime: normalizeGptPlannedStartTime(meta.plannedStartTime) || null,
    gptImportId: typeof meta.gptImportId === "string" && meta.gptImportId ? meta.gptImportId : null,
    gptTaskKey: typeof meta.gptTaskKey === "string" && meta.gptTaskKey ? meta.gptTaskKey : null,
    status: "pending",
    actualSeconds: null,
    memo: "",
    closeAction: "",
    submissionTemplateId: normalizeSubmissionTemplateId(meta.submissionTemplateId),
    submissionCheckedItemIds: [],
    submissionChecklistCompleted: false
  };
}

function normalizeTaskDateKey(value) {
  const dateKey = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return "";
  return dateKey;
}

function normalizeTask(task, fallbackDateKey = "") {
  const normalizedRecurringDateKey = normalizeTaskDateKey(task?.recurringDateKey);
  const normalizedTargetDateKey = normalizeTaskDateKey(task?.targetDateKey)
    || normalizedRecurringDateKey
    || normalizeTaskDateKey(fallbackDateKey);
  return {
    id: task.id || crypto.randomUUID(),
    name: String(task.name || ""),
    plannedMinutes: sanitizeMinutes(task.plannedMinutes || DEFAULT_MINUTES),
    content: String(task.content || ""),
    targetDateKey: normalizedTargetDateKey || null,
    recurringPlanId: typeof task.recurringPlanId === "string" ? task.recurringPlanId : null,
    recurringDateKey: normalizedRecurringDateKey || null,
    homeworkId: typeof task.homeworkId === "string" ? task.homeworkId : null,
    plannedStartTime: normalizeGptPlannedStartTime(task.plannedStartTime) || null,
    gptImportId: typeof task.gptImportId === "string" && task.gptImportId ? task.gptImportId : null,
    gptTaskKey: typeof task.gptTaskKey === "string" && task.gptTaskKey ? task.gptTaskKey : null,
    status: ["pending", "paused", "done", "deferred", "discarded"].includes(task.status) ? task.status : "pending",
    actualSeconds: typeof task.actualSeconds === "number" ? task.actualSeconds : null,
    memo: String(task.memo || ""),
    closeAction: String(task.closeAction || ""),
    submissionTemplateId: normalizeSubmissionTemplateId(task.submissionTemplateId),
    submissionCheckedItemIds: normalizeSubmissionCheckedItemIds(task.submissionCheckedItemIds),
    submissionChecklistCompleted: Boolean(task.submissionChecklistCompleted)
  };
}

function isTaskExecutionCandidate(task) {
  if (!task) return false;
  return task.status === "pending" || task.status === "paused";
}

function normalizeRunningStateWithTasks(tasks, running) {
  const list = Array.isArray(tasks) ? tasks : [];
  const normalizedRunning = { ...createRunningState(), ...(running || {}) };
  const runningTaskId = String(normalizedRunning.taskId || "").trim();
  if (!runningTaskId) return { tasks: list, running: normalizedRunning };

  const runningTask = list.find((task) => task.id === runningTaskId);
  if (!runningTask) {
    return { tasks: list, running: createRunningState() };
  }

  if (normalizedRunning.isPaused) {
    if (isTaskExecutionCandidate(runningTask)) {
      runningTask.status = "paused";
    }
    return { tasks: list, running: createRunningState() };
  }

  if (runningTask.status === "done" || runningTask.status === "deferred" || runningTask.status === "discarded") {
    return { tasks: list, running: createRunningState() };
  }

  if (runningTask.status === "paused") {
    runningTask.status = "pending";
  }

  normalizedRunning.isPaused = false;
  return { tasks: list, running: normalizedRunning };
}

function normalizeTaskNameStats(rawStats) {
  if (!Array.isArray(rawStats)) return [];
  return rawStats
    .filter((item) => item && typeof item.name === "string" && item.name.trim())
    .map((item) => ({
      name: item.name.trim(),
      count: Math.max(0, Number(item.count) || 0),
      lastUsedAt: typeof item.lastUsedAt === "number" ? item.lastUsedAt : 0
    }));
}

function normalizeRecurringDays(rawDays) {
  const list = Array.isArray(rawDays) ? rawDays : [];
  const normalized = list
    .map((d) => String(d || "").toLowerCase())
    .filter((d) => RECURRING_DAY_KEYS.includes(d));
  if (normalized.includes("daily")) return ["daily"];
  const unique = [];
  normalized.forEach((d) => {
    if (!unique.includes(d)) unique.push(d);
  });
  return unique;
}

function normalizeRecurringRepeatType(value) {
  return String(value || "daily") === "weekday" ? "weekday" : "daily";
}

function normalizeRepeatType(value) {
  const v = String(value || "none");
  if (v === "daily" || v === "weekday" || v === "none") return v;
  return "none";
}

function normalizeRepeatDays(rawDays) {
  const weekdayKeys = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  if (!Array.isArray(rawDays)) return [];
  const out = [];
  rawDays.forEach((d) => {
    const key = String(d || "").toLowerCase();
    if (weekdayKeys.includes(key) && !out.includes(key)) out.push(key);
  });
  return out;
}

function normalizeDeadlineType(value) {
  return String(value || "none") === "date" ? "date" : "none";
}

function normalizeDeadlineDate(value) {
  const text = String(value || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

function normalizeBelongingName(value) {
  return String(value || "").trim();
}

function normalizeBelongingsList(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  raw.forEach((item) => {
    const name = normalizeBelongingName(item);
    if (!name) return;
    if (!out.includes(name)) out.push(name);
  });
  return out;
}

function normalizeDailySpecialBelongingsMap(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, list]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    const normalized = normalizeBelongingsList(list);
    if (normalized.length > 0) {
      out[dateKey] = normalized;
    }
  });
  return out;
}

function normalizeRecurringPlansAppliedByDate(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, applied]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    if (applied === true) out[dateKey] = true;
  });
  return out;
}

function normalizeSpecialTaskChecksByDate(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, value]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    if (!value || typeof value !== "object") return;
    const normalized = {};
    Object.entries(value).forEach(([key, checked]) => {
      if (typeof key !== "string" || !key.trim()) return;
      if (key === "clubActivity") {
        if (checked === "club-ready" || checked === "club-none") normalized[key] = checked;
        return;
      }
      if (key.startsWith("subject:")) {
        normalized[key] = ["pending", "done", "not-needed"].includes(checked)
          ? checked
          : checked === true ? "done" : "pending";
        return;
      }
      normalized[key] = Boolean(checked);
    });
    if (Object.keys(normalized).length > 0) out[dateKey] = normalized;
  });
  return out;
}

function normalizeCheckTimingByDate(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, value]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !value || typeof value !== "object") return;
    const normalizedEntries = {};
    Object.entries(value).forEach(([kind, timing]) => {
      if (typeof kind !== "string" || !kind.trim() || !timing || typeof timing !== "object") return;
      const startedAtMs = Number(timing.startedAtMs || timing.firstActionAtMs || 0);
      const firstActionAtMs = Number(timing.firstActionAtMs || timing.startedAtMs || 0);
      const lastActionAtMs = Number(timing.lastActionAtMs || timing.completedAtMs || 0);
      const completedAtMs = Number(timing.completedAtMs || 0);
      const durationMs = Number.isFinite(Number(timing.durationMs)) && Number(timing.durationMs) >= 0
        ? Number(timing.durationMs)
        : (firstActionAtMs > 0 && lastActionAtMs > 0 ? Math.max(0, lastActionAtMs - firstActionAtMs) : 0);
      normalizedEntries[kind] = {
        startedAtMs: Number.isFinite(startedAtMs) && startedAtMs > 0 ? startedAtMs : 0,
        firstActionAtMs: Number.isFinite(firstActionAtMs) && firstActionAtMs > 0 ? firstActionAtMs : 0,
        lastActionAtMs: Number.isFinite(lastActionAtMs) && lastActionAtMs > 0 ? lastActionAtMs : 0,
        completedAtMs: Number.isFinite(completedAtMs) && completedAtMs > 0 ? completedAtMs : 0,
        durationMs: Number.isFinite(durationMs) ? Math.max(0, Math.floor(durationMs)) : 0
      };
    });
    if (Object.keys(normalizedEntries).length > 0) out[dateKey] = normalizedEntries;
  });
  return out;
}

function getCheckTimingForDate(dateKey, kind) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  if (!state.checkTimingByDate || typeof state.checkTimingByDate !== "object") {
    state.checkTimingByDate = {};
  }
  if (!state.checkTimingByDate[normalizedDateKey] || typeof state.checkTimingByDate[normalizedDateKey] !== "object") {
    state.checkTimingByDate[normalizedDateKey] = {};
  }
  const entry = state.checkTimingByDate[normalizedDateKey][kind] || {};
  state.checkTimingByDate[normalizedDateKey][kind] = entry;
  return entry;
}

function beginCheckTiming(dateKey, kind, nowMs = Date.now()) {
  const entry = getCheckTimingForDate(dateKey, kind);
  if (!Number.isFinite(Number(entry.startedAtMs)) || Number(entry.startedAtMs) <= 0) {
    entry.startedAtMs = nowMs;
  }
  if (!Number.isFinite(Number(entry.firstActionAtMs)) || Number(entry.firstActionAtMs) <= 0) {
    entry.firstActionAtMs = nowMs;
  }
  if (!Number.isFinite(Number(entry.lastActionAtMs)) || Number(entry.lastActionAtMs) <= 0) {
    entry.lastActionAtMs = nowMs;
  }
  entry.durationMs = Math.max(0, Number(entry.durationMs || 0));
  return entry;
}

function touchCheckTiming(dateKey, kind, nowMs = Date.now()) {
  const entry = beginCheckTiming(dateKey, kind, nowMs);
  entry.lastActionAtMs = nowMs;
  if (Number(entry.firstActionAtMs || 0) <= 0 || Number(entry.firstActionAtMs) > nowMs) {
    entry.firstActionAtMs = nowMs;
  }
  entry.durationMs = Math.max(0, Number(entry.lastActionAtMs || 0) - Number(entry.firstActionAtMs || 0));
  return entry;
}

function finalizeCheckTiming(dateKey, kind, nowMs = Date.now()) {
  const entry = touchCheckTiming(dateKey, kind, nowMs);
  entry.completedAtMs = nowMs;
  if (Number(entry.firstActionAtMs || 0) > 0 && Number(entry.lastActionAtMs || 0) > 0) {
    entry.durationMs = Math.max(0, Number(entry.lastActionAtMs || 0) - Number(entry.firstActionAtMs || 0));
  }
  return entry;
}

function formatCheckDurationLabel(durationMs) {
  const totalMilliseconds = Number(durationMs) || 0;
  if (!Number.isFinite(totalMilliseconds) || totalMilliseconds <= 0) return "";
  const totalSeconds = Math.max(0, Math.round(totalMilliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}時間${minutes}分${seconds}秒`;
  }
  if (minutes > 0) {
    return `${minutes}分${seconds}秒`;
  }
  return `${seconds}秒`;
}

function getCheckDurationForDate(dateKey, kind) {
  const targetDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const entry = getCheckTimingForDate(targetDateKey, kind);
  const durationMs = Number(entry?.durationMs || 0);
  if (Number.isFinite(durationMs) && durationMs > 0) return durationMs;
  const first = Number(entry?.firstActionAtMs || 0);
  const last = Number(entry?.lastActionAtMs || entry?.completedAtMs || 0);
  if (first > 0 && last > 0) return Math.max(0, last - first);
  return 0;
}

function collectAppliedRecurringDatesFromTasks(tasks) {
  if (!Array.isArray(tasks)) return {};
  const out = {};
  tasks.forEach((task) => {
    const dateKey = String(task?.recurringDateKey || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    out[dateKey] = true;
  });
  return out;
}

function normalizeRecurringPlan(item) {
  const normalizedDays = normalizeRecurringDays(item?.days);
  const migratedType = normalizedDays.includes("daily") ? "daily" : "weekday";
  return {
    id: item?.id || crypto.randomUUID(),
    name: String(item?.name || "").trim(),
    plannedMinutes: sanitizeMinutes(item?.plannedMinutes || DEFAULT_MINUTES),
    content: String(item?.content || "").trim(),
    belongings: normalizeBelongingsList(item?.belongings),
    repeatType: normalizeRecurringRepeatType(item?.repeatType || migratedType),
    days: normalizeRepeatDays(normalizedDays),
    googleSync: Boolean(item?.googleSync),
    submissionTemplateId: normalizeSubmissionTemplateId(item?.submissionTemplateId)
  };
}

function normalizeRecurringPlans(rawPlans) {
  if (!Array.isArray(rawPlans)) return [];
  return rawPlans
    .map(normalizeRecurringPlan)
    .filter((p) => p.name && p.content && (p.repeatType === "daily" || p.days.length > 0));
}

function createDefaultSubmissionTemplates() {
  return DEFAULT_SUBMISSION_TEMPLATES.map((template) => ({
    id: template.id,
    name: template.name,
    items: template.items.map((item) => ({ id: item.id, label: item.label }))
  }));
}

function normalizeSubmissionTemplateId(value) {
  if (typeof value !== "string") return SUBMISSION_TEMPLATE_NONE;
  return value;
}

function normalizeHomeworkWorkType(value) {
  return value === HOMEWORK_WORK_TYPE_NO_WORK ? HOMEWORK_WORK_TYPE_NO_WORK : HOMEWORK_WORK_TYPE_WITH_WORK;
}

function normalizeSubmissionCheckedItemIds(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  raw.forEach((id) => {
    const text = String(id || "").trim();
    if (!text) return;
    if (!out.includes(text)) out.push(text);
  });
  return out;
}

function normalizeSubmissionTemplateItem(rawItem) {
  const id = String(rawItem?.id || crypto.randomUUID());
  const label = String(rawItem?.label || "").trim();
  return { id, label };
}

function normalizeSubmissionTemplate(rawTemplate) {
  const id = String(rawTemplate?.id || crypto.randomUUID());
  const name = String(rawTemplate?.name || "").trim();
  const items = Array.isArray(rawTemplate?.items)
    ? rawTemplate.items.map(normalizeSubmissionTemplateItem).filter((item) => item.label)
    : [];
  return { id, name, items };
}

function normalizeSubmissionTemplates(rawTemplates) {
  const base = Array.isArray(rawTemplates) ? rawTemplates : createDefaultSubmissionTemplates();
  const normalized = base
    .map(normalizeSubmissionTemplate)
    .filter((template) => template.name);
  const fallback = createDefaultSubmissionTemplates();
  if (normalized.length === 0) return fallback;
  const requiredTemplateIds = [STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID, NO_HOMEWORK_SUBMISSION_TEMPLATE_ID];
  requiredTemplateIds.forEach((templateId) => {
    const exists = normalized.some((template) => template.id === templateId);
    if (exists) return;
    const fallbackTemplate = fallback.find((template) => template.id === templateId);
    if (fallbackTemplate) normalized.push(fallbackTemplate);
  });
  return normalized;
}

function normalizeSubmissionTemplateEditorForm(raw) {
  const base = { ...createSubmissionTemplateEditorForm(), ...(raw || {}) };
  base.templateId = typeof base.templateId === "string" ? base.templateId : null;
  base.itemInput = String(base.itemInput || "");
  return base;
}

function normalizeSubmissionChecklistTarget(raw) {
  if (!raw || typeof raw !== "object") return null;
  const targetType = raw.targetType === "homework" ? "homework" : raw.targetType === "task" ? "task" : "";
  const targetId = String(raw.targetId || "");
  if (!targetType || !targetId) return null;
  return {
    targetType,
    targetId,
    returnPhase: String(raw.returnPhase || "")
  };
}

function normalizeHomeworkSubmissionItemEvents(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      const itemId = String(entry?.itemId || "").trim();
      const itemLabelSnapshot = String(entry?.itemLabelSnapshot || "").trim();
      const templateNameSnapshot = String(entry?.templateNameSnapshot || "").trim();
      const homeworkNameSnapshot = String(entry?.homeworkNameSnapshot || "").trim();
      const completedAtMs = Number(entry?.completedAtMs);
      if (!itemId || !itemLabelSnapshot || !templateNameSnapshot) return null;
      if (!Number.isFinite(completedAtMs) || completedAtMs <= 0) return null;
      return {
        itemId,
        itemLabelSnapshot,
        templateNameSnapshot,
        homeworkNameSnapshot,
        completedAtMs: Math.floor(completedAtMs)
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.completedAtMs || 0) - (b.completedAtMs || 0));
}

function normalizeHomeworkTask(item) {
  const homeworkWorkType = normalizeHomeworkWorkType(item?.homeworkWorkType);
  const normalizedSubmissionTemplateId = normalizeSubmissionTemplateId(item?.submissionTemplateId)
    || (homeworkWorkType === HOMEWORK_WORK_TYPE_NO_WORK
      ? NO_HOMEWORK_SUBMISSION_TEMPLATE_ID
      : STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID);
  const createdAtMs = Number(item?.createdAtMs);
  const completedAtMs = Number(item?.completedAtMs);
  return {
    id: item?.id || crypto.randomUUID(),
    name: String(item?.name || "").trim(),
    deadlineDate: normalizeDeadlineDate(item?.deadlineDate),
    content: String(item?.content || "").trim(),
    homeworkWorkType,
    googleSync: Boolean(item?.googleSync),
    done: Boolean(item?.done),
    submissionTemplateId: normalizedSubmissionTemplateId,
    submissionCheckedItemIds: normalizeSubmissionCheckedItemIds(item?.submissionCheckedItemIds),
    submissionChecklistCompleted: Boolean(item?.submissionChecklistCompleted),
    submissionItemCompletionEvents: normalizeHomeworkSubmissionItemEvents(item?.submissionItemCompletionEvents),
    createdAtMs: Number.isFinite(createdAtMs) && createdAtMs > 0 ? Math.floor(createdAtMs) : 0,
    completedAtMs: Number.isFinite(completedAtMs) && completedAtMs > 0 ? Math.floor(completedAtMs) : 0,
    actionNoSuppressedDateKey: normalizeTaskDateKey(item?.actionNoSuppressedDateKey) || "",
    actionHistory: Array.isArray(item?.actionHistory)
      ? item.actionHistory.map((entry) => ({
        at: typeof entry?.at === "number" ? entry.at : 0,
        result: entry?.result === "no" ? "no" : "yes",
        reason: String(entry?.reason || "")
      }))
      : []
  };
}

function normalizeHomeworkTasks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(normalizeHomeworkTask)
    .filter((item) => item.name && item.deadlineDate);
}

function shouldShowContentAssistConfirm(content, itemName = "") {
  const text = String(content || "").trim();
  if (!text) return true;
  if (CONTENT_ASSIST_EXACT_MATCH_WORDS.has(text)) return true;
  const normalizedItemName = String(itemName || "").trim();
  if (normalizedItemName && text === normalizedItemName) return true;
  return false;
}

function showContentAssistConfirmDialog() {
  return new Promise((resolve) => {
    document.getElementById("contentAssistConfirmOverlay")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "contentAssistConfirmOverlay";
    overlay.className = "app-modal-overlay";
    overlay.innerHTML = `
      <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="contentAssistConfirmTitle">
        <h3 id="contentAssistConfirmTitle">内容の確認</h3>
        <p>
          この内容で保存しますか？
        </p>
        <p>
          あとで見返したときに、<br />
          何をするのか分かりますか？
        </p>
        <p>
          教材名、ページ、問題番号、やることなどを<br />
          少し足すと分かりやすくなります。
        </p>
        <p>
          例）<br />
          ・新中学問題集 p54～59<br />
          ・学校プリント No.3<br />
          ・理科レポートを先生へ提出する
        </p>
        <div class="btn-row split compact-stack app-modal-actions">
          <button id="contentAssistSaveAnywayBtn" class="btn-main" type="button">このまま保存</button>
          <button id="contentAssistReviseBtn" class="btn-quiet" type="button">修正する</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = (result) => {
      overlay.remove();
      resolve(result);
    };

    document.getElementById("contentAssistSaveAnywayBtn")?.addEventListener("click", () => close(true));
    document.getElementById("contentAssistReviseBtn")?.addEventListener("click", () => close(false));
  });
}

async function confirmContentAssistIfNeeded(content, itemName = "") {
  if (!shouldShowContentAssistConfirm(content, itemName)) return true;
  return showContentAssistConfirmDialog();
}

function getTaskDateKeyForUnfinishedCheck(task) {
  return normalizeTaskDateKey(task?.targetDateKey) || normalizeTaskDateKey(task?.recurringDateKey);
}

function isTaskTargetOnOrBefore(task, boundaryDateKey) {
  const boundaryDayNumber = getDateKeyDayNumber(boundaryDateKey);
  const taskDateKey = getTaskDateKeyForUnfinishedCheck(task);
  const taskDayNumber = getDateKeyDayNumber(taskDateKey);
  if (boundaryDayNumber === null || taskDayNumber === null) return false;
  return taskDayNumber <= boundaryDayNumber;
}

function buildCarryoverTasks(previousState, nextDateKey) {
  if (!previousState || !Array.isArray(previousState.tasks)) return [];
  const previousDateKey = normalizeTaskDateKey(previousState.dateKey);
  return previousState.tasks
    .map((task) => normalizeTask(task, previousDateKey))
    .filter((task) => task && task.status === "deferred" && isTaskTargetOnOrBefore(task, previousDateKey))
    .map((task) => createTask(
      String(task.name || "").trim(),
      sanitizeMinutes(task.plannedMinutes),
      String(task.content || "").trim(),
      {
        targetDateKey: nextDateKey,
        submissionTemplateId: task.submissionTemplateId
      }
    ));
}

function buildNextDateTasks(previousState, nextDateKey) {
  if (!previousState || !Array.isArray(previousState.tasks)) return [];
  const previousDateKey = normalizeTaskDateKey(previousState.dateKey);
  const nextDayNumber = getDateKeyDayNumber(nextDateKey);
  const normalized = previousState.tasks.map((task) => normalizeTask(task, previousDateKey));
  const keepTargets = normalized.filter((task) => {
    const taskDayNumber = getDateKeyDayNumber(task.targetDateKey);
    if (taskDayNumber === null || nextDayNumber === null) return false;
    return taskDayNumber >= nextDayNumber;
  });
  return [...keepTargets, ...buildCarryoverTasks(previousState, nextDateKey)];
}

function buildCarryoverHomeworkTasks(previousState) {
  if (!previousState || !Array.isArray(previousState.homeworkTasks)) return [];
  return previousState.homeworkTasks
    .filter((item) => item && item.done !== true)
    .map((item) => structuredClone(item));
}

function createPreviousDayReport(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  return {
    dateKey: normalizedDateKey,
    medicineReminder: createMedicineReminderState(normalizedDateKey),
    delayReason: "",
    improvement: "",
    completed: false,
    completionType: "normal",
    completedAtMs: 0
  };
}

function normalizePreviousDayReport(raw, fallbackDateKey = getTodayKeyJst()) {
  const fallback = createPreviousDayReport(fallbackDateKey);
  const base = { ...fallback, ...(raw || {}) };
  const dateKey = normalizeTaskDateKey(base.dateKey) || normalizeTaskDateKey(fallbackDateKey) || getTodayKeyJst();
  base.dateKey = dateKey;
  base.medicineReminder = normalizeMedicineReminderState(base.medicineReminder, dateKey);
  base.delayReason = ["sleep", "schedule", "health", "forget", "other", "none"].includes(base.delayReason)
    ? base.delayReason
    : "";
  base.improvement = String(base.improvement || "").trim();
  base.completed = Boolean(base.completed);
  base.completionType = base.completionType === "overdue" ? "overdue" : "normal";
  base.completedAtMs = Number.isFinite(Number(base.completedAtMs)) ? Math.max(0, Number(base.completedAtMs)) : 0;
  return base;
}

function getDateKeyDeltaDays(startDateKey, endDateKey) {
  const start = new Date(`${startDateKey}T00:00:00+09:00`);
  const end = new Date(`${endDateKey}T00:00:00+09:00`);
  return Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
}

function isPreviousDayReportInScope(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  if (!normalizedDateKey) return false;
  const todayKey = getTodayKeyJst();
  const delta = getDateKeyDeltaDays(normalizedDateKey, todayKey);
  return delta >= 0 && delta <= 1;
}

function isPreviousDayReportExcluded(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  if (!normalizedDateKey) return true;
  if (!isPreviousDayReportInScope(normalizedDateKey)) return true;
  if (getWeekdayKeyByDateKey(normalizedDateKey) === "sun") return true;
  if (isJapaneseHolidayDateKey(normalizedDateKey)) return true;
  const skipMap = state.specialTaskChecksByDate?.[normalizedDateKey] || {};
  if (Boolean(skipMap.specialSchedule)) return true;
  return false;
}

function getPreviousDayReportState(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const pending = state.previousDayPending;
  const report = pending && normalizeTaskDateKey(pending.dateKey) === normalizedDateKey
    ? normalizePreviousDayReport(pending.report, normalizedDateKey)
    : normalizePreviousDayReport(null, normalizedDateKey);
  if (pending && normalizeTaskDateKey(pending.dateKey) === normalizedDateKey) {
    pending.report = report;
  }
  return report;
}

function shouldShowPreviousDayReportWarning() {
  if (!state.previousDayPending) return false;
  const dateKey = normalizeTaskDateKey(state.previousDayPending.dateKey);
  if (!dateKey || isPreviousDayReportExcluded(dateKey)) return false;
  const report = getPreviousDayReportState(dateKey);
  if (report.completed) return false;
  const summary = state.previousDayPending?.summary || {};
  if (Number(summary.unfinished || 0) <= 0) return false;
  return true;
}

function resolvePreviousDayReportCompletionType(report, summary = null) {
  const unfinishedCount = Number(summary?.unfinished || 0);
  const delayReason = String(report?.delayReason || "").trim();
  return unfinishedCount > 0 && delayReason ? "overdue" : "normal";
}

function resolvePlanTimesForDateRollover(previousState, todayKey = getTodayKeyJst()) {
  const defaults = createDefaultPlanTimes();
  if (!previousState || typeof previousState !== "object") return defaults;

  const normalizedTodayKey = normalizeTaskDateKey(todayKey);
  if (!normalizedTodayKey) return defaults;

  const planningTargetDateKey = normalizeTaskDateKey(previousState.planningTargetDateKey);
  const confirmedTargetDateKey = normalizeTaskDateKey(previousState?.confirmedPlan?.targetDateKey);
  const hasTomorrowContext = planningTargetDateKey === normalizedTodayKey
    || confirmedTargetDateKey === normalizedTodayKey;
  if (!hasTomorrowContext) return defaults;

  const sourcePlanTimes = confirmedTargetDateKey === normalizedTodayKey
    ? previousState?.confirmedPlan?.planTimes
    : previousState.planTimes;
  const rawWakeUp = String(sourcePlanTimes?.wakeUp || "").trim();
  const rawDeparture = String(sourcePlanTimes?.departure || "").trim();
  const rawReturnHome = String(sourcePlanTimes?.returnHome || "").trim();
  const rawStudyStart = String(sourcePlanTimes?.studyStart || "").trim();

  const isValidTime = (value) => /^\d{2}:\d{2}$/.test(value);

  return {
    wakeUp: isValidTime(rawWakeUp) ? rawWakeUp : defaults.wakeUp,
    departure: rawDeparture === "none"
      ? "none"
      : (isValidTime(rawDeparture) ? rawDeparture : defaults.departure),
    returnHome: rawReturnHome === "none"
      ? "none"
      : (isValidTime(rawReturnHome) ? rawReturnHome : defaults.returnHome),
    studyStart: isValidTime(rawStudyStart) ? rawStudyStart : defaults.studyStart
  };
}

function loadStateForUser(uid = currentUser?.uid || "") {
  const todayKey = getTodayKeyJst();
  todayLabel.textContent = `本日：${getTodayDisplayJst()}`;

  try {
    const storageKey = getUserLocalStorageStateKey(uid);
    const raw = uid ? localStorage.getItem(storageKey) : null;
    localBootRawExisted = Boolean(raw);
    localBootOwnerUid = uid && raw ? String(uid) : "";
    if (!raw) return createInitialState(todayKey);

    const parsed = JSON.parse(raw);
    if (!parsed) return createInitialState(todayKey);
    localBootHasValidData = true;

    if (parsed.dateKey !== todayKey) {
      const nextState = createInitialState(todayKey, buildNextDateTasks(parsed, todayKey), parsed.historyEventsByDate);
      nextState.pastTasksByDate = prunePastTasksByDate(parsed.pastTasksByDate, todayKey, 5);
      nextState.revision = normalizeStateRevision(parsed.revision);
      nextState.planFor = "today";
      nextState.planTimes = resolvePlanTimesForDateRollover(parsed, todayKey);
      nextState.homeDisplayDateKey = todayKey;
      nextState.planningTargetDateKey = todayKey;
      nextState.goPressedAt = null;
      nextState.dayClosed = false;
      nextState.homeworkTasks = buildCarryoverHomeworkTasks(parsed);
      nextState.homeworkCompletionHistoryByDate = pruneHomeworkCompletionHistoryByDate(parsed.homeworkCompletionHistoryByDate, todayKey, 7);
      nextState.taskNameStats = normalizeTaskNameStats(parsed.taskNameStats);
      nextState.recurringPlans = normalizeRecurringPlans(parsed.recurringPlans);
      const summary = buildPastDaySummary(parsed);
      const priorReport = normalizePreviousDayReport(parsed.previousDayPending?.report || parsed.previousDayReport, parsed.dateKey);
      const shouldKeepPreviousDayFlag = parsed.goPressedAt && !parsed.dayClosed && summary.total > 0 && !isPreviousDayReportExcluded(parsed.dateKey);
      if (shouldKeepPreviousDayFlag) {
        nextState.previousDayPending = {
          dateKey: parsed.dateKey,
          summary,
          report: priorReport
        };
        if (!priorReport.completed) {
          nextState.phase = "previousDayEnd";
        }
      }
      return applyOneTimeCurrentDayReopen(nextState, todayKey);
    }

    const safe = {
      ...createInitialState(todayKey),
      ...parsed,
      dateKey: todayKey
    };

    safe.revision = normalizeStateRevision(safe.revision);
    safe.resultTargetDateKey = normalizeTaskDateKey(safe.resultTargetDateKey) || "";
    safe.phase = [
      "home", "completionHistory", "planning", "planConfirm", "planReport", "executionList", "execution", "review", "result",
      "departureCheck", "returnCheck", "returnReport", "clubAfterCheck", "clubAfterCheckConfirm", "dayEnd", "previousDayEnd", "settings", "recurringList", "recurringEdit", "homeworkList", "homeworkWorkType", "homeworkEdit", "submissionTemplateList", "submissionTemplateEdit"
    ].includes(safe.phase) ? safe.phase : "planning";
    safe.navHistory = Array.isArray(safe.navHistory) ? safe.navHistory : [];
    safe.homeTaskListExpanded = Boolean(safe.homeTaskListExpanded);
    safe.executionTaskListExpanded = Boolean(safe.executionTaskListExpanded);
    safe.homeViewMode = "current";
    safe.homeDisplayDateKey = normalizeTaskDateKey(safe.homeDisplayDateKey) || todayKey;
    safe.previousDayArchive = normalizePreviousDayArchive(safe.previousDayArchive);
    safe.pastTasksByDate = prunePastTasksByDate(safe.pastTasksByDate, todayKey, 5);
    safe.homeReturnPhase = [
      "completionHistory", "planning", "planConfirm", "planReport", "executionList", "execution", "review", "result", "departureCheck", "returnCheck", "returnReport", "clubAfterCheck", "clubAfterCheckConfirm", "dayEnd", "submissionTemplateList", "submissionTemplateEdit"
    ].includes(safe.homeReturnPhase) ? safe.homeReturnPhase : "planning";
    safe.planFor = safe.planFor === "today" ? "today" : "tomorrow";
    safe.planningTargetDateKey = normalizeTaskDateKey(safe.planningTargetDateKey) || safe.homeDisplayDateKey || todayKey;
    safe.planTimes = { ...createDefaultPlanTimes(), ...(safe.planTimes || {}) };
    safe.tasks = Array.isArray(safe.tasks) ? safe.tasks.map((task) => normalizeTask(task, todayKey)) : [];
    safe.planningForm = normalizePlanningForm(safe.planningForm);
    safe.submissionTemplates = normalizeSubmissionTemplates(safe.submissionTemplates);
    safe.submissionTemplateEditorForm = normalizeSubmissionTemplateEditorForm(safe.submissionTemplateEditorForm);
    safe.submissionChecklistTarget = normalizeSubmissionChecklistTarget(safe.submissionChecklistTarget);
    safe.taskNameStats = normalizeTaskNameStats(safe.taskNameStats);
    safe.recurringPlans = normalizeRecurringPlans(safe.recurringPlans);
    safe.recurringForm = normalizeRecurringForm(safe.recurringForm);
    safe.recurringPlansAppliedByDate = {
      ...normalizeRecurringPlansAppliedByDate(safe.recurringPlansAppliedByDate),
      ...collectAppliedRecurringDatesFromTasks(safe.tasks)
    };
    if (typeof safe.recurringSyncDateKey === "string" && !safe.recurringPlansAppliedByDate[safe.recurringSyncDateKey]) {
      safe.recurringPlansAppliedByDate[safe.recurringSyncDateKey] = true;
    }
    safe.specialTaskChecksByDate = normalizeSpecialTaskChecksByDate(safe.specialTaskChecksByDate);
    safe.recurringSyncDateKey = typeof safe.recurringSyncDateKey === "string" ? safe.recurringSyncDateKey : null;
    safe.historyEventsByDate = normalizeHistoryEventsByDate(safe.historyEventsByDate, todayKey);
    safe.homeworkCompletionHistoryByDate = pruneHomeworkCompletionHistoryByDate(safe.homeworkCompletionHistoryByDate, todayKey, 7);
    safe.dailySupportByDate = normalizeDailySupportByDate(safe.dailySupportByDate);
    safe.dailySpecialBelongingsByDate = normalizeDailySpecialBelongingsMap(safe.dailySpecialBelongingsByDate);
    safe.planningDailyBelongingInput = String(safe.planningDailyBelongingInput || "");
    safe.homeworkTasks = normalizeHomeworkTasks(safe.homeworkTasks);
    safe.homeworkForm = normalizeHomeworkForm(safe.homeworkForm);
    safe.running = { ...createRunningState(), ...(safe.running || {}) };
    const normalizedRunningState = normalizeRunningStateWithTasks(safe.tasks, safe.running);
    safe.tasks = normalizedRunningState.tasks;
    safe.running = normalizedRunningState.running;
    safe.review = { ...createReviewState(), ...(safe.review || {}) };
    safe.departureCheck = normalizeDepartureCheckState(safe.departureCheck);
    safe.checkTimingByDate = normalizeCheckTimingByDate(safe.checkTimingByDate);
    safe.departureNotification = normalizeDepartureNotificationSettings(safe.departureNotification);
    safe.notificationSoundSettings = normalizeNotificationSoundSettings(safe.notificationSoundSettings);
    safe.medicineReminder = normalizeMedicineReminderState(safe.medicineReminder, todayKey);
    safe.returnCheck = normalizeReturnCheckState(safe.returnCheck);
    safe.clubAfterCheck = normalizeClubAfterCheckState(safe.clubAfterCheck, todayKey);
    safe.confirmedPlan = normalizeConfirmedPlan(safe.confirmedPlan);
    safe.previousDayPending = safe.previousDayPending && typeof safe.previousDayPending === "object"
      ? {
        ...safe.previousDayPending,
        report: normalizePreviousDayReport(safe.previousDayPending.report, safe.previousDayPending.dateKey || todayKey)
      }
      : null;
    safe.dayClosed = Boolean(safe.dayClosed);
    safe.lastResultReportText = String(safe.lastResultReportText || "");

    safe.reopenedTodayDateKey = normalizeTaskDateKey(safe.reopenedTodayDateKey) || "";
    return applyOneTimeCurrentDayReopen(safe, todayKey);
  } catch (_) {
    localBootHasValidData = false;
    return createInitialState(todayKey);
  }
}

function loadState() {
  return loadStateForUser(currentUser?.uid || "");
}

function buildPastDaySummary(prev) {
  const prevDateKey = normalizeTaskDateKey(prev?.dateKey);
  const tasks = Array.isArray(prev?.tasks)
    ? prev.tasks
      .map((task) => normalizeTask(task, prevDateKey))
      .filter((task) => isTaskTargetOnOrBefore(task, prevDateKey))
    : [];
  const done = tasks.filter((t) => t.status === "done").length;
  const total = tasks.length;
  const planned = tasks.reduce((sum, t) => sum + (Number(t.plannedMinutes) || 0), 0);
  const actual = tasks.reduce((sum, t) => sum + secondsToMinutes(t.actualSeconds), 0);
  return {
    total,
    done,
    unfinished: total - done,
    planned,
    actual,
    dateKey: prev.dateKey
  };
}

function normalizePlanningForm(raw) {
  const base = { ...createPlanningForm(), ...(raw || {}) };
  base.mode = base.mode === "edit" ? "edit" : "add";
  base.targetId = base.targetId || null;
  base.taskNameChoice = typeof base.taskNameChoice === "string" ? base.taskNameChoice : TASK_NAME_NEW;
  base.customTaskName = String(base.customTaskName || "");
  base.taskName = String(base.taskName || "");
  if (!base.taskName.trim()) {
    base.taskName = base.taskNameChoice === TASK_NAME_NEW
      ? base.customTaskName
      : String(base.taskNameChoice || "");
  }
  base.minutesChoice = typeof base.minutesChoice === "string" ? base.minutesChoice : String(DEFAULT_MINUTES);
  base.customMinutes = String(base.customMinutes || base.minutesChoice || DEFAULT_MINUTES);
  base.content = String(base.content || "");
  base.submissionTemplateId = SUBMISSION_TEMPLATE_NONE;
  delete base.repeatType;
  delete base.repeatDays;
  delete base.deadlineType;
  delete base.deadlineDate;
  delete base.googleSync;
  return base;
}

function normalizeMedicineDoseState(raw) {
  const base = { ...createMedicineDoseState(), ...(raw || {}) };
  base.done = Boolean(base.done);
  base.doneAt = base.done ? String(base.doneAt || "") : "";
  return base;
}

function normalizeMedicineReminderState(raw, fallbackDateKey = getTodayKeyJst()) {
  const fallback = createMedicineReminderState(fallbackDateKey);
  const base = { ...fallback, ...(raw || {}) };
  const fallbackKey = normalizeTaskDateKey(fallbackDateKey) || fallback.dateKey;
  const dateKey = normalizeTaskDateKey(base.dateKey) || fallbackKey;

  // Safety reset: if persisted data belongs to another day, start fresh for today.
  if (dateKey !== fallbackKey) {
    return createMedicineReminderState(fallbackKey);
  }

  base.dateKey = dateKey;
  base.blue = normalizeMedicineDoseState(base.blue);
  base.red = normalizeMedicineDoseState(base.red);
  base.snoozeUntil = Number.isFinite(Number(base.snoozeUntil)) ? Math.max(0, Number(base.snoozeUntil)) : 0;
  base.forceOpen = Boolean(base.forceOpen);
  return base;
}

function normalizeHistoryEvent(raw, fallbackDateKey = getTodayKeyJst()) {
  if (!raw || typeof raw !== "object") return null;
  const type = String(raw.type || "");
  if (!HISTORY_EVENT_TYPES.has(type)) return null;
  const dateKey = normalizeTaskDateKey(raw.dateKey) || normalizeTaskDateKey(fallbackDateKey) || getTodayKeyJst();
  const occurredAtMs = Number(raw.occurredAtMs);
  const normalizedOccurredAtMs = Number.isFinite(occurredAtMs) && occurredAtMs > 0 ? Math.floor(occurredAtMs) : Date.now();
  const timeLabelRaw = String(raw.timeLabel || "");
  const timeLabel = /^\d{2}:\d{2}$/.test(timeLabelRaw)
    ? timeLabelRaw
    : (() => {
      const dt = new Date(normalizedOccurredAtMs);
      return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
    })();

  return {
    id: String(raw.id || crypto.randomUUID()),
    dateKey,
    occurredAtMs: normalizedOccurredAtMs,
    timeLabel,
    category: String(raw.category || ""),
    type,
    taskId: raw.taskId ? String(raw.taskId) : "",
    taskNameSnapshot: raw.taskNameSnapshot ? String(raw.taskNameSnapshot) : ""
  };
}

function normalizeHistoryEventsByDate(raw, fallbackDateKey = getTodayKeyJst()) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, events]) => {
    const normalizedDateKey = normalizeTaskDateKey(dateKey);
    if (!normalizedDateKey || !Array.isArray(events)) return;
    const normalizedEvents = events
      .map((event) => normalizeHistoryEvent(event, normalizedDateKey || fallbackDateKey))
      .filter(Boolean)
      .sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));
    out[normalizedDateKey] = normalizedEvents;
  });
  return out;
}

function normalizeHomeworkCompletionHistoryItemEvent(raw, fallbackDateKey = getTodayKeyJst()) {
  if (!raw || typeof raw !== "object") return null;
  const completedAtMs = Number(raw.completedAtMs);
  const normalizedCompletedAtMs = Number.isFinite(completedAtMs) && completedAtMs > 0 ? Math.floor(completedAtMs) : 0;
  if (!normalizedCompletedAtMs) return null;
  const itemLabelSnapshot = String(raw.itemLabelSnapshot || raw.label || "").trim();
  if (!itemLabelSnapshot) return null;
  return {
    itemId: String(raw.itemId || ""),
    itemLabelSnapshot,
    completedAtMs: normalizedCompletedAtMs,
    dateKey: normalizeTaskDateKey(raw.dateKey) || getHistoryDateKeyFromTimestampMs(normalizedCompletedAtMs) || normalizeTaskDateKey(fallbackDateKey) || getTodayKeyJst()
  };
}

function normalizeHomeworkCompletionHistoryRecord(raw, fallbackDateKey = getTodayKeyJst()) {
  if (!raw || typeof raw !== "object") return null;
  const completedAtMs = Number(raw.completedAtMs);
  const normalizedCompletedAtMs = Number.isFinite(completedAtMs) && completedAtMs > 0 ? Math.floor(completedAtMs) : 0;
  const homeworkId = String(raw.homeworkId || raw.id || "").trim();
  if (!homeworkId) return null;
  const completedDateKey = normalizeTaskDateKey(raw.completedDateKey)
    || getHistoryDateKeyFromTimestampMs(normalizedCompletedAtMs)
    || normalizeTaskDateKey(fallbackDateKey);
  if (!completedDateKey) return null;
  const itemEventsSource = Array.isArray(raw.itemEvents)
    ? raw.itemEvents
    : Array.isArray(raw.submissionItemCompletionEvents)
      ? raw.submissionItemCompletionEvents
      : [];
  const itemEvents = itemEventsSource
    .map((entry) => normalizeHomeworkCompletionHistoryItemEvent(entry, completedDateKey))
    .filter(Boolean)
    .sort((a, b) => (a.completedAtMs || 0) - (b.completedAtMs || 0));
  return {
    homeworkId,
    homeworkName: String(raw.homeworkName || raw.name || "").trim() || "（宿題・課題）",
    deadlineDate: normalizeTaskDateKey(raw.deadlineDate) || "",
    completedAtMs: normalizedCompletedAtMs,
    completedDateKey,
    itemEvents
  };
}

function normalizeHomeworkCompletionHistoryByDate(raw, fallbackDateKey = getTodayKeyJst()) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, records]) => {
    const normalizedDateKey = normalizeTaskDateKey(dateKey);
    if (!normalizedDateKey || !Array.isArray(records)) return;
    const byHomeworkId = new Map();
    records.forEach((record) => {
      const normalizedRecord = normalizeHomeworkCompletionHistoryRecord(record, normalizedDateKey || fallbackDateKey);
      if (!normalizedRecord) return;
      byHomeworkId.set(normalizedRecord.homeworkId, normalizedRecord);
    });
    out[normalizedDateKey] = Array.from(byHomeworkId.values()).sort((a, b) => {
      if ((a.completedAtMs || 0) === (b.completedAtMs || 0)) {
        return a.homeworkName.localeCompare(b.homeworkName, "ja");
      }
      return (a.completedAtMs || 0) - (b.completedAtMs || 0);
    });
  });
  return out;
}

function getHomeworkCompletionHistoryWindowStartDayNumber(dateKey = getTodayKeyJst(), keepDays = 7) {
  const dayNumber = getDateKeyDayNumber(dateKey);
  if (dayNumber === null) return null;
  return dayNumber - Math.max(1, keepDays) + 1;
}

function isHomeworkHistoryDateWithinWindow(dateKey, referenceDateKey = getTodayKeyJst(), keepDays = 7) {
  const dayNumber = getDateKeyDayNumber(dateKey);
  const referenceDayNumber = getDateKeyDayNumber(referenceDateKey);
  const startDayNumber = getHomeworkCompletionHistoryWindowStartDayNumber(referenceDateKey, keepDays);
  if (dayNumber === null || referenceDayNumber === null || startDayNumber === null) return false;
  return dayNumber >= startDayNumber && dayNumber <= referenceDayNumber;
}

function pruneHomeworkCompletionHistoryByDate(raw, referenceDateKey = getTodayKeyJst(), keepDays = 7) {
  const normalized = normalizeHomeworkCompletionHistoryByDate(raw, referenceDateKey);
  const out = {};
  Object.entries(normalized).forEach(([dateKey, records]) => {
    if (!isHomeworkHistoryDateWithinWindow(dateKey, referenceDateKey, keepDays)) return;
    if (Array.isArray(records) && records.length > 0) {
      out[dateKey] = records;
    }
  });
  return out;
}

function recordHomeworkCompletionHistorySnapshot(item, completedAtMs = Date.now()) {
  if (!item || !item.done) return false;
  const normalizedCompletedAtMs = Number.isFinite(Number(completedAtMs)) && Number(completedAtMs) > 0 ? Math.floor(Number(completedAtMs)) : 0;
  if (!normalizedCompletedAtMs) return false;
  const completedDateKey = getHistoryDateKeyFromTimestampMs(normalizedCompletedAtMs);
  if (!completedDateKey) return false;
  const normalizedHistory = normalizeHomeworkCompletionHistoryByDate(state.homeworkCompletionHistoryByDate, getTodayKeyJst());
  const existingRecord = Object.values(normalizedHistory).flat().find((record) => String(record.homeworkId || "") === String(item.id || ""));
  if (existingRecord) return true;
  Object.keys(normalizedHistory).forEach((dateKey) => {
    normalizedHistory[dateKey] = (normalizedHistory[dateKey] || []).filter((record) => String(record.homeworkId || "") !== String(item.id || ""));
    if (normalizedHistory[dateKey].length === 0) {
      delete normalizedHistory[dateKey];
    }
  });
  const record = normalizeHomeworkCompletionHistoryRecord({
    homeworkId: item.id,
    homeworkName: item.name,
    deadlineDate: item.deadlineDate,
    completedAtMs: normalizedCompletedAtMs,
    completedDateKey,
    itemEvents: item.submissionItemCompletionEvents,
    submissionItemCompletionEvents: item.submissionItemCompletionEvents
  }, completedDateKey);
  if (!record) return false;
  if (!Array.isArray(normalizedHistory[completedDateKey])) {
    normalizedHistory[completedDateKey] = [];
  }
  normalizedHistory[completedDateKey].push(record);
  normalizedHistory[completedDateKey].sort((a, b) => {
    if ((a.completedAtMs || 0) === (b.completedAtMs || 0)) {
      return a.homeworkName.localeCompare(b.homeworkName, "ja");
    }
    return (a.completedAtMs || 0) - (b.completedAtMs || 0);
  });
  state.homeworkCompletionHistoryByDate = pruneHomeworkCompletionHistoryByDate(normalizedHistory, getTodayKeyJst(), 7);
  return true;
}

function normalizeReturnCheckState(raw) {
  const fallback = createReturnCheckState();
  const base = {
    ...fallback,
    ...(raw || {}),
    answers: {
      ...fallback.answers,
      ...((raw && raw.answers) || {})
    }
  };
  const normalizedAlerts = {};
  const rawAlerts = raw && typeof raw.homeworkAlerts === "object" ? raw.homeworkAlerts : {};
  Object.entries(rawAlerts).forEach(([dateKey, alert]) => {
    const normalizedKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
    normalizedAlerts[normalizedKey] = normalizeReturnCheckHomeworkAlert(alert, normalizedKey);
  });
  base.homeworkAlerts = normalizedAlerts;
  base.answers.homeworkStatus = ["written", "todo", "none"].includes(base.answers.homeworkStatus) ? base.answers.homeworkStatus : "";
  base.answers.printStatus = ["got", "none"].includes(base.answers.printStatus) ? base.answers.printStatus : "";
  base.done = Boolean(base.done);
  base.completedAtMs = Number.isFinite(Number(base.completedAtMs)) ? Math.max(0, Number(base.completedAtMs)) : 0;
  base.completedAtTimeLabel = base.done ? String(base.completedAtTimeLabel || "") : "";
  return base;
}

function createReturnCheckHomeworkAlert(dateKey = getTodayKeyJst()) {
  return {
    dateKey: normalizeTaskDateKey(dateKey) || getTodayKeyJst(),
    done: false,
    createdAtMs: Date.now(),
    completedAtMs: 0,
    completedAtTimeLabel: ""
  };
}

function normalizeReturnCheckHomeworkAlert(raw, fallbackDateKey = getTodayKeyJst()) {
  const base = createReturnCheckHomeworkAlert(fallbackDateKey);
  const merged = { ...base, ...(raw || {}) };
  const dateKey = normalizeTaskDateKey(merged.dateKey) || normalizeTaskDateKey(fallbackDateKey) || getTodayKeyJst();
  merged.dateKey = dateKey;
  merged.done = Boolean(merged.done);
  merged.createdAtMs = Number.isFinite(Number(merged.createdAtMs)) ? Math.max(0, Number(merged.createdAtMs)) : Date.now();
  merged.completedAtMs = Number.isFinite(Number(merged.completedAtMs)) ? Math.max(0, Number(merged.completedAtMs)) : 0;
  merged.completedAtTimeLabel = merged.done ? String(merged.completedAtTimeLabel || "") : "";
  return merged;
}

function getPendingReturnHomeworkAlerts() {
  const entries = Object.values(state.returnCheck.homeworkAlerts || {})
    .filter(Boolean)
    .map((alert) => normalizeReturnCheckHomeworkAlert(alert, getTodayKeyJst()))
    .filter((alert) => !alert.done && normalizeTaskDateKey(alert.dateKey));
  entries.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  return entries;
}

function formatReturnCheckHomeworkAlertText(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const [year, month, day] = normalizedDateKey.split("-").map(Number);
  const dt = new Date(year, month - 1, day);
  const weekdayLabels = ["日", "月", "火", "水", "木", "金", "土"];
  return `${year}年${month}月${day}日（${weekdayLabels[dt.getDay()]}曜日）分の宿題・課題をカレンダーとアプリに登録しましたか？`;
}

function upsertReturnCheckHomeworkAlert(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const existing = normalizeReturnCheckHomeworkAlert(state.returnCheck.homeworkAlerts?.[normalizedDateKey], normalizedDateKey);
  state.returnCheck.homeworkAlerts = {
    ...(state.returnCheck.homeworkAlerts || {}),
    [normalizedDateKey]: {
      ...existing,
      dateKey: normalizedDateKey,
      done: false,
      completedAtMs: 0,
      completedAtTimeLabel: ""
    }
  };
}

function completeReturnCheckHomeworkAlert(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const alert = normalizeReturnCheckHomeworkAlert(state.returnCheck.homeworkAlerts?.[normalizedDateKey], normalizedDateKey);
  if (!alert) return;
  alert.done = true;
  alert.completedAtMs = Date.now();
  alert.completedAtTimeLabel = getCurrentJstTimeLabel();
  state.returnCheck.homeworkAlerts = {
    ...(state.returnCheck.homeworkAlerts || {}),
    [normalizedDateKey]: alert
  };
  saveState();
  render();
}

function clearReturnCheckHomeworkAlert(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  if (!state.returnCheck.homeworkAlerts || !state.returnCheck.homeworkAlerts[normalizedDateKey]) return;
  delete state.returnCheck.homeworkAlerts[normalizedDateKey];
}

function normalizeClubAfterCheckState(raw, fallbackDateKey = getTodayKeyJst()) {
  const fallback = createClubAfterCheckState(fallbackDateKey);
  const base = { ...fallback, ...(raw || {}) };
  const fallbackKey = normalizeTaskDateKey(fallbackDateKey) || fallback.dateKey;
  const dateKey = normalizeTaskDateKey(base.dateKey) || fallbackKey;
  if (dateKey !== fallbackKey) {
    return createClubAfterCheckState(fallbackKey);
  }
  base.dateKey = dateKey;
  base.wasClubDay = Boolean(base.wasClubDay);
  base.checkedItems = CLUB_AFTER_CHECK_ITEM_LABELS.map((_, index) => Boolean(base.checkedItems?.[index]));
  base.done = Boolean(base.done);
  base.completedAtMs = Number.isFinite(Number(base.completedAtMs)) ? Math.max(0, Number(base.completedAtMs)) : 0;
  base.completedAtTimeLabel = base.done ? String(base.completedAtTimeLabel || "") : "";
  return base;
}

function getCurrentHistoryDateKey() {
  return normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
}

function getResultTargetDateKey() {
  return normalizeTaskDateKey(state.resultTargetDateKey)
    || normalizeTaskDateKey(getCurrentHomeDateKey())
    || normalizeTaskDateKey(getCompletionHistoryTargetDateKey())
    || normalizeTaskDateKey(state.dateKey)
    || getTodayKeyJst();
}

function setResultTargetDateKey(dateKey) {
  state.resultTargetDateKey = normalizeTaskDateKey(dateKey) || "";
  return state.resultTargetDateKey;
}

function appendHistoryEvent(eventInput) {
  const dateKey = normalizeTaskDateKey(eventInput?.dateKey) || getCurrentHistoryDateKey();
  const now = getNowInJst();
  const timeLabel = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const type = String(eventInput?.type || "");
  if (!HISTORY_EVENT_TYPES.has(type)) return null;

  if (!state.historyEventsByDate || typeof state.historyEventsByDate !== "object" || Array.isArray(state.historyEventsByDate)) {
    state.historyEventsByDate = {};
  }
  if (!Array.isArray(state.historyEventsByDate[dateKey])) {
    state.historyEventsByDate[dateKey] = [];
  }

  const event = {
    id: crypto.randomUUID(),
    dateKey,
    occurredAtMs: now.getTime(),
    timeLabel,
    category: String(eventInput?.category || ""),
    type,
    taskId: eventInput?.taskId ? String(eventInput.taskId) : "",
    taskNameSnapshot: eventInput?.taskNameSnapshot ? String(eventInput.taskNameSnapshot) : ""
  };
  state.historyEventsByDate[dateKey].push(event);
  return event;
}

function normalizeConfirmedPlan(raw) {
  if (!raw) return null;
  const targetDateKey = normalizeTaskDateKey(raw.targetDateKey)
    || normalizeTaskDateKey(raw.planningTargetDateKey)
    || (raw.planFor === "tomorrow"
    ? addDaysToDateKey(getTodayKeyJst(), 1)
    : getTodayKeyJst());
  return {
    targetDateKey: targetDateKey || null,
    planFor: raw.planFor === "today" ? "today" : "tomorrow",
    planTimes: { ...createDefaultPlanTimes(), ...(raw.planTimes || {}) },
    tasks: Array.isArray(raw.tasks) ? raw.tasks.map((task) => normalizeTask(task, targetDateKey)) : [],
    totalPlanned: sanitizeMinutesOrZero(raw.totalPlanned),
    reportText: String(raw.reportText || ""),
    confirmedAt: typeof raw.confirmedAt === "number" ? raw.confirmedAt : 0
  };
}

function normalizeRecurringForm(raw) {
  const base = { ...createRecurringForm(), ...(raw || {}) };
  base.mode = base.mode === "edit" ? "edit" : "add";
  base.targetId = base.targetId || null;
  base.name = String(base.name || "");
  base.minutes = String(base.minutes || DEFAULT_MINUTES);
  base.content = String(base.content || "");
  base.belongings = normalizeBelongingsList(base.belongings);
  base.belongingInput = String(base.belongingInput || "");
  base.submissionTemplateId = normalizeSubmissionTemplateId(base.submissionTemplateId);
  base.repeatType = normalizeRecurringRepeatType(base.repeatType);
  base.days = normalizeRepeatDays(base.days);
  if (base.repeatType === "daily") base.days = [];
  base.googleSync = Boolean(base.googleSync);
  return base;
}

function normalizeHomeworkForm(raw) {
  const base = { ...createHomeworkForm(), ...(raw || {}) };
  base.mode = base.mode === "edit" ? "edit" : "add";
  base.targetId = base.targetId || null;
  base.name = String(base.name || "");
  base.deadlineDate = normalizeDeadlineDate(base.deadlineDate);
  base.content = String(base.content || "");
  base.homeworkWorkType = normalizeHomeworkWorkType(base.homeworkWorkType);
  base.googleSync = Boolean(base.googleSync);
  base.done = Boolean(base.done);
  base.submissionTemplateId = normalizeSubmissionTemplateId(base.submissionTemplateId);
  if (!base.submissionTemplateId) {
    base.submissionTemplateId = base.homeworkWorkType === HOMEWORK_WORK_TYPE_NO_WORK
      ? NO_HOMEWORK_SUBMISSION_TEMPLATE_ID
      : STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID;
  }
  return base;
}

function saveState(options = {}) {
  const nextContentHash = hashStateContent(state);
  if (!options.skipRevisionBump && nextContentHash !== lastPersistedContentHash) {
    state.revision = normalizeStateRevision(state.revision) + 1;
  }

  const snapshotDateKey = normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
  state.pastTasksByDate = prunePastTasksByDate(state.pastTasksByDate, getTodayKeyJst(), 5);
  state.pastTasksByDate[snapshotDateKey] = buildPastTasksSnapshotForDate(snapshotDateKey);
  state.pastTasksByDate = prunePastTasksByDate(state.pastTasksByDate, getTodayKeyJst(), 5);
  state.homeworkCompletionHistoryByDate = pruneHomeworkCompletionHistoryByDate(state.homeworkCompletionHistoryByDate, getTodayKeyJst(), 7);
  const storageKey = getUserLocalStorageStateKey(currentUser?.uid || "");
  localStorage.setItem(storageKey, JSON.stringify(state));
  if (currentUser?.uid) {
    localStorage.setItem(getUserLocalStorageOwnerKey(currentUser.uid), currentUser.uid);
  }
  lastPersistedContentHash = hashStateContent(state);

  if (options.skipRemote) return Promise.resolve({ status: "local-only" });
  return scheduleFirestoreSave({
    immediate: Boolean(options.immediateRemote),
    awaitCompletion: Boolean(options.awaitRemote)
  });
}

function ensureSyncDrainPromise() {
  if (syncDrainPromise) return syncDrainPromise;
  syncDrainPromise = new Promise((resolve) => {
    resolveSyncDrainPromise = resolve;
  });
  return syncDrainPromise;
}

function resolveSyncDrain(result) {
  if (!resolveSyncDrainPromise) return;
  resolveSyncDrainPromise(result);
  resolveSyncDrainPromise = null;
  syncDrainPromise = null;
}

function isAnySaveActionPending() {
  return Boolean(activeSaveActionKey);
}

function isSaveActionPending(key) {
  return activeSaveActionKey === key;
}

function getBusyDisabledAttr() {
  return isAnySaveActionPending() ? 'disabled aria-disabled="true"' : "";
}

function getSaveActionDisabledAttr() {
  return getBusyDisabledAttr();
}

function getSaveActionLabel(key, defaultLabel) {
  return isSaveActionPending(key) ? "保存中..." : defaultLabel;
}

function blockDeferredUiUpdates(ms = 900) {
  deferredUiBlockUntil = Math.max(deferredUiBlockUntil, Date.now() + ms);
}

function clearUiNotice(options = {}) {
  const { skipRender = false } = options;
  if (uiNoticeTimer) {
    clearTimeout(uiNoticeTimer);
    uiNoticeTimer = null;
  }
  uiNotice = { type: "", text: "" };
  if (!skipRender) requestPassiveRender();
}

function setUiNotice(type, text, options = {}) {
  const { autoHideMs = 0, skipRender = false } = options;
  if (uiNoticeTimer) {
    clearTimeout(uiNoticeTimer);
    uiNoticeTimer = null;
  }
  uiNotice = {
    type: String(type || "info"),
    text: String(text || "")
  };
  if (autoHideMs > 0 && uiNotice.text) {
    uiNoticeTimer = window.setTimeout(() => {
      uiNoticeTimer = null;
      uiNotice = { type: "", text: "" };
      requestPassiveRender();
    }, autoHideMs);
  }
  if (!skipRender) requestPassiveRender();
}

function renderUiNotice() {
  if (!uiNotice.text) return "";
  const ariaRole = uiNotice.type === "error" ? "alert" : "status";
  return `<p class="helper ui-notice ui-notice-${escapeHtml(uiNotice.type)}" role="${ariaRole}" aria-live="polite">${escapeHtml(uiNotice.text)}</p>`;
}

function isEditableTextElement(el) {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.tagName === "TEXTAREA") return true;
  if (el.tagName === "SELECT") return true;
  if (el.tagName !== "INPUT") return false;
  const type = String(el.type || "text").toLowerCase();
  return ["text", "search", "number", "email", "password", "tel", "url", "date", "time"].includes(type);
}

function isUserEditing() {
  return isTextInputFocused || isComposingText;
}

function shouldSkipInputWhileComposing(e) {
  return Boolean(e?.isComposing) || isComposingText;
}

function getInputElementValue(id) {
  const el = document.getElementById(id);
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
    return el.value;
  }
  return null;
}

function syncPlanningFormFromDom() {
  const taskName = getInputElementValue("taskNameInput");
  const taskNameChoice = getInputElementValue("taskNameSelect");
  const customTaskName = getInputElementValue("customTaskName");
  const customMinutes = getInputElementValue("minutesInput");
  const content = getInputElementValue("taskContent");
  const submissionTemplateId = getInputElementValue("planningSubmissionTemplate");
  const dailyBelongingInput = getInputElementValue("dailyBelongingInput");
  if (taskName !== null) state.planningForm.taskName = taskName;
  if (taskNameChoice !== null) state.planningForm.taskNameChoice = taskNameChoice;
  if (customTaskName !== null) state.planningForm.customTaskName = customTaskName;
  if (customMinutes !== null) {
    state.planningForm.customMinutes = customMinutes;
    state.planningForm.minutesChoice = customMinutes;
  }
  if (content !== null) state.planningForm.content = content;
  if (submissionTemplateId !== null) state.planningForm.submissionTemplateId = normalizeSubmissionTemplateId(submissionTemplateId);
  if (dailyBelongingInput !== null) state.planningDailyBelongingInput = dailyBelongingInput;
}

function syncRecurringFormFromDom() {
  const name = getInputElementValue("recurringName");
  const minutes = getInputElementValue("recurringMinutes");
  const content = getInputElementValue("recurringContent");
  const belongingInput = getInputElementValue("recurringBelongingInput");
  const submissionTemplateId = getInputElementValue("recurringSubmissionTemplate");
  if (name !== null) state.recurringForm.name = name;
  if (minutes !== null) state.recurringForm.minutes = minutes;
  if (content !== null) state.recurringForm.content = content;
  if (belongingInput !== null) state.recurringForm.belongingInput = belongingInput;
  if (submissionTemplateId !== null) state.recurringForm.submissionTemplateId = normalizeSubmissionTemplateId(submissionTemplateId);

  const repeatType = document.querySelector("input[name='recurringRepeatType']:checked");
  if (repeatType instanceof HTMLInputElement) {
    state.recurringForm.repeatType = normalizeRecurringRepeatType(repeatType.value);
  }
  const selectedDays = Array.from(document.querySelectorAll("input[name='recurringDay']:checked"))
    .map((el) => el instanceof HTMLInputElement ? el.value : "")
    .filter(Boolean);
  state.recurringForm.days = normalizeRepeatDays(selectedDays);
  const googleSync = document.querySelector("input[name='recurringGoogleSync']:checked");
  if (googleSync instanceof HTMLInputElement) {
    state.recurringForm.googleSync = googleSync.value === "on";
  }
}

function syncHomeworkFormFromDom() {
  const name = getInputElementValue("homeworkName");
  const deadlineDate = getInputElementValue("homeworkDeadline");
  const content = getInputElementValue("homeworkContent");
  const submissionTemplateId = getInputElementValue("homeworkSubmissionTemplate");
  if (name !== null) state.homeworkForm.name = name;
  if (deadlineDate !== null) state.homeworkForm.deadlineDate = normalizeDeadlineDate(deadlineDate);
  if (content !== null) state.homeworkForm.content = content;
  if (submissionTemplateId !== null) state.homeworkForm.submissionTemplateId = normalizeSubmissionTemplateId(submissionTemplateId);

  const googleSync = document.querySelector("input[name='homeworkGoogleSync']:checked");
  if (googleSync instanceof HTMLInputElement) {
    state.homeworkForm.googleSync = googleSync.value === "on";
  }
  const done = document.querySelector("input[name='homeworkDone']:checked");
  if (done instanceof HTMLInputElement) {
    state.homeworkForm.done = done.value === "done";
  }
}

function bindProtectedActionButton(id, handler) {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.addEventListener("pointerdown", () => {
    blockDeferredUiUpdates();
  });
  btn.addEventListener("click", async (e) => {
    e.preventDefault();
    if (isAnySaveActionPending()) return;
    await handler();
  });
}

async function runProtectedSaveAction(options) {
  const {
    key,
    syncFromDom,
    validate,
    captureState,
    restoreState,
    apply,
    onSuccess,
    successMessage,
    failureMessage = "保存に失敗しました。入力内容は保持しています。"
  } = options;

  if (isAnySaveActionPending()) return false;

  blockDeferredUiUpdates(1400);
  clearUiNotice({ skipRender: true });
  syncFromDom?.();

  const validationMessage = validate?.();
  if (validationMessage) {
    deferredUiBlockUntil = 0;
    flushDeferredUiUpdates();
    alert(validationMessage);
    return false;
  }

  const snapshot = captureState?.();
  activeSaveActionKey = key;
  render();

  try {
    apply();
    await saveState({ immediateRemote: true, awaitRemote: true });
    activeSaveActionKey = "";
    setUiNotice("success", successMessage, { autoHideMs: 2600, skipRender: true });
    onSuccess?.();
    return true;
  } catch (error) {
    restoreState?.(snapshot);
    activeSaveActionKey = "";
    setUiNotice("error", failureMessage, { skipRender: true });
    render();
    return false;
  } finally {
    if (activeSaveActionKey === key) {
      activeSaveActionKey = "";
    }
    deferredUiBlockUntil = 0;
    flushDeferredUiUpdates();
  }
}

function requestPassiveRender() {
  if (isUserEditing()) {
    pendingPassiveRender = true;
    return;
  }
  pendingPassiveRender = false;
  render();
}

function hasActiveLocalRunningState(targetState = state) {
  const running = targetState?.running || {};
  const taskId = String(running.taskId || "").trim();
  if (!taskId || !running.startedAt) return false;

  const task = Array.isArray(targetState?.tasks)
    ? targetState.tasks.find((item) => item && item.id === taskId)
    : null;
  if (!task) return false;
  if (["done", "deferred", "discarded"].includes(task.status)) return false;
  if (running.isPaused) return false;
  return true;
}

function applyRemoteStateKeepingCurrentPhase(rawState) {
  const currentPhase = state.phase;
  const nextState = normalizeLoadedState(rawState);
  const incomingRevision = getStateRevision(rawState);
  const localRevision = getStateRevision(state);

  if (incomingRevision <= localRevision && hasActiveLocalRunningState(state)) {
    nextState.running = {
      ...createRunningState(),
      ...nextState.running,
      ...state.running,
      taskId: String(state.running?.taskId || "").trim() || nextState.running?.taskId || "",
      startedAt: state.running?.startedAt || nextState.running?.startedAt || null,
      baseSeconds: Number.isFinite(Number(state.running?.baseSeconds)) ? Number(state.running.baseSeconds) : (Number(nextState.running?.baseSeconds) || 0),
      isPaused: Boolean(state.running?.isPaused),
      confirmingComplete: Boolean(state.running?.confirmingComplete),
      awaitingStartSupportConfirmation: Boolean(state.running?.awaitingStartSupportConfirmation),
      startSupportId: String(state.running?.startSupportId || ""),
      alertAtSeconds: Number.isFinite(Number(state.running?.alertAtSeconds)) ? Number(state.running.alertAtSeconds) : (Number(nextState.running?.alertAtSeconds) || null),
      taskFinishNotifyAtMs: Number.isFinite(Number(state.running?.taskFinishNotifyAtMs)) ? Number(state.running.taskFinishNotifyAtMs) : (Number(nextState.running?.taskFinishNotifyAtMs) || null),
      nextAlertKind: state.running?.nextAlertKind === "task-recheck" ? "task-recheck" : "task-finish",
      alerting: Boolean(state.running?.alerting),
      lastAlertTarget: Number.isFinite(Number(state.running?.lastAlertTarget)) ? Number(state.running.lastAlertTarget) : null
    };
  }

  isApplyingRemoteState = true;
  replaceState(nextState);
  state.phase = currentPhase;
  saveState({ skipRemote: true, skipRevisionBump: true });
  isApplyingRemoteState = false;
  requestMedicineReminderNotificationRefresh();
}

function flushDeferredUiUpdates() {
  if (isAnySaveActionPending()) return;
  if (Date.now() < deferredUiBlockUntil) {
    const waitMs = Math.max(deferredUiBlockUntil - Date.now(), 1);
    window.setTimeout(() => {
      flushDeferredUiUpdates();
    }, waitMs);
    return;
  }
  if (isUserEditing()) return;
  if (pendingRemoteState) {
    applyRemoteStateKeepingCurrentPhase(pendingRemoteState);
    pendingRemoteState = null;
    trackLastSavedStateMetrics(state);
    pendingRemoteHash = "";
    requestPassiveRender();
    return;
  }
  if (pendingPassiveRender) {
    requestPassiveRender();
  }
}

function setupInputGuard() {
  document.addEventListener("focusin", (e) => {
    if (isEditableTextElement(e.target)) {
      isTextInputFocused = true;
    }
  });

  document.addEventListener("focusout", () => {
    window.setTimeout(() => {
      const active = document.activeElement;
      isTextInputFocused = isEditableTextElement(active);
      flushDeferredUiUpdates();
    }, 0);
  });

  document.addEventListener("compositionstart", (e) => {
    if (isEditableTextElement(e.target)) {
      isComposingText = true;
    }
  });

  document.addEventListener("compositionend", (e) => {
    if (isEditableTextElement(e.target)) {
      isComposingText = false;
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        // Ensure finalized IME text is persisted even if intermediate composing input was skipped.
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
      window.setTimeout(() => {
        flushDeferredUiUpdates();
      }, 0);
    }
  });
}

function render() {
  clearTickTimer();

  if (!authReady) return renderAuthChecking();
  if (!currentUser) return renderLogin();
  if (!syncReady) return renderAuthSyncing();

  ensurePhaseRefreshTimer();
  enforcePriorityPhase();

  switch (state.phase) {
    case "previousDayEnd":
      return renderPreviousDayEnd();
    case "departureCheck":
      return renderDepartureCheck();
    case "home":
      return renderHome();
    case "completionHistory":
      return renderCompletionHistory();
    case "planning":
      return renderPlanning();
    case "planConfirm":
      return renderPlanReport();
    case "planReport":
      return renderPlanReport();
    case "executionList":
      return renderExecutionTaskList();
    case "execution":
      return renderExecution();
    case "review":
      return renderReview();
    case "result":
      return renderResult();
    case "returnCheck":
      return renderReturnCheck();
    case "returnReport":
      return renderReturnReport();
    case "clubAfterCheck":
      return renderClubAfterCheck();
    case "clubAfterCheckConfirm":
      return renderClubAfterCheckConfirm();
    case "dayEnd":
      return renderDayEnd();
    case "settings":
      return renderSettings();
    case "recurringList":
      return renderRecurringListScreen();
    case "recurringEdit":
      return renderRecurringEditScreen();
    case "homeworkList":
      return renderHomeworkListScreen();
    case "homeworkWorkType":
      return renderHomeworkWorkTypeEntryScreen();
    case "homeworkEdit":
      return renderHomeworkEditScreen();
    case "submissionTemplateList":
      return renderSubmissionTemplateListScreen();
    case "submissionTemplateEdit":
      return renderSubmissionTemplateEditScreen();
    default:
      return renderResult();
  }
}

function renderAuthSyncing() {
  app.innerHTML = `
    <div class="task-card auth-card">
      <h2>同期中</h2>
      <p class="helper">データを読み込んでいます。</p>
    </div>
  `;
  removeReturnCheckReminderOverlay();
  removeMedicineReminderOverlay();
  removeStartSupportOverlay();
  removeRunningAlertOverlay();
}

function renderAuthChecking() {
  app.innerHTML = `
    <div class="task-card auth-card">
      <h2>認証を確認中...</h2>
      <p class="helper">しばらくお待ちください。</p>
    </div>
  `;
  removeReturnCheckReminderOverlay();
  removeMedicineReminderOverlay();
  removeStartSupportOverlay();
  removeRunningAlertOverlay();
}

function renderLogin() {
  app.innerHTML = `
    <h2>ログイン</h2>
    <div class="task-form-box auth-card">
      <div class="form-stack">
        <div>
          <label for="loginEmail">メールアドレス</label>
          <input id="loginEmail" type="email" autocomplete="email" inputmode="email" placeholder="example@mail.com" />
        </div>
        <div>
          <label for="loginPassword">パスワード</label>
          <input id="loginPassword" type="password" autocomplete="current-password" placeholder="パスワード" />
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="loginBtn" class="btn-main" type="button" ${authLoading ? "disabled" : ""}>${authLoading ? "ログイン中..." : "ログイン"}</button>
      </div>
    </div>
    <p id="loginError" class="helper auth-error" aria-live="polite">${escapeHtml(authErrorMessage)}</p>
  `;

  removeReturnCheckReminderOverlay();
  removeMedicineReminderOverlay();

  const emailEl = document.getElementById("loginEmail");
  const passEl = document.getElementById("loginPassword");
  const loginBtn = document.getElementById("loginBtn");

  const submit = async () => {
    if (authLoading) return;
    const email = String(emailEl?.value || "").trim();
    const password = String(passEl?.value || "");
    if (!email || !password) {
      authErrorMessage = "メールアドレスとパスワードを入力してください。";
      return renderLogin();
    }

    authLoading = true;
    authErrorMessage = "";
    renderLogin();

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      authLoading = false;
      authErrorMessage = mapAuthError(error);
      renderLogin();
    }
  };

  loginBtn?.addEventListener("click", submit);
  passEl?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    submit();
  });
}

function mapAuthError(error) {
  const code = String(error?.code || "");
  if (code === "auth/invalid-email") return "メールアドレスの形式が正しくありません。";
  if (code === "auth/invalid-credential") return "メールアドレスまたはパスワードが正しくありません。";
  if (code === "auth/user-disabled") return "このアカウントは無効化されています。";
  if (code === "auth/too-many-requests") return "試行回数が多すぎます。しばらくしてから再試行してください。";
  if (code === "auth/network-request-failed") return "ネットワーク接続を確認してください。";
  return "ログインに失敗しました。入力内容を確認してください。";
}

function getAppStateDocRef(uid) {
  return doc(db, "users", uid, "appState", "main");
}

function hashStateObject(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

function normalizeStateRevision(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function getStateRevision(candidate = state) {
  return normalizeStateRevision(candidate?.revision);
}

function hashStateContent(value) {
  try {
    const clone = JSON.parse(JSON.stringify(value));
    if (clone && typeof clone === "object" && !Array.isArray(clone)) {
      delete clone.revision;
    }
    return JSON.stringify(clone);
  } catch {
    return "";
  }
}

function trackLastSavedStateMetrics(referenceState) {
  lastSavedStateHash = hashStateObject(referenceState);
  lastSavedStateRevision = getStateRevision(referenceState);
  lastSavedStateContentHash = hashStateContent(referenceState);
}

function cloneStateForSync() {
  return JSON.parse(JSON.stringify(state));
}

function replaceState(nextState) {
  Object.keys(state).forEach((key) => {
    delete state[key];
  });
  Object.assign(state, nextState);
}

function isValidSyncPayload(payload) {
  if (!payload || typeof payload !== "object") return false;
  if (!payload.state || typeof payload.state !== "object") return false;
  return true;
}

function hasMeaningfulState(candidate) {
  if (!candidate || typeof candidate !== "object") return false;
  if (Array.isArray(candidate.tasks) && candidate.tasks.length > 0) return true;
  if (Array.isArray(candidate.recurringPlans) && candidate.recurringPlans.length > 0) return true;
  if (Array.isArray(candidate.homeworkTasks) && candidate.homeworkTasks.length > 0) return true;
  if (candidate.historyEventsByDate && typeof candidate.historyEventsByDate === "object" && Object.keys(candidate.historyEventsByDate).length > 0) return true;
  if (candidate.confirmedPlan) return true;
  if (candidate.goPressedAt) return true;
  return false;
}

function normalizeLoadedState(rawState) {
  const todayKey = getTodayKeyJst();
  const fallback = createInitialState(todayKey);
  if (!rawState || typeof rawState !== "object") return fallback;

  const parsed = rawState;
  if (parsed.dateKey !== todayKey) {
    const nextState = createInitialState(todayKey, buildNextDateTasks(parsed, todayKey), parsed.historyEventsByDate);
    nextState.revision = normalizeStateRevision(parsed.revision);
    nextState.planFor = "today";
    nextState.planTimes = resolvePlanTimesForDateRollover(parsed, todayKey);
    nextState.goPressedAt = null;
    nextState.dayClosed = false;
    nextState.homeworkTasks = buildCarryoverHomeworkTasks(parsed);
    nextState.taskNameStats = normalizeTaskNameStats(parsed.taskNameStats);
    nextState.recurringPlans = normalizeRecurringPlans(parsed.recurringPlans);
    const summary = buildPastDaySummary(parsed);
    if (parsed.goPressedAt && !parsed.dayClosed && summary.total > 0) {
      nextState.previousDayPending = {
        dateKey: parsed.dateKey,
        summary
      };
      nextState.phase = "previousDayEnd";
    }
    return applyOneTimeCurrentDayReopen(nextState, todayKey);
  }

  const safe = {
    ...fallback,
    ...parsed,
    dateKey: todayKey
  };

  safe.revision = normalizeStateRevision(safe.revision);
  safe.phase = [
    "home", "completionHistory", "planning", "planConfirm", "planReport", "executionList", "execution", "review", "result",
    "departureCheck", "returnCheck", "returnReport", "clubAfterCheck", "clubAfterCheckConfirm", "dayEnd", "previousDayEnd", "settings", "recurringList", "recurringEdit", "homeworkList", "homeworkWorkType", "homeworkEdit", "submissionTemplateList", "submissionTemplateEdit"
  ].includes(safe.phase) ? safe.phase : "planning";
  safe.navHistory = Array.isArray(safe.navHistory) ? safe.navHistory : [];
  safe.homeTaskListExpanded = Boolean(safe.homeTaskListExpanded);
  safe.executionTaskListExpanded = Boolean(safe.executionTaskListExpanded);
  safe.homeViewMode = "current";
  safe.previousDayArchive = normalizePreviousDayArchive(safe.previousDayArchive);
  safe.homeReturnPhase = [
    "completionHistory", "planning", "planConfirm", "planReport", "executionList", "execution", "review", "result", "departureCheck", "returnCheck", "returnReport", "clubAfterCheck", "clubAfterCheckConfirm", "dayEnd", "submissionTemplateList", "submissionTemplateEdit"
  ].includes(safe.homeReturnPhase) ? safe.homeReturnPhase : "planning";
  safe.planFor = safe.planFor === "today" ? "today" : "tomorrow";
  safe.planTimes = { ...createDefaultPlanTimes(), ...(safe.planTimes || {}) };
  safe.tasks = Array.isArray(safe.tasks) ? safe.tasks.map((task) => normalizeTask(task, todayKey)) : [];
  safe.planningForm = normalizePlanningForm(safe.planningForm);
  safe.submissionTemplates = normalizeSubmissionTemplates(safe.submissionTemplates);
  safe.submissionTemplateEditorForm = normalizeSubmissionTemplateEditorForm(safe.submissionTemplateEditorForm);
  safe.submissionChecklistTarget = normalizeSubmissionChecklistTarget(safe.submissionChecklistTarget);
  safe.taskNameStats = normalizeTaskNameStats(safe.taskNameStats);
  safe.recurringPlans = normalizeRecurringPlans(safe.recurringPlans);
  safe.recurringForm = normalizeRecurringForm(safe.recurringForm);
  safe.departureNotification = normalizeDepartureNotificationSettings(safe.departureNotification);
  safe.notificationSoundSettings = normalizeNotificationSoundSettings(safe.notificationSoundSettings);
  safe.medicineReminder = normalizeMedicineReminderState(safe.medicineReminder, todayKey);
  safe.recurringPlansAppliedByDate = {
    ...normalizeRecurringPlansAppliedByDate(safe.recurringPlansAppliedByDate),
    ...collectAppliedRecurringDatesFromTasks(safe.tasks)
  };
  if (typeof safe.recurringSyncDateKey === "string" && !safe.recurringPlansAppliedByDate[safe.recurringSyncDateKey]) {
    safe.recurringPlansAppliedByDate[safe.recurringSyncDateKey] = true;
  }
  safe.recurringSyncDateKey = typeof safe.recurringSyncDateKey === "string" ? safe.recurringSyncDateKey : null;
  safe.historyEventsByDate = normalizeHistoryEventsByDate(safe.historyEventsByDate, todayKey);
  safe.dailySupportByDate = normalizeDailySupportByDate(safe.dailySupportByDate);
  safe.dailySpecialBelongingsByDate = normalizeDailySpecialBelongingsMap(safe.dailySpecialBelongingsByDate);
  safe.planningDailyBelongingInput = String(safe.planningDailyBelongingInput || "");
  safe.homeworkTasks = normalizeHomeworkTasks(safe.homeworkTasks);
  safe.homeworkForm = normalizeHomeworkForm(safe.homeworkForm);
  safe.running = { ...createRunningState(), ...(safe.running || {}) };
  const normalizedRunningState = normalizeRunningStateWithTasks(safe.tasks, safe.running);
  safe.tasks = normalizedRunningState.tasks;
  safe.running = normalizedRunningState.running;
  safe.review = { ...createReviewState(), ...(safe.review || {}) };
  safe.departureCheck = normalizeDepartureCheckState(safe.departureCheck);
  safe.returnCheck = normalizeReturnCheckState(safe.returnCheck);
  safe.checkTimingByDate = normalizeCheckTimingByDate(safe.checkTimingByDate);
  safe.clubAfterCheck = normalizeClubAfterCheckState(safe.clubAfterCheck, todayKey);
  safe.confirmedPlan = normalizeConfirmedPlan(safe.confirmedPlan);
  safe.previousDayPending = safe.previousDayPending || null;
  safe.dayClosed = Boolean(safe.dayClosed);
  safe.reopenedTodayDateKey = normalizeTaskDateKey(safe.reopenedTodayDateKey) || "";
  safe.lastResultReportText = String(safe.lastResultReportText || "");

  return applyOneTimeCurrentDayReopen(safe, todayKey);
}

function teardownSyncSession() {
  if (syncUnsubscribe) {
    syncUnsubscribe();
    syncUnsubscribe = null;
  }
  if (syncSaveTimer) {
    clearTimeout(syncSaveTimer);
    syncSaveTimer = null;
  }
  syncSaveInFlight = false;
  syncReady = false;
  syncOwnerUid = null;
  isApplyingRemoteState = false;
  lastSavedStateHash = "";
  lastSavedStateRevision = 0;
  lastSavedStateContentHash = "";
  syncWritesBlocked = false;
  syncStatus = "syncing";
  pendingRemoteState = null;
  pendingRemoteHash = "";
  pendingPassiveRender = false;
  localBootHasValidData = false;
  localBootRawExisted = false;
  localBootOwnerUid = "";
  clearPhaseRefreshTimer();
}

function classifyFirestoreError(operation, error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "");
  const detail = {
    category: "unknown",
    probableCause: "不明",
    firebaseConsoleSettingIssue: false,
    firestoreRuleIssue: false,
    writeBlockedUntilRelogin: false,
    suggestion: "コンソールログ詳細を確認してください。"
  };

  if (code === "permission-denied") {
    detail.category = "rules";
    detail.probableCause = "Firestoreルールで現在ユーザーの読み書きが拒否されている可能性";
    detail.firestoreRuleIssue = true;
    detail.writeBlockedUntilRelogin = true;
    detail.suggestion = "Firestoreルールで request.auth.uid と users/{uid} の一致条件を確認してください。";
    return detail;
  }

  if (code === "unauthenticated") {
    detail.category = "auth";
    detail.probableCause = "認証セッション未確立・期限切れ";
    detail.suggestion = "再ログインして認証状態を更新してください。";
    return detail;
  }

  if (code === "unavailable") {
    detail.category = "network";
    detail.probableCause = "ネットワーク断またはFirestore到達不可";
    detail.suggestion = "オンライン状態と接続先ネットワークを確認してください。";
    return detail;
  }

  if (code === "failed-precondition") {
    const msgLower = message.toLowerCase();
    if (msgLower.includes("firestore api") || msgLower.includes("database") || msgLower.includes("index")) {
      detail.category = "console-setting";
      detail.firebaseConsoleSettingIssue = true;
      detail.probableCause = "Firebase Console側のFirestore有効化・DB作成・設定不足の可能性";
      detail.writeBlockedUntilRelogin = true;
      detail.suggestion = "Firestore Databaseの作成状態、API有効化、必要な設定を確認してください。";
      return detail;
    }
  }

  if (code === "not-found") {
    detail.category = "console-setting";
    detail.firebaseConsoleSettingIssue = true;
    detail.probableCause = "Firestoreデータベース未作成、または参照先不整合の可能性";
    detail.writeBlockedUntilRelogin = true;
    detail.suggestion = "Firebase ConsoleでFirestore Databaseが作成済みか確認してください。";
    return detail;
  }

  if (code === "resource-exhausted") {
    detail.category = "quota";
    detail.probableCause = "クォータ超過の可能性";
    detail.suggestion = "Firebase利用量・請求設定を確認してください。";
    return detail;
  }

  return detail;
}

function reportFirestoreError(operation, error, extra = {}) {
  const info = classifyFirestoreError(operation, error);
  const code = String(error?.code || "");
  const message = String(error?.message || "");

  if (!SYNC_DEBUG) {
    console.error("[Sync] Firestore error", { operation, code, message });
  } else {
    console.groupCollapsed(`[Sync][${operation}] Firestore error: ${code || "(no-code)"}`);
    console.error("error", error);
    console.log("operation", operation);
    console.log("code", code);
    console.log("message", message);
    console.log("probableCause", info.probableCause);
    console.log("firebaseConsoleSettingIssue", info.firebaseConsoleSettingIssue);
    console.log("firestoreRuleIssue", info.firestoreRuleIssue);
    console.log("category", info.category);
    console.log("suggestion", info.suggestion);
    if (Object.keys(extra).length > 0) {
      console.log("context", extra);
    }
    console.groupEnd();
  }

  if (info.writeBlockedUntilRelogin) {
    syncWritesBlocked = true;
  }
  return info;
}

async function startSyncSessionForUser(user) {
  const uid = String(user?.uid || "");
  if (!uid) return;

  teardownSyncSession();
  syncOwnerUid = uid;
  syncStatus = navigator.onLine ? "syncing" : "offline";
  requestPassiveRender();

  const appStateRef = getAppStateDocRef(uid);
  let shouldPushLocalState = false;
  let snapshot;
  try {
    snapshot = await getDoc(appStateRef);
  } catch (error) {
    reportFirestoreError("initial-read", error, { uid });
    throw error;
  }

  if (snapshot.exists() && isValidSyncPayload(snapshot.data())) {
    const payload = snapshot.data();
    const remoteState = payload.state;
    const remoteRevision = getStateRevision(remoteState);
    const localRevision = getStateRevision(state);
    const remoteContentHash = hashStateContent(remoteState);
    const localContentHash = hashStateContent(state);

    trackLastSavedStateMetrics(remoteState);

    if (remoteRevision > localRevision) {
      applyRemoteStateKeepingCurrentPhase(remoteState);
      trackLastSavedStateMetrics(state);
    } else if (remoteRevision < localRevision || remoteContentHash !== localContentHash) {
      shouldPushLocalState = true;
    }
  } else {
    const canSeedFromLocal = localBootHasValidData && (!localBootOwnerUid || localBootOwnerUid === uid);
    const seedState = canSeedFromLocal ? cloneStateForSync() : createInitialState(getTodayKeyJst());
    try {
      await setDoc(appStateRef, {
        state: seedState,
        schemaVersion: SYNC_SCHEMA_VERSION,
        updatedBy: uid,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      reportFirestoreError("initial-seed-write", error, { uid });
      throw error;
    }
    trackLastSavedStateMetrics(seedState);
    if (!canSeedFromLocal && !localBootRawExisted) {
      applyRemoteStateKeepingCurrentPhase(seedState);
      trackLastSavedStateMetrics(state);
    }
  }

  syncUnsubscribe = onSnapshot(appStateRef, (docSnap) => {
    if (!docSnap.exists()) return;
    const payload = docSnap.data();
    if (!isValidSyncPayload(payload)) return;
    const remoteHash = hashStateObject(payload.state);
    if (!remoteHash) return;

    const remoteRevision = getStateRevision(payload.state);
    const localRevision = getStateRevision(state);

    if (payload.updatedBy === uid && remoteHash === lastSavedStateHash) {
      if (syncStatus !== "offline") syncStatus = "synced";
      return;
    }

    if (remoteRevision < localRevision) {
      if (syncStatus !== "offline") syncStatus = "synced";
      return;
    }

    const currentHash = hashStateObject(state);
    if (remoteRevision === localRevision) {
      if (remoteHash !== currentHash) {
        if (syncStatus !== "offline") syncStatus = "synced";
        void scheduleFirestoreSave({ immediate: true });
        return;
      }
      trackLastSavedStateMetrics(payload.state);
      if (syncStatus !== "offline") syncStatus = "synced";
      return;
    }

    if (isUserEditing()) {
      pendingRemoteState = payload.state;
      pendingRemoteHash = remoteHash;
      if (syncStatus !== "offline") syncStatus = "synced";
      return;
    }

    applyRemoteStateKeepingCurrentPhase(payload.state);
    trackLastSavedStateMetrics(state);
    if (syncStatus !== "offline") syncStatus = "synced";
    requestPassiveRender();
  }, (error) => {
    reportFirestoreError("snapshot-listen", error, { uid });
    syncStatus = navigator.onLine ? "error" : "offline";
    requestPassiveRender();
  });

  syncReady = true;
  syncStatus = navigator.onLine ? "synced" : "offline";
  localStorage.setItem(getUserLocalStorageOwnerKey(uid), uid);
  if (shouldPushLocalState) {
    void scheduleFirestoreSave({ immediate: true });
  }
}

function shouldSyncToFirestore() {
  if (isApplyingRemoteState) return false;
  if (!currentUser?.uid) return false;
  if (!syncReady) return false;
  if (syncOwnerUid !== currentUser.uid) return false;
  if (syncWritesBlocked) return false;
  return true;
}

function scheduleFirestoreSave(options = {}) {
  if (!shouldSyncToFirestore()) return Promise.resolve({ status: "local-only" });

  const nextHash = hashStateContent(state);
  const nextRevision = getStateRevision(state);
  if (!nextHash) {
    pendingSyncHash = "";
    return Promise.resolve({ status: "synced" });
  }
  if (nextHash === lastSavedStateContentHash && nextRevision <= lastSavedStateRevision) {
    pendingSyncHash = "";
    return Promise.resolve({ status: "synced" });
  }

  pendingSyncHash = nextHash;
  const completionPromise = options.awaitCompletion ? ensureSyncDrainPromise() : null;

  if (syncSaveTimer) {
    clearTimeout(syncSaveTimer);
  }

  if (syncStatus !== "offline") {
    syncStatus = "saving";
  }

  if (options.immediate) {
    syncSaveTimer = null;
    void flushFirestoreSave(nextHash);
  } else {
    syncSaveTimer = setTimeout(() => {
      syncSaveTimer = null;
      void flushFirestoreSave(nextHash);
    }, SYNC_SAVE_DEBOUNCE_MS);
  }

  return completionPromise || Promise.resolve({ status: "scheduled" });
}

async function flushFirestoreSave(expectedHash) {
  if (!shouldSyncToFirestore()) {
    resolveSyncDrain({ status: "local-only" });
    return;
  }

  const targetHash = pendingSyncHash || expectedHash;
  if (syncSaveInFlight) return;
  if (!targetHash || (targetHash === lastSavedStateContentHash && getStateRevision(state) <= lastSavedStateRevision)) {
    if (targetHash === lastSavedStateContentHash) {
      pendingSyncHash = "";
    }
    if (!syncSaveTimer) {
      resolveSyncDrain({ status: "synced" });
    }
    return;
  }

  syncSaveInFlight = true;
  const uid = currentUser.uid;
  try {
    const appStateRef = getAppStateDocRef(uid);
    const localStateForWrite = cloneStateForSync();
    const localRevision = getStateRevision(localStateForWrite);

    const txResult = await runTransaction(db, async (transaction) => {
      const remoteSnap = await transaction.get(appStateRef);
      let remoteState = null;
      let remoteRevision = 0;
      if (remoteSnap.exists() && isValidSyncPayload(remoteSnap.data())) {
        remoteState = remoteSnap.data().state;
        remoteRevision = getStateRevision(remoteState);
      }

      if (remoteRevision > localRevision) {
        return {
          accepted: false,
          remoteState,
          remoteRevision
        };
      }

      const nextRevision = localRevision > remoteRevision ? localRevision : (remoteRevision + 1);
      localStateForWrite.revision = nextRevision;
      transaction.set(appStateRef, {
        state: localStateForWrite,
        schemaVersion: SYNC_SCHEMA_VERSION,
        updatedBy: uid,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return {
        accepted: true,
        state: localStateForWrite
      };
    });

    if (!txResult?.accepted) {
      if (txResult?.remoteState && getStateRevision(txResult.remoteState) > getStateRevision(state)) {
        if (isUserEditing()) {
          pendingRemoteState = txResult.remoteState;
          pendingRemoteHash = hashStateObject(txResult.remoteState);
        } else {
          applyRemoteStateKeepingCurrentPhase(txResult.remoteState);
          requestPassiveRender();
        }
        trackLastSavedStateMetrics(txResult.remoteState);
      }
      if (syncStatus !== "offline") syncStatus = "synced";
      resolveSyncDrain({ status: "synced" });
      return;
    }

    const writtenState = txResult.state;
    state.revision = getStateRevision(writtenState);
    localStorage.setItem(getUserLocalStorageStateKey(currentUser?.uid || ""), JSON.stringify(state));
    if (currentUser?.uid) {
      localStorage.setItem(getUserLocalStorageOwnerKey(currentUser.uid), currentUser.uid);
    }
    lastPersistedContentHash = hashStateContent(state);
    trackLastSavedStateMetrics(writtenState);

    if (pendingSyncHash === targetHash) {
      pendingSyncHash = "";
    }
    if (syncStatus !== "offline") syncStatus = "synced";
  } catch (error) {
    reportFirestoreError("save-write", error, {
      uid,
      expectedHashLength: String(expectedHash || "").length
    });
    syncStatus = navigator.onLine ? "error" : "offline";
    resolveSyncDrain({ status: "local-only", remoteError: error });
  } finally {
    syncSaveInFlight = false;
    requestPassiveRender();
    if (shouldSyncToFirestore() && pendingSyncHash && pendingSyncHash !== lastSavedStateContentHash && syncStatus !== "error" && syncStatus !== "offline") {
      void flushFirestoreSave(pendingSyncHash);
      return;
    }
    if (!syncSaveTimer) {
      resolveSyncDrain(pendingSyncHash && pendingSyncHash !== lastSavedStateContentHash ? { status: "local-only" } : { status: "synced" });
    }
  }
}

function getSyncStatusText() {
  if (!currentUser) return "";
  if (!syncReady) return "同期中";
  if (syncStatus === "saving") return "保存中";
  if (syncStatus === "offline") return "オフライン";
  if (syncStatus === "error") return "同期エラー";
  return "同期済み";
}

function enforcePriorityPhase() {
  const promptStateChanged = syncReturnCheckReminderState();
  if (promptStateChanged) {
    saveState();
  }

  if (state.previousDayPending) {
    state.phase = "previousDayEnd";
    return;
  }

  if (state.phase === "execution" && state.running.taskId && !state.running.isPaused) {
    return;
  }

  if (shouldAutoPromptDepartureCheck()) {
    if (state.phase !== "departureCheck") {
      state.departureCheck.activatedOnce = true;
      state.departureCheck.lastAutoPromptAt = Date.now();
      state.phase = "departureCheck";
    }
    return;
  }

}

function renderPreviousDayEnd() {
  const pending = state.previousDayPending || { dateKey: getTodayKeyJst(), summary: { total: 0, done: 0, unfinished: 0, planned: 0, actual: 0 } };
  const s = pending.summary || { total: 0, done: 0, unfinished: 0, planned: 0, actual: 0 };
  const targetDateKey = normalizeTaskDateKey(pending.dateKey) || getTodayKeyJst();
  const report = getPreviousDayReportState(targetDateKey);
  pending.report = report;

  renderScreen(`
    <h2>前日分の夜の最終確認</h2>
    <p class="helper">前日の未完了と反省を、今日のうちに終了してください。<br />この入力は前日分のデータとして保存され、当日分の予定には影響しません。</p>
    <div class="summary">
      <p>対象日: ${escapeHtml(targetDateKey)}</p>
      <p>予定: ${s?.total || 0}件</p>
      <p>完了: ${s?.done || 0}件</p>
      <p>未完了: ${s?.unfinished || 0}件</p>
      <p>予定時間: ${s?.planned || 0}分</p>
      <p>実績時間: ${s?.actual || 0}分</p>
    </div>
    <div class="task-form-box">
      <div class="form-stack">
        <div>
          <label for="prevDayDelayReason">遅延理由</label>
          <select id="prevDayDelayReason" required>
            <option value="">未選択</option>
            <option value="sleep" ${report.delayReason === "sleep" ? "selected" : ""}>睡眠不足</option>
            <option value="schedule" ${report.delayReason === "schedule" ? "selected" : ""}>予定の立て直し不足</option>
            <option value="health" ${report.delayReason === "health" ? "selected" : ""}>体調・病気</option>
            <option value="forget" ${report.delayReason === "forget" ? "selected" : ""}>忘れていた</option>
            <option value="other" ${report.delayReason === "other" ? "selected" : ""}>その他</option>
            <option value="none" ${report.delayReason === "none" ? "selected" : ""}>遅延なし</option>
          </select>
        </div>
        <div>
          <label for="prevDayImprovement">改善策・反省</label>
          <textarea id="prevDayImprovement" rows="4" placeholder="例: 早寝して、翌日のタスク順を前もって決める" required>${escapeHtml(report.improvement || "")}</textarea>
        </div>
        <div>
          <p class="legend">薬の服用報告</p>
          <label class="option-item"><input type="checkbox" id="prevDayMedicineBlue" ${report.medicineReminder.blue.done ? "checked" : ""} />青の薬を飲んだ</label>
          <label class="option-item"><input type="checkbox" id="prevDayMedicineRed" ${report.medicineReminder.red.done ? "checked" : ""} />赤の薬を飲んだ</label>
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="savePrevDayReportBtn" class="btn-main" type="button">前日分を完了として保存</button>
      </div>
      <p id="prevDayReportMsg" class="helper" aria-live="polite"></p>
    </div>
    <div id="prevReportText" class="report-box"></div>
  `);

  const reportText = `【前日分の結果】\n対象日:${targetDateKey}\n予定:${s?.total || 0}件\n完了:${s?.done || 0}件\n未完了:${s?.unfinished || 0}件\n予定時間:${s?.planned || 0}分\n実績時間:${s?.actual || 0}分\n遅延理由:${report.delayReason || "未選択"}\n改善策:${report.improvement || "未入力"}`;
  document.getElementById("prevReportText").textContent = reportText;

  document.getElementById("prevDayMedicineBlue")?.addEventListener("change", (event) => {
    report.medicineReminder.blue.done = Boolean(event.target.checked);
    report.medicineReminder.blue.doneAt = report.medicineReminder.blue.done ? getCurrentJstTimeLabel() : "";
  });
  document.getElementById("prevDayMedicineRed")?.addEventListener("change", (event) => {
    report.medicineReminder.red.done = Boolean(event.target.checked);
    report.medicineReminder.red.doneAt = report.medicineReminder.red.done ? getCurrentJstTimeLabel() : "";
  });

  document.getElementById("savePrevDayReportBtn").addEventListener("click", () => {
    const delayReasonEl = document.getElementById("prevDayDelayReason");
    const improvementEl = document.getElementById("prevDayImprovement");
    const msgEl = document.getElementById("prevDayReportMsg");
    const nextDelayReason = String(delayReasonEl?.value || "").trim();
    const nextImprovement = String(improvementEl?.value || "").trim();

    if (Number(s?.unfinished || 0) > 0 && !nextDelayReason) {
      msgEl.textContent = "遅延理由を選択してください。";
      return;
    }
    if (Number(s?.unfinished || 0) > 0 && !nextImprovement) {
      msgEl.textContent = "改善策・反省を入力してください。";
      return;
    }
    if (!nextDelayReason && !nextImprovement && Number(s?.unfinished || 0) === 0) {
      msgEl.textContent = "反省の自由記述を入力してください。";
      return;
    }

    report.delayReason = nextDelayReason;
    report.improvement = nextImprovement;
    report.medicineReminder.dateKey = targetDateKey;
    report.completed = true;
    report.completionType = resolvePreviousDayReportCompletionType(report, s);
    report.completedAtMs = Date.now();
    pending.report = normalizePreviousDayReport(report, targetDateKey);
    state.previousDayPending = {
      ...pending,
      report: pending.report,
      completedAtMs: Date.now()
    };

    const prevDateKey = normalizeTaskDateKey(targetDateKey) || "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(prevDateKey)) {
      state.previousDayArchive = {
        dateKey: prevDateKey,
        planTimes: { ...createDefaultPlanTimes() },
        tasks: [],
        belongingsItems: [],
        totalPlanned: Number(s?.planned) || 0,
        totalActual: Number(s?.actual) || 0,
        report: pending.report
      };
    }
    state.previousDayPending = null;
    state.homeDisplayDateKey = getTodayKeyJst();
    state.dayClosed = false;
    state.homeViewMode = "current";
    state.homeTaskListExpanded = false;
    state.phase = "home";
    saveState();
    render();
  });
}

function renderHome() {
  const runningTask = getRunningTask();
  if (runningTask && !state.running.isPaused) {
    checkOverrunNotification(getRunningElapsedSeconds());
  }
  const homeContext = getHomeDisplayContext();
  const isPreviousView = homeContext.isPreviousView;
  const displayedDateKey = normalizeTaskDateKey(getDisplayedHomeDateKey()) || getTodayKeyJst();
  const homeActionAvailability = getHomeActionAvailability();
  const canExecuteDisplayedTasks = homeActionAvailability.canOpenExecution;
  const canOpenHomework = homeActionAvailability.canOpenHomework;
  const canOpenCompletionHistory = homeActionAvailability.canOpenCompletionHistory;
  const departureInfo = getDepartureTimingInfo();
  const showDepartureCheckHomeButton = !isPreviousView
    && Boolean(departureInfo)
    && departureInfo.msUntil <= 60 * 60000
    && departureInfo.msUntil >= 15 * 60000;
  const departureReminder = showDepartureCheckHomeButton ? getDepartureReminderForHome(departureInfo) : null;
  const showReturnCheckHomeButton = !isPreviousView
    && state.departureCheck.done
    && getReturnCheckReminderStatus() !== "none";
  const showClubAfterCheckHomeButton = !isPreviousView && shouldShowClubAfterCheckHomeNotice();
  const previousDayReportWarning = shouldShowPreviousDayReportWarning();
  const carryoverInfo = !isPreviousView ? getCarryoverReviewInfo() : null;
  const showCarryoverReviewWarning = Boolean(carryoverInfo && carryoverInfo.unfinished > 0);
  const pendingHomework = isPreviousView ? [] : getSortedPendingHomeworkTasks();
  const homeworkPending = pendingHomework.length;
  const homeworkLabel = homeworkPending > 0 ? `宿題・課題（${homeworkPending}件）` : "宿題・課題";
  const homeworkSummaryHtml = renderHomeHomeworkSummary(pendingHomework);
  const completedCheckSummaryHtml = isPreviousView ? "" : renderHomeCompletedCheckSummary();
  const medicineSummaryHtml = isPreviousView ? "" : renderHomeMedicineSummary();
  const shouldShowMedicineSummaryOnTop = !isPreviousView && (() => {
    const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
    if (isMedicineDoneAll(reminder)) return false;
    const now = getNowInJst();
    return now.getHours() >= 18;
  })();
  const medicineSummaryTopHtml = shouldShowMedicineSummaryOnTop ? medicineSummaryHtml : "";
  const medicineSummaryBottomHtml = shouldShowMedicineSummaryOnTop ? "" : medicineSummaryHtml;
  const syncText = getSyncStatusText();
  if (todayLabel) {
    todayLabel.textContent = "";
  }
  if (syncHeaderLabel) {
    syncHeaderLabel.textContent = "";
  }
  if (headerHomeActions) {
    headerHomeActions.innerHTML = `
      <button id="openSettingsTextBtn" class="top-text-action" type="button" ${getBusyDisabledAttr()}>⚙ 設定</button>
    `;
    document.getElementById("openSettingsTextBtn")?.addEventListener("click", () => changePhase("settings", false));
  }
  const belongingsItems = homeContext.belongingsItems;
  const belongingsHtml = belongingsItems.length === 0
    ? `<p class="home-overview-belongings-none">持ち物・やること一覧：なし</p>`
    : `<p class="home-overview-belongings-title">持ち物・やること一覧</p><ul class="home-belongings-list">${belongingsItems.map((item) => `<li>・${escapeHtml(item)}</li>`).join("")}</ul>`;
  const displayTasks = homeContext.tasks;
  const showRunningReminder = !isPreviousView && isRunningTaskReminderVisible();
  const runningReminderLabel = showRunningReminder ? buildRunningReminderTaskLabel(runningTask) : "";
  const homeDateRelativeLabel = getHomeDateRelativeLabel(homeContext.dateKey);

  renderScreen(`
    <div class="home-title-row">
      <h2 class="home-title-item">${escapeHtml(formatHomeDateHeading(homeContext.dateKey))}</h2>
      ${homeDateRelativeLabel ? `<span class="home-title-relative">${escapeHtml(homeDateRelativeLabel)}</span>` : ""}
    </div>
    ${(!isPreviousView || displayedDateKey !== getTodayKeyJst()) ? `
      <div class="home-task-more-row home-task-more-row-split">
        <button id="openPreviousDayBtn" class="btn-quiet" type="button">＜ 前日を見る</button>
        <button id="openNextDayBtn" class="btn-quiet" type="button">${isPreviousView ? "翌日に行く ＞" : "次の日を見る ＞"}</button>
      </div>
    ` : ""}
    ${showRunningReminder ? `
      <div class="notice warn home-running-reminder">
        <p>🟡 もう少し続けています</p>
        <p>${escapeHtml(runningReminderLabel)}</p>
        <div class="btn-row split compact-stack">
          <button id="homeReminderCompleteBtn" class="btn-ok" type="button">完了</button>
          <button id="homeReminderInterruptBtn" class="btn-quiet" type="button">中断</button>
        </div>
      </div>
    ` : ""}
    ${showDepartureCheckHomeButton ? `<div class="notice warn"><p>🟡 出発前チェック${departureReminder ? `（あと${departureReminder.minutesLeft}分）` : ""}</p><div class="btn-row compact-stack"><button id="openDepartureCheckNowBtn" class="btn-sub" type="button">今チェックする</button></div></div>` : ""}
    ${previousDayReportWarning ? `<div class="notice warn"><p>⚠ 前日${escapeHtml(normalizeTaskDateKey(state.previousDayPending?.dateKey) || "- ")}の夜の最終確認が未完了です。</p><div class="btn-row compact-stack"><button id="openPreviousDayReportBtn" class="btn-sub" type="button">前日分を再開する</button></div></div>` : ""}
    ${showCarryoverReviewWarning ? `<div class="notice warn"><p>⚠ 前日${escapeHtml(carryoverInfo.prevDateKey)}の未完了が${carryoverInfo.unfinished}件あります。</p><div class="btn-row compact-stack"><button id="openCarryoverReviewBtn" class="btn-sub" type="button">振り返って再開する</button></div></div>` : ""}
    ${showReturnCheckHomeButton ? `<div class="notice warn return-check-notice"><p>帰宅後チェックが未完了です。</p><div class="btn-row compact-stack"><button id="openReturnCheckNowBtn" class="btn-sub" type="button">帰宅後チェックをする</button></div></div>` : ""}
    ${showClubAfterCheckHomeButton ? `<div class="notice warn return-check-notice"><p>⚾ 部活後チェック（未完了）</p><div class="btn-row compact-stack"><button id="openClubAfterCheckBtn" class="btn-sub" type="button">部活後チェックをする</button></div></div>` : ""}
    ${getPendingReturnHomeworkAlerts().map((alert) => `
      <div class="notice warn return-homework-alert">
        <p class="return-homework-alert-title"><span aria-hidden="true">⚠</span> <strong>${escapeHtml(formatReturnCheckHomeworkAlertText(alert.dateKey))}</strong></p>
        <div class="btn-row compact-stack">
          <button class="btn-sub return-homework-alert-btn" type="button" data-return-homework-alert-date="${escapeHtml(alert.dateKey)}">完了</button>
        </div>
      </div>
    `).join("")}
    ${medicineSummaryTopHtml}
    <div class="home-overview">
      <div class="home-overview-left">
        <p>起床 ${formatTimeForDisplay(homeContext.planTimes.wakeUp)}</p>
        <p>出発 ${formatTimeForDisplay(homeContext.planTimes.departure)}</p>
        <p>帰宅 ${formatTimeForDisplay(homeContext.planTimes.returnHome)}</p>
        <p>勉強 ${formatTimeForDisplay(homeContext.planTimes.studyStart)}</p>
      </div>
      <div class="home-overview-right">${belongingsHtml}</div>
    </div>
    <div class="btn-row compact-stack">
      <button id="openPlanningForThisDayBtn" class="btn-main home-planning-btn" type="button" ${homeActionAvailability.canOpenPlanning ? "" : "disabled"}>予定の入力・修正</button>
    </div>
    <hr class="sep" />

    <ul class="home-task-list" id="homeTaskList"></ul>

    <div class="btn-row">
      <button id="openExecutionBtn" class="btn-main" type="button" ${homeActionAvailability.canOpenExecution ? "" : "disabled"}>タスク実行へ</button>
    </div>

    <div class="btn-row compact-stack">
      <button id="openHomeworkBtn" class="btn-quiet" type="button" ${canOpenHomework ? "" : "disabled"}>${homeworkLabel}</button>
    </div>

    <div class="btn-row compact-stack">
      <button id="openCompletionHistoryBtn" class="btn-danger" type="button" ${canOpenCompletionHistory ? "" : "disabled"}>完了履歴を見る</button>
    </div>

    ${homeworkSummaryHtml}
    ${completedCheckSummaryHtml}
    ${medicineSummaryBottomHtml}

    <p class="home-sync-footer">同期：${escapeHtml(syncText || "-")}</p>
    <div class="home-logout-row">
      <button id="homeLogoutBtn" class="home-logout-btn" type="button" ${getBusyDisabledAttr()}>ログオフ</button>
    </div>
  `);

  const list = document.getElementById("homeTaskList");
  if (displayTasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "home-task-empty";
    empty.textContent = "予定タスクはまだありません。";
    list.appendChild(empty);
  }

  displayTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "home-task-row";
    const status = getHomeStatusIcon(task);
    const statusClass = status === "【対応中】"
      ? " home-task-status-active"
      : (status === "【再開】" ? " home-task-status-resume" : "");
    if (canExecuteDisplayedTasks) {
      li.setAttribute("role", "button");
      li.setAttribute("tabindex", "0");
      li.dataset.taskId = task.id;
    } else {
      li.setAttribute("aria-disabled", "true");
      li.removeAttribute("tabindex");
      li.removeAttribute("role");
    }
    li.innerHTML = `
      <div class="home-task-main">
        <p class="home-task-line1"><span class="home-task-status${statusClass}" aria-hidden="true">${status}</span><span class="home-task-name">${escapeHtml(task.name)}</span><span class="home-task-meta">予定${task.plannedMinutes}分　実績${getHomeActualText(task)}</span></p>
      </div>
    `;
    list.appendChild(li);
  });

  if (canExecuteDisplayedTasks) {
    list.querySelectorAll("li[data-task-id]").forEach((row) => {
      row.addEventListener("click", () => {
        const taskId = row.dataset.taskId;
        if (!taskId) return;
        const isCurrentRunning = state.running.taskId === taskId && !state.running.isPaused;
        if (isCurrentRunning) {
          changePhase("execution", false);
          return;
        }
        startTask(taskId);
      });
      row.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        row.click();
      });
    });
  }

  document.getElementById("openNextDayBtn")?.addEventListener("click", async () => {
    const currentHomeDateKey = getCurrentHomeDateKey();
    if (currentHomeDateKey === getTodayKeyJst()) {
      const nextDateKey = addDaysToDateKey(currentHomeDateKey, 1);
      const ok = await showNextDayViewConfirmDialog(nextDateKey);
      if (!ok) return;
    }
    shiftHomeDisplayDate(1);
  });

  document.getElementById("openPreviousDayBtn")?.addEventListener("click", () => {
    shiftHomeDisplayDate(-1);
  });

  if (!isPreviousView) {
    if (canOpenHomework) {
      document.getElementById("openHomeworkBtn")?.addEventListener("click", () => changePhase("homeworkList", false));
    }
    document.getElementById("openMedicineReminderBtn")?.addEventListener("click", () => openMedicineReminderOverlay(true));
    bindTextAction("openMedicineReminderCard", () => openMedicineReminderOverlay(true));
    document.querySelectorAll("[data-home-completed-check-kind]").forEach((button) => {
      button.addEventListener("click", () => {
        const kind = String(button.getAttribute("data-home-completed-check-kind") || "");
        if (!kind) return;
        openHomeCompletedCheckReview(kind);
      });
    });
    document.getElementById("continueDepartureCheckBtn")?.addEventListener("click", () => changePhase("departureCheck", false));
    document.getElementById("openDepartureCheckNowBtn")?.addEventListener("click", () => changePhase("departureCheck", false));
    document.getElementById("openPreviousDayReportBtn")?.addEventListener("click", () => {
      state.phase = "previousDayEnd";
      saveState();
      render();
    });
    document.getElementById("openCarryoverReviewBtn")?.addEventListener("click", openCarryoverReviewFlow);
    document.getElementById("openReturnCheckNowBtn")?.addEventListener("click", () => changePhase("returnCheck", false));
    document.querySelectorAll("[data-return-homework-alert-date]").forEach((button) => {
      button.addEventListener("click", () => {
        const dateKey = String(button.getAttribute("data-return-homework-alert-date") || "");
        if (!dateKey) return;
        completeReturnCheckHomeworkAlert(dateKey);
      });
    });
    document.getElementById("openClubAfterCheckBtn")?.addEventListener("click", () => changePhase("clubAfterCheck", false));
    document.getElementById("homeReminderCompleteBtn")?.addEventListener("click", openTaskCompleteConfirmDialog);
    document.getElementById("homeReminderInterruptBtn")?.addEventListener("click", interruptRunningTask);
  }

  if (homeActionAvailability.canOpenPlanning) {
    document.getElementById("openPlanningForThisDayBtn")?.addEventListener("click", () => {
      const displayedDateKey = normalizeTaskDateKey(homeActionAvailability.displayDateKey)
        || getCurrentHomeDateKey()
        || getTodayKeyJst();
      state.planningTargetDateKey = displayedDateKey;
      state.planningForm = createPlanningForm();
      planningRecurringPickerOpen = false;
      gptImportPanel = { open: false, text: "", preview: null, error: "" };
      changePhase("planning", false);
    });
  }

  if (homeActionAvailability.canOpenExecution) {
    document.getElementById("openExecutionBtn")?.addEventListener("click", () => changePhase("executionList", false));
  }

  if (canOpenCompletionHistory) {
    document.getElementById("openCompletionHistoryBtn")?.addEventListener("click", () => changePhase("completionHistory", false));
  }
  document.getElementById("homeLogoutBtn")?.addEventListener("click", performLogout);
}

function formatHistoryEventTime(event) {
  const rawLabel = String(event?.timeLabel || "");
  if (/^\d{2}:\d{2}$/.test(rawLabel)) return rawLabel;
  const occurredAtMs = Number(event?.occurredAtMs);
  if (Number.isFinite(occurredAtMs) && occurredAtMs > 0) {
    const dt = new Date(occurredAtMs);
    return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  }
  return "--:--";
}

function getCompletionHistoryEventLabel(event) {
  const type = String(event?.type || "");
  if (type === HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED) return "出発前チェック完了";
  if (type === HISTORY_EVENT_TYPE_CHECK_RETURN_COMPLETED) return "帰宅後チェック完了";
  if (type === HISTORY_EVENT_TYPE_CLUB_AFTER_CHECK_COMPLETED) return "部活後チェック完了";
  if (type === HISTORY_EVENT_TYPE_MEDICINE_BLUE_COMPLETED) return "青の薬　完了";
  if (type === HISTORY_EVENT_TYPE_MEDICINE_RED_COMPLETED) return "赤の薬　完了";
  return "";
}

function getTaskHistoryActionLabel(type) {
  if (type === HISTORY_EVENT_TYPE_TASK_STARTED) return "開始";
  if (type === HISTORY_EVENT_TYPE_TASK_PAUSED) return "中断";
  if (type === HISTORY_EVENT_TYPE_TASK_RESUMED) return "再開";
  if (type === HISTORY_EVENT_TYPE_TASK_COMPLETED) return "完了";
  return "";
}

function isTaskHistoryEventType(type) {
  return type === HISTORY_EVENT_TYPE_TASK_STARTED
    || type === HISTORY_EVENT_TYPE_TASK_PAUSED
    || type === HISTORY_EVENT_TYPE_TASK_RESUMED
    || type === HISTORY_EVENT_TYPE_TASK_COMPLETED;
}

function getTaskHistoryGroupKey(event) {
  const taskId = String(event?.taskId || "").trim();
  if (taskId) return `task:${taskId}`;
  return "";
}

function getCompletionHistoryEventsForCurrentDate() {
  const dateKey = getCompletionHistoryTargetDateKey();
  if (!dateKey) return [];
  const raw = state.historyEventsByDate && typeof state.historyEventsByDate === "object"
    ? state.historyEventsByDate[dateKey]
    : [];
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((event) => normalizeHistoryEvent(event, dateKey))
    .filter((event) => event && HISTORY_EVENT_DISPLAYABLE_TYPES.has(String(event.type || "")))
    .sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));
}

function resolveTaskContentForHistoryEvent(event, dateKey = getCompletionHistoryTargetDateKey()) {
  const taskId = String(event?.taskId || "").trim();
  if (taskId) {
    const task = findTask(taskId);
    const content = String(task?.content || "").trim();
    if (content) return content;
  }

  const taskName = String(event?.taskNameSnapshot || "").trim();
  if (!taskName) return "";
  const tasks = getTasksForDate(dateKey);
  const matches = tasks.filter((task) => String(task?.name || "").trim() === taskName);
  if (matches.length !== 1) return "";
  return String(matches[0]?.content || "").trim();
}

function getHistoryDateKeyFromTimestampMs(timestampMs) {
  const rawMs = Number(timestampMs);
  if (!Number.isFinite(rawMs) || rawMs <= 0) return "";
  const text = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(rawMs));
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function formatHistoryMonthDayLabel(dateKey) {
  const match = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "--/--";
  return `${Number(match[2])}/${Number(match[3])}`;
}

function formatHistoryDateTimeLabel(timestampMs, fallbackDateKey = "") {
  const rawMs = Number(timestampMs);
  if (!Number.isFinite(rawMs) || rawMs <= 0) {
    return `${formatHistoryMonthDayLabel(fallbackDateKey)} --:--`;
  }
  const dt = new Date(rawMs);
  const timeText = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(dt);
  const dateKey = getHistoryDateKeyFromTimestampMs(rawMs) || fallbackDateKey;
  return `${formatHistoryMonthDayLabel(dateKey)} ${timeText}`;
}

function buildHomeworkCompletionHistoryEntries(dateKey = getCompletionHistoryTargetDateKey()) {
  const targetDateKey = normalizeTaskDateKey(dateKey);
  if (!targetDateKey) return [];

  return state.homeworkTasks
    .map((item) => {
      if (!item) return null;

      const template = findSubmissionTemplate(item.submissionTemplateId);
      const templateName = String(template?.name || "").trim() || "提出確認";
      const templateItems = Array.isArray(template?.items) ? template.items : [];
      const checkedSet = new Set(normalizeSubmissionCheckedItemIds(item.submissionCheckedItemIds));
      const checkedLabels = templateItems
        .filter((templateItem) => checkedSet.has(templateItem.id))
        .map((templateItem) => String(templateItem?.label || "").trim())
        .filter(Boolean);
      const remainingLabels = templateItems
        .filter((templateItem) => !checkedSet.has(templateItem.id))
        .map((templateItem) => String(templateItem?.label || "").trim())
        .filter(Boolean);
      const remainingCount = Math.max(templateItems.length - checkedLabels.length, 0);
      const createdAtMs = Number(item.createdAtMs);
      const completedAtMs = Number(item.completedAtMs);
      const createdDateKey = getHistoryDateKeyFromTimestampMs(createdAtMs);
      const completedDateKey = getHistoryDateKeyFromTimestampMs(completedAtMs);
      const includeCompleted = Boolean(item.done)
        && completedDateKey === targetDateKey;
      const includeInProgress = !item.done
        && remainingCount > 0
        && (item.deadlineDate === targetDateKey || createdDateKey === targetDateKey);

      if (!includeCompleted && !includeInProgress) return null;

      if (includeCompleted) {
        return {
          kind: "homework",
          mode: "completed",
          occurredAtMs: Number.isFinite(completedAtMs) && completedAtMs > 0 ? completedAtMs : createdAtMs,
          lineLabel: `${formatHistoryDateTimeLabel(completedAtMs, targetDateKey)}　${templateName}　完了`
        };
      }

      return {
        kind: "homework",
        mode: "progress",
        occurredAtMs: Number.isFinite(createdAtMs) && createdAtMs > 0 ? createdAtMs : 0,
        timeLabel: formatHistoryEventTime({ occurredAtMs: createdAtMs }),
        homeworkName: String(item.name || "").trim() || "（宿題・課題）",
        templateName,
        remainingCount,
        remainingLabel: remainingCount <= 0
          ? ""
          : remainingCount === 1
            ? `次：${remainingLabels[0] || ""}`
            : `次：${remainingLabels[0] || ""}（他${remainingCount - 1}項目）`,
        deadlineLabel: `期限：${formatHistoryMonthDayLabel(item.deadlineDate)}`
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));
}

function buildHomeworkSubmissionItemCompletionHistoryEntries(dateKey = getCompletionHistoryTargetDateKey()) {
  const targetDateKey = normalizeTaskDateKey(dateKey);
  if (!targetDateKey) return [];

  return state.homeworkTasks
    .flatMap((item) => {
      if (!item) return [];
      const events = Array.isArray(item.submissionItemCompletionEvents)
        ? item.submissionItemCompletionEvents
        : [];
      return events.map((entry) => {
        const completedAtMs = Number(entry?.completedAtMs);
        if (!Number.isFinite(completedAtMs) || completedAtMs <= 0) return null;
        if (getHistoryDateKeyFromTimestampMs(completedAtMs) !== targetDateKey) return null;
        const templateName = String(entry?.templateNameSnapshot || "").trim() || "提出確認";
        const itemLabel = String(entry?.itemLabelSnapshot || "").trim();
        if (!itemLabel) return null;
        return {
          kind: "homework-item",
          occurredAtMs: Math.floor(completedAtMs),
          timeLabel: formatHistoryEventTime({ occurredAtMs: completedAtMs }),
          templateName,
          itemLabel
        };
      }).filter(Boolean);
    })
    .sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));
}

function buildCompletionHistoryDisplayEntries(events) {
  const entries = [];
  const taskBlockByKey = new Map();
  let lastAnonymousTaskBlock = null;

  events.forEach((event) => {
    const type = String(event?.type || "");
    const occurredAtMs = Number(event?.occurredAtMs) || 0;
    if (!isTaskHistoryEventType(type)) {
      entries.push({
        kind: "single",
        occurredAtMs,
        timeLabel: formatHistoryEventTime(event),
        label: getCompletionHistoryEventLabel(event)
      });
      return;
    }

    const key = getTaskHistoryGroupKey(event);
    const taskName = String(event?.taskNameSnapshot || "").trim() || "（タスク）";
    const taskContent = resolveTaskContentForHistoryEvent(event, getCompletionHistoryTargetDateKey());
    let block = null;

    if (key) {
      block = taskBlockByKey.get(key);
      if (!block) {
        block = {
          kind: "task",
          occurredAtMs,
          firstTimeLabel: formatHistoryEventTime(event),
          taskName,
          taskContent,
          actions: []
        };
        taskBlockByKey.set(key, block);
        entries.push(block);
      }
    } else if (type === HISTORY_EVENT_TYPE_TASK_STARTED) {
      block = {
        kind: "task",
        occurredAtMs,
        firstTimeLabel: formatHistoryEventTime(event),
        taskName,
        taskContent,
        actions: []
      };
      entries.push(block);
      lastAnonymousTaskBlock = block;
    } else if (lastAnonymousTaskBlock) {
      block = lastAnonymousTaskBlock;
    } else {
      block = {
        kind: "task",
        occurredAtMs,
        firstTimeLabel: formatHistoryEventTime(event),
        taskName,
        taskContent,
        actions: []
      };
      entries.push(block);
      lastAnonymousTaskBlock = block;
    }

    const actionLabel = getTaskHistoryActionLabel(type);
    if (actionLabel) {
      block.actions.push({
        occurredAtMs,
        label: actionLabel,
        timeLabel: formatHistoryEventTime(event)
      });
    }

    if (occurredAtMs < block.occurredAtMs) {
      block.occurredAtMs = occurredAtMs;
      block.firstTimeLabel = formatHistoryEventTime(event);
    }

    const eventTaskName = String(event?.taskNameSnapshot || "").trim();
    if (eventTaskName && block.taskName === "（タスク）") {
      block.taskName = eventTaskName;
    }
    if (!block.taskContent) {
      block.taskContent = taskContent;
    }

    if (!key && type === HISTORY_EVENT_TYPE_TASK_COMPLETED) {
      lastAnonymousTaskBlock = null;
    }
  });

  entries.forEach((entry) => {
    if (entry.kind !== "task") return;
    entry.actions.sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));
  });

  entries.sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));
  return entries;
}

function groupHomeworkItemEventsByDate(itemEvents) {
  const groups = new Map();
  (Array.isArray(itemEvents) ? itemEvents : []).forEach((event) => {
    const normalized = normalizeHomeworkCompletionHistoryItemEvent(event);
    if (!normalized) return;
    const dateKey = normalized.dateKey || getHistoryDateKeyFromTimestampMs(normalized.completedAtMs);
    if (!dateKey) return;
    if (!groups.has(dateKey)) {
      groups.set(dateKey, []);
    }
    groups.get(dateKey).push({
      occurredAtMs: normalized.completedAtMs,
      timeLabel: formatHistoryEventTime({ occurredAtMs: normalized.completedAtMs }),
      label: normalized.itemLabelSnapshot
    });
  });

  return Array.from(groups.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([dateKey, items]) => ({
      dateKey,
      dateLabel: `【${formatHistoryMonthDayLabel(dateKey)}】`,
      items: items.sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0))
    }));
}

function buildHomeworkHistoryEntryFromActiveItem(item) {
  if (!item || item.done) return null;
  const template = findSubmissionTemplate(item.submissionTemplateId);
  const templateItems = Array.isArray(template?.items) ? template.items : [];
  const checkedSet = new Set(normalizeSubmissionCheckedItemIds(item.submissionCheckedItemIds));
  const remainingLabels = templateItems
    .filter((templateItem) => !checkedSet.has(templateItem.id))
    .map((templateItem) => String(templateItem?.label || "").trim())
    .filter(Boolean);
  const itemEvents = (Array.isArray(item.submissionItemCompletionEvents) ? item.submissionItemCompletionEvents : [])
    .map((entry) => normalizeHomeworkCompletionHistoryItemEvent(entry))
    .filter(Boolean)
    .sort((a, b) => (a.completedAtMs || 0) - (b.completedAtMs || 0));

  return {
    kind: "homework-case",
    homeworkId: String(item.id || ""),
    homeworkName: String(item.name || "").trim() || "（宿題・課題）",
    summaryLine: `期限：${formatHistoryMonthDayLabel(item.deadlineDate)}　完了：－`,
    dateGroups: groupHomeworkItemEventsByDate(itemEvents),
    nextLabel: remainingLabels.length > 0
      ? (remainingLabels.length === 1
        ? `次：${remainingLabels[0] || ""}`
        : `次：${remainingLabels[0] || ""}（他${remainingLabels.length - 1}項目）`)
      : "",
    done: false,
    sortOccurredAtMs: itemEvents.length > 0 ? itemEvents[0].completedAtMs : (Number(item.createdAtMs) || 0)
  };
}

function buildHomeworkHistoryEntryFromStoredRecord(record) {
  if (!record) return null;
  const itemEvents = Array.isArray(record.itemEvents) ? record.itemEvents : [];
  const completedAtMs = Number(record.completedAtMs) || 0;
  const completedDateLabel = completedAtMs > 0 ? formatHistoryMonthDayLabel(getHistoryDateKeyFromTimestampMs(completedAtMs)) : "－";
  return {
    kind: "homework-case",
    homeworkId: String(record.homeworkId || ""),
    homeworkName: String(record.homeworkName || "").trim() || "（宿題・課題）",
    summaryLine: `期限：${formatHistoryMonthDayLabel(record.deadlineDate)}　完了：${completedDateLabel}`,
    dateGroups: groupHomeworkItemEventsByDate(itemEvents),
    nextLabel: "",
    done: true,
    completedLabel: "✔ 完了",
    sortOccurredAtMs: completedAtMs
  };
}

function buildHomeworkCaseHistoryEntries(dateKey = getCompletionHistoryTargetDateKey()) {
  const targetDateKey = normalizeTaskDateKey(dateKey);
  if (!targetDateKey) return [];
  const activeEntries = state.homeworkTasks
    .filter((item) => item && !item.done)
    .map(buildHomeworkHistoryEntryFromActiveItem)
    .filter(Boolean);

  const historyByDate = pruneHomeworkCompletionHistoryByDate(state.homeworkCompletionHistoryByDate, targetDateKey, 7);
  const completedEntries = Object.entries(historyByDate)
    .filter(([dateKey]) => isHomeworkHistoryDateWithinWindow(dateKey, targetDateKey, 7))
    .flatMap(([, records]) => (Array.isArray(records) ? records : []).map(buildHomeworkHistoryEntryFromStoredRecord).filter(Boolean));

  return [...activeEntries, ...completedEntries].sort((a, b) => {
    if ((a.sortOccurredAtMs || 0) === (b.sortOccurredAtMs || 0)) {
      return String(a.homeworkName || "").localeCompare(String(b.homeworkName || ""), "ja");
    }
    return (a.sortOccurredAtMs || 0) - (b.sortOccurredAtMs || 0);
  });
}

function buildCompletionHistoryAdditionalLines(entries) {
  const sections = [];
  const medicine = [];
  const departure = [];
  const returnCheck = [];

  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    if (entry.kind !== "single") return;
    const label = String(entry.label || "");
    const timeLabel = String(entry.timeLabel || "");
    if (!timeLabel || timeLabel === "--:--") return;
    if (label.startsWith("青の薬")) {
      medicine.push({ timeLabel, label: "青の薬" });
      return;
    }
    if (label.startsWith("赤の薬")) {
      medicine.push({ timeLabel, label: "赤の薬" });
      return;
    }
    if (label === "出発前チェック完了") {
      departure.push({ timeLabel, label: "完了" });
      return;
    }
    if (label === "帰宅後チェック完了") {
      returnCheck.push({ timeLabel, label: "完了" });
    }
  });

  if (medicine.length > 0) {
    sections.push({
      heading: "【薬】",
      items: medicine.map((item) => ({ timeLabel: item.timeLabel, label: `${item.label}` }))
    });
  }
  if (departure.length > 0) {
    sections.push({
      heading: "【出発前チェック】",
      items: departure.map((item) => ({ timeLabel: item.timeLabel, label: item.label }))
    });
  }
  if (returnCheck.length > 0) {
    sections.push({
      heading: "【帰宅時チェック】",
      items: returnCheck.map((item) => ({ timeLabel: item.timeLabel, label: item.label }))
    });
  }

  return sections;
}

function buildHomeworkReportEntriesForDate(dateKey = state.dateKey) {
  const targetDateKey = normalizeTaskDateKey(dateKey);
  if (!targetDateKey) return [];

  const activeEntries = state.homeworkTasks
    .filter((item) => item && !item.done)
    .map(buildHomeworkHistoryEntryFromActiveItem)
    .filter((entry) => entry && Array.isArray(entry.dateGroups) && entry.dateGroups.some((group) => group.dateKey === targetDateKey))
    .map((entry) => ({
      ...entry,
      dateGroups: (Array.isArray(entry.dateGroups) ? entry.dateGroups : []).filter((group) => group.dateKey === targetDateKey),
      nextLabel: entry.nextLabel && entry.dateGroups.some((group) => group.dateKey === targetDateKey)
        ? entry.nextLabel
        : ""
    }))
    .filter((entry) => Array.isArray(entry.dateGroups) && entry.dateGroups.length > 0);

  const historyByDate = normalizeHomeworkCompletionHistoryByDate(state.homeworkCompletionHistoryByDate, targetDateKey);
  const completedEntries = (Array.isArray(historyByDate[targetDateKey]) ? historyByDate[targetDateKey] : [])
    .map(buildHomeworkHistoryEntryFromStoredRecord)
    .filter((entry) => entry && Array.isArray(entry.dateGroups) && entry.dateGroups.some((group) => group.dateKey === targetDateKey))
    .map((entry) => ({
      ...entry,
      dateGroups: (Array.isArray(entry.dateGroups) ? entry.dateGroups : []).filter((group) => group.dateKey === targetDateKey),
      completedLabel: entry.completedLabel || "✔ 完了"
    }))
    .filter((entry) => Array.isArray(entry.dateGroups) && entry.dateGroups.length > 0);

  return [...activeEntries, ...completedEntries].sort((a, b) => {
    if ((a.sortOccurredAtMs || 0) === (b.sortOccurredAtMs || 0)) {
      return String(a.homeworkName || "").localeCompare(String(b.homeworkName || ""), "ja");
    }
    return (a.sortOccurredAtMs || 0) - (b.sortOccurredAtMs || 0);
  });
}

function buildDayEndAdditionalReportSections(dateKey = state.dateKey) {
  const targetDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const rawEvents = state.historyEventsByDate && typeof state.historyEventsByDate === "object"
    ? (Array.isArray(state.historyEventsByDate[targetDateKey]) ? state.historyEventsByDate[targetDateKey] : [])
    : [];
  const events = rawEvents
    .map((event) => normalizeHistoryEvent(event, targetDateKey))
    .filter((event) => event && HISTORY_EVENT_DISPLAYABLE_TYPES.has(String(event.type || "")))
    .sort((a, b) => (a.occurredAtMs || 0) - (b.occurredAtMs || 0));

  return {
    sections: buildCompletionHistoryAdditionalLines(buildCompletionHistoryDisplayEntries(events)),
    homeworkEntries: buildHomeworkReportEntriesForDate(targetDateKey)
  };
}

function getTomorrowPrepReportStatus(dateKey = state.dateKey) {
  const reportDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const targetDateKey = getTomorrowPrepTargetDateKey(reportDateKey);
  const checkMap = getTomorrowPrepCheckMap(targetDateKey);
  const scheduleItems = getTomorrowPrepScheduleForDate(targetDateKey);
  const isOffDay = getWeekdayKeyByDateKey(targetDateKey) === "sun" || isJapaneseHolidayDateKey(targetDateKey);
  const itemLabels = TOMORROW_PREP_CHECK_ITEM_LABELS;

  const medicineStatus = Boolean(checkMap.medicine) ? "○" : (Object.prototype.hasOwnProperty.call(checkMap, "medicine") ? "×" : "未入力");

  let schoolPrepSummary = "対象外";
  let schoolPrepDetail = [];
  let unnecessaryCount = 0;
  const schoolPrepDurationMs = getCheckDurationForDate(targetDateKey, "tomorrowPrepSchoolPrep");
  const specialSchedule = Boolean(checkMap.specialSchedule);
  const savedSubjectItems = Object.entries(checkMap).flatMap(([key]) => {
    const match = key.match(/^subject:(.+):([^:]+)$/);
    if (!match || !itemLabels.includes(match[2])) return [];
    return [{
      subject: match[1],
      label: match[2],
      status: getTomorrowPrepItemState(checkMap, key)
    }];
  });
  if (isOffDay) {
    schoolPrepSummary = "対象外（休日）";
  } else if (specialSchedule) {
    if (savedSubjectItems.length > 0) {
      const report = buildTomorrowPrepSchoolPrepSummary(savedSubjectItems);
      schoolPrepSummary = report.summary;
      schoolPrepDetail = report.detail;
      unnecessaryCount = report.unnecessaryCount;
    } else {
      schoolPrepSummary = "対象外（特別日程）";
    }
  } else if (scheduleItems.length > 0) {
    const schoolPrepItems = scheduleItems.flatMap((subject) => itemLabels.map((label) => ({
      subject,
      label,
      status: getTomorrowPrepItemState(checkMap, `subject:${subject}:${label}`)
    })));
    const report = buildTomorrowPrepSchoolPrepSummary(schoolPrepItems);
    schoolPrepSummary = report.summary;
    schoolPrepDetail = report.detail;
    unnecessaryCount = report.unnecessaryCount;
  } else {
    schoolPrepSummary = "対象外（授業なし）";
  }

  const calendarStatus = Boolean(checkMap.calendarCheck) ? "○" : (Object.prototype.hasOwnProperty.call(checkMap, "calendarCheck") ? "×" : "未入力");
  const clubOptionValue = String(checkMap.clubActivity || "");
  const clubStatus = clubOptionValue === "club-ready" ? "あり" : clubOptionValue === "club-none" ? "なし" : (Object.prototype.hasOwnProperty.call(checkMap, "clubActivity") ? "未確認" : "未入力");

  const completedAtMs = Number(
    Array.isArray(state.historyEventsByDate?.[reportDateKey])
      ? (state.historyEventsByDate[reportDateKey].find((event) => String(event?.taskNameSnapshot || "") === TOMORROW_PREP_FINAL_CHECK_TASK_NAME)?.occurredAtMs || 0)
      : 0
  ) || Number((getTasksForDate(reportDateKey).find((task) => isTomorrowPrepFinalCheckTask(task) && task.status === "done") || {}).completedAtMs || 0);
  const completedAtLabel = Array.isArray(state.historyEventsByDate?.[reportDateKey])
    ? (state.historyEventsByDate[reportDateKey].find((event) => String(event?.taskNameSnapshot || "") === TOMORROW_PREP_FINAL_CHECK_TASK_NAME)?.timeLabel || "")
    : "";
  const totalDurationMs = getCheckDurationForDate(reportDateKey, "tomorrowPrep");
  const durationText = formatCheckDurationLabel(totalDurationMs);

  const previousReport = (() => {
    const previousDayKey = normalizeTaskDateKey(state.previousDayPending?.dateKey || state.previousDayArchive?.dateKey || "");
    if (!previousDayKey || previousDayKey !== reportDateKey) return null;
    const report = state.previousDayPending?.report || state.previousDayArchive?.report;
    return report ? normalizePreviousDayReport(report, reportDateKey) : null;
  })();

  const overdueLine = previousReport && previousReport.completed && previousReport.completionType === "overdue"
    ? [
        "期限超過完了：はい",
        `遅延理由：${previousReport.delayReason || "未入力"}`,
        `改善策：${previousReport.improvement || "未入力"}`
      ]
    : [];

  const schoolPrepDurationText = formatCheckDurationLabel(schoolPrepDurationMs);
  const schoolPrepMeta = [
    schoolPrepDurationText,
    unnecessaryCount > 0 ? `不要${unnecessaryCount}件` : ""
  ].filter(Boolean);
  const lines = [
    `■ 夜の最終確認${completedAtMs > 0 && completedAtLabel ? `（${completedAtLabel}完了${durationText ? `・${durationText}` : ""}）` : (durationText ? `（${durationText}）` : "")}`,
    `舌下・ココア・カプセル：${medicineStatus}`,
    `学校準備：${schoolPrepSummary}${schoolPrepMeta.length > 0 ? `（${schoolPrepMeta.join("・")}）` : ""}`,
    ...schoolPrepDetail,
    `黒ノート・カレンダー：${calendarStatus}`,
    `部活動：${clubStatus}`,
    ...overdueLine
  ];

  return lines;
}

function buildDayEndCompactExtraReportLines(dateKey = state.dateKey) {
  const extra = buildDayEndAdditionalReportSections(dateKey);
  const lines = [];
  const medicine = [];
  const departure = [];
  const returnCheck = [];

  extra.sections.forEach((section) => {
    const heading = String(section.heading || "");
    const items = Array.isArray(section.items) ? section.items : [];
    if (heading.includes("薬")) {
      items.forEach((item) => {
        const label = String(item.label || "").replace(/^青の薬$/, "青").replace(/^赤の薬$/, "赤");
        if (label && String(item.timeLabel || "").trim()) {
          medicine.push(`${label} ${String(item.timeLabel || "").trim()}`);
        }
      });
      return;
    }
    if (heading.includes("出発前チェック")) {
      items.forEach((item) => {
        if (String(item.timeLabel || "").trim()) {
          departure.push(String(item.timeLabel || "").trim());
        }
      });
      return;
    }
    if (heading.includes("帰宅時チェック")) {
      items.forEach((item) => {
        if (String(item.timeLabel || "").trim()) {
          returnCheck.push(String(item.timeLabel || "").trim());
        }
      });
    }
  });

  const quickCheckParts = [];
  if (departure.length > 0) {
    const departureLabel = String(departure[0] || "");
    const departureDuration = formatCheckDurationLabel(getCheckDurationForDate(dateKey, "departureCheck"));
    quickCheckParts.push(`出発前：${departureLabel}${departureDuration ? `（${departureDuration}）` : ""}`);
  }
  if (returnCheck.length > 0) {
    const returnLabel = String(returnCheck[0] || "");
    const returnDuration = formatCheckDurationLabel(getCheckDurationForDate(dateKey, "returnCheck"));
    quickCheckParts.push(`帰宅時：${returnLabel}${returnDuration ? `（${returnDuration}）` : ""}`);
  }
  if (quickCheckParts.length > 0) {
    lines.push(quickCheckParts.join("／"));
  }
  if (medicine.length > 0) {
    const medicineByLabel = new Map();
    medicine.forEach((entry) => {
      const match = entry.match(/^(.+?)\s+(.+)$/);
      if (!match) return;
      if (!medicineByLabel.has(match[1])) medicineByLabel.set(match[1], []);
      medicineByLabel.get(match[1]).push(match[2]);
    });
    const medicineSummary = Array.from(medicineByLabel, ([label, times]) => `${label} ${times.join("、")}`).join("／");
    if (medicineSummary) lines.push(`薬：${medicineSummary}`);
  }

  if (extra.homeworkEntries.length > 0) {
    lines.push("【宿題・課題】");
    extra.homeworkEntries.forEach((entry) => {
      const homeworkName = String(entry.homeworkName || "").trim();
      const deadLineMatch = String(entry.summaryLine || "").match(/期限：([^　]+)/);
      const deadlineText = deadLineMatch ? deadLineMatch[1].trim() : "";
      lines.push(`${homeworkName}${deadlineText ? `（期限${deadlineText}）` : ""}`);
      const nextLabel = String(entry.nextLabel || "").replace(/（他\d+項目）$/, "").trim();
      entry.dateGroups.forEach((group) => {
        group.items.forEach((event, index) => {
          const suffix = index === 0 && nextLabel ? ` → ${nextLabel}` : "";
          lines.push(`・${event.timeLabel} ${event.label}${suffix}`);
        });
      });
    });
  }

  const tomorrowPrepLines = getTomorrowPrepReportStatus(dateKey);
  if (tomorrowPrepLines.length > 0) {
    lines.push(...tomorrowPrepLines);
  }

  return lines;
}

const GPT_DAILY_RESULTS_SCHEMA = "selfsupport-daily-results";
const GPT_DAILY_RESULTS_NOTES = [
  "status: completed=完了, incomplete=対象だが未完了, not_recorded=記録なし(打刻漏れ・未実施の区別不能), not_applicable=対象外, deferred/discarded=見直しで先送り/破棄",
  "task.actual.studySeconds は学習時間(中断中を含まない)。segments は開始/再開から中断/完了までの各実施区間。",
  "interruptions[].gapSeconds は中断から再開までの経過時間で、休憩とは限らない(他のタスクを含む)。休憩は個別記録されない。",
  "予定題数・実績題数はアプリに記録がないため出力しない(題数はタスク名に含まれる場合がある)。",
  "時刻は Asia/Tokyo。null は未記録を表し、推測で補完していない。"
];

function formatJstIsoFromMs(ms) {
  const value = Number(ms);
  if (!Number.isFinite(value) || value <= 0) return null;
  return `${new Date(value + 9 * 3600000).toISOString().slice(0, 19)}+09:00`;
}

function buildGptTaskSegments(events, isRunning) {
  const segments = [];
  const toSegment = (startMs, endMs, endReason, note) => ({
    start: formatJstIsoFromMs(startMs),
    end: formatJstIsoFromMs(endMs),
    durationSeconds: startMs && endMs ? Math.max(0, Math.round((endMs - startMs) / 1000)) : null,
    endReason,
    ...(note ? { note } : {})
  });
  let openStartMs = 0;
  events.forEach((event) => {
    const type = event.type;
    const ms = event.occurredAtMs;
    if (type === HISTORY_EVENT_TYPE_TASK_STARTED || type === HISTORY_EVENT_TYPE_TASK_RESUMED) {
      if (openStartMs) segments.push(toSegment(openStartMs, 0, "end_not_recorded"));
      openStartMs = ms;
      return;
    }
    const reason = type === HISTORY_EVENT_TYPE_TASK_COMPLETED ? "completed" : "paused";
    if (openStartMs) {
      segments.push(toSegment(openStartMs, ms, reason));
      openStartMs = 0;
    } else {
      segments.push(toSegment(0, ms, reason, "start_not_recorded"));
    }
  });
  if (openStartMs) segments.push(toSegment(openStartMs, 0, isRunning ? "in_progress" : "end_not_recorded"));
  return segments;
}

function buildGptTaskInterruptions(events) {
  const out = [];
  let pausedMs = 0;
  events.forEach((event) => {
    if (event.type === HISTORY_EVENT_TYPE_TASK_PAUSED) {
      if (pausedMs) out.push({ pausedAt: formatJstIsoFromMs(pausedMs), resumedAt: null, gapSeconds: null });
      pausedMs = event.occurredAtMs;
    } else if (event.type === HISTORY_EVENT_TYPE_TASK_RESUMED && pausedMs) {
      out.push({
        pausedAt: formatJstIsoFromMs(pausedMs),
        resumedAt: formatJstIsoFromMs(event.occurredAtMs),
        gapSeconds: Math.max(0, Math.round((event.occurredAtMs - pausedMs) / 1000))
      });
      pausedMs = 0;
    } else if (event.type === HISTORY_EVENT_TYPE_TASK_COMPLETED) {
      pausedMs = 0;
    }
  });
  if (pausedMs) out.push({ pausedAt: formatJstIsoFromMs(pausedMs), resumedAt: null, gapSeconds: null });
  return out;
}

function buildGptCheckResult(status, ms, extra = {}) {
  const at = formatJstIsoFromMs(ms);
  return { status, completedAt: at, completedTime: at ? at.slice(11, 16) : null, ...extra };
}

function buildGptDailyResultsExport(dateKey = getCompletionHistoryTargetDateKey()) {
  const targetDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const todayKey = getTodayKeyJst();
  const isToday = targetDateKey === todayKey;
  const weekdayKey = getWeekdayKeyByDateKey(targetDateKey);

  const liveTasks = getTasksForDate(targetDateKey);
  const snapshot = getSavedPastTasksForDate(targetDateKey);
  const tasks = liveTasks.length > 0 || !snapshot ? liveTasks : snapshot.tasks;
  const planTimes = targetDateKey === normalizeTaskDateKey(state.dateKey) ? state.planTimes : (snapshot?.planTimes || null);

  const rawEvents = Array.isArray(state.historyEventsByDate?.[targetDateKey]) ? state.historyEventsByDate[targetDateKey] : [];
  const events = rawEvents
    .map((event) => normalizeHistoryEvent(event, targetDateKey))
    .filter((event) => event && HISTORY_EVENT_TYPES.has(event.type))
    .sort((a, b) => a.occurredAtMs - b.occurredAtMs);
  const firstEventOf = (type) => events.find((event) => event.type === type) || null;

  const eventsByTask = new Map();
  events.filter((event) => isTaskHistoryEventType(event.type)).forEach((event) => {
    const key = event.taskId ? `id:${event.taskId}` : `name:${event.taskNameSnapshot}`;
    if (!eventsByTask.has(key)) eventsByTask.set(key, []);
    eventsByTask.get(key).push(event);
  });

  const taskStatusOf = (task, segments, isRunning) => {
    if (task.status === "done") return "completed";
    if (task.status === "deferred") return "deferred";
    if (task.status === "discarded") return "discarded";
    if (isRunning) return "in_progress";
    if (task.status === "paused" || segments.length > 0 || Number(task.actualSeconds) > 0) return "interrupted";
    return "not_started";
  };
  const kindOf = (task) => {
    if (isTomorrowPrepFinalCheckTask(task)) return "final_check";
    if (task.homeworkId) return "homework";
    if (task.recurringPlanId) return "recurring";
    return "study";
  };

  const usedKeys = new Set();
  const taskEntries = tasks.map((task) => {
    const key = `id:${task.id}`;
    usedKeys.add(key);
    const taskEvents = eventsByTask.get(key) || [];
    const isRunning = state.running.taskId === task.id && !state.running.isPaused;
    const segments = buildGptTaskSegments(taskEvents, isRunning);
    const hasActual = typeof task.actualSeconds === "number";
    return {
      taskId: task.id,
      name: task.name,
      content: task.content || null,
      kind: kindOf(task),
      recurringPlanId: task.recurringPlanId || null,
      homeworkId: task.homeworkId || null,
      gptTaskKey: task.gptTaskKey || null,
      status: taskStatusOf(task, segments, isRunning),
      plan: {
        minutes: task.plannedMinutes,
        startTime: task.plannedStartTime || null,
        endTime: null
      },
      actual: {
        studySeconds: isRunning ? getRunningElapsedSeconds() : (hasActual ? task.actualSeconds : null),
        segments,
        interruptions: buildGptTaskInterruptions(taskEvents)
      },
      closeAction: task.closeAction || null,
      memo: task.memo || null
    };
  });
  eventsByTask.forEach((taskEvents, key) => {
    if (usedKeys.has(key)) return;
    const segments = buildGptTaskSegments(taskEvents, false);
    taskEntries.push({
      taskId: taskEvents[0].taskId || null,
      name: taskEvents[0].taskNameSnapshot || null,
      content: null,
      kind: "unknown",
      recurringPlanId: null,
      homeworkId: null,
      status: taskEvents.some((event) => event.type === HISTORY_EVENT_TYPE_TASK_COMPLETED) ? "completed" : "interrupted",
      plan: null,
      actual: { studySeconds: null, segments, interruptions: buildGptTaskInterruptions(taskEvents) },
      closeAction: null,
      memo: null,
      note: "タスク定義が現在のデータに存在しないため、操作履歴のみ"
    });
  });

  const byKind = {};
  taskEntries.forEach((entry) => {
    const bucket = byKind[entry.kind] || (byKind[entry.kind] = { count: 0, completed: 0, plannedMinutes: 0, actualSeconds: 0 });
    bucket.count += 1;
    if (entry.status === "completed") bucket.completed += 1;
    bucket.plannedMinutes += entry.plan?.minutes || 0;
    bucket.actualSeconds += entry.actual.studySeconds || 0;
  });

  const timing = (kind) => {
    const entry = state.checkTimingByDate?.[targetDateKey]?.[kind];
    if (!entry) return {};
    return {
      startedAt: formatJstIsoFromMs(entry.startedAtMs),
      durationSeconds: Number(entry.durationMs) > 0 ? Math.round(Number(entry.durationMs) / 1000) : null
    };
  };

  const medicine = (type, dose) => {
    const event = firstEventOf(type);
    if (event) return buildGptCheckResult("completed", event.occurredAtMs);
    const reminder = state.medicineReminder;
    if (reminder && normalizeTaskDateKey(reminder.dateKey) === targetDateKey) {
      if (dose?.done) {
        const time = /^\d{1,2}:\d{2}$/.test(String(dose.doneAt || "")) ? String(dose.doneAt).padStart(5, "0") : null;
        return { status: "completed", completedAt: null, completedTime: time };
      }
      return { status: "incomplete", completedAt: null, completedTime: null };
    }
    return { status: "not_recorded", completedAt: null, completedTime: null };
  };

  const departureEvent = firstEventOf(HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED);
  const departureState = state.departureCheck;
  const departureStateIsTarget = departureState && normalizeTaskDateKey(departureState.dateKey) === targetDateKey;
  let departure;
  if (planTimes && planTimes.departure === "none") {
    departure = { status: "not_applicable", completedAt: null, completedTime: null };
  } else if (departureEvent) {
    departure = buildGptCheckResult("completed", departureEvent.occurredAtMs);
  } else if (departureStateIsTarget) {
    departure = departureState.done
      ? buildGptCheckResult("completed", departureState.completedAtMs)
      : {
        status: "incomplete",
        completedAt: null,
        completedTime: null,
        progress: { completedItems: departureState.completedIndices.length, totalItems: DEPARTURE_CHECK_ITEMS.length }
      };
  } else {
    departure = { status: "not_recorded", completedAt: null, completedTime: null };
  }
  Object.assign(departure, timing("departureCheck"));

  const returnEvent = firstEventOf(HISTORY_EVENT_TYPE_CHECK_RETURN_COMPLETED);
  const returnState = state.returnCheck;
  const returnAnswers = returnState?.answers || {};
  let returnCheck;
  if (planTimes && planTimes.returnHome === "none") {
    returnCheck = { status: "not_applicable", completedAt: null, completedTime: null };
  } else if (returnEvent) {
    returnCheck = buildGptCheckResult("completed", returnEvent.occurredAtMs);
  } else if (isToday && returnState) {
    returnCheck = returnState.done
      ? buildGptCheckResult("completed", returnState.completedAtMs)
      : { status: "incomplete", completedAt: null, completedTime: null };
  } else {
    returnCheck = { status: "not_recorded", completedAt: null, completedTime: null };
  }
  if (isToday && returnState) {
    returnCheck.answers = {
      homeworkStatus: returnAnswers.homeworkStatus || null,
      printStatus: returnAnswers.printStatus || null,
      trouble: returnAnswers.trouble || null,
      reply: returnAnswers.reply || null,
      delayReason: returnAnswers.delayReason || null,
      clubActivityDay: returnAnswers.clubActivityDay || null
    };
  }
  Object.assign(returnCheck, timing("returnCheck"));

  const clubEvent = firstEventOf(HISTORY_EVENT_TYPE_CLUB_AFTER_CHECK_COMPLETED);
  const clubState = state.clubAfterCheck;
  let clubAfter;
  if (clubEvent) {
    clubAfter = buildGptCheckResult("completed", clubEvent.occurredAtMs);
  } else if (clubState && normalizeTaskDateKey(clubState.dateKey) === targetDateKey) {
    if (!clubState.wasClubDay) clubAfter = { status: "not_applicable", completedAt: null, completedTime: null };
    else if (clubState.done) clubAfter = buildGptCheckResult("completed", clubState.completedAtMs);
    else clubAfter = { status: "incomplete", completedAt: null, completedTime: null };
  } else {
    clubAfter = { status: "not_recorded", completedAt: null, completedTime: null };
  }

  const nextDateKey = getTomorrowPrepTargetDateKey(targetDateKey);
  const prepMap = getTomorrowPrepCheckMap(nextDateKey);
  const prepTask = taskEntries.find((entry) => entry.name === TOMORROW_PREP_FINAL_CHECK_TASK_NAME);
  const subjectStates = Object.keys(prepMap)
    .filter((key) => /^subject:/.test(key))
    .map((key) => getTomorrowPrepItemState(prepMap, key));
  const hasPrepData = Object.keys(prepMap).length > 0;
  const tomorrowPrep = {
    forDate: nextDateKey,
    status: prepTask ? prepTask.status : (hasPrepData ? "incomplete" : "not_recorded"),
    medicineChecked: Object.prototype.hasOwnProperty.call(prepMap, "medicine") ? Boolean(prepMap.medicine) : null,
    calendarChecked: Object.prototype.hasOwnProperty.call(prepMap, "calendarCheck") ? Boolean(prepMap.calendarCheck) : null,
    clubActivity: String(prepMap.clubActivity || "") || null,
    schoolPrepItems: {
      done: subjectStates.filter((value) => value === "done").length,
      notNeeded: subjectStates.filter((value) => value === "not-needed").length,
      pending: subjectStates.filter((value) => value === "pending").length
    },
    ...(() => {
      const entry = state.checkTimingByDate?.[nextDateKey]?.tomorrowPrep;
      return entry ? { durationSeconds: Number(entry.durationMs) > 0 ? Math.round(Number(entry.durationMs) / 1000) : null } : {};
    })()
  };

  const homeworkById = new Map();
  const ensureHomework = (id, name, deadlineDate) => {
    if (!homeworkById.has(id)) {
      homeworkById.set(id, { homeworkId: id, name, deadlineDate: deadlineDate || null, completed: false, completedAt: null, itemsCompletedOnDate: [] });
    }
    return homeworkById.get(id);
  };
  const addHomeworkItems = (entry, itemEvents) => {
    (Array.isArray(itemEvents) ? itemEvents : [])
      .map((item) => normalizeHomeworkCompletionHistoryItemEvent(item, targetDateKey))
      .filter((item) => item && item.dateKey === targetDateKey)
      .forEach((item) => entry.itemsCompletedOnDate.push({ label: item.itemLabelSnapshot, completedAt: formatJstIsoFromMs(item.completedAtMs) }));
  };
  (Array.isArray(state.homeworkTasks) ? state.homeworkTasks : []).filter(Boolean).forEach((item) => {
    const entry = ensureHomework(String(item.id || ""), String(item.name || ""), item.deadlineDate);
    entry.completed = Boolean(item.done);
    entry.completedAt = item.done ? formatJstIsoFromMs(item.completedAtMs) : null;
    addHomeworkItems(entry, item.submissionItemCompletionEvents);
  });
  const historyRecords = normalizeHomeworkCompletionHistoryByDate(state.homeworkCompletionHistoryByDate, targetDateKey)[targetDateKey] || [];
  historyRecords.forEach((record) => {
    const entry = ensureHomework(String(record.homeworkId || ""), String(record.homeworkName || ""), record.deadlineDate);
    entry.completed = true;
    entry.completedAt = formatJstIsoFromMs(record.completedAtMs);
    if (entry.itemsCompletedOnDate.length === 0) addHomeworkItems(entry, record.itemEvents);
  });
  const homework = Array.from(homeworkById.values())
    .filter((entry) => !entry.completed || entry.itemsCompletedOnDate.length > 0 || (entry.completedAt && entry.completedAt.slice(0, 10) === targetDateKey));

  const recurring = state.recurringPlans
    .filter((plan) => isRecurringPlanForWeekday(plan, weekdayKey))
    .map((plan) => {
      const task = taskEntries.find((entry) => entry.recurringPlanId === plan.id);
      return { planId: plan.id, name: plan.name, taskCreated: Boolean(task), status: task ? task.status : "not_recorded" };
    });

  return {
    schema: GPT_DAILY_RESULTS_SCHEMA,
    version: 1,
    generatedAt: formatJstIsoFromMs(Date.now()),
    timezone: "Asia/Tokyo",
    targetDate: targetDateKey,
    weekday: { key: weekdayKey, label: RECURRING_DAY_LABELS[weekdayKey] || "" },
    isToday,
    dayClosed: isToday ? Boolean(state.dayClosed) : null,
    planTimes: planTimes
      ? { wakeUp: planTimes.wakeUp || null, departure: planTimes.departure || null, returnHome: planTimes.returnHome || null, studyStart: planTimes.studyStart || null }
      : null,
    summary: { byKind },
    tasks: taskEntries,
    lifeChecks: {
      medicine: {
        blue: medicine(HISTORY_EVENT_TYPE_MEDICINE_BLUE_COMPLETED, state.medicineReminder?.blue),
        red: medicine(HISTORY_EVENT_TYPE_MEDICINE_RED_COMPLETED, state.medicineReminder?.red)
      },
      departureCheck: departure,
      returnCheck,
      clubAfterCheck: clubAfter,
      tomorrowPrep
    },
    homework,
    recurringPlans: recurring,
    notes: GPT_DAILY_RESULTS_NOTES
  };
}

function buildCompletionHistoryCopyText(entries, homeworkEntries) {
  const dateKey = getCompletionHistoryTargetDateKey();
  const dateMatch = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const title = dateMatch
    ? `【${Number(dateMatch[2])}月${Number(dateMatch[3])}日 完了履歴】`
    : "【完了履歴】";
  const lines = [
    title,
    "",
    "━━━━━━━━━━━━",
    "【完了履歴】",
    "━━━━━━━━━━━━",
    ""
  ];

  if (!Array.isArray(entries) || entries.length === 0) {
    lines.push("（履歴なし）");
  } else {
    entries.forEach((entry) => {
      if (entry.kind === "single") {
        lines.push(`${entry.timeLabel}　${entry.label}`);
        return;
      }
      const taskHead = entry.taskContent
        ? `${entry.taskName}：${entry.taskContent}`
        : entry.taskName;
      lines.push(`${entry.firstTimeLabel}　${taskHead}`);
      entry.actions.forEach((action) => {
        lines.push(`　${action.label}　${action.timeLabel}`);
      });
    });
  }

  const extraSections = buildCompletionHistoryAdditionalLines(entries);
  if (extraSections.length > 0) {
    lines.push("", "━━━━━━━━━━━━", "■ その他の完了記録", "━━━━━━━━━━━━", "");
    extraSections.forEach((section) => {
      lines.push(section.heading);
      lines.push("");
      section.items.forEach((item) => {
        lines.push(`${item.label}　${item.timeLabel}`);
      });
      lines.push("");
    });
  }

  lines.push("", "━━━━━━━━━━━━", "【宿題・課題】", "━━━━━━━━━━━━", "");

  if (!Array.isArray(homeworkEntries) || homeworkEntries.length === 0) {
    lines.push("（履歴なし）");
    return lines.join("\n");
  }

  homeworkEntries.forEach((entry) => {
    lines.push(`■ ${entry.homeworkName}`);
    lines.push("");
    lines.push(entry.summaryLine);
    lines.push("");
    entry.dateGroups.forEach((group) => {
      lines.push(group.dateLabel);
      group.items.forEach((event) => {
        lines.push(`${event.timeLabel}　${event.label}`);
      });
      lines.push("");
    });
    if (entry.nextLabel) lines.push(entry.nextLabel);
    if (entry.completedLabel) lines.push(entry.completedLabel);
    lines.push("");
  });

  return lines.join("\n");
}

function renderCompletionHistory() {
  const events = getCompletionHistoryEventsForCurrentDate();
  const entries = buildCompletionHistoryDisplayEntries(events);
  const homeworkEntries = buildHomeworkCaseHistoryEntries();
  const copyText = buildCompletionHistoryCopyText(entries, homeworkEntries);
  const historyRowsHtml = entries.length === 0
    ? '<p class="helper">今日はまだ完了履歴がありません。</p>'
    : `<div class="completion-history-text-list">${entries.map((entry) => {
    if (entry.kind === "single") {
      return `<p class="completion-history-line">${escapeHtml(entry.timeLabel)}　${escapeHtml(entry.label)}</p>`;
    }
    const taskHead = entry.taskContent
      ? `${entry.taskName}：${entry.taskContent}`
      : entry.taskName;
    const actionText = entry.actions
      .map((action) => `<p class="completion-history-subline">　　　${escapeHtml(action.label)}　${escapeHtml(action.timeLabel)}</p>`)
      .join("");
    const actionLine = actionText || "";
    return `<div class="completion-history-block"><p class="completion-history-line">${escapeHtml(entry.firstTimeLabel)}　${escapeHtml(taskHead)}</p>${actionLine}</div>`;
  }).join("")}</div>`;

  const additionalSections = buildCompletionHistoryAdditionalLines(entries);
  const additionalRowsHtml = additionalSections.length === 0
    ? ""
    : `<div class="completion-history-text-list">${additionalSections.map((section) => `
      <div class="completion-history-block">
        <p class="completion-history-line">${escapeHtml(section.heading)}</p>
        ${section.items.map((item) => `<p class="completion-history-subline">　${escapeHtml(item.label)}　${escapeHtml(item.timeLabel)}</p>`).join("")}
      </div>
    `).join("")}</div>`;

  const homeworkRowsHtml = homeworkEntries.length === 0
    ? '<p class="helper">今日はまだ宿題・課題の履歴がありません。</p>'
    : `<div class="completion-history-text-list">${homeworkEntries.map((entry) => {
      const dateGroupsHtml = (Array.isArray(entry.dateGroups) ? entry.dateGroups : [])
        .map((group) => {
          const itemLines = group.items
            .map((event) => `<p class="completion-history-subline">　${escapeHtml(event.timeLabel)}　${escapeHtml(event.label)}</p>`)
            .join("");
          return `<div class="completion-history-date-group"><p class="completion-history-date-line">${escapeHtml(group.dateLabel)}</p>${itemLines}</div>`;
        })
        .join("");
      const nextLine = entry.nextLabel
        ? `<p class="completion-history-subline">　${escapeHtml(entry.nextLabel)}</p>`
        : "";
      const completedLine = entry.completedLabel
        ? `<p class="completion-history-subline">　${escapeHtml(entry.completedLabel)}</p>`
        : "";
      return `<div class="completion-history-block"><p class="completion-history-line">■ ${escapeHtml(entry.homeworkName)}</p><p class="completion-history-subline">${escapeHtml(entry.summaryLine)}</p>${dateGroupsHtml}${nextLine}${completedLine}</div>`;
    }).join("")}</div>`;

  renderScreen(`
    <h2>完了履歴</h2>
    <hr class="sep" />
    <h3>【完了履歴】</h3>
    ${historyRowsHtml}
    ${additionalSections.length > 0 ? `<hr class="sep" /><h3>■ その他の完了記録</h3>${additionalRowsHtml}` : ""}
    <hr class="sep" />
    <h3>【宿題・課題】</h3>
    ${homeworkRowsHtml}
    <div class="btn-row compact-stack"><button id="copyCompletionHistoryBtn" class="btn-main" type="button">履歴をコピー</button></div>
    <p id="completionHistoryCopyMsg" class="helper" aria-live="polite"></p>
        <div class="btn-row compact-stack"><button id="copyGptDailyResultsBtn" class="btn-sub" type="button">GPT連携用実績をコピー</button></div>
        <p id="gptDailyResultsCopyMsg" class="helper" aria-live="polite"></p>
    <div class="btn-row compact-stack"><button id="finishTodayBtn" class="btn-danger" type="button">今日は終了</button></div>
  `);

  let completionHistoryCopied = false;
  const copyMsgEl = document.getElementById("completionHistoryCopyMsg");

  const handleCopyCompletionHistory = async () => {
    const ok = await copyToClipboard(copyText);
    if (ok) {
      completionHistoryCopied = true;
      if (copyMsgEl) copyMsgEl.textContent = "✅ コピーしました";
      return;
    }
    if (copyMsgEl) copyMsgEl.textContent = "コピーに失敗しました";
  };

  const showFinishBeforeCopyDialog = () => {
    document.getElementById("completionHistoryFinishConfirmOverlay")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "completionHistoryFinishConfirmOverlay";
    overlay.className = "app-modal-overlay";
    overlay.innerHTML = `
      <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="completionHistoryFinishConfirmTitle">
        <h3 id="completionHistoryFinishConfirmTitle">まだ履歴をコピーしていません。</h3>
        <div class="btn-row split compact-stack app-modal-actions">
          <button id="copyBeforeFinishBtn" class="btn-main" type="button">コピーする</button>
          <button id="finishWithoutCopyBtn" class="btn-danger" type="button">そのまま終了</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById("copyBeforeFinishBtn")?.addEventListener("click", async () => {
      await handleCopyCompletionHistory();
      overlay.remove();
    });
    document.getElementById("finishWithoutCopyBtn")?.addEventListener("click", () => {
      overlay.remove();
      showParentReportDialog();
    });
  };

  const showParentReportDialog = () => {
    document.getElementById("parentReportConfirmOverlay")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "parentReportConfirmOverlay";
    overlay.className = "app-modal-overlay";
    overlay.innerHTML = `
      <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="parentReportConfirmTitle">
        <h3 id="parentReportConfirmTitle">🟡 親への報告</h3>
        <div class="form-stack">
          <label class="check-item"><input id="parentReportItem1" type="checkbox" /> 今日、黒ノートへ追加した改善事項を親へ報告した（追加がなければ「ありません」と報告）</label>
          <label class="check-item"><input id="parentReportItem2" type="checkbox" /> 今日一番気を付けたことを親へ報告した</label>
        </div>
        <div class="btn-row split compact-stack app-modal-actions">
          <button id="parentReportDoneBtn" class="btn-main" type="button" disabled aria-disabled="true">報告しました</button>
          <button id="parentReportBackBtn" class="btn-quiet" type="button">戻る</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const firstEl = document.getElementById("parentReportItem1");
    const secondEl = document.getElementById("parentReportItem2");
    const doneBtn = document.getElementById("parentReportDoneBtn");

    const updateDoneButtonState = () => {
      const enabled = Boolean(firstEl instanceof HTMLInputElement && firstEl.checked)
        && Boolean(secondEl instanceof HTMLInputElement && secondEl.checked);
      if (!doneBtn) return;
      doneBtn.disabled = !enabled;
      doneBtn.setAttribute("aria-disabled", enabled ? "false" : "true");
    };

    firstEl?.addEventListener("change", updateDoneButtonState);
    secondEl?.addEventListener("change", updateDoneButtonState);

    document.getElementById("parentReportBackBtn")?.addEventListener("click", () => {
      overlay.remove();
    });
    document.getElementById("parentReportDoneBtn")?.addEventListener("click", () => {
      if (!(firstEl instanceof HTMLInputElement) || !(secondEl instanceof HTMLInputElement)) return;
      if (!firstEl.checked || !secondEl.checked) return;
      overlay.remove();
      startTodayFinishFlow();
    });

    updateDoneButtonState();
  };

  document.getElementById("copyCompletionHistoryBtn")?.addEventListener("click", handleCopyCompletionHistory);
  document.getElementById("copyGptDailyResultsBtn")?.addEventListener("click", async () => {
    const msgEl = document.getElementById("gptDailyResultsCopyMsg");
    let text;
    try {
      text = JSON.stringify(buildGptDailyResultsExport(), null, 2);
    } catch (error) {
      console.error("buildGptDailyResultsExport failed", error);
      if (msgEl) msgEl.textContent = "実績データの作成に失敗しました";
      return;
    }
    const ok = await copyToClipboard(text);
    if (msgEl) msgEl.textContent = ok ? "✅ GPT連携用実績をコピーしました。GPTの自己管理チャットに貼り付けてください" : "コピーに失敗しました";
  });

  document.getElementById("finishTodayBtn")?.addEventListener("click", () => {
    setResultTargetDateKey(getCompletionHistoryTargetDateKey());
    if (completionHistoryCopied) {
      showParentReportDialog();
      return;
    }
    showFinishBeforeCopyDialog();
  });
}

function renderSettings() {
  const daySwitchTestSnapshotAvailable = Boolean(daySwitchTestSnapshot || getDaySwitchTestSnapshot());
  renderScreen(`
    <h2>設定</h2>
    <p class="helper">ログイン中: ${escapeHtml(currentUser?.email || "不明")}</p>

    <div class="settings-menu-list">
      <button id="openRecurringListBtn" class="settings-menu-row" type="button">
        <span>定期予定一覧</span>
        <span aria-hidden="true">＞</span>
      </button>
      <button id="openSubmissionTemplateListBtn" class="settings-menu-row" type="button">
        <span>提出確認テンプレート</span>
        <span aria-hidden="true">＞</span>
      </button>
      <button id="logoutBtn" class="settings-menu-row" type="button">
        <span>ログアウト</span>
        <span aria-hidden="true">＞</span>
      </button>
      <button id="backToHomeFromSettingsBtn" class="settings-menu-row" type="button">
        <span>ホームへ戻る</span>
        <span aria-hidden="true">＞</span>
      </button>
    </div>

    <div class="task-card">
      <h3>出発前通知</h3>
      <label for="departureNotificationLeadMinutes">通知の先行時間</label>
      <select id="departureNotificationLeadMinutes">${renderDepartureNotificationLeadOptions()}</select>
    </div>

    <div class="task-card">
      <h3>アラーム音設定</h3>
      ${getNotificationSoundSettingRowsHtml()}
    </div>

    ${renderExactAlarmSettingsHtml()}

    <div class="task-card">
      <h3>アラートテスト</h3>
      <label for="devAlertVolume">音量（1〜10）</label>
      <input id="devAlertVolume" type="range" min="1" max="10" step="1" value="${escapeHtml(String(devAlertTestConfig.volume))}" />
      <p id="devAlertVolumeLabel" class="helper">現在: ${escapeHtml(String(devAlertTestConfig.volume))}</p>
      <label for="devAlertToneType">音の種類</label>
      <select id="devAlertToneType">
        <option value="type1" ${devAlertTestConfig.toneType === "type1" ? "selected" : ""}>1: 端末標準</option>
        <option value="type2" ${devAlertTestConfig.toneType === "type2" ? "selected" : ""}>2: 低め</option>
        <option value="type3" ${devAlertTestConfig.toneType === "type3" ? "selected" : ""}>3: しっかり</option>
        <option value="type4" ${devAlertTestConfig.toneType === "type4" ? "selected" : ""}>4: 明るい</option>
        <option value="type5" ${devAlertTestConfig.toneType === "type5" ? "selected" : ""}>5: ブザー音</option>
      </select>
      <label for="devAlertDuration">テスト鳴動秒数（1〜10秒）</label>
      <input id="devAlertDuration" type="range" min="1" max="10" step="1" value="${escapeHtml(String(devAlertTestConfig.durationSeconds))}" />
      <p id="devAlertDurationLabel" class="helper">現在: ${escapeHtml(String(devAlertTestConfig.durationSeconds))}秒</p>
      <button id="devAlertTestBtn" class="btn-sub" type="button">🔔 アラートテスト</button>
    </div>

    <div class="btn-row compact-stack">
      <div class="task-card">
        <h3>日付切替テスト（開発用確認）</h3>
        <p class="helper">端末の実際の日付は変えず、アプリ内部だけ翌日状態へ切り替えます。</p>
        <p id="daySwitchTestMsg" class="helper" aria-live="polite">${escapeHtml(daySwitchTestMessage)}</p>
        <div class="btn-row compact-stack">
          <button id="runDaySwitchTestBtn" class="btn-sub" type="button">翌日切替テスト</button>
          <button id="restoreDaySwitchTestBtn" class="btn-quiet" type="button" ${daySwitchTestSnapshotAvailable ? "" : "disabled"}>元に戻す</button>
        </div>
      </div>
    </div>

    <div id="devAlertFeedbackArea" class="notice warn hidden">
      <p>予定時間を超えました。</p>
    </div>

    <div class="btn-row compact-stack">
      <div class="task-card">
        <h3>Androidローカル通知試験</h3>
        <p class="helper">Capacitorアプリ上で押すと、10秒後にローカル通知を予約します。</p>
        <div class="btn-row compact-stack">
          <button id="localNotificationTestBtn" class="btn-sub" type="button">10秒後に通知</button>
          <button id="dumpNotificationChannelsBtn" class="btn-quiet" type="button">チャネル一覧を取得</button>
        </div>
        <p id="localNotificationTestMsg" class="helper" aria-live="polite">${escapeHtml(localNotificationTestMessage)}</p>
        <pre id="notificationChannelDebugMsg" class="helper" aria-live="polite">${escapeHtml(notificationChannelDebugMessage)}</pre>
      </div>
    </div>

    <div class="btn-row compact-stack">
      <button id="resetDailyStatusBtn" class="btn-danger" type="button">当日の状態をクリーンにする</button>
    </div>
  `);

  document.getElementById("openRecurringListBtn")?.addEventListener("click", () => changePhase("recurringList"));
  document.getElementById("openSubmissionTemplateListBtn")?.addEventListener("click", () => changePhase("submissionTemplateList"));
  document.getElementById("logoutBtn")?.addEventListener("click", performLogout);
  document.getElementById("backToHomeFromSettingsBtn")?.addEventListener("click", goHome);
  document.getElementById("departureNotificationLeadMinutes")?.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const nextValue = target.value === "none" ? null : Number(target.value);
    state.departureNotification = normalizeDepartureNotificationSettings({
      ...state.departureNotification,
      leadMinutes: nextValue
    });
    saveState();
    refreshDepartureNotification();
  });

  const volumeInput = document.getElementById("devAlertVolume");
  const volumeLabel = document.getElementById("devAlertVolumeLabel");
  const toneTypeInput = document.getElementById("devAlertToneType");
  const durationInput = document.getElementById("devAlertDuration");
  const durationLabel = document.getElementById("devAlertDurationLabel");

  volumeInput?.addEventListener("input", () => {
    const n = Number(volumeInput.value);
    if (Number.isFinite(n)) {
      devAlertTestConfig.volume = Math.min(10, Math.max(1, Math.round(n)));
      if (volumeLabel) volumeLabel.textContent = `現在: ${devAlertTestConfig.volume}`;
    }
  });

  toneTypeInput?.addEventListener("change", () => {
    const value = String(toneTypeInput.value || "type1");
    devAlertTestConfig.toneType = ["type1", "type2", "type3", "type4", "type5"].includes(value) ? value : "type1";
  });

  durationInput?.addEventListener("input", () => {
    const n = Number(durationInput.value);
    if (Number.isFinite(n)) {
      devAlertTestConfig.durationSeconds = Math.min(10, Math.max(1, Math.round(n)));
      if (durationLabel) durationLabel.textContent = `現在: ${devAlertTestConfig.durationSeconds}秒`;
    }
  });

  document.getElementById("devAlertTestBtn")?.addEventListener("click", runDevAlertTest);
  document.getElementById("runDaySwitchTestBtn")?.addEventListener("click", runDaySwitchTest);
  document.getElementById("restoreDaySwitchTestBtn")?.addEventListener("click", restoreDaySwitchTest);
  document.getElementById("localNotificationTestBtn")?.addEventListener("click", runLocalNotificationTest);
  document.getElementById("dumpNotificationChannelsBtn")?.addEventListener("click", () => {
    void dumpRegisteredNotificationChannels();
  });
  document.getElementById("resetDailyStatusBtn")?.addEventListener("click", resetDailyStatus);
  document.getElementById("pickDepartureSoundBtn")?.addEventListener("click", () => {
    void pickNotificationSound(NOTIFICATION_SOUND_TARGET_DEPARTURE, "alarm");
  });
  document.getElementById("exactAlarmSettingsBtn")?.addEventListener("click", () => {
    void openExactAlarmSettings();
  });
  document.getElementById("setDepartureFreshStartBtn")?.addEventListener("click", () => {
    void applyFixedNotificationPreset(NOTIFICATION_SOUND_TARGET_DEPARTURE, FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START);
  });
  document.getElementById("setDepartureBicycleBtn")?.addEventListener("click", () => {
    void applyFixedNotificationPreset(NOTIFICATION_SOUND_TARGET_DEPARTURE, FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE);
  });
  document.getElementById("pickTaskFinishSoundBtn")?.addEventListener("click", () => {
    void pickNotificationSound(NOTIFICATION_SOUND_TARGET_TASK_FINISH, "alarm");
  });
  document.getElementById("setTaskFinishFreshStartBtn")?.addEventListener("click", () => {
    void applyFixedNotificationPreset(NOTIFICATION_SOUND_TARGET_TASK_FINISH, FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START);
  });
  document.getElementById("setTaskFinishBicycleBtn")?.addEventListener("click", () => {
    void applyFixedNotificationPreset(NOTIFICATION_SOUND_TARGET_TASK_FINISH, FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE);
  });
  document.getElementById("pickTaskRecheckSoundBtn")?.addEventListener("click", () => {
    void pickNotificationSound(NOTIFICATION_SOUND_TARGET_TASK_RECHECK, "alarm");
  });
  document.getElementById("setTaskRecheckFreshStartBtn")?.addEventListener("click", () => {
    void applyFixedNotificationPreset(NOTIFICATION_SOUND_TARGET_TASK_RECHECK, FIXED_NOTIFICATION_SOUND_PRESET_FRESH_START);
  });
  document.getElementById("setTaskRecheckBicycleBtn")?.addEventListener("click", () => {
    void applyFixedNotificationPreset(NOTIFICATION_SOUND_TARGET_TASK_RECHECK, FIXED_NOTIFICATION_SOUND_PRESET_BICYCLE);
  });
  document.getElementById("previewDepartureSoundBtn")?.addEventListener("click", () => {
    void previewNotificationSound(NOTIFICATION_SOUND_TARGET_DEPARTURE);
  });
  document.getElementById("previewTaskFinishSoundBtn")?.addEventListener("click", () => {
    void previewNotificationSound(NOTIFICATION_SOUND_TARGET_TASK_FINISH);
  });
  document.getElementById("previewTaskRecheckSoundBtn")?.addEventListener("click", () => {
    void previewNotificationSound(NOTIFICATION_SOUND_TARGET_TASK_RECHECK);
  });
  document.getElementById("stopPreviewDepartureSoundBtn")?.addEventListener("click", () => {
    void stopNotificationSoundPreview();
  });
  document.getElementById("stopPreviewTaskFinishSoundBtn")?.addEventListener("click", () => {
    void stopNotificationSoundPreview();
  });
  document.getElementById("stopPreviewTaskRecheckSoundBtn")?.addEventListener("click", () => {
    void stopNotificationSoundPreview();
  });

  void refreshExactAlarmPermissionState();
}

function renderDepartureNotificationLeadOptions() {
  const selected = state.departureNotification?.leadMinutes;
  const options = [
    { value: "none", label: "なし" },
    { value: 0, label: "0分前" },
    { value: 1, label: "1分前" },
    { value: 2, label: "2分前" },
    { value: 3, label: "3分前" },
    { value: 4, label: "4分前" },
    { value: 5, label: "5分前" },
    { value: 6, label: "6分前" },
    { value: 7, label: "7分前" },
    { value: 8, label: "8分前" },
    { value: 9, label: "9分前" },
    { value: 10, label: "10分前" }
  ];
  return options.map((option) => {
    const isSelected = option.value === "none"
      ? selected === null
      : Number(option.value) === Number(selected);
    return `<option value="${escapeHtml(String(option.value))}" ${isSelected ? "selected" : ""}>${escapeHtml(option.label)}</option>`;
  }).join("");
}

function setLocalNotificationTestMessage(message) {
  localNotificationTestMessage = String(message || "");
  const el = document.getElementById("localNotificationTestMsg");
  if (el) el.textContent = localNotificationTestMessage;
}

function setNotificationChannelDebugMessage(message) {
  notificationChannelDebugMessage = String(message || "");
  const el = document.getElementById("notificationChannelDebugMsg");
  if (el) el.textContent = notificationChannelDebugMessage;
}

function getCapacitorBridge() {
  return window.Capacitor || null;
}

function getLocalNotificationsPlugin() {
  const bridge = getCapacitorBridge();
  if (!bridge) return null;
  if (!localNotificationsPluginRef && typeof bridge.registerPlugin === "function") {
    // Prefer the modern plugin registration API over legacy Plugins object access.
    localNotificationsPluginRef = bridge.registerPlugin("LocalNotifications");
  }
  return localNotificationsPluginRef || bridge.Plugins?.LocalNotifications || null;
}

function getRingtonePickerPlugin() {
  const bridge = getCapacitorBridge();
  if (!bridge) return null;
  const pluginFromPlugins = bridge.Plugins?.RingtonePicker;
  if (pluginFromPlugins) {
    ringtonePickerPluginRef = pluginFromPlugins;
    return ringtonePickerPluginRef;
  }
  if (!ringtonePickerPluginRef && typeof bridge.registerPlugin === "function") {
    ringtonePickerPluginRef = bridge.registerPlugin("RingtonePicker");
    if (!bridge.Plugins) bridge.Plugins = {};
    if (!bridge.Plugins.RingtonePicker) bridge.Plugins.RingtonePicker = ringtonePickerPluginRef;
  }
  return ringtonePickerPluginRef || bridge.Plugins?.RingtonePicker || null;
}

function getNotificationSoundEntry(target) {
  const settings = normalizeNotificationSoundSettings(state.notificationSoundSettings);
  if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) return settings.departure;
  if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) return settings.taskRecheck;
  return settings.taskFinish;
}

function getFixedNotificationPresetForTarget(target) {
  return FIXED_NOTIFICATION_SOUND_PRESETS[DEFAULT_FIXED_PRESET_BY_TARGET[target] || ""] || null;
}

function getFixedPresetButtonsHtml(target) {
  return `
    <div class="btn-row compact-stack">
      <button id="set${target}FreshStartBtn" class="btn-quiet" type="button">フレッシュスタート</button>
      <button id="set${target}BicycleBtn" class="btn-quiet" type="button">バイシクル</button>
    </div>
  `;
}

function applyDefaultFixedPresetIfNeeded(target, entry) {
  const preset = getFixedNotificationPresetForTarget(target);
  if (!preset) return entry;
  const title = String(entry?.title || "").trim();
  const uri = String(entry?.uri || "").trim();
  const isDefaultAlarmTitle = title === getNotificationSoundFallbackTitle("alarm") || title === "";
  if (uri || !isDefaultAlarmTitle) return entry;
  return {
    ...entry,
    uri: preset.rawName,
    title: preset.title,
    toneType: preset.toneType,
    channelId: buildNotificationChannelId(target, preset.toneType, preset.rawName)
  };
}

async function resolveFixedNotificationPreset(presetKey, toneType) {
  const preset = FIXED_NOTIFICATION_SOUND_PRESETS[presetKey];
  if (!preset) return null;
  const bridge = getCapacitorBridge();
  const plugin = getRingtonePickerPlugin();
  if (bridge?.isNativePlatform?.() && plugin?.resolveFixedSound) {
    try {
      const resolved = await plugin.resolveFixedSound({
        preset: preset.key,
        toneType: toneType || preset.toneType
      });
      const uri = String(resolved?.uri || "").trim();
      if (uri) {
        return {
          uri,
          title: preset.title,
          toneType: toneType || preset.toneType
        };
      }
    } catch (error) {
      console.warn("[NotificationSound] Failed to resolve fixed preset", preset.key, error);
    }
  }

  return {
    uri: preset.rawName,
    title: preset.title,
    toneType: toneType || preset.toneType
  };
}

async function applyFixedNotificationPreset(target, presetKey) {
  const current = getNotificationSoundEntry(target);
  const resolved = await resolveFixedNotificationPreset(presetKey, current.toneType || "alarm");
  if (!resolved) return;

  const nextSettings = normalizeNotificationSoundSettings(state.notificationSoundSettings);
  const nextEntry = {
    target,
    uri: resolved.uri,
    title: resolved.title,
    toneType: resolved.toneType,
    channelId: buildNotificationChannelId(target, resolved.toneType, resolved.uri)
  };

  if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) nextSettings.departure = nextEntry;
  if (target === NOTIFICATION_SOUND_TARGET_TASK_FINISH) nextSettings.taskFinish = nextEntry;
  if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) nextSettings.taskRecheck = nextEntry;

  state.notificationSoundSettings = nextSettings;
  lastAppliedNotificationSoundConfigHash = "";
  await ensureLocalNotificationChannel();
  saveState();
  renderSettings();
}

async function refreshFixedNotificationSoundDefaultsOnNative() {
  const bridge = getCapacitorBridge();
  if (!bridge?.isNativePlatform?.()) return;

  const defaults = [
    NOTIFICATION_SOUND_TARGET_DEPARTURE,
    NOTIFICATION_SOUND_TARGET_TASK_FINISH,
    NOTIFICATION_SOUND_TARGET_TASK_RECHECK
  ];
  const nextSettings = normalizeNotificationSoundSettings(state.notificationSoundSettings);
  let changed = false;

  for (const target of defaults) {
    const current = target === NOTIFICATION_SOUND_TARGET_DEPARTURE
      ? nextSettings.departure
      : target === NOTIFICATION_SOUND_TARGET_TASK_FINISH
        ? nextSettings.taskFinish
        : nextSettings.taskRecheck;
    const normalizedCurrent = applyDefaultFixedPresetIfNeeded(target, current);
    if (normalizedCurrent !== current) {
      if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) nextSettings.departure = normalizedCurrent;
      if (target === NOTIFICATION_SOUND_TARGET_TASK_FINISH) nextSettings.taskFinish = normalizedCurrent;
      if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) nextSettings.taskRecheck = normalizedCurrent;
      changed = true;
    }

    const preset = getFixedNotificationPresetForTarget(target);
    if (!preset) continue;
    const title = String((target === NOTIFICATION_SOUND_TARGET_DEPARTURE
      ? nextSettings.departure.title
      : target === NOTIFICATION_SOUND_TARGET_TASK_FINISH
        ? nextSettings.taskFinish.title
        : nextSettings.taskRecheck.title) || "").trim();
    const isPresetName = title === preset.title;
    if (!isPresetName) continue;

    const existingEntry = target === NOTIFICATION_SOUND_TARGET_DEPARTURE
      ? nextSettings.departure
      : target === NOTIFICATION_SOUND_TARGET_TASK_FINISH
        ? nextSettings.taskFinish
        : nextSettings.taskRecheck;
    const resolved = await resolveFixedNotificationPreset(preset.key, existingEntry.toneType || preset.toneType);
    if (!resolved || !resolved.uri) continue;
    if (resolved.uri === existingEntry.uri) continue;

    const nextEntry = {
      ...existingEntry,
      uri: resolved.uri,
      title: preset.title,
      toneType: existingEntry.toneType || preset.toneType,
      channelId: buildNotificationChannelId(target, existingEntry.toneType || preset.toneType, resolved.uri)
    };
    if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) nextSettings.departure = nextEntry;
    if (target === NOTIFICATION_SOUND_TARGET_TASK_FINISH) nextSettings.taskFinish = nextEntry;
    if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) nextSettings.taskRecheck = nextEntry;
    changed = true;
  }

  if (!changed) return;
  state.notificationSoundSettings = nextSettings;
  lastAppliedNotificationSoundConfigHash = "";
  saveState();
}

function getNotificationSoundSettingRowsHtml() {
  const departure = applyDefaultFixedPresetIfNeeded(
    NOTIFICATION_SOUND_TARGET_DEPARTURE,
    getNotificationSoundEntry(NOTIFICATION_SOUND_TARGET_DEPARTURE)
  );
  const taskFinish = applyDefaultFixedPresetIfNeeded(
    NOTIFICATION_SOUND_TARGET_TASK_FINISH,
    getNotificationSoundEntry(NOTIFICATION_SOUND_TARGET_TASK_FINISH)
  );
  const taskRecheck = applyDefaultFixedPresetIfNeeded(
    NOTIFICATION_SOUND_TARGET_TASK_RECHECK,
    getNotificationSoundEntry(NOTIFICATION_SOUND_TARGET_TASK_RECHECK)
  );
  return `
    <div class="sound-setting-row">
      <p class="helper">出発前通知（アラーム音）</p>
      <p class="helper">選択中: ${escapeHtml(departure.title || getNotificationSoundFallbackTitle("alarm"))}</p>
      ${getFixedPresetButtonsHtml("Departure")}
      <div class="btn-row compact-stack">
        <button id="pickDepartureSoundBtn" class="btn-sub" type="button">音を選択</button>
        <button id="previewDepartureSoundBtn" class="btn-quiet" type="button">試しに鳴らす</button>
        <button id="stopPreviewDepartureSoundBtn" class="btn-quiet" type="button">停止</button>
      </div>
    </div>
    <div class="sound-setting-row">
      <p class="helper">タスク予定時間通知（アラーム音）</p>
      <p class="helper">選択中: ${escapeHtml(taskFinish.title || getNotificationSoundFallbackTitle("alarm"))}</p>
      ${getFixedPresetButtonsHtml("TaskFinish")}
      <div class="btn-row compact-stack">
        <button id="pickTaskFinishSoundBtn" class="btn-sub" type="button">音を選択</button>
        <button id="previewTaskFinishSoundBtn" class="btn-quiet" type="button">試しに鳴らす</button>
        <button id="stopPreviewTaskFinishSoundBtn" class="btn-quiet" type="button">停止</button>
      </div>
    </div>
    <div class="sound-setting-row">
      <p class="helper">20分後の再確認通知（アラーム音）</p>
      <p class="helper">選択中: ${escapeHtml(taskRecheck.title || getNotificationSoundFallbackTitle("alarm"))}</p>
      ${getFixedPresetButtonsHtml("TaskRecheck")}
      <div class="btn-row compact-stack">
        <button id="pickTaskRecheckSoundBtn" class="btn-sub" type="button">音を選択</button>
        <button id="previewTaskRecheckSoundBtn" class="btn-quiet" type="button">試しに鳴らす</button>
        <button id="stopPreviewTaskRecheckSoundBtn" class="btn-quiet" type="button">停止</button>
      </div>
    </div>
  `;
}

async function previewNotificationSound(target) {
  const bridge = getCapacitorBridge();
  const plugin = getRingtonePickerPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.previewSound) {
    alert("Androidアプリで設定してください。");
    return;
  }

  const entry = getNotificationSoundEntry(target);
  try {
    await plugin.previewSound({
      uri: entry.uri || "",
      toneType: entry.toneType
    });
  } catch (error) {
    console.error("[NotificationSound] Failed to preview sound", error);
    alert("試し鳴らしに失敗しました。もう一度お試しください。");
  }
}

async function stopNotificationSoundPreview() {
  const bridge = getCapacitorBridge();
  const plugin = getRingtonePickerPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.stopPreview) return;

  try {
    await plugin.stopPreview();
  } catch (error) {
    console.error("[NotificationSound] Failed to stop preview", error);
  }
}

async function pickNotificationSound(target, toneType) {
  const capacitorPlugins = window.Capacitor?.Plugins;
  const pluginFromPlugins = capacitorPlugins?.RingtonePicker;
  const plugin = getRingtonePickerPlugin();
  const resolvedPlugin = pluginFromPlugins || plugin;
  if (!resolvedPlugin || typeof resolvedPlugin.pickSound !== "function") {
    console.error("RingtonePicker", {
      plugin: resolvedPlugin,
      typeofPlugin: typeof resolvedPlugin,
      typeofPickSound: typeof resolvedPlugin?.pickSound,
      CapacitorPlugins: Object.keys(window.Capacitor?.Plugins ?? {})
    });
    alert("Androidアプリで設定してください。");
    return;
  }

  const current = getNotificationSoundEntry(target);
  try {
    const result = await resolvedPlugin.pickSound({
      toneType,
      existingUri: current.uri || ""
    });
    if (!result?.selected || !result?.uri) return;

    const nextSettings = normalizeNotificationSoundSettings(state.notificationSoundSettings);
    const nextTitle = String(result.title || "").trim() || getNotificationSoundFallbackTitle(toneType);
    const nextUri = String(result.uri || "");
    const nextEntry = {
      target,
      uri: nextUri,
      title: nextTitle,
      toneType,
      channelId: buildNotificationChannelId(target, toneType, nextUri)
    };

    if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) nextSettings.departure = nextEntry;
    if (target === NOTIFICATION_SOUND_TARGET_TASK_FINISH) nextSettings.taskFinish = nextEntry;
    if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) nextSettings.taskRecheck = nextEntry;

    state.notificationSoundSettings = nextSettings;
    lastAppliedNotificationSoundConfigHash = "";
    await ensureLocalNotificationChannel();
    saveState();
    renderSettings();
  } catch (error) {
    const errorText = JSON.stringify(
      error,
      Object.getOwnPropertyNames(error)
    );

    console.error("RingtonePicker error: " + errorText);
    alert("RingtonePicker error: " + errorText);
  }
}

function getChannelSoundConfigHash() {
  return JSON.stringify(normalizeNotificationSoundSettings(state.notificationSoundSettings));
}

function resolveChannelConfig(target) {
  const entry = getNotificationSoundEntry(target);
  const isAlarm = entry.toneType === "alarm";
  const fallbackSound = isAlarm ? DEFAULT_ALARM_SOUND_MARKER : DEFAULT_NOTIFICATION_SOUND_MARKER;
  const sound = entry.uri || fallbackSound;
  return {
    channelId: entry.channelId || buildNotificationChannelId(target, entry.toneType, entry.uri),
    sound,
    audioUsage: isAlarm ? "alarm" : "notification"
  };
}

function getNotificationChannelIdForTarget(target) {
  return resolveChannelConfig(target).channelId;
}

function getNotificationTargetLabel(target) {
  if (target === NOTIFICATION_SOUND_TARGET_DEPARTURE) return "Departure Alert";
  if (target === NOTIFICATION_SOUND_TARGET_TASK_RECHECK) return "20分後再確認";
  return "Task Finish Alert";
}

function logCurrentNotificationChannelConfig(target) {
  const entry = getNotificationSoundEntry(target);
  const config = resolveChannelConfig(target);
  const payload = {
    label: getNotificationTargetLabel(target),
    target,
    channelId: config.channelId,
    soundUri: config.sound,
    audioAttributes: {
      usage: config.audioUsage,
      contentType: "sonification"
    },
    toneType: entry.toneType,
    title: entry.title,
    entryUri: entry.uri
  };
  console.log("[NotificationChannelConfig]", payload);
  return payload;
}

async function dumpRegisteredNotificationChannels() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.listChannels) {
    setNotificationChannelDebugMessage("Android実機のCapacitorアプリ上で確認してください。");
    return;
  }

  try {
    const result = await plugin.listChannels();
    const channels = Array.isArray(result?.channels) ? result.channels : [];
    const formatted = channels.map((channel) => ({
      channelId: channel.id ?? "",
      name: channel.name ?? "",
      importance: channel.importance,
      soundUri: channel.sound ?? "",
      audioUsage: channel.audioUsage ?? "",
      audioUsageValue: channel.audioUsageValue,
      vibration: channel.vibration,
      vibrationPattern: Array.isArray(channel.vibrationPattern) ? channel.vibrationPattern : [],
      bypassDnd: channel.bypassDnd
    }));
    console.log("[NotificationChannels:list]", formatted);
    setNotificationChannelDebugMessage(JSON.stringify(formatted, null, 2));
  } catch (error) {
    console.error("[NotificationChannels:list] failed", error);
    setNotificationChannelDebugMessage("チャネル一覧取得に失敗しました。");
  }
}

function isManagedAlertChannelId(channelId) {
  const id = String(channelId || "").trim();
  if (!id) return false;
  if (id === UNIFIED_ALERT_NOTIFICATION_CHANNEL_ID) return true;
  if (LEGACY_ALERT_NOTIFICATION_CHANNEL_IDS.includes(id)) return true;
  if ([
    "departure-alert-sound-v1",
    "task-finish-alert-sound-v1",
    "task-recheck-alert-sound-v1",
    "task-alarm-alert-v1"
  ].includes(id)) return true;
  return id.startsWith("departure-alarm-")
    || id.startsWith("task-finish-alarm-")
    || id.startsWith("task-finish-sound-")
    || id.startsWith("task-recheck-sound-");
}

async function removeUnusedManagedNotificationChannels(activeChannelIds = []) {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.listChannels || !plugin?.deleteChannel) return;

  const activeSet = new Set(
    (Array.isArray(activeChannelIds) ? activeChannelIds : [])
      .map((id) => String(id || "").trim())
      .filter(Boolean)
  );

  try {
    const listed = await plugin.listChannels();
    const channels = Array.isArray(listed?.channels) ? listed.channels : [];
    for (const channel of channels) {
      const channelId = String(channel?.id || "").trim();
      if (!channelId || !isManagedAlertChannelId(channelId)) continue;
      if (activeSet.has(channelId)) continue;
      try {
        await plugin.deleteChannel({ id: channelId });
      } catch (_) {
        // Ignore individual delete failures so other stale channels can still be cleaned up.
      }
    }
  } catch (error) {
    console.warn("[LocalNotificationTest] Failed to prune stale channels", error);
  }
}

async function initializeLocalNotificationTrial() {
  await refreshFixedNotificationSoundDefaultsOnNative();
  await ensureLocalNotificationChannel();
  await cancelLegacyTaskRecheckNotificationsFromPending();
}

function restorePendingTaskFinishNotification() {
  const task = getRunningTask();
  if (!task || state.running.isPaused) return;
  if ((state.running.nextAlertKind || "task-finish") === "task-finish") {
    const notifyAtMs = Number(state.running.taskFinishNotifyAtMs);
    if (!Number.isFinite(notifyAtMs) || notifyAtMs <= Date.now()) return;
  }
  void scheduleTaskFinishNotificationForRunningTask(task, state.running.nextAlertKind || "task-finish");
}

function restorePendingDepartureNotification() {
  scheduleDepartureNotificationForCurrentPlan();
}

async function ensureLocalNotificationChannel() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.createChannel) return false;

  try {
    await refreshFixedNotificationSoundDefaultsOnNative();
    const nextHash = getChannelSoundConfigHash();

    const departureConfig = resolveChannelConfig(NOTIFICATION_SOUND_TARGET_DEPARTURE);
    const taskFinishConfig = resolveChannelConfig(NOTIFICATION_SOUND_TARGET_TASK_FINISH);
    const taskRecheckConfig = resolveChannelConfig(NOTIFICATION_SOUND_TARGET_TASK_RECHECK);

    await removeUnusedManagedNotificationChannels([
      UNIFIED_ALERT_NOTIFICATION_CHANNEL_ID,
      departureConfig.channelId,
      taskFinishConfig.channelId,
      taskRecheckConfig.channelId
    ]);

    if (plugin.deleteChannel) {
      for (const channelId of LEGACY_ALERT_NOTIFICATION_CHANNEL_IDS) {
        try {
          await plugin.deleteChannel({ id: channelId });
        } catch (error) {
          console.warn("[LocalNotificationTest] Failed to delete legacy channel", channelId, error);
        }
      }

      if (nextHash !== lastAppliedNotificationSoundConfigHash) {
        const configurableChannelIds = [
          departureConfig.channelId,
          taskFinishConfig.channelId,
          taskRecheckConfig.channelId,
          "departure-alert-sound-v1",
          "task-finish-alert-sound-v1",
          "task-recheck-alert-sound-v1",
          "task-alarm-alert-v1"
        ];
        for (const channelId of configurableChannelIds) {
          try {
            await plugin.deleteChannel({ id: channelId });
          } catch (error) {
            // Ignore delete errors when channel does not exist.
          }
        }
      }
    }

    await plugin.createChannel({
      id: UNIFIED_ALERT_NOTIFICATION_CHANNEL_ID,
      name: "General Alert",
      description: "General alert channel for medicine and local notification tests",
      importance: 5,
      visibility: 1,
      vibration: true
    });

    await plugin.createChannel({
      id: departureConfig.channelId,
      name: "Departure Alert",
      description: "Departure reminder notification channel",
      importance: 5,
      visibility: 1,
      sound: departureConfig.sound,
      audioUsage: departureConfig.audioUsage,
      vibration: true
    });

    await plugin.createChannel({
      id: taskFinishConfig.channelId,
      name: "Task Finish Alert",
      description: "Task scheduled-time notification channel",
      importance: 5,
      visibility: 1,
      sound: taskFinishConfig.sound,
      audioUsage: taskFinishConfig.audioUsage,
      vibration: true,
      vibrationPattern: TASK_FINISH_CHANNEL_VIBRATION_PATTERN
    });

    await plugin.createChannel({
      id: taskRecheckConfig.channelId,
      name: "Task Recheck Alert",
      description: "Task recheck notification channel after continue",
      importance: 5,
      visibility: 1,
      sound: taskRecheckConfig.sound,
      audioUsage: taskRecheckConfig.audioUsage,
      vibration: true
    });
    lastAppliedNotificationSoundConfigHash = nextHash;
    return true;
  } catch (error) {
    console.error("[LocalNotificationTest] Failed to create channel", error);
    return false;
  }
}

function readNotificationPermissionState(result) {
  return String(
    result?.display
    || result?.receive
    || result?.notifications
    || result?.permission
    || "prompt"
  );
}

async function ensureLocalNotificationPermission() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.checkPermissions || !plugin?.requestPermissions) {
    return { ok: false, reason: "unsupported" };
  }

  try {
    let permission = await plugin.checkPermissions();
    let stateValue = readNotificationPermissionState(permission);
    if (stateValue === "granted") return { ok: true };

    permission = await plugin.requestPermissions();
    stateValue = readNotificationPermissionState(permission);
    return { ok: stateValue === "granted", reason: stateValue };
  } catch (error) {
    console.error("[LocalNotificationTest] Failed to check/request permissions", error);
    return { ok: false, reason: "error" };
  }
}

function readExactAlarmPermissionState(result) {
  return String(result?.exact_alarm || "unknown");
}

async function refreshExactAlarmPermissionState({ rerender = true } = {}) {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.checkExactNotificationSetting) {
    exactAlarmPermissionState = "unsupported";
    return exactAlarmPermissionState;
  }

  try {
    const result = await plugin.checkExactNotificationSetting();
    const nextState = readExactAlarmPermissionState(result);
    const changed = exactAlarmPermissionState !== nextState;
    exactAlarmPermissionState = nextState;
    if (rerender && changed && state.phase === "settings") {
      renderSettings();
    }
    return nextState;
  } catch (error) {
    console.error("[TaskFinishNotification] Failed to check exact alarm permission", error);
    exactAlarmPermissionState = "unknown";
    return exactAlarmPermissionState;
  }
}

async function openExactAlarmSettings() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.changeExactNotificationSetting) return;

  try {
    await plugin.changeExactNotificationSetting();
  } catch (error) {
    console.error("[TaskFinishNotification] Failed to open exact alarm settings", error);
  }

  await refreshExactAlarmPermissionState();
}

function renderExactAlarmSettingsHtml() {
  const isGranted = exactAlarmPermissionState === "granted" || exactAlarmPermissionState === "unsupported";
  const isDenied = exactAlarmPermissionState === "denied";
  const statusText = isGranted
    ? "正確なアラーム：許可済み"
    : isDenied
      ? "正確なアラーム：未許可"
      : "正確なアラーム：確認中";
  const actionLabel = isDenied ? "正確なアラームを許可する" : "設定を確認";

  return `
    <div class="sound-setting-row">
      <p class="helper">${escapeHtml(statusText)}</p>
      ${isDenied ? '<p class="helper">タスク通知が予定時刻より遅れる場合があります。</p>' : ''}
      <div class="btn-row compact-stack">
        <button id="exactAlarmSettingsBtn" class="btn-sub" type="button">${escapeHtml(actionLabel)}</button>
      </div>
    </div>
  `;
}

async function maybePromptTaskFinishExactAlarmPermission() {
  if (taskFinishExactAlarmPromptVisible) return;
  const stateValue = await refreshExactAlarmPermissionState({ rerender: false });
  if (stateValue !== "denied") return;

  taskFinishExactAlarmPromptVisible = true;
  const overlay = document.createElement("div");
  overlay.className = "app-modal-overlay";
  overlay.id = "taskFinishExactAlarmPromptOverlay";
  overlay.innerHTML = `
    <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="taskFinishExactAlarmPromptTitle">
      <h3 id="taskFinishExactAlarmPromptTitle">正確なアラーム</h3>
      <p>正確なアラームが許可されていないため、<br />通知が予定時刻より遅れる可能性があります。</p>
      <div class="btn-row split compact-stack app-modal-actions">
        <button id="openExactAlarmSettingsPromptBtn" class="btn-main" type="button">設定を開く</button>
        <button id="dismissExactAlarmSettingsPromptBtn" class="btn-quiet" type="button">あとで</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const close = () => {
    taskFinishExactAlarmPromptVisible = false;
    overlay.remove();
  };

  document.getElementById("openExactAlarmSettingsPromptBtn")?.addEventListener("click", async () => {
    close();
    await openExactAlarmSettings();
  });
  document.getElementById("dismissExactAlarmSettingsPromptBtn")?.addEventListener("click", close);
}

function hashStringToPositiveInt(text) {
  let hash = 0;
  const source = String(text || "");
  for (let i = 0; i < source.length; i += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getTaskFinishNotificationId(taskId) {
  const hashed = hashStringToPositiveInt(taskId) % TASK_FINISH_NOTIFICATION_ID_RANGE;
  return TASK_FINISH_NOTIFICATION_ID_BASE + hashed;
}

function getTaskRecheckNotificationId(taskId) {
  const hashed = hashStringToPositiveInt(taskId) % TASK_RECHECK_NOTIFICATION_ID_RANGE;
  return TASK_RECHECK_NOTIFICATION_ID_BASE + hashed;
}

function getLegacyTaskRecheckNotificationIds(taskId) {
  return [getTaskFinishNotificationId(taskId)];
}

function getDepartureNotificationId(dateKey = state.dateKey) {
  const hashed = hashStringToPositiveInt(`${dateKey || ""}::departure`) % DEPARTURE_NOTIFICATION_ID_RANGE;
  return DEPARTURE_NOTIFICATION_ID_BASE + hashed;
}

function getDepartureNotificationLeadMinutes() {
  if (state.departureNotification?.leadMinutes === null) return null;
  const leadMinutes = Number(state.departureNotification?.leadMinutes);
  return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(leadMinutes)
    ? leadMinutes
    : DEFAULT_DEPARTURE_NOTIFICATION_LEAD_MINUTES;
}

async function cancelLocalNotificationsByIds(notificationIds) {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.cancel) return false;

  const ids = Array.from(new Set(
    (Array.isArray(notificationIds) ? notificationIds : [])
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0)
  ));
  if (ids.length === 0) return false;

  try {
    await plugin.cancel({ notifications: ids.map((id) => ({ id })) });
    return true;
  } catch (error) {
    console.error("[LocalNotification] Failed to cancel notifications", error);
    return false;
  }
}

async function cancelMedicineReminderNotificationsFromPending() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.getPending || !plugin?.cancel) return false;

  try {
    const pending = await plugin.getPending();
    const pendingNotifications = Array.isArray(pending?.notifications) ? pending.notifications : [];
    const medicineNotificationIds = pendingNotifications
      .map((notification) => Number(notification?.id))
      .filter((id) => Number.isInteger(id)
        && id >= MEDICINE_REMINDER_NOTIFICATION_ID_BASE
        && id < (MEDICINE_REMINDER_NOTIFICATION_ID_BASE + MEDICINE_REMINDER_NOTIFICATION_ID_RANGE));

    if (medicineNotificationIds.length === 0) return false;
    return cancelLocalNotificationsByIds(medicineNotificationIds);
  } catch (error) {
    console.error("[MedicineReminder] Failed to cancel queued medicine notifications", error);
    return false;
  }
}

async function cancelLegacyTaskRecheckNotificationsFromPending() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.getPending) return false;

  try {
    const pending = await plugin.getPending();
    const pendingNotifications = Array.isArray(pending?.notifications) ? pending.notifications : [];
    const legacyRecheckIds = pendingNotifications
      .filter((notification) => {
        const source = String(notification?.extra?.source || "");
        const id = Number(notification?.id);
        return source === "task-recheck"
          && Number.isInteger(id)
          && id >= TASK_FINISH_NOTIFICATION_ID_BASE
          && id < (TASK_FINISH_NOTIFICATION_ID_BASE + TASK_FINISH_NOTIFICATION_ID_RANGE);
      })
      .map((notification) => Number(notification.id));

    if (legacyRecheckIds.length === 0) return false;
    return cancelLocalNotificationsByIds(legacyRecheckIds);
  } catch (error) {
    console.error("[TaskRecheckNotification] Failed to cancel legacy notifications", error);
    return false;
  }
}

function getMedicineNotificationId(dateKey, slotIndex) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || state.dateKey;
  const normalizedSlotIndex = Math.max(0, Number(slotIndex) || 0);
  const hashed = hashStringToPositiveInt(`${normalizedDateKey}::medicine::${normalizedSlotIndex}`) % MEDICINE_REMINDER_NOTIFICATION_ID_RANGE;
  return MEDICINE_REMINDER_NOTIFICATION_ID_BASE + hashed;
}

function getMedicineNotificationIdsForDate(dateKey) {
  const ids = [];
  let slotIndex = 0;
  for (let hour = MEDICINE_REMINDER_FIRST_HOUR; hour <= MEDICINE_REMINDER_LAST_HOUR; hour += 1) {
    const minStart = hour === MEDICINE_REMINDER_FIRST_HOUR ? MEDICINE_REMINDER_FIRST_MINUTE : 0;
    const minEnd = hour === MEDICINE_REMINDER_LAST_HOUR ? MEDICINE_REMINDER_LAST_MINUTE : 59;
    for (let minute = minStart; minute <= minEnd; minute += MEDICINE_REMINDER_INTERVAL_MINUTES) {
      ids.push(getMedicineNotificationId(dateKey, slotIndex));
      slotIndex += 1;
    }
  }
  return ids;
}

function getDateTimeByDateKeyAndTime(dateKey, hour, minute) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(hour), Number(minute), 0, 0);
}

function getMedicineReminderStartAt(dateKey = state.dateKey) {
  return getDateTimeByDateKeyAndTime(dateKey, MEDICINE_REMINDER_FIRST_HOUR, MEDICINE_REMINDER_FIRST_MINUTE);
}

function getMedicineReminderEndAt(dateKey = state.dateKey) {
  return getDateTimeByDateKeyAndTime(dateKey, MEDICINE_REMINDER_LAST_HOUR, MEDICINE_REMINDER_LAST_MINUTE);
}

function getPendingMedicineTypes(reminder = state.medicineReminder) {
  const pending = [];
  if (!reminder?.blue?.done) pending.push(MEDICINE_TYPE_BLUE);
  if (!reminder?.red?.done) pending.push(MEDICINE_TYPE_RED);
  return pending;
}

function isMedicineDoneAll(reminder = state.medicineReminder) {
  return getPendingMedicineTypes(reminder).length === 0;
}

function getIncompleteMedicineLabels(reminder = state.medicineReminder) {
  const labels = [];
  if (!reminder?.blue?.done) labels.push("青の薬");
  if (!reminder?.red?.done) labels.push("赤の薬");
  return labels;
}

function buildMedicineReminderNotificationBody(reminder = state.medicineReminder) {
  const labels = getIncompleteMedicineLabels(reminder);
  if (labels.length === 0) return "今日の薬は記録済みです。";
  return `${labels.join("・")}を飲んで記録してください`;
}

function getNextMedicineReminderSlotAt(baseMs, dateKey = state.dateKey) {
  const startAt = getMedicineReminderStartAt(dateKey);
  const endAt = getMedicineReminderEndAt(dateKey);
  if (!startAt || !endAt) return null;

  const base = Math.max(Number(baseMs) || 0, startAt.getTime());
  if (base > endAt.getTime()) return null;

  const intervalMs = MEDICINE_REMINDER_INTERVAL_MINUTES * 60 * 1000;
  const elapsedMs = Math.max(0, base - startAt.getTime());
  const slotOffset = Math.ceil(elapsedMs / intervalMs) * intervalMs;
  const slotAt = new Date(startAt.getTime() + slotOffset);
  if (slotAt.getTime() > endAt.getTime()) return null;
  return slotAt;
}

async function refreshMedicineReminderNotifications(generation = medicineReminderRefreshGeneration) {
  const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  state.medicineReminder = reminder;

  if (generation !== medicineReminderRefreshGeneration) {
    return { ok: true, reason: "stale" };
  }

  await cancelMedicineReminderNotificationsFromPending();
  if (generation !== medicineReminderRefreshGeneration) {
    return { ok: true, reason: "stale" };
  }

  const notificationIds = getMedicineNotificationIdsForDate(reminder.dateKey);
  const cancelSucceeded = await cancelLocalNotificationsByIds(notificationIds);
  if (generation !== medicineReminderRefreshGeneration) {
    return { ok: true, reason: "stale" };
  }
  if (!cancelSucceeded) {
    console.warn("[MedicineReminder] Cancelled medicine notification refresh aborted because pending IDs could not be cleared.");
    return { ok: false, reason: "cancel-failed" };
  }

  if (isMedicineDoneAll(reminder)) return { ok: true, reason: "done" };

  const nowMs = getNowInJst().getTime();
  const startAt = getMedicineReminderStartAt(reminder.dateKey);
  const endAt = getMedicineReminderEndAt(reminder.dateKey);
  if (!startAt || !endAt) return { ok: false, reason: "invalid-date" };

  let firstAt = null;
  if (reminder.snoozeUntil > nowMs) {
    firstAt = new Date(reminder.snoozeUntil);
  } else {
    firstAt = getNextMedicineReminderSlotAt(nowMs, reminder.dateKey);
  }

  if (!firstAt || firstAt.getTime() > endAt.getTime()) return { ok: true, reason: "outside-window" };

  const schedules = [];
  schedules.push(firstAt);
  const intervalMs = MEDICINE_REMINDER_INTERVAL_MINUTES * 60 * 1000;
  for (let t = firstAt.getTime() + intervalMs; t <= endAt.getTime(); t += intervalMs) {
    schedules.push(new Date(t));
  }

  const uniqueTimes = [];
  const seen = new Set();
  schedules.forEach((dt) => {
    const key = dt.getTime();
    if (seen.has(key)) return;
    seen.add(key);
    uniqueTimes.push(dt);
  });

  for (let i = 0; i < uniqueTimes.length; i += 1) {
    if (generation !== medicineReminderRefreshGeneration) {
      return { ok: true, reason: "stale" };
    }

    const notifyAt = uniqueTimes[i];
    const result = await scheduleLocalNotification({
      id: getMedicineNotificationId(reminder.dateKey, i),
      title: "薬の時間です",
      body: buildMedicineReminderNotificationBody(reminder),
      notifyAt,
      channelId: UNIFIED_ALERT_NOTIFICATION_CHANNEL_ID,
      extra: {
        source: "medicine-reminder",
        dateKey: reminder.dateKey
      }
    });
    if (!result.ok && result.reason !== "unsupported") {
      return result;
    }
  }

  return { ok: true };
}

function shouldShowMedicineReminderOverlayNow() {
  const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  const pendingTypes = getPendingMedicineTypes(reminder);
  if (pendingTypes.length === 0) return Boolean(reminder.forceOpen);

  const nowMs = getNowInJst().getTime();
  if (reminder.forceOpen) return true;
  if (reminder.snoozeUntil > nowMs) return false;

  const startAt = getMedicineReminderStartAt(reminder.dateKey);
  if (!startAt) return false;
  return nowMs >= startAt.getTime();
}

function openMedicineReminderOverlay(forceOpen = true) {
  state.medicineReminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  state.medicineReminder.forceOpen = Boolean(forceOpen);
  saveState();
  render();
}

function closeMedicineReminderOverlay() {
  state.medicineReminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  state.medicineReminder.forceOpen = false;
  saveState();
  render();
}

function setupLocalNotificationActionListener() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.addListener || localNotificationListenerRegistered) return;

  localNotificationListenerRegistered = true;
  plugin.addListener("localNotificationReceived", (event) => {
    const source = String(event?.notification?.extra?.source || "");
    const channelId = String(event?.notification?.channelId || event?.channelId || event?.notification?.data?.channelId || "");
    console.log("[NotificationReceived]", {
      source,
      channelId,
      event
    });
    if (source !== "task-finish" && source !== "task-recheck" && source !== "departure-reminder" && source !== "local-notification-test") return;
    runVibrationFeedback("received");
  });
  plugin.addListener("localNotificationActionPerformed", (event) => {
    const source = String(event?.notification?.extra?.source || "");
    if (source === "medicine-reminder") {
      openMedicineReminderOverlay(true);
      return;
    }
    if (source === "task-finish" || source === "task-recheck") {
      const notifiedTaskId = String(event?.notification?.extra?.taskId || "");
      const runningTask = getRunningTask();
      if (!runningTask || state.running.isPaused || runningTask.id !== notifiedTaskId) return;
      state.running.alerting = true;
      state.running.nextAlertKind = source;
      if (Number.isFinite(Number(state.running.alertAtSeconds))) {
        state.running.lastAlertTarget = Number(state.running.alertAtSeconds);
      }
      saveState();
      render();
    }
  });
}

function requestMedicineReminderNotificationRefresh() {
  medicineReminderRefreshGeneration += 1;
  const generation = medicineReminderRefreshGeneration;
  void refreshMedicineReminderNotifications(generation).catch((error) => {
    console.error("[MedicineReminder] Failed to refresh notifications", error);
  });
}

async function scheduleLocalNotification({ id, title, body, notifyAt, channelId, extra }) {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.schedule) {
    return { ok: false, reason: "unsupported" };
  }

  await ensureLocalNotificationChannel();
  const permission = await ensureLocalNotificationPermission();
  if (!permission.ok) {
    return { ok: false, reason: permission.reason || "permission" };
  }

  await plugin.schedule({
    notifications: [{
      id,
      title,
      body,
      schedule: {
        at: notifyAt,
        allowWhileIdle: true
      },
      channelId,
      sound: "default",
      extra: extra || {}
    }]
  });
  return { ok: true };
}

function computeTaskFinishNotifyAtMs(targetSeconds, actualSeconds, nowMs = Date.now()) {
  const normalizedTargetSeconds = Number(targetSeconds);
  const normalizedActualSeconds = Number(actualSeconds);
  if (!Number.isFinite(normalizedTargetSeconds) || !Number.isFinite(normalizedActualSeconds)) return null;
  const remainingSeconds = Math.max(1, Math.ceil(normalizedTargetSeconds - normalizedActualSeconds));
  return nowMs + (remainingSeconds * 1000);
}

async function isTaskFinishNotificationPending(notificationId) {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.getPending) return false;

  try {
    const pending = await plugin.getPending();
    const notifications = Array.isArray(pending?.notifications) ? pending.notifications : [];
    return notifications.some((notification) => Number(notification?.id) === Number(notificationId));
  } catch (error) {
    console.error("[TaskFinishNotification] Failed to inspect pending notifications", error);
    return false;
  }
}

async function scheduleTaskFinishNotificationWithPendingCheck(request) {
  const firstResult = await scheduleLocalNotification(request);
  if (!firstResult.ok) return firstResult;

  if (await isTaskFinishNotificationPending(request.id)) {
    return { ok: true, pendingConfirmed: true };
  }

  await cancelLocalNotificationsByIds([request.id]);
  const retryResult = await scheduleLocalNotification(request);
  if (!retryResult.ok) return retryResult;

  if (await isTaskFinishNotificationPending(request.id)) {
    return { ok: true, pendingConfirmed: true, retried: true };
  }

  setUiNotice("error", "Task Finish通知の予約に失敗しました");
  return { ok: false, reason: "pending-missing" };
}

function buildTaskFinishNotificationBody(task) {
  const content = String(task?.content || "").trim();
  return content || "予定時間が終了しました";
}

function formatDepartureNotificationTime(dateTime) {
  if (!(dateTime instanceof Date) || Number.isNaN(dateTime.getTime())) return "";
  const hour = dateTime.getHours();
  const minute = dateTime.getMinutes();
  return `${hour}時${minute}分`;
}

function getDepartureNotificationTitle() {
  const leadMinutes = getDepartureNotificationLeadMinutes();
  if (leadMinutes === null) return "";
  return leadMinutes === 0 ? "出発の時間です" : `出発${leadMinutes}分前です`;
}

function getDepartureNotificationBody(dateTime) {
  const formatted = formatDepartureNotificationTime(dateTime);
  return formatted ? `予定の出発時刻は${formatted}です` : "予定の出発時刻です";
}

async function scheduleDepartureNotificationForCurrentPlan() {
  const departureTime = String(state.planTimes?.departure || "");
  const notificationId = getDepartureNotificationId();
  await cancelLocalNotificationsByIds([notificationId]);

  if (departureTime === "none") return { ok: true, reason: "disabled" };

  const departureAt = getDateTimeToday(departureTime);
  if (!departureAt) return { ok: false, reason: "invalid-time" };

  const leadMinutes = getDepartureNotificationLeadMinutes();
  if (leadMinutes === null) return { ok: true, reason: "disabled" };
  const notifyAt = new Date(departureAt.getTime() - leadMinutes * 60 * 1000);
  if (notifyAt.getTime() <= Date.now()) return { ok: false, reason: "past" };

  try {
    logCurrentNotificationChannelConfig(NOTIFICATION_SOUND_TARGET_DEPARTURE);
    const result = await scheduleLocalNotification({
      id: notificationId,
      title: getDepartureNotificationTitle(),
      body: getDepartureNotificationBody(departureAt),
      notifyAt,
      channelId: getNotificationChannelIdForTarget(NOTIFICATION_SOUND_TARGET_DEPARTURE),
      extra: {
        source: "departure-reminder",
        dateKey: state.dateKey,
        departureTime,
        leadMinutes
      }
    });
    return result;
  } catch (error) {
    console.error("[DepartureNotification] Failed to schedule notification", error);
    return { ok: false, reason: "error" };
  }
}

function cancelDepartureNotification() {
  const notificationId = getDepartureNotificationId();
  cancelLocalNotificationsByIds([notificationId]).catch((error) => {
    console.error("[DepartureNotification] Failed to cancel notification", error);
  });
}

function refreshDepartureNotification() {
  void scheduleDepartureNotificationForCurrentPlan();
}

async function scheduleTaskFinishNotificationForRunningTask(task, alertKind = "task-finish") {
  const target = Number(state.running?.alertAtSeconds);
  if (!task || !Number.isFinite(target)) return { ok: false, reason: "invalid-target" };

  const normalizedAlertKind = alertKind === "task-recheck" ? "task-recheck" : "task-finish";
  state.running.nextAlertKind = normalizedAlertKind;

  const isActivelyRunning = Boolean(
    state.running?.taskId === task.id
    && state.running?.startedAt
    && !state.running?.isPaused
  );
  const elapsedSeconds = isActivelyRunning
    ? getRunningElapsedSeconds()
    : Math.max(0, Number(state.running?.baseSeconds || 0));
  const isTaskRecheck = normalizedAlertKind === "task-recheck";
  const notificationId = isTaskRecheck
    ? getTaskRecheckNotificationId(task.id)
    : getTaskFinishNotificationId(task.id);
  const notificationIdsToCancel = isTaskRecheck
    ? [notificationId, ...getLegacyTaskRecheckNotificationIds(task.id)]
    : [notificationId];
  const notifyAtMs = isTaskRecheck
    ? Date.now() + (Math.max(1, Math.ceil(target - elapsedSeconds)) * 1000)
    : Number(state.running?.taskFinishNotifyAtMs);
  if (!Number.isFinite(notifyAtMs)) return { ok: false, reason: "invalid-notify-at" };
  if (!isTaskRecheck && notifyAtMs <= Date.now()) return { ok: false, reason: "past" };
  const notifyAt = new Date(notifyAtMs);

  await cancelLocalNotificationsByIds(notificationIdsToCancel);
  try {
    logCurrentNotificationChannelConfig(
      normalizedAlertKind === "task-recheck"
        ? NOTIFICATION_SOUND_TARGET_TASK_RECHECK
        : NOTIFICATION_SOUND_TARGET_TASK_FINISH
    );
    const request = {
      id: notificationId,
      title: "時間になりました",
      body: buildTaskFinishNotificationBody(task),
      notifyAt,
      channelId: normalizedAlertKind === "task-recheck"
        ? getNotificationChannelIdForTarget(NOTIFICATION_SOUND_TARGET_TASK_RECHECK)
        : getNotificationChannelIdForTarget(NOTIFICATION_SOUND_TARGET_TASK_FINISH),
      extra: {
        source: normalizedAlertKind,
        taskId: task.id
      }
    };
    const result = isTaskRecheck
      ? await scheduleLocalNotification(request)
      : await scheduleTaskFinishNotificationWithPendingCheck(request);
    if (!result.ok && result.reason !== "unsupported") {
      console.warn("[TaskFinishNotification] Notification was not scheduled", result.reason);
    }
    return result;
  } catch (error) {
    console.error("[TaskFinishNotification] Failed to schedule notification", error);
    return { ok: false, reason: "error" };
  }
}

function cancelTaskFinishNotification(taskId) {
  if (!taskId) return;
  const notificationIds = [
    getTaskFinishNotificationId(taskId),
    getTaskRecheckNotificationId(taskId),
    ...getLegacyTaskRecheckNotificationIds(taskId)
  ];
  cancelLocalNotificationsByIds(notificationIds).catch((error) => {
    console.error("[TaskFinishNotification] Failed to cancel notification", error);
  });
}

async function runLocalNotificationTest() {
  const bridge = getCapacitorBridge();
  const plugin = getLocalNotificationsPlugin();
  if (!bridge?.isNativePlatform?.() || !plugin?.schedule) {
    setLocalNotificationTestMessage("Android実機のCapacitorアプリ上で確認してください。");
    return;
  }

  setLocalNotificationTestMessage("通知権限を確認しています...");
  await ensureLocalNotificationChannel();
  const permission = await ensureLocalNotificationPermission();
  if (!permission.ok) {
    setLocalNotificationTestMessage("通知権限が必要です。端末設定で通知を許可してください。");
    return;
  }

  const notifyAt = new Date(Date.now() + 10 * 1000);
  try {
    const result = await scheduleLocalNotification({
      id: LOCAL_NOTIFICATION_TEST_NOTIFICATION_ID,
      title: "タスク終了",
      body: "数学の終了時間です",
      notifyAt,
      channelId: UNIFIED_ALERT_NOTIFICATION_CHANNEL_ID,
      extra: {
        source: "local-notification-test"
      }
    });
    if (!result.ok) {
      throw new Error(`schedule failed: ${result.reason || "unknown"}`);
    }
    setLocalNotificationTestMessage(`10秒後の通知を予約しました（${notifyAt.toLocaleTimeString("ja-JP")})`);
  } catch (error) {
    console.error("[LocalNotificationTest] Failed to schedule notification", error);
    setLocalNotificationTestMessage("通知予約に失敗しました。ログを確認してください。");
  }
}

function runDevAlertTest() {
  const feedback = document.getElementById("devAlertFeedbackArea");
  ensureNotificationAudioReady(true).finally(() => {
    // Development-only: directly call the same production alert start function.
    triggerAlertFeedback("first", {
      overrideVolume: devAlertTestConfig.volume,
      overrideToneType: devAlertTestConfig.toneType,
      overrideDurationSeconds: devAlertTestConfig.durationSeconds
    });
    feedback?.classList.remove("hidden");
  });
}

function resetDailyStatus() {
  const ok = window.confirm("当日の状態をクリーンにします。今日の予定・完了タスクを削除し、出発前/帰宅時チェックを初期化します。宿題・課題（締切管理）は削除しません。実行しますか？");
  if (!ok) return;

  state.tasks = [];
  state.planTimes = {
    wakeUp: "",
    departure: "",
    returnHome: "",
    studyStart: ""
  };
  state.planningForm = createPlanningForm();
  state.recurringPlansAppliedByDate = {};
  state.recurringSyncDateKey = null;
  state.historyEventsByDate = normalizeHistoryEventsByDate(state.historyEventsByDate, state.dateKey);
  delete state.dailySpecialBelongingsByDate[state.dateKey];
  state.planningDailyBelongingInput = "";
  state.running = createRunningState();
  state.review = createReviewState();
  state.departureCheck = createDepartureCheckState();
  state.returnCheck = createReturnCheckState();
  state.medicineReminder = createMedicineReminderState(state.dateKey);
  state.confirmedPlan = null;
  state.goPressedAt = null;
  state.dayClosed = false;
  state.previousDayPending = null;
  state.previousDayArchive = null;
  state.homeViewMode = "current";
  state.homeTaskListExpanded = false;
  state.submissionChecklistTarget = null;
  state.lastResultReportText = "";
  state.phase = "home";
  saveState();
  requestMedicineReminderNotificationRefresh();
  render();
}

function renderRecurringListScreen() {
  renderScreen(`
    <h2>定期予定一覧</h2>
    <ul id="recurringList" class="task-list recurring-list"></ul>
    <div class="btn-row compact-stack">
      <button id="addRecurringBtn" class="btn-main" type="button">＋ 定期予定を追加</button>
      <button id="backToSettingsBtn" class="btn-quiet" type="button">戻る</button>
    </div>
  `);

  renderRecurringListRows();
  bindRecurringListEvents();
}

function renderRecurringEditScreen() {
  const editing = state.recurringForm.mode === "edit";
  renderScreen(`
    <h2>${editing ? "定期予定を編集" : "定期予定を追加"}</h2>
    <div class="task-form-box">
      <div class="form-stack">
        <div><label for="recurringName">予定名</label><input id="recurringName" type="text" value="${escapeHtml(state.recurringForm.name)}" maxlength="40" placeholder="例: 原田先生" /></div>
        <div>
          <label>予定時間（分）</label>
          <div class="btn-row" id="recurringMinutePresetRow">${renderRecurringMinutePresetButtons()}</div>
        </div>
        <div><label for="recurringMinutes">自分で入力（分）</label><input id="recurringMinutes" type="number" min="1" max="600" step="1" value="${escapeHtml(String(sanitizeMinutes(state.recurringForm.minutes) || DEFAULT_MINUTES))}" /></div>
        <div><label for="recurringContent">内容</label><input id="recurringContent" type="text" value="${escapeHtml(state.recurringForm.content)}" maxlength="120" placeholder="例: 宿題 p54" /></div>
        <div>
          <label>持ち物</label>
          <div class="btn-row split compact-stack">
            <input id="recurringBelongingInput" type="text" value="${escapeHtml(state.recurringForm.belongingInput)}" maxlength="60" placeholder="例: グローブ" />
            <button id="addRecurringBelongingBtn" class="btn-sub" type="button" ${getSaveActionDisabledAttr()}>${getSaveActionLabel("recurring-belonging-add", "追加")}</button>
          </div>
          <ul id="recurringBelongingList" class="confirm-list">${renderRecurringBelongingList()}</ul>
        </div>
        <div>
          <label>繰り返し</label>
          <div class="option-group compact-options">
            <label class="option-item"><input type="radio" name="recurringRepeatType" value="daily" ${state.recurringForm.repeatType === "daily" ? "checked" : ""} /><span>毎日</span></label>
            <label class="option-item"><input type="radio" name="recurringRepeatType" value="weekday" ${state.recurringForm.repeatType === "weekday" ? "checked" : ""} /><span>曜日指定</span></label>
          </div>
        </div>
        <div id="recurringDaysWrap" class="${state.recurringForm.repeatType === "weekday" ? "" : "hidden"}">
          <label>曜日選択</label>
          <div class="option-group compact-options recurring-day-grid">${renderRecurringDayOptions()}</div>
        </div>
        <div><label for="recurringSubmissionTemplate">提出・確認テンプレート</label><select id="recurringSubmissionTemplate">${renderSubmissionTemplateOptions(state.recurringForm.submissionTemplateId)}</select></div>
        <div>
          <label>Googleカレンダー同期</label>
          <div class="option-group compact-options">
            <label class="option-item"><input type="radio" name="recurringGoogleSync" value="on" ${state.recurringForm.googleSync ? "checked" : ""} /><span>ON</span></label>
            <label class="option-item"><input type="radio" name="recurringGoogleSync" value="off" ${!state.recurringForm.googleSync ? "checked" : ""} /><span>OFF</span></label>
          </div>
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="saveRecurringBtn" class="btn-main" type="button" ${getSaveActionDisabledAttr()}>${getSaveActionLabel("recurring-save", "保存")}</button>
        ${editing ? `<button id="deleteRecurringBtn" class="btn-danger" type="button" ${getBusyDisabledAttr()}>削除</button>` : ""}
      </div>
    </div>

    <div class="btn-row compact-stack">
      <button id="backToRecurringListBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>戻る</button>
    </div>
  `);

  bindRecurringEditEvents();
}

function renderRecurringMinutePresetButtons() {
  return MINUTE_OPTIONS.map((m) => `<button type="button" class="btn-mini btn-quiet" data-recurring-minute="${m}">${m}</button>`).join("");
}

function renderRecurringDayOptions() {
  return ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((key) => {
    const checked = state.recurringForm.days.includes(key) ? "checked" : "";
    return `<label class="option-item recurring-day-item"><input type="checkbox" name="recurringDay" value="${key}" ${checked} /><span>${RECURRING_DAY_LABELS[key]}</span></label>`;
  }).join("");
}

function renderRecurringBelongingList() {
  if (!Array.isArray(state.recurringForm.belongings) || state.recurringForm.belongings.length === 0) {
    return "<li>持ち物は未登録です。</li>";
  }
  return state.recurringForm.belongings
    .map((name, idx) => `<li>${escapeHtml(name)} <button type="button" class="btn-mini btn-danger" data-recurring-belonging-remove="${idx}">削除</button></li>`)
    .join("");
}

function renderRecurringListRows() {
  const list = document.getElementById("recurringList");
  if (!list) return;
  list.innerHTML = "";

  if (state.recurringPlans.length === 0) {
    const empty = document.createElement("li");
    empty.className = "task-card compact-empty";
    empty.innerHTML = "<p>定期予定はまだありません。</p>";
    list.appendChild(empty);
    return;
  }

  state.recurringPlans.forEach((plan) => {
    const li = document.createElement("li");
    li.className = "task-card recurring-list-row";
    li.setAttribute("role", "button");
    li.setAttribute("tabindex", "0");
    li.dataset.id = plan.id;
    li.innerHTML = `
      <div class="recurring-list-main">${escapeHtml(plan.name)}</div>
      <div class="recurring-list-days">${escapeHtml(formatRecurringRepeat(plan))}</div>
      <div class="recurring-list-minutes">${plan.plannedMinutes}分</div>
      <div class="recurring-list-arrow" aria-hidden="true">＞</div>
    `;
    li.addEventListener("click", () => {
      loadRecurringIntoForm(plan.id);
      changePhase("recurringEdit");
    });
    li.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      li.click();
    });
    list.appendChild(li);
  });
}

  function bindRecurringListEvents() {
    document.getElementById("addRecurringBtn").addEventListener("click", () => {
      state.recurringForm = createRecurringForm();
      saveState();
      changePhase("recurringEdit");
    });
    document.getElementById("backToSettingsBtn").addEventListener("click", () => changePhase("settings"));
  }

  function bindRecurringEditEvents() {
    document.getElementById("recurringName").addEventListener("input", (e) => {
      if (shouldSkipInputWhileComposing(e)) return;
      state.recurringForm.name = e.target.value;
      saveState();
    });
    document.getElementById("recurringMinutes").addEventListener("input", (e) => {
      state.recurringForm.minutes = e.target.value;
      saveState();
    });
    document.querySelectorAll("button[data-recurring-minute]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const minutes = String(btn.dataset.recurringMinute || "");
        if (!minutes) return;
        state.recurringForm.minutes = minutes;
        const input = document.getElementById("recurringMinutes");
        if (input) input.value = minutes;
        saveState();
      });
    });
    document.getElementById("recurringContent").addEventListener("input", (e) => {
      if (shouldSkipInputWhileComposing(e)) return;
      state.recurringForm.content = e.target.value;
      saveState();
    });
    document.getElementById("recurringBelongingInput")?.addEventListener("input", (e) => {
      if (shouldSkipInputWhileComposing(e)) return;
      state.recurringForm.belongingInput = e.target.value;
      saveState();
    });
    bindProtectedActionButton("addRecurringBelongingBtn", async () => {
      syncRecurringFormFromDom();
      const name = normalizeBelongingName(state.recurringForm.belongingInput);
      if (!name) {
        deferredUiBlockUntil = 0;
        flushDeferredUiUpdates();
        return;
      }
      await runProtectedSaveAction({
        key: "recurring-belonging-add",
        syncFromDom: syncRecurringFormFromDom,
        captureState: () => structuredClone({ recurringForm: state.recurringForm }),
        restoreState: (snapshot) => {
          if (!snapshot) return;
          state.recurringForm = normalizeRecurringForm(snapshot.recurringForm);
        },
        apply: () => {
          const nextName = normalizeBelongingName(state.recurringForm.belongingInput);
          if (!state.recurringForm.belongings.includes(nextName)) {
            state.recurringForm.belongings.push(nextName);
          }
          state.recurringForm.belongingInput = "";
        },
        onSuccess: () => {
          saveState();
          renderRecurringEditScreen();
        },
        successMessage: ""
      });
    });
    document.querySelectorAll("button[data-recurring-belonging-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.recurringBelongingRemove);
        if (!Number.isInteger(idx) || idx < 0) return;
        state.recurringForm.belongings = state.recurringForm.belongings.filter((_, i) => i !== idx);
        saveState();
        renderRecurringEditScreen();
      });
    });
    document.querySelectorAll("input[name='recurringRepeatType']").forEach((radio) => {
      radio.addEventListener("change", (e) => {
        state.recurringForm.repeatType = normalizeRecurringRepeatType(e.target.value);
        if (state.recurringForm.repeatType === "daily") state.recurringForm.days = [];
        saveState();
        renderRecurringEditScreen();
      });
    });
    document.querySelectorAll("input[name='recurringDay']").forEach((cb) => {
      cb.addEventListener("change", () => {
        const selected = Array.from(document.querySelectorAll("input[name='recurringDay']:checked")).map((x) => x.value);
        state.recurringForm.days = normalizeRepeatDays(selected);
        saveState();
      });
    });
    document.querySelectorAll("input[name='recurringGoogleSync']").forEach((radio) => {
      radio.addEventListener("change", (e) => {
        state.recurringForm.googleSync = e.target.value === "on";
        saveState();
      });
    });
    document.getElementById("recurringSubmissionTemplate")?.addEventListener("change", (e) => {
      state.recurringForm.submissionTemplateId = normalizeSubmissionTemplateId(e.target.value);
      saveState();
    });

    bindProtectedActionButton("saveRecurringBtn", saveRecurringPlan);
    document.getElementById("deleteRecurringBtn")?.addEventListener("click", deleteRecurringPlanFromEdit);
    document.getElementById("backToRecurringListBtn").addEventListener("click", () => changePhase("recurringList"));
  }

  function loadRecurringIntoForm(id) {
    const plan = state.recurringPlans.find((p) => p.id === id);
    if (!plan) return;
    state.recurringForm = {
      mode: "edit",
      targetId: plan.id,
      name: plan.name,
      minutes: String(plan.plannedMinutes),
      content: plan.content,
      belongings: [...(plan.belongings || [])],
      belongingInput: "",
      submissionTemplateId: normalizeSubmissionTemplateId(plan.submissionTemplateId),
      repeatType: normalizeRecurringRepeatType(plan.repeatType),
      days: [...plan.days],
      googleSync: Boolean(plan.googleSync)
    };
    saveState();
  }

  function deleteRecurringPlanFromEdit() {
    const id = state.recurringForm.targetId;
    const plan = state.recurringPlans.find((p) => p.id === id);
    if (!id || !plan) return;
    if (!window.confirm(`「${plan.name}」を削除しますか？`)) return;
    state.recurringPlans = state.recurringPlans.filter((p) => p.id !== id);
    state.recurringForm = createRecurringForm();
    saveState();
    changePhase("recurringList");
  }

  async function saveRecurringPlan() {
    await runProtectedSaveAction({
      key: "recurring-save",
      syncFromDom: syncRecurringFormFromDom,
      validate: () => {
        const name = state.recurringForm.name.trim();
        const minutes = sanitizeMinutes(state.recurringForm.minutes);
        const content = state.recurringForm.content.trim();
        const repeatType = normalizeRecurringRepeatType(state.recurringForm.repeatType);
        const days = normalizeRepeatDays(state.recurringForm.days);
        if (!name) return "予定名を入力してください。";
        if (!minutes) return "予定時間（分）を入力してください。";
        if (!content) return "内容を入力してください。";
        if (repeatType === "weekday" && days.length === 0) return "曜日を1つ以上選択してください。";
        if (state.recurringForm.mode === "edit" && !state.recurringPlans.find((p) => p.id === state.recurringForm.targetId)) {
          return "保存対象の定期予定が見つかりません。";
        }
        return null;
      },
      captureState: () => structuredClone({
        recurringPlans: state.recurringPlans,
        recurringForm: state.recurringForm
      }),
      restoreState: (snapshot) => {
        if (!snapshot) return;
        state.recurringPlans = snapshot.recurringPlans;
        state.recurringForm = normalizeRecurringForm(snapshot.recurringForm);
      },
      apply: () => {
        const name = state.recurringForm.name.trim();
        const minutes = sanitizeMinutes(state.recurringForm.minutes);
        const content = state.recurringForm.content.trim();
        const belongings = normalizeBelongingsList(state.recurringForm.belongings);
        const submissionTemplateId = normalizeSubmissionTemplateId(state.recurringForm.submissionTemplateId);
        const repeatType = normalizeRecurringRepeatType(state.recurringForm.repeatType);
        const days = normalizeRepeatDays(state.recurringForm.days);
        const googleSync = Boolean(state.recurringForm.googleSync);

        if (state.recurringForm.mode === "edit") {
          const plan = state.recurringPlans.find((p) => p.id === state.recurringForm.targetId);
          if (!plan) throw new Error("missing-recurring-plan");
          plan.name = name;
          plan.plannedMinutes = minutes;
          plan.content = content;
          plan.belongings = belongings;
          plan.submissionTemplateId = submissionTemplateId;
          plan.repeatType = repeatType;
          plan.days = repeatType === "daily" ? [] : days;
          plan.googleSync = googleSync;
          return;
        }

        state.recurringPlans.push(createRecurringPlan(name, minutes, content, repeatType, repeatType === "daily" ? [] : days, googleSync, belongings, submissionTemplateId));
      },
      onSuccess: () => {
        state.recurringForm = createRecurringForm();
        saveState();
        changePhase("recurringList");
      },
      successMessage: "定期予定を登録しました"
    });
  }

  function formatRecurringRepeat(plan) {
    if (plan.repeatType === "daily") return "毎日";
    const days = Array.isArray(plan.days) ? plan.days : [];
    return days.map((d) => `${RECURRING_DAY_LABELS[d] || d}曜`).join("・");
  }

function findSubmissionTemplate(templateId) {
  if (!templateId) return null;
  return state.submissionTemplates.find((template) => template.id === templateId) || null;
}

function normalizeLooseMatchText(value) {
  return String(value || "").replace(/[\s　]+/g, "").trim();
}

function findTemplateItemByLabelVariants(template, labelVariants) {
  if (!template || !Array.isArray(template.items)) return null;
  const normalizedVariants = labelVariants.map(normalizeLooseMatchText).filter(Boolean);
  if (normalizedVariants.length === 0) return null;
  return template.items.find((templateItem) => {
    const normalizedLabel = normalizeLooseMatchText(templateItem?.label);
    return normalizedVariants.includes(normalizedLabel);
  }) || null;
}

function getNoHomeworkChecklistStepsByTemplateId(templateId) {
  const template = findSubmissionTemplate(templateId);
  if (!template) return null;
  const firstStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_FIRST_STEP_LABEL, NO_HOMEWORK_FIRST_STEP_LABEL_LEGACY]);
  const secondStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_SECOND_STEP_LABEL, NO_HOMEWORK_SECOND_STEP_LABEL_LEGACY]);
  const thirdStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_THIRD_STEP_LABEL]);
  const fourthStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_FOURTH_STEP_LABEL, NO_HOMEWORK_FOURTH_STEP_LABEL_LEGACY]);
  if (!firstStep || !secondStep || !thirdStep || !fourthStep) return null;
  return {
    firstStep,
    secondStep,
    thirdStep,
    fourthStep,
    ordered: [firstStep, secondStep, thirdStep, fourthStep]
  };
}

function getStandardHomeworkManualStepsByTemplateId(templateId) {
  const template = findSubmissionTemplate(templateId);
  if (!template) return null;
  const firstStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_FIRST_STEP_LABEL, NO_HOMEWORK_FIRST_STEP_LABEL_LEGACY]);
  const secondStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_SECOND_STEP_LABEL, NO_HOMEWORK_SECOND_STEP_LABEL_LEGACY]);
  const thirdStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_THIRD_STEP_LABEL]);
  const fourthStep = findTemplateItemByLabelVariants(template, [NO_HOMEWORK_FOURTH_STEP_LABEL, NO_HOMEWORK_FOURTH_STEP_LABEL_LEGACY]);
  if (!firstStep || !secondStep || !thirdStep || !fourthStep) return null;
  return {
    firstStep,
    secondStep,
    thirdStep,
    fourthStep,
    ordered: [firstStep, secondStep, thirdStep, fourthStep]
  };
}

function buildHomeworkStandardFlowState(item, baseDateKey = getCurrentHomeDateKey()) {
  if (!item) return null;
  const workType = normalizeHomeworkWorkType(item.homeworkWorkType);
  if (![HOMEWORK_WORK_TYPE_WITH_WORK, HOMEWORK_WORK_TYPE_NO_WORK].includes(workType)) return null;

  const manualSteps = getStandardHomeworkManualStepsByTemplateId(item.submissionTemplateId);
  if (!manualSteps) return null;

  const checkedSet = new Set(normalizeSubmissionCheckedItemIds(item.submissionCheckedItemIds));
  const deadlineDayNumber = getDateKeyDayNumber(item.deadlineDate);
  const baseDayNumber = getDateKeyDayNumber(baseDateKey);
  const isFromDeadlineEve = baseDayNumber !== null && deadlineDayNumber !== null && baseDayNumber >= (deadlineDayNumber - 1);
  const isFromDeadlineDay = baseDayNumber !== null && deadlineDayNumber !== null && baseDayNumber >= deadlineDayNumber;

  const firstDone = checkedSet.has(manualSteps.firstStep.id);
  const bagDone = checkedSet.has(manualSteps.secondStep.id);
  const submitDone = checkedSet.has(manualSteps.thirdStep.id);
  const reportDone = checkedSet.has(manualSteps.fourthStep.id);

  const rows = [
    {
      key: "write",
      label: manualSteps.firstStep.label,
      kind: "manual",
      itemId: manualSteps.firstStep.id,
      confirmed: firstDone,
      actionable: !firstDone
    }
  ];

  rows.push({
    key: "bag",
    label: manualSteps.secondStep.label,
    kind: "manual",
    itemId: manualSteps.secondStep.id,
    confirmed: bagDone,
    actionable: !bagDone && isFromDeadlineEve && firstDone
  });

  rows.push({
    key: "submit",
    label: manualSteps.thirdStep.label,
    kind: "manual",
    itemId: manualSteps.thirdStep.id,
    confirmed: submitDone,
    actionable: !submitDone && isFromDeadlineDay && bagDone
  });

  rows.push({
    key: "report",
    label: manualSteps.fourthStep.label,
    kind: "manual",
    itemId: manualSteps.fourthStep.id,
    confirmed: reportDone,
    actionable: !reportDone && submitDone
  });

  const nextActionableManualRow = rows.find((row) => row.kind === "manual" && row.actionable && !row.confirmed) || null;
  return {
    workType,
    rows,
    nextActionableManualRow,
    complete: rows.every((row) => row.confirmed)
  };
}

function updateHomeworkCompletionByStandardFlow(item, baseDateKey = getCurrentHomeDateKey()) {
  const flow = buildHomeworkStandardFlowState(item, baseDateKey);
  if (!flow) return false;
  if (!flow.complete) return false;
  const wasDone = Boolean(item.done);
  item.done = true;
  item.submissionChecklistCompleted = true;
  if (!wasDone) {
    item.completedAtMs = Date.now();
  }
  recordHomeworkCompletionHistorySnapshot(item, item.completedAtMs || Date.now());
  return true;
}

function appendHomeworkSubmissionItemCompletionEvent(target, itemId, template, completedAtMs = Date.now()) {
  if (!target || !itemId) return;
  const templateItems = Array.isArray(template?.items) ? template.items : [];
  const templateItem = templateItems.find((item) => String(item?.id || "") === String(itemId));
  if (!templateItem) return;
  const ts = Number(completedAtMs);
  if (!Number.isFinite(ts) || ts <= 0) return;
  if (!Array.isArray(target.submissionItemCompletionEvents)) {
    target.submissionItemCompletionEvents = [];
  }
  target.submissionItemCompletionEvents.push({
    itemId: String(templateItem.id),
    itemLabelSnapshot: String(templateItem.label || "").trim(),
    templateNameSnapshot: String(template?.name || "").trim() || "提出確認",
    homeworkNameSnapshot: String(target.name || "").trim(),
    completedAtMs: Math.floor(ts)
  });
}

function createSubmissionTemplateFromName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return null;
  return {
    id: crypto.randomUUID(),
    name: trimmed,
    items: []
  };
}

function renderSubmissionTemplateOptions(selectedId) {
  const options = [`<option value="" ${!selectedId ? "selected" : ""}>なし</option>`];
  state.submissionTemplates.forEach((template) => {
    const selected = template.id === selectedId ? "selected" : "";
    options.push(`<option value="${escapeHtml(template.id)}" ${selected}>${escapeHtml(template.name)}</option>`);
  });
  return options.join("");
}

function getSubmissionChecklistSummary(target) {
  if (!target) return null;
  const template = findSubmissionTemplate(target.submissionTemplateId);
  if (!template) {
    return {
      hasTemplate: false,
      total: 0,
      checked: 0,
      completed: true,
      templateName: ""
    };
  }
  const itemIds = template.items.map((item) => item.id);
  const checkedSet = new Set(normalizeSubmissionCheckedItemIds(target.submissionCheckedItemIds));
  const checked = itemIds.filter((id) => checkedSet.has(id)).length;
  const completed = itemIds.length > 0 && checked === itemIds.length;
  return {
    hasTemplate: true,
    total: itemIds.length,
    checked,
    completed,
    templateName: template.name
  };
}

function getSubmissionChecklistRemainingEntries() {
  const entries = [];
  const executionDateKey = getCurrentHomeDateKey();

  getTasksForDate(executionDateKey).forEach((task) => {
    if (!task || task.status !== "done") return;
    const template = findSubmissionTemplate(task.submissionTemplateId);
    if (!template || template.items.length === 0) return;
    const checkedSet = new Set(normalizeSubmissionCheckedItemIds(task.submissionCheckedItemIds));
    const remainingItems = template.items.filter((item) => !checkedSet.has(item.id));
    if (remainingItems.length === 0) return;
    entries.push({
      targetType: "task",
      targetId: task.id,
      title: `${template.name}　${task.name}`,
      remainingLabels: remainingItems.map((item) => item.label)
    });
  });

  state.homeworkTasks.forEach((item) => {
    if (!item) return;
    const template = findSubmissionTemplate(item.submissionTemplateId);
    if (!template || template.items.length === 0) return;

    const standardFlow = buildHomeworkStandardFlowState(item, executionDateKey);
    if (standardFlow && !item.done) {
      const remainingLabels = standardFlow.rows
        .filter((row) => !row.confirmed)
        .map((row) => row.label);
      if (remainingLabels.length > 0) {
        entries.push({
          targetType: "homework",
          targetId: item.id,
          title: `${template.name}　${item.name}`,
          remainingLabels
        });
      }
      return;
    }

    if (!item.done) return;
    const checkedSet = new Set(normalizeSubmissionCheckedItemIds(item.submissionCheckedItemIds));
    const remainingItems = template.items.filter((templateItem) => !checkedSet.has(templateItem.id));
    if (remainingItems.length === 0) return;
    entries.push({
      targetType: "homework",
      targetId: item.id,
      title: `${template.name}　${item.name}`,
      remainingLabels: remainingItems.map((templateItem) => templateItem.label)
    });
  });

  return entries;
}

function renderExecutionSubmissionChecklistSection() {
  const entries = getSubmissionChecklistRemainingEntries();
  if (entries.length === 0) return "";

  const rows = entries.map((entry) => `
    <div class="task-card">
      <p>${escapeHtml(entry.title)}</p>
      <ul class="confirm-list">${entry.remainingLabels.map((label) => `<li>□ ${escapeHtml(label)}</li>`).join("")}</ul>
      <div class="btn-row compact-stack">
        <button type="button" class="btn-sub" data-open-submission-checklist="1" data-submission-target-type="${escapeHtml(entry.targetType)}" data-submission-target-id="${escapeHtml(entry.targetId)}">確認を続ける</button>
      </div>
    </div>
  `).join("");

  return `
    <hr class="sep" />
    <h3>未完了の確認</h3>
    ${rows}
  `;
}

function getSubmissionChecklistTargetEntity(targetType, targetId) {
  if (targetType === "task") {
    return state.tasks.find((task) => task.id === targetId) || null;
  }
  if (targetType === "homework") {
    return state.homeworkTasks.find((item) => item.id === targetId) || null;
  }
  return null;
}

function openSubmissionChecklistTarget(targetType, targetId, returnPhase = state.phase) {
  const target = getSubmissionChecklistTargetEntity(targetType, targetId);
  if (!target) return false;
  const template = findSubmissionTemplate(target.submissionTemplateId);
  if (!template || template.items.length === 0) return false;
  state.submissionChecklistTarget = {
    targetType,
    targetId,
    returnPhase
  };
  saveState();
  render();
  return true;
}

function closeSubmissionChecklistTarget() {
  state.submissionChecklistTarget = null;
  saveState();
  render();
}

function renderSubmissionChecklistOverlay() {
  removeSubmissionChecklistOverlay();
  const context = normalizeSubmissionChecklistTarget(state.submissionChecklistTarget);
  if (!context) return;
  const target = getSubmissionChecklistTargetEntity(context.targetType, context.targetId);
  if (!target) {
    state.submissionChecklistTarget = null;
    saveState();
    return;
  }
  const template = findSubmissionTemplate(target.submissionTemplateId);
  if (!template || template.items.length === 0) {
    state.submissionChecklistTarget = null;
    saveState();
    return;
  }

  const checkedSet = new Set(normalizeSubmissionCheckedItemIds(target.submissionCheckedItemIds));
  const standardHomeworkFlow = context.targetType === "homework"
    ? buildHomeworkStandardFlowState(target, getCurrentHomeDateKey())
    : null;

  const renderStandardHomeworkFlowRow = (row, actionableId) => {
    if (row.confirmed) {
      return `<div class="option-item" aria-disabled="true"><span>✓ ${escapeHtml(row.label)}</span><span>　操作不可</span></div>`;
    }
    if (row.kind === "auto") {
      return `<div class="option-item" aria-disabled="true"><span>○ ${escapeHtml(row.label)}</span><span>　自動判定</span></div>`;
    }
    if (row.itemId && row.itemId === actionableId) {
      return `<button type="button" class="btn-quiet" data-submission-manual-item-id="${escapeHtml(row.itemId)}">□ ${escapeHtml(row.label)}　操作可</button>`;
    }
    return `<div class="option-item" aria-disabled="true"><span>○ ${escapeHtml(row.label)}</span><span>　操作不可</span></div>`;
  };

  const actionableManualId = standardHomeworkFlow?.nextActionableManualRow?.itemId || "";
  const itemsHtml = standardHomeworkFlow
    ? standardHomeworkFlow.rows.map((row, index) => {
      const rowHtml = renderStandardHomeworkFlowRow(row, actionableManualId);
      if (index >= standardHomeworkFlow.rows.length - 1) return `<div class="submission-flow-step">${rowHtml}</div>`;
      return `<div class="submission-flow-step">${rowHtml}</div><div class="submission-flow-arrow" aria-hidden="true">↓</div>`;
    }).join("")
    : template.items.map((item) => {
      const checked = checkedSet.has(item.id) ? "checked" : "";
      return `<label class="option-item"><input type="checkbox" data-submission-item-id="${escapeHtml(item.id)}" ${checked} /><span>${escapeHtml(item.label)}</span></label>`;
    }).join("");
  const allDone = standardHomeworkFlow
    ? standardHomeworkFlow.complete
    : (template.items.length > 0 && template.items.every((item) => checkedSet.has(item.id)));
  const statusDoneCount = standardHomeworkFlow
    ? standardHomeworkFlow.rows.filter((row) => row.confirmed).length
    : checkedSet.size;
  const statusTotalCount = standardHomeworkFlow ? standardHomeworkFlow.rows.length : template.items.length;

  const overlay = document.createElement("div");
  overlay.id = "submissionChecklistOverlay";
  overlay.className = "app-modal-overlay";
  const checklistItemsClassName = standardHomeworkFlow
    ? "option-group submission-flow-list"
    : "option-group compact-options";
  overlay.innerHTML = `
    <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="submissionChecklistTitle">
      <h3 id="submissionChecklistTitle">${escapeHtml(template.name)}　${escapeHtml(target.name)}</h3>
      <div class="${checklistItemsClassName}" id="submissionChecklistItems">${itemsHtml}</div>
      <div class="btn-row split compact-stack app-modal-actions">
        <button id="closeSubmissionChecklistBtn" class="btn-quiet" type="button">後で</button>
        <button id="completeSubmissionChecklistBtn" class="btn-main" type="button" ${allDone ? "" : "disabled"}>完了</button>
      </div>
      <p class="helper" id="submissionChecklistStatus">${allDone ? "すべて確認済みです。" : `確認済み ${statusDoneCount}/${statusTotalCount}`}</p>
    </div>
  `;
  document.body.appendChild(overlay);

  const refreshChecklistStatus = () => {
    const previousCheckedIds = normalizeSubmissionCheckedItemIds(target.submissionCheckedItemIds);
    const previousCheckedSet = new Set(previousCheckedIds);
    const checkedIds = Array.from(overlay.querySelectorAll("input[data-submission-item-id]:checked"))
      .map((el) => String(el.getAttribute("data-submission-item-id") || ""))
      .filter(Boolean);
    checkedIds.forEach((itemId) => {
      if (previousCheckedSet.has(itemId)) return;
      if (context.targetType !== "homework") return;
      appendHomeworkSubmissionItemCompletionEvent(target, itemId, template, Date.now());
    });
    target.submissionCheckedItemIds = checkedIds;
    if (context.targetType === "homework") {
      updateHomeworkCompletionByStandardFlow(target, getCurrentHomeDateKey());
    }
    target.submissionChecklistCompleted = target.submissionChecklistCompleted
      || (checkedIds.length >= template.items.length && template.items.length > 0);
    const statusEl = document.getElementById("submissionChecklistStatus");
    const completeBtn = document.getElementById("completeSubmissionChecklistBtn");
    if (completeBtn) completeBtn.disabled = !target.submissionChecklistCompleted;
    if (statusEl) statusEl.textContent = target.submissionChecklistCompleted
      ? "すべて確認済みです。"
      : `確認済み ${checkedIds.length}/${template.items.length}`;
    saveState();
  };

  const confirmAndSaveManualStep = (itemId) => {
    const currentIds = normalizeSubmissionCheckedItemIds(target.submissionCheckedItemIds);
    if (currentIds.includes(itemId)) return;
    const flow = buildHomeworkStandardFlowState(target, getCurrentHomeDateKey());
    if (!flow || !flow.nextActionableManualRow || flow.nextActionableManualRow.itemId !== itemId) return;
    const label = flow.nextActionableManualRow.label;
    if (!window.confirm(`「${label}」を完了にしますか？`)) return;
    currentIds.push(itemId);
    if (context.targetType === "homework") {
      appendHomeworkSubmissionItemCompletionEvent(target, itemId, template, Date.now());
    }
    target.submissionCheckedItemIds = currentIds;
    updateHomeworkCompletionByStandardFlow(target, getCurrentHomeDateKey());
    saveState();
    renderSubmissionChecklistOverlay();
  };

  overlay.querySelectorAll("input[data-submission-item-id]").forEach((cb) => {
    cb.addEventListener("change", refreshChecklistStatus);
  });

  overlay.querySelectorAll("button[data-submission-manual-item-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const itemId = String(btn.getAttribute("data-submission-manual-item-id") || "");
      if (!itemId) return;
      confirmAndSaveManualStep(itemId);
    });
  });

  document.getElementById("closeSubmissionChecklistBtn")?.addEventListener("click", () => {
    saveState();
    closeSubmissionChecklistTarget();
  });

  document.getElementById("completeSubmissionChecklistBtn")?.addEventListener("click", () => {
    if (context.targetType === "homework") {
      state.homeworkForm = {
        mode: "edit",
        targetId: target.id,
        name: target.name,
        deadlineDate: target.deadlineDate,
        content: target.content,
        homeworkWorkType: normalizeHomeworkWorkType(target.homeworkWorkType),
        googleSync: Boolean(target.googleSync),
        done: true,
        submissionTemplateId: normalizeSubmissionTemplateId(target.submissionTemplateId)
      };
      target.completedAtMs = Date.now();
      target.done = true;
      target.submissionChecklistCompleted = true;
      recordHomeworkCompletionHistorySnapshot(target, target.completedAtMs || Date.now());
      void saveHomeworkItem();
      return;
    }
    target.submissionChecklistCompleted = true;
    saveState();
    closeSubmissionChecklistTarget();
  });
}

function removeSubmissionChecklistOverlay() {
  document.getElementById("submissionChecklistOverlay")?.remove();
}

function renderSubmissionTemplateListScreen() {
  renderScreen(`
    <h2>提出・確認テンプレート</h2>
    <ul id="submissionTemplateList" class="task-list recurring-list"></ul>
    <div class="task-form-box">
      <div class="form-stack">
        <div>
          <label for="submissionTemplateNameInput">テンプレート名</label>
          <input id="submissionTemplateNameInput" type="text" maxlength="40" placeholder="例: 山田先生" />
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="addSubmissionTemplateBtn" class="btn-main" type="button">＋ テンプレートを追加</button>
      </div>
    </div>
    <div class="btn-row compact-stack">
      <button id="backToSettingsFromSubmissionTemplateListBtn" class="btn-quiet" type="button">戻る</button>
    </div>
  `);

  const list = document.getElementById("submissionTemplateList");
  list.innerHTML = "";
  state.submissionTemplates.forEach((template) => {
    const li = document.createElement("li");
    li.className = "task-card recurring-list-row";
    li.setAttribute("role", "button");
    li.setAttribute("tabindex", "0");
    li.dataset.id = template.id;
    li.innerHTML = `
      <div class="recurring-list-main">${escapeHtml(template.name)}</div>
      <div class="recurring-list-days">項目 ${template.items.length}件</div>
      <div class="recurring-list-minutes"></div>
      <div class="recurring-list-arrow" aria-hidden="true">＞</div>
    `;
    li.addEventListener("click", () => {
      state.submissionTemplateEditorForm = {
        templateId: template.id,
        itemInput: ""
      };
      saveState();
      changePhase("submissionTemplateEdit");
    });
    li.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      li.click();
    });
    list.appendChild(li);
  });

  document.getElementById("addSubmissionTemplateBtn")?.addEventListener("click", () => {
    const nameInput = document.getElementById("submissionTemplateNameInput");
    const name = String(nameInput?.value || "").trim();
    if (!name) {
      alert("テンプレート名を入力してください。");
      return;
    }
    const duplicated = state.submissionTemplates.some((template) => String(template?.name || "").trim() === name);
    if (duplicated) {
      alert("同じ名前のテンプレートが既にあります。");
      return;
    }
    const template = createSubmissionTemplateFromName(name);
    if (!template) return;
    state.submissionTemplates.push(template);
    if (nameInput) nameInput.value = "";
    saveState();
    renderSubmissionTemplateListScreen();
  });

  document.getElementById("backToSettingsFromSubmissionTemplateListBtn")?.addEventListener("click", () => changePhase("settings"));
}

function renderSubmissionTemplateEditScreen() {
  const template = findSubmissionTemplate(state.submissionTemplateEditorForm.templateId);
  if (!template) {
    changePhase("submissionTemplateList", false);
    return;
  }

  const itemRows = template.items.length === 0
    ? "<li class=\"task-card compact-empty\"><p>確認項目はまだありません。</p></li>"
    : template.items.map((item, index) => `
      <li class="task-card compact-task-row">
        <div class="task-inline-text">
          <input type="text" value="${escapeHtml(item.label)}" data-submission-template-item-label="${escapeHtml(item.id)}" maxlength="80" />
        </div>
        <div class="task-inline-actions">
          <button type="button" class="btn-mini btn-quiet" data-submission-template-item-action="up" data-submission-template-item-id="${escapeHtml(item.id)}" ${index === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="btn-mini btn-quiet" data-submission-template-item-action="down" data-submission-template-item-id="${escapeHtml(item.id)}" ${index === template.items.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="btn-mini btn-danger" data-submission-template-item-action="delete" data-submission-template-item-id="${escapeHtml(item.id)}">削除</button>
        </div>
      </li>
    `).join("");

  renderScreen(`
    <h2>提出・確認テンプレート編集</h2>
    <div class="task-form-box">
      <div class="form-stack">
        <div>
          <label for="submissionTemplateNameEditInput">テンプレート名</label>
          <input id="submissionTemplateNameEditInput" type="text" value="${escapeHtml(template.name)}" maxlength="40" placeholder="例: 山田先生" />
        </div>
      </div>
    </div>
    <ul id="submissionTemplateItemList" class="task-list compact-task-list">${itemRows}</ul>
    <div class="task-form-box">
      <div class="form-stack">
        <div>
          <label for="submissionTemplateItemInput">項目を追加</label>
          <input id="submissionTemplateItemInput" type="text" value="${escapeHtml(state.submissionTemplateEditorForm.itemInput)}" maxlength="80" placeholder="例: 写真を提出した" />
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="addSubmissionTemplateItemBtn" class="btn-sub" type="button">追加</button>
      </div>
    </div>
    <div class="btn-row compact-stack">
      <button id="backToSubmissionTemplateListBtn" class="btn-quiet" type="button">戻る</button>
    </div>
  `);

  document.getElementById("submissionTemplateNameEditInput")?.addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    template.name = String(e.target.value || "");
    saveState();
  });
  document.getElementById("submissionTemplateNameEditInput")?.addEventListener("blur", (e) => {
    const nextName = String(e.target.value || "").trim();
    if (!nextName) {
      e.target.value = template.name;
      return;
    }
    const duplicated = state.submissionTemplates.some((item) => item.id !== template.id && String(item?.name || "").trim() === nextName);
    if (duplicated) {
      alert("同じ名前のテンプレートが既にあります。");
      e.target.value = template.name;
      return;
    }
    template.name = nextName;
    saveState();
    renderSubmissionTemplateEditScreen();
  });

  document.getElementById("submissionTemplateItemInput")?.addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.submissionTemplateEditorForm.itemInput = e.target.value;
    saveState();
  });

  document.querySelectorAll("input[data-submission-template-item-label]").forEach((input) => {
    input.addEventListener("input", (e) => {
      if (shouldSkipInputWhileComposing(e)) return;
      const id = String(e.target.getAttribute("data-submission-template-item-label") || "");
      const item = template.items.find((x) => x.id === id);
      if (!item) return;
      item.label = e.target.value;
      saveState();
    });
    input.addEventListener("blur", (e) => {
      const id = String(e.target.getAttribute("data-submission-template-item-label") || "");
      const item = template.items.find((x) => x.id === id);
      if (!item) return;
      item.label = String(item.label || "").trim();
      if (!item.label) item.label = "(未入力)";
      saveState();
      renderSubmissionTemplateEditScreen();
    });
  });

  document.querySelectorAll("button[data-submission-template-item-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = String(btn.dataset.submissionTemplateItemAction || "");
      const id = String(btn.dataset.submissionTemplateItemId || "");
      const idx = template.items.findIndex((item) => item.id === id);
      if (idx === -1) return;
      if (action === "delete") {
        template.items.splice(idx, 1);
      } else if (action === "up" && idx > 0) {
        const tmp = template.items[idx - 1];
        template.items[idx - 1] = template.items[idx];
        template.items[idx] = tmp;
      } else if (action === "down" && idx < template.items.length - 1) {
        const tmp = template.items[idx + 1];
        template.items[idx + 1] = template.items[idx];
        template.items[idx] = tmp;
      }
      saveState();
      renderSubmissionTemplateEditScreen();
    });
  });

  document.getElementById("addSubmissionTemplateItemBtn")?.addEventListener("click", () => {
    const label = String(state.submissionTemplateEditorForm.itemInput || "").trim();
    if (!label) return;
    template.items.push({ id: crypto.randomUUID(), label });
    state.submissionTemplateEditorForm.itemInput = "";
    saveState();
    renderSubmissionTemplateEditScreen();
  });

  document.getElementById("backToSubmissionTemplateListBtn")?.addEventListener("click", () => changePhase("submissionTemplateList"));
}

function renderHomeworkListScreen() {
  renderScreen(`
    <h2>宿題・課題一覧</h2>
    <ul id="homeworkList" class="task-list recurring-list"></ul>
    <div class="btn-row compact-stack">
      <button id="addHomeworkBtn" class="btn-main" type="button">＋ 宿題・課題を追加</button>
      <button id="backToHomeFromHomeworkBtn" class="btn-quiet" type="button">戻る</button>
    </div>
  `);

  renderHomeworkListRows();
  bindHomeworkListEvents();
}

function renderHomeworkListRows() {
  const list = document.getElementById("homeworkList");
  if (!list) return;
  list.innerHTML = "";

  const pending = getSortedPendingHomeworkTasks();
  if (pending.length === 0) {
    const empty = document.createElement("li");
    empty.className = "task-card compact-empty";
    empty.innerHTML = "<p>未完了の宿題・課題はありません。</p>";
    list.appendChild(empty);
    return;
  }

  pending.forEach((item) => {
    const li = document.createElement("li");
    li.className = "task-card recurring-list-row";
    li.setAttribute("role", "button");
    li.setAttribute("tabindex", "0");
    li.dataset.id = item.id;
    const deadlineInfo = getHomeworkDeadlineDisplayParts(item.deadlineDate);
    li.innerHTML = `
      <div class="recurring-list-main">${escapeHtml(item.name)}</div>
      <div class="recurring-list-days"><span>${escapeHtml(deadlineInfo.deadlineLabel)}</span>${deadlineInfo.remainingLabel ? `<span class="homework-remaining-label">${escapeHtml(deadlineInfo.remainingLabel)}</span>` : ""}</div>
      <div class="recurring-list-minutes"></div>
      <div class="recurring-list-arrow" aria-hidden="true">＞</div>
    `;
    li.addEventListener("click", () => {
      loadHomeworkIntoForm(item.id);
      changePhase("homeworkEdit");
    });
    li.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      li.click();
    });
    list.appendChild(li);
  });
}

function bindHomeworkListEvents() {
  document.getElementById("addHomeworkBtn").addEventListener("click", () => {
    state.homeworkForm = createHomeworkForm();
    saveState();
    changePhase("homeworkWorkType");
  });
  document.getElementById("backToHomeFromHomeworkBtn").addEventListener("click", goHome);
}

function renderHomeworkWorkTypeEntryScreen() {
  renderScreen(`
    <h2>宿題・課題を追加</h2>
    <div class="task-card">
      <p>この宿題・課題には、自宅で行う作業がありますか？</p>
      <div class="btn-row compact-stack">
        <button id="chooseHomeworkWithWorkBtn" class="btn-main" type="button">作業あり</button>
        <button id="chooseHomeworkNoWorkBtn" class="btn-sub" type="button">作業なし</button>
      </div>
    </div>
    <div class="btn-row compact-stack">
      <button id="backToHomeworkListFromTypeBtn" class="btn-quiet" type="button">戻る</button>
    </div>
  `);

  document.getElementById("chooseHomeworkWithWorkBtn")?.addEventListener("click", () => {
    state.homeworkForm = {
      ...createHomeworkForm(),
      homeworkWorkType: HOMEWORK_WORK_TYPE_WITH_WORK,
      submissionTemplateId: STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID
    };
    saveState();
    changePhase("homeworkEdit");
  });

  document.getElementById("chooseHomeworkNoWorkBtn")?.addEventListener("click", () => {
    state.homeworkForm = {
      ...createHomeworkForm(),
      homeworkWorkType: HOMEWORK_WORK_TYPE_NO_WORK,
      submissionTemplateId: NO_HOMEWORK_SUBMISSION_TEMPLATE_ID
    };
    saveState();
    changePhase("homeworkEdit");
  });

  document.getElementById("backToHomeworkListFromTypeBtn")?.addEventListener("click", () => {
    changePhase("homeworkList");
  });
}

function renderHomeworkEditScreen() {
  const editing = state.homeworkForm.mode === "edit";
  const isNoWorkType = normalizeHomeworkWorkType(state.homeworkForm.homeworkWorkType) === HOMEWORK_WORK_TYPE_NO_WORK;
  const expectedSubmissionTemplateId = isNoWorkType
    ? NO_HOMEWORK_SUBMISSION_TEMPLATE_ID
    : STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID;
  if (state.homeworkForm.submissionTemplateId !== expectedSubmissionTemplateId) {
    state.homeworkForm.submissionTemplateId = expectedSubmissionTemplateId;
    saveState();
  }
  const selectedHomeworkTemplate = findSubmissionTemplate(state.homeworkForm.submissionTemplateId);
  const canOpenHomeworkChecklist = editing && selectedHomeworkTemplate && selectedHomeworkTemplate.items.length > 0;
  const editingHomeworkItem = editing ? state.homeworkTasks.find((x) => x.id === state.homeworkForm.targetId) : null;
  const checklistSummary = editingHomeworkItem ? getSubmissionChecklistSummary(editingHomeworkItem) : null;
  renderScreen(`
    <h2>${editing ? "宿題・課題を編集" : "宿題・課題を追加"}</h2>
    <div class="task-form-box">
      <div class="form-stack">
        <div><label for="homeworkName">課題名</label><input id="homeworkName" type="text" value="${escapeHtml(state.homeworkForm.name)}" maxlength="60" placeholder="例: 理科レポート" /></div>
        <div><label for="homeworkDeadline">締切</label><input id="homeworkDeadline" type="date" value="${escapeHtml(state.homeworkForm.deadlineDate)}" /></div>
        <div>
          <label for="homeworkContent">内容</label>
          <input id="homeworkContent" type="text" value="${escapeHtml(state.homeworkForm.content)}" maxlength="160" placeholder="何をどうするか分かるように書こう" />
          <p class="helper">あとで見返したときに<br />「何を」「どうする」が分かるように書こう</p>
          <p class="helper">例）<br />・健康診断書類を先生へ提出する<br />・理科レポートの提出期限を先生に聞く<br />・保護者印をもらう<br />・上履きを学校へ持って行く<br />・図工の材料を持って行く<br />・委員会アンケートを提出する</p>
        </div>
        <div><label>提出・確認テンプレート</label><p class="helper">${isNoWorkType ? "書類提出・質問・確認（自宅での作業なし）" : "通常の提出"}</p></div>
        <div>
          <label>Googleカレンダー同期</label>
          <div class="option-group compact-options">
            <label class="option-item"><input type="radio" name="homeworkGoogleSync" value="on" ${state.homeworkForm.googleSync ? "checked" : ""} /><span>ON</span></label>
            <label class="option-item"><input type="radio" name="homeworkGoogleSync" value="off" ${!state.homeworkForm.googleSync ? "checked" : ""} /><span>OFF</span></label>
          </div>
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="saveHomeworkBtn" class="btn-main" type="button" ${getSaveActionDisabledAttr()}>${getSaveActionLabel("homework-save", "保存")}</button>
        ${editing ? `<button id="deleteHomeworkBtn" class="btn-danger" type="button" ${getBusyDisabledAttr()}>削除</button>` : ""}
        ${canOpenHomeworkChecklist ? `<button id="openHomeworkSubmissionChecklistBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>提出・確認を開く</button>` : ""}
      </div>
      ${checklistSummary?.hasTemplate ? `<p class="helper">提出・確認: ${checklistSummary.checked}/${checklistSummary.total}${checklistSummary.completed ? "（完了）" : "（未完了）"}</p>` : ""}
    </div>
    <div class="btn-row compact-stack">
      <button id="backToHomeworkListBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>戻る</button>
    </div>
  `);

  bindHomeworkEditEvents();
}

function bindHomeworkEditEvents() {
  document.getElementById("homeworkName").addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.homeworkForm.name = e.target.value;
    saveState();
  });
  document.getElementById("homeworkDeadline").addEventListener("change", (e) => {
    state.homeworkForm.deadlineDate = normalizeDeadlineDate(e.target.value);
    saveState();
  });
  document.getElementById("homeworkContent").addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.homeworkForm.content = e.target.value;
    saveState();
  });
  document.querySelectorAll("input[name='homeworkGoogleSync']").forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.homeworkForm.googleSync = e.target.value === "on";
      saveState();
    });
  });
  bindProtectedActionButton("saveHomeworkBtn", saveHomeworkItem);
  document.getElementById("deleteHomeworkBtn")?.addEventListener("click", deleteHomeworkItemFromEdit);
  document.getElementById("openHomeworkSubmissionChecklistBtn")?.addEventListener("click", () => {
    if (!state.homeworkForm.targetId) return;
    openSubmissionChecklistTarget("homework", state.homeworkForm.targetId, "homeworkEdit");
  });
  document.getElementById("backToHomeworkListBtn").addEventListener("click", () => changePhase("homeworkList"));
}

function loadHomeworkIntoForm(id) {
  const item = state.homeworkTasks.find((x) => x.id === id);
  if (!item) return;
  state.homeworkForm = {
    mode: "edit",
    targetId: item.id,
    name: item.name,
    deadlineDate: item.deadlineDate,
    content: item.content,
    homeworkWorkType: normalizeHomeworkWorkType(item.homeworkWorkType),
    googleSync: Boolean(item.googleSync),
    done: Boolean(item.done),
    submissionTemplateId: normalizeSubmissionTemplateId(item.submissionTemplateId)
  };
  saveState();
}

function deleteHomeworkItemFromEdit() {
  const id = state.homeworkForm.targetId;
  const item = state.homeworkTasks.find((x) => x.id === id);
  if (!id || !item) return;
  if (!window.confirm(`「${item.name}」を削除しますか？`)) return;
  state.homeworkTasks = state.homeworkTasks.filter((x) => x.id !== id);
  state.homeworkForm = createHomeworkForm();
  saveState();
  changePhase("homeworkList");
}

async function saveHomeworkItem() {
  syncHomeworkFormFromDom();
  if (!(await confirmContentAssistIfNeeded(state.homeworkForm.content, state.homeworkForm.name))) {
    deferredUiBlockUntil = 0;
    flushDeferredUiUpdates();
    return;
  }

  await runProtectedSaveAction({
    key: "homework-save",
    syncFromDom: syncHomeworkFormFromDom,
    validate: () => {
      const name = state.homeworkForm.name.trim();
      const deadlineDate = normalizeDeadlineDate(state.homeworkForm.deadlineDate);
      if (!name) return "課題名を入力してください。";
      if (!deadlineDate) return "締切を入力してください。";
      if (state.homeworkForm.mode === "edit" && !state.homeworkTasks.find((x) => x.id === state.homeworkForm.targetId)) {
        return "保存対象の課題が見つかりません。";
      }
      return null;
    },
    captureState: () => structuredClone({
      homeworkTasks: state.homeworkTasks,
      homeworkForm: state.homeworkForm,
      homeworkCompletionHistoryByDate: state.homeworkCompletionHistoryByDate
    }),
    restoreState: (snapshot) => {
      if (!snapshot) return;
      state.homeworkTasks = snapshot.homeworkTasks;
      state.homeworkForm = normalizeHomeworkForm(snapshot.homeworkForm);
      state.homeworkCompletionHistoryByDate = pruneHomeworkCompletionHistoryByDate(snapshot.homeworkCompletionHistoryByDate, getTodayKeyJst(), 7);
    },
    apply: () => {
      const name = state.homeworkForm.name.trim();
      const deadlineDate = normalizeDeadlineDate(state.homeworkForm.deadlineDate);
      const content = state.homeworkForm.content.trim();
      const homeworkWorkType = normalizeHomeworkWorkType(state.homeworkForm.homeworkWorkType);
      const googleSync = Boolean(state.homeworkForm.googleSync);
      const done = Boolean(state.homeworkForm.done);
      const submissionTemplateId = homeworkWorkType === HOMEWORK_WORK_TYPE_NO_WORK
        ? NO_HOMEWORK_SUBMISSION_TEMPLATE_ID
        : STANDARD_HOMEWORK_SUBMISSION_TEMPLATE_ID;

      if (state.homeworkForm.mode === "edit") {
        const item = state.homeworkTasks.find((x) => x.id === state.homeworkForm.targetId);
        if (!item) throw new Error("missing-homework-item");
        const templateChanged = item.submissionTemplateId !== submissionTemplateId;
        const wasDone = Boolean(item.done);
        item.name = name;
        item.deadlineDate = deadlineDate;
        item.content = content;
        item.homeworkWorkType = homeworkWorkType;
        item.googleSync = googleSync;
        item.done = done;
        if (!wasDone && done) {
          item.completedAtMs = Date.now();
        } else if (wasDone && !done) {
          item.completedAtMs = 0;
        }
        item.submissionTemplateId = submissionTemplateId;
        if (templateChanged) {
          item.submissionCheckedItemIds = [];
          item.submissionChecklistCompleted = false;
        }
        if (item.done) {
          recordHomeworkCompletionHistorySnapshot(item, item.completedAtMs || Date.now());
        }
        return;
      }

      const newItem = {
        id: crypto.randomUUID(),
        name,
        deadlineDate,
        content,
        homeworkWorkType,
        googleSync,
        done,
        submissionTemplateId,
        submissionCheckedItemIds: [],
        submissionChecklistCompleted: false,
        submissionItemCompletionEvents: [],
        createdAtMs: Date.now(),
        completedAtMs: done ? Date.now() : 0,
        actionNoSuppressedDateKey: "",
        actionHistory: []
      };
      state.homeworkTasks.push(newItem);
      if (newItem.done) {
        recordHomeworkCompletionHistorySnapshot(newItem, newItem.completedAtMs || Date.now());
      }

      const template = findSubmissionTemplate(newItem.submissionTemplateId);
      if (!newItem.done && template && template.items.length > 0) {
        state.submissionChecklistTarget = {
          targetType: "homework",
          targetId: newItem.id,
          returnPhase: "homeworkList"
        };
      }
    },
    onSuccess: () => {
      state.homeworkForm = createHomeworkForm();
      saveState();
      changePhase("homeworkList");
    },
    successMessage: "保存しました"
  });
}

function getHomeStatusIcon(task) {
  if (task.status === "done") return "【完了】";
  if (state.running.taskId === task.id && !state.running.isPaused) return "【対応中】";
  if (task.status === "paused") return "【再開】";
  return "○";
}

function getHomeTaskPriority(task, runningTaskId = state.running.taskId) {
  if (!task) return 1;
  if (runningTaskId && runningTaskId === task.id) return 0;
  return 1;
}

function getHomeTaskDisplayTasks(tasks = state.tasks, runningTaskId = state.running.taskId) {
  const tasksWithIndex = (Array.isArray(tasks) ? tasks : []).map((task, index) => ({ task, index }));
  return tasksWithIndex
    .sort((a, b) => {
      const priorityDiff = getHomeTaskPriority(a.task, runningTaskId) - getHomeTaskPriority(b.task, runningTaskId);
      if (priorityDiff !== 0) return priorityDiff;
      return a.index - b.index;
    })
    .map((item) => item.task);
}

function addDaysToDateKey(dateKey, days) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateKey;
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  dt.setDate(dt.getDate() + Number(days || 0));
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${mo}-${d}`;
}

function formatHomeDateHeading(dateKey) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return getTodayDisplayJst();
  const weekdayKey = getWeekdayKeyByDateKey(dateKey);
  const weekdayLabel = RECURRING_DAY_LABELS[weekdayKey] || "";
  return `${Number(m[2])}月${Number(m[3])}日(${weekdayLabel})`;
}

function getHomeDateRelativeLabel(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  const todayKey = getTodayKeyJst();
  const todayDayNumber = getDateKeyDayNumber(todayKey);
  const displayDayNumber = getDateKeyDayNumber(normalizedDateKey);
  if (!normalizedDateKey || !Number.isFinite(todayDayNumber) || !Number.isFinite(displayDayNumber)) {
    return "";
  }
  const diffDays = displayDayNumber - todayDayNumber;
  if (diffDays === 0) return "今日";
  if (diffDays === -1) return "昨日";
  if (diffDays === 1) return "翌日";
  return "";
}

function normalizePastTasksByDate(raw, referenceDateKey = getTodayKeyJst()) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([dateKey, snapshot]) => {
    const normalizedDateKey = normalizeTaskDateKey(dateKey);
    if (!normalizedDateKey || !snapshot || typeof snapshot !== "object") return;
    const tasks = Array.isArray(snapshot.tasks)
      ? snapshot.tasks.map((task) => normalizeTask(task, normalizedDateKey))
      : [];
    out[normalizedDateKey] = {
      dateKey: normalizedDateKey,
      tasks,
      planTimes: {
        ...createDefaultPlanTimes(),
        ...(snapshot.planTimes || {})
      },
      belongingsItems: Array.isArray(snapshot.belongingsItems)
        ? snapshot.belongingsItems.map((item) => String(item || "").trim()).filter(Boolean)
        : [],
      totalPlanned: Number(snapshot.totalPlanned) || sumPlanned(tasks),
      totalActual: Number(snapshot.totalActual) || sumActualMinutes(tasks)
    };
  });
  const referenceKey = normalizeTaskDateKey(referenceDateKey) || getTodayKeyJst();
  const refDayNumber = getDateKeyDayNumber(referenceKey);
  if (refDayNumber === null) return out;
  const startDayNumber = refDayNumber - Math.max(0, 4);
  const filtered = {};
  Object.keys(out).forEach((dateKey) => {
    const dayNumber = getDateKeyDayNumber(dateKey);
    if (dayNumber === null) return;
    if (dayNumber >= startDayNumber && dayNumber <= refDayNumber) {
      filtered[dateKey] = out[dateKey];
    }
  });
  return filtered;
}

function prunePastTasksByDate(raw, referenceDateKey = getTodayKeyJst(), keepDays = 5) {
  return normalizePastTasksByDate(raw, referenceDateKey || getTodayKeyJst());
}

function buildPastTasksSnapshotForDate(dateKey = state.dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const tasks = Array.isArray(state.tasks)
    ? state.tasks.map((task) => normalizeTask(task, normalizedDateKey))
    : [];
  const belongingsSummary = getBelongingsSummaryForDate(normalizedDateKey);
  return {
    dateKey: normalizedDateKey,
    planTimes: { ...state.planTimes },
    tasks,
    belongingsItems: [...belongingsSummary.mergedItems],
    totalPlanned: sumPlanned(tasks),
    totalActual: sumActualMinutes(tasks)
  };
}

function getSavedPastTasksForDate(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  if (!normalizedDateKey) return null;
  const snapshot = normalizePastTasksByDate(state.pastTasksByDate, normalizedDateKey)[normalizedDateKey];
  if (!snapshot) return null;
  return snapshot;
}

function normalizePreviousDayArchive(rawArchive) {
  if (!rawArchive || typeof rawArchive !== "object") return null;
  const dateKey = String(rawArchive.dateKey || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  return {
    dateKey,
    planTimes: {
      ...createDefaultPlanTimes(),
      ...(rawArchive.planTimes || {})
    },
    tasks: Array.isArray(rawArchive.tasks) ? rawArchive.tasks.map((task) => normalizeTask(task, dateKey)) : [],
    belongingsItems: Array.isArray(rawArchive.belongingsItems)
      ? rawArchive.belongingsItems.map((item) => String(item || "").trim()).filter(Boolean)
      : [],
    totalPlanned: Number(rawArchive.totalPlanned) || 0,
    totalActual: Number(rawArchive.totalActual) || 0
  };
}

function createPreviousDayArchive(dateKey) {
  const belongingsSummary = getBelongingsSummaryForDate(dateKey);
  const tasks = getTasksForDate(dateKey);
  return {
    dateKey,
    planTimes: { ...state.planTimes },
    tasks: tasks.map((task) => ({ ...task })),
    belongingsItems: [...belongingsSummary.mergedItems],
    totalPlanned: sumPlanned(tasks),
    totalActual: sumActualMinutes(tasks)
  };
}

function getTaskTargetDateKey(task, fallbackDateKey = state.dateKey) {
  if (!task) return "";
  return normalizeTaskDateKey(task.targetDateKey)
    || normalizeTaskDateKey(task.recurringDateKey)
    || normalizeTaskDateKey(fallbackDateKey);
}

function isTaskForDate(task, dateKey, fallbackDateKey = state.dateKey) {
  return getTaskTargetDateKey(task, fallbackDateKey) === normalizeTaskDateKey(dateKey);
}

function getTasksForDate(dateKey, tasks = state.tasks, fallbackDateKey = state.dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  if (!normalizedDateKey) return [];
  return (Array.isArray(tasks) ? tasks : []).filter((task) => isTaskForDate(task, normalizedDateKey, fallbackDateKey));
}

function getCurrentHomeDateKey() {
  return normalizeTaskDateKey(state.homeDisplayDateKey) || normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
}

function isWithinPastNavigationWindow(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  const todayKey = getTodayKeyJst();
  const todayDayNumber = getDateKeyDayNumber(todayKey);
  const targetDayNumber = getDateKeyDayNumber(normalizedDateKey);
  if (!normalizedDateKey || !Number.isFinite(todayDayNumber) || !Number.isFinite(targetDayNumber)) {
    return false;
  }
  const earliestAllowedDayNumber = todayDayNumber - 5;
  return targetDayNumber <= todayDayNumber && targetDayNumber >= earliestAllowedDayNumber;
}

function shiftHomeDisplayDate(deltaDays) {
  const currentDateKey = getCurrentHomeDateKey();
  const nextDateKey = addDaysToDateKey(currentDateKey, deltaDays);
  if (!normalizeTaskDateKey(nextDateKey)) return;

  if (deltaDays < 0) {
    const todayKey = getTodayKeyJst();
    const currentDayNumber = getDateKeyDayNumber(currentDateKey);
    const nextDayNumber = getDateKeyDayNumber(nextDateKey);
    const todayDayNumber = getDateKeyDayNumber(todayKey);
    if (Number.isFinite(nextDayNumber) && Number.isFinite(todayDayNumber) && Number.isFinite(currentDayNumber)) {
      const isReturningTowardToday = nextDayNumber <= currentDayNumber && nextDayNumber >= todayDayNumber;
      if (!isReturningTowardToday && !isWithinPastNavigationWindow(nextDateKey)) {
        return;
      }
    } else if (!isWithinPastNavigationWindow(nextDateKey)) {
      return;
    }
  }

  state.homeDisplayDateKey = nextDateKey;
  state.homeViewMode = "current";
  state.previousDayArchive = null;
  saveState();
  render();
}

function getDisplayedHomeDateKey() {
  const archive = normalizePreviousDayArchive(state.previousDayArchive);
  const currentDateKey = normalizeTaskDateKey(getCurrentHomeDateKey());
  const pastSnapshot = currentDateKey ? getSavedPastTasksForDate(currentDateKey) : null;
  const todayKey = getTodayKeyJst();
  const currentDayNumber = currentDateKey ? getDateKeyDayNumber(currentDateKey) : null;
  const todayDayNumber = getDateKeyDayNumber(todayKey);
  const isFutureDate = Number.isFinite(currentDayNumber)
    && Number.isFinite(todayDayNumber)
    && currentDayNumber > todayDayNumber;

  if (state.homeViewMode === "previous") {
    if (currentDateKey && isWithinPastNavigationWindow(currentDateKey)) {
      return currentDateKey;
    }
    if (archive) {
      return normalizeTaskDateKey(archive.dateKey);
    }
  }
  if (currentDateKey && isWithinPastNavigationWindow(currentDateKey)) {
    return currentDateKey;
  }
  if (isFutureDate) {
    return currentDateKey;
  }
  return getTodayKeyJst();
}

function isTodayTaskFlowClosed(displayDateKey) {
  const normalizedDisplayDateKey = normalizeTaskDateKey(displayDateKey);
  const todayKey = getTodayKeyJst();
  if (!normalizedDisplayDateKey || normalizedDisplayDateKey !== todayKey) return false;
  if (normalizeTaskDateKey(state.reopenedTodayDateKey) === normalizedDisplayDateKey) return false;
  if (state.dayClosed) return true;
  const tasks = getTasksForDate(todayKey);
  if (tasks.length === 0) return false;
  return tasks.every((task) => task.status === "done");
}

function getHomeActionAvailability() {
  const displayDateKey = getDisplayedHomeDateKey();
  const todayKey = getTodayKeyJst();
  const displayDayNumber = getDateKeyDayNumber(displayDateKey);
  const todayDayNumber = getDateKeyDayNumber(todayKey);
  const isPreviousView = state.homeViewMode === "previous";
  const isTodayView = displayDateKey === todayKey;
  const isFutureView = Number.isFinite(displayDayNumber)
    && Number.isFinite(todayDayNumber)
    && displayDayNumber > todayDayNumber;
  const isPastView = Number.isFinite(displayDayNumber)
    && Number.isFinite(todayDayNumber)
    && displayDayNumber < todayDayNumber;
  const todayTaskFlowClosed = isTodayTaskFlowClosed(displayDateKey);

  if (isPreviousView || isPastView) {
    return {
      displayDateKey,
      canOpenExecution: false,
      canOpenHomework: false,
      canOpenPlanning: false,
      canOpenCompletionHistory: true
    };
  }

  if (isFutureView) {
    return {
      displayDateKey,
      canOpenExecution: false,
      canOpenHomework: true,
      canOpenPlanning: true,
      canOpenCompletionHistory: false
    };
  }

  if (isTodayView) {
    return {
      displayDateKey,
      canOpenExecution: true,
      canOpenHomework: true,
      canOpenPlanning: true,
      canOpenCompletionHistory: true
    };
  }

  return {
    displayDateKey,
    canOpenExecution: false,
    canOpenHomework: false,
    canOpenPlanning: false,
    canOpenCompletionHistory: false
  };
}

function getCompletionHistoryTargetDateKey() {
  const availability = getHomeActionAvailability();
  return normalizeTaskDateKey(availability.displayDateKey) || normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
}

function getPlanningVisibleTasks() {
  return getTasksForDate(getPlanningTargetDateKey());
}

function getExecutionVisibleTasks() {
  return getTasksForDate(getCurrentHomeDateKey());
}

function canExecuteTasksForDate(dateKey) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey);
  if (!normalizedDateKey) return false;
  return normalizedDateKey === getTodayKeyJst();
}

function canExecuteCurrentHomeTasks() {
  return getHomeActionAvailability().canOpenExecution;
}

function getHomeDisplayContext() {
  const displayDateKey = getCurrentHomeDateKey();
  const pastSnapshot = getSavedPastTasksForDate(displayDateKey);
  const archive = normalizePreviousDayArchive(state.previousDayArchive);
  const showPrevious = state.homeViewMode === "previous";
  const todayDayNumber = getDateKeyDayNumber(getTodayKeyJst());
  const displayDayNumber = getDateKeyDayNumber(displayDateKey);
  const isPastDateInWindow = Number.isFinite(displayDayNumber)
    && Number.isFinite(todayDayNumber)
    && displayDayNumber <= todayDayNumber
    && displayDayNumber >= todayDayNumber - 5;

  if (showPrevious && pastSnapshot && isPastDateInWindow) {
    return {
      isPreviousView: true,
      dateKey: displayDateKey,
      tasks: pastSnapshot.tasks,
      planTimes: pastSnapshot.planTimes,
      belongingsItems: pastSnapshot.belongingsItems,
      runningTaskId: null
    };
  }

  if (showPrevious && archive) {
    return {
      isPreviousView: true,
      dateKey: archive.dateKey,
      tasks: archive.tasks,
      planTimes: archive.planTimes,
      belongingsItems: archive.belongingsItems,
      runningTaskId: null
    };
  }

  if (isPastDateInWindow && displayDateKey !== getTodayKeyJst()) {
    return {
      isPreviousView: true,
      dateKey: displayDateKey,
      tasks: getTasksForDate(displayDateKey),
      planTimes: state.planTimes,
      belongingsItems: getBelongingsSummaryForDate(displayDateKey).mergedItems,
      runningTaskId: null
    };
  }

  const belongingsSummary = getBelongingsSummaryForDate(displayDateKey);
  return {
    isPreviousView: false,
    dateKey: displayDateKey,
    tasks: getTasksForDate(displayDateKey),
    planTimes: state.planTimes,
    belongingsItems: belongingsSummary.mergedItems,
    runningTaskId: state.running.taskId
  };
}

function getHomeActualText(task) {
  const formatMinutes = (sec) => `${Math.max(1, Math.floor(sec / 60))}分`;
  if (state.running.taskId === task.id && !state.running.isPaused) {
    return formatMinutes(getRunningElapsedSeconds());
  }
  if (typeof task.actualSeconds === "number" && task.actualSeconds > 0) {
    return formatMinutes(task.actualSeconds);
  }
  return "-";
}

function renderPlanning() {
  const targetDateKey = getPlanningTargetDateKey();
  const planningTasks = getPlanningVisibleTasks();
  const recurringPickerHtml = planningRecurringPickerOpen
    ? renderPlanningRecurringPicker(targetDateKey)
    : "";
  const editingTask = state.planningForm.mode === "edit"
    ? planningTasks.find((task) => task.id === state.planningForm.targetId) || null
    : null;
  const minutesValue = getPlanningFormMinutes() || DEFAULT_MINUTES;
  const wakeParts = getTimeParts(state.planTimes.wakeUp, "06:30");
  const depParts = getTimeParts(state.planTimes.departure === "none" ? "07:30" : state.planTimes.departure, "07:30");
  const returnParts = getTimeParts(state.planTimes.returnHome === "none" ? "18:30" : state.planTimes.returnHome, "18:30");
  const studyParts = getTimeParts(state.planTimes.studyStart, "19:00");
  const belongingsDateKey = getPlanningTargetDateKey();
  const belongingsSummary = getBelongingsSummaryForDate(belongingsDateKey);
  const targetDateHeading = formatHomeDateHeading(targetDateKey);
  const wakeUpSectionHtml = `
    <div>
      <label>起床時間</label>
      <div class="time-select-row">
        <select id="wakeUpHour">${renderHourOptions(wakeParts.hour)}</select>
        <span>:</span>
        <select id="wakeUpMinute">${renderMinute5Options(wakeParts.minute)}</select>
      </div>
    </div>
  `;
  const departureSectionHtml = `
    <div>
      <label>出発時間</label>
      <div class="time-select-row">
        <select id="departureMode"><option value="time" ${state.planTimes.departure !== "none" ? "selected" : ""}>時刻設定</option><option value="none" ${state.planTimes.departure === "none" ? "selected" : ""}>外出なし</option></select>
        <select id="departureHour" ${state.planTimes.departure === "none" ? "disabled" : ""}>${renderHourOptions(depParts.hour)}</select>
        <span>:</span>
        <select id="departureMinute" ${state.planTimes.departure === "none" ? "disabled" : ""}>${renderMinute5Options(depParts.minute)}</select>
      </div>
    </div>
  `;
  const returnHomeSectionHtml = `
    <div>
      <label>帰宅時間</label>
      <div class="time-select-row">
        <select id="returnHomeMode"><option value="time" ${state.planTimes.returnHome !== "none" ? "selected" : ""}>時刻設定</option><option value="none" ${state.planTimes.returnHome === "none" ? "selected" : ""}>帰宅なし</option></select>
        <select id="returnHomeHour" ${state.planTimes.returnHome === "none" ? "disabled" : ""}>${renderHourOptions(returnParts.hour)}</select>
        <span>:</span>
        <select id="returnHomeMinute" ${state.planTimes.returnHome === "none" ? "disabled" : ""}>${renderMinute5Options(returnParts.minute)}</select>
      </div>
    </div>
  `;
  const studyStartSectionHtml = `
    <div>
      <label>勉強開始時間</label>
      <div class="time-select-row">
        <select id="studyStartHour">${renderHourOptions(studyParts.hour)}</select>
        <span>:</span>
        <select id="studyStartMinute">${renderMinute5Options(studyParts.minute)}</select>
      </div>
    </div>
  `;
  const belongingsSectionHtml = `
    <p class="helper">【自動】</p>
    <ul class="confirm-list">${renderPlanningAutoBelongings(belongingsSummary.autoItems)}</ul>
    <p class="helper">【この日だけ追加】</p>
    <ul class="confirm-list">${renderPlanningManualBelongings(belongingsSummary.manualItems)}</ul>
    <div class="btn-row split compact-stack">
      <input id="dailyBelongingInput" type="text" value="${escapeHtml(state.planningDailyBelongingInput || "")}" maxlength="60" placeholder="例: 絵の具セット" />
      <button id="addDailyBelongingBtn" class="btn-sub" type="button" ${getSaveActionDisabledAttr()}>${getSaveActionLabel("planning-belonging-add", "追加")}</button>
    </div>
  `;
  const timeSettingsSectionHtml = `
    <div class="time-grid">
      ${wakeUpSectionHtml}
      ${departureSectionHtml}
      ${returnHomeSectionHtml}
      ${studyStartSectionHtml}
    </div>
  `;

  renderScreen(`
    <h2>予定入力</h2>
    <p class="helper">${escapeHtml(targetDateHeading)} の予定を入力します。</p>

    ${renderPlanningCollapsibleSection("timeSettings", "起床時間・出発時間・帰宅時間・勉強開始時間", timeSettingsSectionHtml)}
    ${renderPlanningCollapsibleSection("belongings", `🎒 ${targetDateHeading}の持ち物・やること`, belongingsSectionHtml)}

    <h3>登録済みタスク</h3>
    <div class="btn-row compact-stack">
      <button id="addRecurringBulkBtn" class="btn-sub" type="button" ${getBusyDisabledAttr()}>定期予定を一括追加</button>
      <button id="openRecurringPickerBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>定期予定を個別追加</button>
    </div>
    <div class="btn-row compact-stack">
      <button id="openGptImportBtn" class="btn-sub" type="button" ${getBusyDisabledAttr()}>GPTから予定を取り込む</button>
    </div>
    ${renderGptImportPanel()}
    ${recurringPickerHtml}
    <ul id="taskList" class="task-list compact-task-list"></ul>

    <div class="task-form-box">
      <p class="helper planning-new-task-guide">${editingTask ? "修正内容を入力してください。" : "次の1件を入力してください。"}</p>
      <div class="form-stack">
        <div>
          <label for="taskNameInput">タスク名</label>
          <div class="planning-task-name-wrap">
            <input id="taskNameInput" type="text" list="taskNameSuggestions" value="${escapeHtml(state.planningForm.taskName)}" maxlength="40" placeholder="例: 原田先生" autocomplete="off" />
            ${editingTask ? "" : '<span class="planning-new-task-hint-inline">新規のタスクはここ</span>'}
          </div>
          <datalist id="taskNameSuggestions">${renderTaskNameSuggestions()}</datalist>
        </div>
        <div>
          <label>予定時間（分）</label>
          <div class="btn-row" id="minutePresetRow">${renderMinutePresetButtons()}</div>
        </div>
        <div><label for="minutesInput">自分で入力（分）</label><input id="minutesInput" type="number" min="1" max="600" step="1" value="${escapeHtml(String(minutesValue))}" /></div>
        <div>
          <label for="taskContent">内容</label>
          <input id="taskContent" type="text" value="${escapeHtml(state.planningForm.content)}" maxlength="120" placeholder="あとで見返して何をやるか分かるように書こう" />
          <p class="helper">書き方のコツ</p>
          <p class="helper">・教材名<br />・ページや問題番号<br />・単元<br />・具体的にやること</p>
          <p class="helper">例）<br />・新中学問題集 p54～59<br />・学校プリント No.3<br />・英検単語 Day12<br />・数学 新A 31～40番<br />・教科書 Unit4 リスニング<br />・理科 レンズ実験レポート</p>
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="saveTaskBtn" class="btn-sub" type="button" ${getSaveActionDisabledAttr()}>${getSaveActionLabel("planning-task-save", editingTask ? "修正を保存" : "追加")}</button>
      </div>
    </div>

    <div class="summary" id="totalPlanned"></div>
    <div class="btn-row compact-stack"><button id="goBtn" class="btn-main" type="button" ${getBusyDisabledAttr()}>予定を確認する</button></div>
  `);

  renderTaskListForPlanning(planningTasks);
  bindPlanningEvents();
}

function renderPlanningRecurringPicker(targetDateKey) {
  const existingPlanIds = new Set(
    getTasksForDate(targetDateKey)
      .map((task) => String(task?.recurringPlanId || ""))
      .filter(Boolean)
  );
  const rows = state.recurringPlans.length === 0
    ? `<p class="helper">定期予定が登録されていません。</p>`
    : state.recurringPlans.map((plan) => {
      const disabled = existingPlanIds.has(plan.id) ? "disabled" : "";
      const badge = existingPlanIds.has(plan.id) ? "<span class=\"helper\">追加済み</span>" : "";
      return `
        <label class="option-item recurring-day-item">
          <input type="checkbox" data-recurring-picker-plan-id="${escapeHtml(plan.id)}" ${disabled} />
          <span>${escapeHtml(plan.name)} ${badge}</span>
        </label>
      `;
    }).join("");

  return `
    <div class="task-card">
      <h3>定期予定を個別追加</h3>
      <div class="option-group compact-options">
        ${rows}
      </div>
      <div class="btn-row compact-stack">
        <button id="addRecurringSelectedBtn" class="btn-sub" type="button" ${getBusyDisabledAttr()}>選択した予定を追加</button>
        <button id="closeRecurringPickerBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>閉じる</button>
      </div>
    </div>
  `;
}

function renderTaskListForPlanning(planningTasks = getPlanningVisibleTasks()) {
  const list = document.getElementById("taskList");
  list.innerHTML = "";

  if (planningTasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "task-card compact-empty";
    empty.innerHTML = "<p>登録済みタスクはまだありません。</p>";
    list.appendChild(empty);
    updateTotalPlanned(planningTasks);
    return;
  }

  planningTasks.forEach((task) => {
    const done = task.status === "done";
    const li = document.createElement("li");
    li.className = `task-card compact-task-row${state.planningForm.targetId === task.id ? " editing-row" : ""}`;
    li.innerHTML = `
      <div class="task-inline-text">${escapeHtml(task.name)} <span>${task.plannedMinutes}分</span>${task.plannedStartTime ? ` <span>${escapeHtml(task.plannedStartTime)}〜</span>` : ""} ${done ? '<span class="status-chip">完了</span>' : ""}</div>
      <div class="task-inline-actions">
        <button type="button" class="btn-mini btn-quiet" data-action="up" data-id="${task.id}" ${getBusyDisabledAttr()}>↑</button>
        <button type="button" class="btn-mini btn-quiet" data-action="down" data-id="${task.id}" ${getBusyDisabledAttr()}>↓</button>
        <button type="button" class="btn-mini btn-sub" data-action="edit" data-id="${task.id}" ${getBusyDisabledAttr()}>修正</button>
        <button type="button" class="btn-mini btn-danger" data-action="delete" data-id="${task.id}" ${getBusyDisabledAttr()}>削除</button>
      </div>
    `;
    list.appendChild(li);
  });

  updateTotalPlanned(planningTasks);
}

function renderTaskNameSuggestions() {
  return getSortedTaskNameOptions()
    .map((opt) => `<option value="${escapeHtml(opt.name)}"></option>`)
    .join("");
}

function renderMinutePresetButtons() {
  return MINUTE_OPTIONS.map((m) => `<button type="button" class="btn-mini btn-quiet" data-minute-preset="${m}">${m}</button>`).join("");
}

function bindPlanningEvents() {
  document.querySelectorAll("button[data-planning-collapse-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sectionKey = String(btn.getAttribute("data-planning-collapse-toggle") || "");
      if (!sectionKey) return;
      syncPlanningFormFromDom();
      togglePlanningSection(sectionKey);
      renderPlanning();
    });
  });

  bindTimeSelectInput("wakeUp");
  bindTimeSelectInput("studyStart");
  bindTimeSelectInput("departure", true, "departureMode");
  bindTimeSelectInput("returnHome", true, "returnHomeMode");

  document.getElementById("taskNameInput")?.addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.planningForm.taskName = e.target.value;
    saveState();
  });
  document.getElementById("minutesInput").addEventListener("input", (e) => {
    state.planningForm.customMinutes = e.target.value;
    state.planningForm.minutesChoice = e.target.value;
    saveState();
  });
  document.querySelectorAll("button[data-minute-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const minutes = btn.dataset.minutePreset;
      if (!minutes) return;
      state.planningForm.customMinutes = minutes;
      state.planningForm.minutesChoice = minutes;
      const input = document.getElementById("minutesInput");
      if (input) input.value = minutes;
      saveState();
    });
  });
  document.getElementById("taskContent").addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.planningForm.content = e.target.value;
    saveState();
  });

  document.getElementById("dailyBelongingInput")?.addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.planningDailyBelongingInput = e.target.value;
    saveState();
  });
  bindProtectedActionButton("addDailyBelongingBtn", async () => {
    syncPlanningFormFromDom();
    const name = normalizeBelongingName(state.planningDailyBelongingInput);
    if (!name) {
      deferredUiBlockUntil = 0;
      flushDeferredUiUpdates();
      return;
    }
    await runProtectedSaveAction({
      key: "planning-belonging-add",
      syncFromDom: syncPlanningFormFromDom,
      captureState: () => structuredClone({
        dailySpecialBelongingsByDate: state.dailySpecialBelongingsByDate,
        planningDailyBelongingInput: state.planningDailyBelongingInput
      }),
      restoreState: (snapshot) => {
        if (!snapshot) return;
        state.dailySpecialBelongingsByDate = snapshot.dailySpecialBelongingsByDate;
        state.planningDailyBelongingInput = snapshot.planningDailyBelongingInput;
      },
      apply: () => {
        const nextName = normalizeBelongingName(state.planningDailyBelongingInput);
        const dateKey = getPlanningTargetDateKey();
        addDailySpecialBelonging(dateKey, nextName);
        state.planningDailyBelongingInput = "";
      },
      onSuccess: () => {
        saveState();
        renderPlanning();
      },
      successMessage: ""
    });
  });
  document.querySelectorAll("button[data-daily-belonging-name]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const encoded = String(btn.dataset.dailyBelongingName || "");
      const name = decodeURIComponent(encoded);
      const dateKey = getPlanningTargetDateKey();
      removeDailySpecialBelonging(dateKey, name);
      saveState();
      renderPlanning();
    });
  });

  bindProtectedActionButton("saveTaskBtn", savePlanningTask);

  document.getElementById("addRecurringBulkBtn")?.addEventListener("click", () => {
    const dateKey = getPlanningTargetDateKey();
    const weekdayKey = getWeekdayKeyByDateKey(dateKey);
    const applicablePlanIds = state.recurringPlans
      .filter((plan) => isRecurringPlanForWeekday(plan, weekdayKey))
      .map((plan) => plan.id);
    const result = addRecurringPlansToDate(dateKey, applicablePlanIds);
    saveState();
    setUiNotice("success", `定期予定を追加しました（追加 ${result.added}件 / 既存 ${result.skipped}件）`, { autoHideMs: 2600 });
    renderPlanning();
  });

  document.getElementById("openRecurringPickerBtn")?.addEventListener("click", () => {
    planningRecurringPickerOpen = !planningRecurringPickerOpen;
    renderPlanning();
  });

  document.getElementById("closeRecurringPickerBtn")?.addEventListener("click", () => {
    planningRecurringPickerOpen = false;
    renderPlanning();
  });

  document.getElementById("addRecurringSelectedBtn")?.addEventListener("click", () => {
    const selectedPlanIds = Array.from(document.querySelectorAll("input[data-recurring-picker-plan-id]:checked"))
      .map((input) => String(input.getAttribute("data-recurring-picker-plan-id") || ""))
      .filter(Boolean);
    if (selectedPlanIds.length === 0) {
      setUiNotice("error", "追加する定期予定を選択してください。", { autoHideMs: 2200 });
      return;
    }
    const dateKey = getPlanningTargetDateKey();
    const result = addRecurringPlansToDate(dateKey, selectedPlanIds);
    saveState();
    setUiNotice("success", `定期予定を追加しました（追加 ${result.added}件 / 既存 ${result.skipped}件）`, { autoHideMs: 2600 });
    renderPlanning();
  });

  document.querySelectorAll("button[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const task = findTask(id);
      if (!id || !action || !task) return;

      if (action === "up") movePendingTask(id, -1);
      if (action === "down") movePendingTask(id, 1);
      if (action === "edit") loadTaskIntoForm(id);
      if (action === "delete") {
        if (!window.confirm(`「${task.name}」を削除しますか？`)) return;
        state.tasks = state.tasks.filter((t) => t.id !== id);
        if (state.planningForm.targetId === id) state.planningForm = createPlanningForm();
      }
      saveState();
      renderPlanning();
    });
  });

  bindGptImportEvents();
  document.getElementById("goBtn").addEventListener("click", onGoToPlanConfirm);
}

function movePendingTask(taskId, dir) {
  const planningTasks = getPlanningVisibleTasks();
  const scopedTaskIds = planningTasks.map((task) => task.id);
  const idx = scopedTaskIds.indexOf(taskId);
  if (idx === -1) return;
  const target = idx + dir;
  if (target < 0 || target >= scopedTaskIds.length) return;
  const fromGlobalIndex = state.tasks.findIndex((task) => task.id === scopedTaskIds[idx]);
  const toGlobalIndex = state.tasks.findIndex((task) => task.id === scopedTaskIds[target]);
  if (fromGlobalIndex === -1 || toGlobalIndex === -1) return;
  const tmp = state.tasks[fromGlobalIndex];
  state.tasks[fromGlobalIndex] = state.tasks[toGlobalIndex];
  state.tasks[toGlobalIndex] = tmp;
}

function bindTimeSelectInput(key, hasNone = false, modeId = "") {
  const hourEl = document.getElementById(`${key}Hour`);
  const minuteEl = document.getElementById(`${key}Minute`);
  const update = () => {
    if (hasNone) {
      const mode = document.getElementById(modeId).value;
      if (mode === "none") {
        state.planTimes[key] = "none";
        hourEl.disabled = true;
        minuteEl.disabled = true;
        saveState();
        if (key === "departure") refreshDepartureNotification();
        return;
      }
      hourEl.disabled = false;
      minuteEl.disabled = false;
    }
    state.planTimes[key] = formatHHMM(Number(hourEl.value), Number(minuteEl.value));
    saveState();
    if (key === "departure") refreshDepartureNotification();
  };

  hourEl.addEventListener("change", update);
  minuteEl.addEventListener("change", update);
  if (hasNone) {
    document.getElementById(modeId).addEventListener("change", update);
  }
}

function loadTaskIntoForm(taskId) {
  const task = findTask(taskId);
  if (!task) return;

  state.planningForm = {
    mode: "edit",
    targetId: task.id,
    taskName: task.name,
    taskNameChoice: task.name,
    customTaskName: task.name,
    minutesChoice: String(task.plannedMinutes),
    customMinutes: String(task.plannedMinutes),
    content: task.content,
    submissionTemplateId: normalizeSubmissionTemplateId(task.submissionTemplateId)
  };
}

function renderPlanningSubmissionChecklistSummary(task) {
  const summary = getSubmissionChecklistSummary(task);
  if (!summary || !summary.hasTemplate) return "";
  return `<p class="helper">提出・確認: ${summary.checked}/${summary.total}${summary.completed ? "（完了）" : "（未完了）"}</p>`;
}

async function savePlanningTask() {
  syncPlanningFormFromDom();
  const isEditSave = state.planningForm.mode === "edit";
  const taskNameForAssist = getPlanningFormTaskName();
  if (!(await confirmContentAssistIfNeeded(state.planningForm.content, taskNameForAssist))) {
    deferredUiBlockUntil = 0;
    flushDeferredUiUpdates();
    return;
  }

  await runProtectedSaveAction({
    key: "planning-task-save",
    syncFromDom: syncPlanningFormFromDom,
    validate: () => {
      const planningTasks = getPlanningVisibleTasks();
      const name = getPlanningFormTaskName();
      const minutes = getPlanningFormMinutes();
      if (!name) return "タスク名を入力してください。";
      if (!minutes) return "予定時間を入力してください。";
      if (state.planningForm.mode === "edit" && !planningTasks.find((task) => task.id === state.planningForm.targetId)) {
        return "保存対象の予定が見つかりません。";
      }
      return null;
    },
    captureState: () => structuredClone({
      tasks: state.tasks,
      planningForm: state.planningForm
    }),
    restoreState: (snapshot) => {
      if (!snapshot) return;
      state.tasks = snapshot.tasks;
      state.planningForm = normalizePlanningForm(snapshot.planningForm);
    },
    apply: () => {
      const targetDateKey = getPlanningTargetDateKey();
      const name = getPlanningFormTaskName();
      const minutes = getPlanningFormMinutes();
      const content = state.planningForm.content.trim();
      const submissionTemplateId = normalizeSubmissionTemplateId(state.planningForm.submissionTemplateId);

      if (state.planningForm.mode === "edit") {
        const task = findTask(state.planningForm.targetId);
        if (!task) throw new Error("missing-planning-task");
        const templateChanged = task.submissionTemplateId !== submissionTemplateId;
        task.name = name;
        task.plannedMinutes = minutes;
        task.content = content;
        task.targetDateKey = targetDateKey;
        task.submissionTemplateId = submissionTemplateId;
        if (templateChanged) {
          task.submissionCheckedItemIds = [];
          task.submissionChecklistCompleted = false;
        }
        markTaskNameAsUsed(name);
        state.planningForm = createPlanningForm();
        return;
      }

      state.tasks.push(createTask(name, minutes, content, {
        targetDateKey,
        submissionTemplateId
      }));
      markTaskNameAsUsed(name);
    },
    onSuccess: () => {
      if (isEditSave) {
        state.planningForm = createPlanningForm();
      }
      saveState();
      renderPlanning();
    },
    successMessage: "予定を保存しました"
  });
}

function onGoToPlanConfirm() {
  const planningTasks = getPlanningVisibleTasks();
  if (planningTasks.length === 0) return alert("タスクが0件です。");

  const invalid = planningTasks.find((t) => !t.name.trim());
  if (invalid) return alert("タスク名を確認してください。");

  confirmPlan();
}

function renderPlanConfirm() {
  const planningTasks = getPlanningVisibleTasks();
  const report = buildPlanReportText();
  const targetDateKey = getPlanningTargetDateKey();
  const confirmBelongings = buildConfirmBelongingsSummary(targetDateKey);
  renderScreen(`
    <h2>${escapeHtml(formatHomeDateHeading(targetDateKey))}の予定を確認してください</h2>
    <div class="summary confirm-summary">
      <p>起床　　　　${formatTimeForDisplay(state.planTimes.wakeUp)}</p>
      <p class="confirm-time-row"><span>出発　　　　${formatTimeForDisplay(state.planTimes.departure)}</span>${renderConfirmBelongingsSide(confirmBelongings)}</p>
      <p>帰宅　　　　${formatTimeForDisplay(state.planTimes.returnHome)}</p>
      <p>勉強開始　　${formatTimeForDisplay(state.planTimes.studyStart)}</p>
    </div>
    <ol class="confirm-list" id="confirmTaskList"></ol>
    <div class="summary"><p>学習予定時間の合計: ${formatStudyTotalDuration(sumPlanned(planningTasks))}</p></div>
    <div class="btn-row compact-stack">
      <button id="confirmPlanBtn" class="btn-main" type="button">この予定で決定</button>
      <button id="backToPlanningBtn" class="btn-quiet" type="button">戻って修正</button>
      <button id="copyPlanConfirmBtn" class="btn-sub" type="button">この画面をコピー</button>
    </div>
    <p id="copyPlanConfirmMsg" class="helper" aria-live="polite"></p>
  `);

  const list = document.getElementById("confirmTaskList");
  planningTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "confirm-item";
    li.innerHTML = `
      <p class="confirm-head">${escapeHtml(task.name)}　${task.plannedMinutes}分${task.plannedStartTime ? `　${escapeHtml(task.plannedStartTime)}〜` : ""}</p>
      <div class="task-content-row confirm-body"><span class="task-content-label">内容：</span><span class="task-content-text">${escapeHtml(task.content)}</span></div>
    `;
    list.appendChild(li);
  });

  document.getElementById("confirmPlanBtn").addEventListener("click", confirmPlan);
  document.getElementById("backToPlanningBtn").addEventListener("click", () => changePhase("planning"));
  document.getElementById("copyPlanConfirmBtn").addEventListener("click", async () => {
    const ok = await copyToClipboard(report);
    document.getElementById("copyPlanConfirmMsg").textContent = ok ? "コピーしました" : "コピーに失敗しました";
  });
}

function buildConfirmBelongingsSummary(dateKey) {
  const summary = getBelongingsSummaryForDate(dateKey);
  const autoText = Array.isArray(summary.autoItems)
    ? summary.autoItems
      .map((item) => (item.tagText ? `${item.name}（${item.tagText}）` : item.name))
      .join(" / ")
    : "";
  const manualText = Array.isArray(summary.manualItems) ? summary.manualItems.join(" / ") : "";
  return { autoText, manualText };
}

function renderConfirmBelongingsSide(confirmBelongings) {
  const parts = [];
  if (confirmBelongings.autoText) {
    parts.push(`<span class="confirm-side-chip">自動持ち物: ${escapeHtml(confirmBelongings.autoText)}</span>`);
  }
  if (confirmBelongings.manualText) {
    parts.push(`<span class="confirm-side-chip">今日だけ追加: ${escapeHtml(confirmBelongings.manualText)}</span>`);
  }
  if (parts.length === 0) {
    return "";
  }
  return `<span class="confirm-time-side">${parts.join("")}</span>`;
}

function confirmPlan() {
  const targetDateKey = getPlanningTargetDateKey();
  state.tasks = state.tasks.map((t) => {
    if (!isTaskForDate(t, targetDateKey)) return t;
    return {
      ...t,
      name: t.name.trim(),
      content: t.content.trim(),
      plannedMinutes: sanitizeMinutes(t.plannedMinutes)
    };
  });

  updateTaskNameStats();

  const planningTasks = getTasksForDate(targetDateKey);

  state.confirmedPlan = {
    targetDateKey,
    planTimes: { ...state.planTimes },
    tasks: planningTasks.map((t) => ({ ...t })),
    totalPlanned: sumPlanned(planningTasks),
    reportText: buildPlanReportText(),
    confirmedAt: Date.now()
  };

  if (!state.goPressedAt) {
    state.running = createRunningState();
    state.review = createReviewState();
  }

  state.goPressedAt = Date.now();
  saveState();
  changePhase("planReport");
}

function updateTaskNameStats() {
  const now = Date.now();
  getPlanningVisibleTasks().forEach((task, index) => {
    markTaskNameAsUsed(task.name, now + index);
  });
}

function markTaskNameAsUsed(name, usedAt = Date.now()) {
  const normalizedName = String(name || "").trim();
  if (!normalizedName) return;
  const existing = state.taskNameStats.find((item) => item.name === normalizedName);
  if (existing) {
    existing.count = Math.max(0, Number(existing.count) || 0) + 1;
    existing.lastUsedAt = Math.max(Number(existing.lastUsedAt) || 0, Number(usedAt) || 0);
    return;
  }
  state.taskNameStats.push({
    name: normalizedName,
    count: 1,
    lastUsedAt: Number(usedAt) || Date.now()
  });
}

function buildPlanReportText() {
  const planningTasks = getPlanningVisibleTasks();
  const targetDateKey = getPlanningTargetDateKey();
  const headingDate = formatHomeDateHeading(targetDateKey);

  const lines = [];
  lines.push(`【${headingDate} の予定】`);
  lines.push("");
  lines.push(`起床　　　　${formatTimeForDisplay(state.planTimes.wakeUp)}`);
  lines.push(`出発　　　　${formatTimeForDisplay(state.planTimes.departure)}`);
  lines.push(`帰宅　　　　${formatTimeForDisplay(state.planTimes.returnHome)}`);
  lines.push(`勉強開始　　${formatTimeForDisplay(state.planTimes.studyStart)}`);
  const belongingsLines = buildPlanReportBelongingsLines(getPlanningTargetDateKey());
  belongingsLines.forEach((line) => lines.push(line));
  lines.push("");
  lines.push(`合計時間　${formatStudyTotalDuration(sumPlanned(planningTasks))}`);
  lines.push("");
  planningTasks.forEach((task, index) => {
    lines.push(`${toCircledNumber(index + 1)} ${task.name}　予定 ${task.plannedMinutes}分`);
    lines.push(` 内容：${task.content}`);
    lines.push("");
  });
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
}

function buildPlanReportBelongingsLines(dateKey) {
  const summary = getBelongingsSummaryForDate(dateKey);
  const autoText = Array.isArray(summary.autoItems)
    ? summary.autoItems
      .map((item) => (item.tagText ? `${item.name}（${item.tagText}）` : item.name))
      .join(" / ")
    : "";
  const manualText = Array.isArray(summary.manualItems) ? summary.manualItems.join(" / ") : "";
  const lines = [];
  if (autoText) {
    lines.push(`持ち物　${autoText}`);
  }
  if (manualText) {
    lines.push(`追加持ち物　${manualText}`);
  }
  return lines;
}

function renderPlanReport() {
  const report = buildPlanReportText();
  const targetDateKey = getPlanningTargetDateKey();
  const targetDateHeading = formatHomeDateHeading(targetDateKey);
  const planningTasks = getPlanningVisibleTasks();
  renderScreen(`
    <h2>親への予定報告・確認</h2>
    <p class="helper">${escapeHtml(targetDateHeading)} の予定です。内容を確認し、必要なら親へ報告してください。</p>
    <div class="summary plan-report-meta-grid">
      <p><strong>対象日</strong><span>${escapeHtml(targetDateHeading)}</span></p>
      <p><strong>合計</strong><span>${formatStudyTotalDuration(sumPlanned(planningTasks))}</span></p>
    </div>
    <div class="summary plan-report-time-grid">
      <p><strong>起床</strong><span>${formatTimeForDisplay(state.planTimes.wakeUp)}</span></p>
      <p><strong>出発</strong><span>${formatTimeForDisplay(state.planTimes.departure)}</span></p>
      <p><strong>帰宅</strong><span>${formatTimeForDisplay(state.planTimes.returnHome)}</span></p>
      <p><strong>勉強開始</strong><span>${formatTimeForDisplay(state.planTimes.studyStart)}</span></p>
    </div>
    <ul class="plan-report-task-list">
      ${planningTasks.map((task) => `
        <li class="task-card plan-report-task-card">
          <p class="plan-report-task-head"><span>${escapeHtml(task.name)}</span><span>${task.plannedMinutes}分</span></p>
          ${task.content.trim() ? `<div class="task-content-row plan-report-task-body"><span class="task-content-label">内容：</span><span class="task-content-text">${escapeHtml(task.content)}</span></div>` : ""}
        </li>
      `).join("")}
    </ul>
    <div class="btn-row compact-stack">
      <button id="backToPlanningFromReportBtn" class="btn-quiet" type="button">戻って修正</button>
      <button id="copyPlanBtn" class="btn-main" type="button">予定を確定してコピー</button>
      <button id="homeFromPlanReportBtn" class="btn-sub" type="button">確定してホームへ戻る</button>
    </div>
    <p id="copyPlanMessage" class="helper" aria-live="polite"></p>
  `);

  document.getElementById("backToPlanningFromReportBtn")?.addEventListener("click", () => changePhase("planning"));
  document.getElementById("copyPlanBtn").addEventListener("click", async () => {
    const ok = await copyToClipboard(report);
    document.getElementById("copyPlanMessage").textContent = ok ? "コピーしました" : "コピーに失敗しました";
    if (ok) {
      showPlanCopyReminderDialog();
    }
  });
  document.getElementById("homeFromPlanReportBtn")?.addEventListener("click", goHome);
}

function showPlanCopyReminderDialog() {
  document.getElementById("planCopyReminderOverlay")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "planCopyReminderOverlay";
  overlay.className = "app-modal-overlay";
  overlay.innerHTML = `
    <div class="app-modal plan-copy-reminder-modal" role="dialog" aria-modal="true" aria-label="送信確認">
      <p class="plan-copy-reminder-lead">コピーができました。</p>
      <p class="plan-copy-reminder-main">内容が具体的か、コピペしただけになっていないか気を付けて、親へ送信してください。</p>
      <div class="btn-row compact-stack app-modal-actions">
        <button id="closePlanCopyReminderBtn" class="btn-main" type="button">黒の手帳もラストチェックした</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById("closePlanCopyReminderBtn")?.addEventListener("click", () => {
    overlay.remove();
  });
}

function getExecutionListTasks() {
  const orderedTasks = getHomeTaskDisplayTasks(getExecutionVisibleTasks(), state.running.taskId);
  const unfinished = orderedTasks.filter((task) => task.status !== "done");
  const completed = orderedTasks.filter((task) => task.status === "done");
  return [...unfinished, ...completed];
}

function getExecutionListCollapsedTasks(tasks = getExecutionListTasks()) {
  const unfinished = tasks.filter((task) => task.status !== "done").slice(0, 4);
  const remainingSlots = Math.max(0, 4 - unfinished.length);
  const completed = tasks.filter((task) => task.status === "done").slice(0, remainingSlots);
  return [...unfinished, ...completed];
}

function getExecutionListVisibleTasks(tasks = getExecutionListTasks()) {
  return state.executionTaskListExpanded ? tasks : getExecutionListCollapsedTasks(tasks);
}

function getExecutionListStatus(task) {
  if (!task) return "【未開始】";
  if (state.running.taskId === task.id && !state.running.isPaused) return "【対応中】";
  if (task.status === "paused") return "【再開】";
  if (task.status === "done") return "【完了】";
  return "【未開始】";
}

function getExecutionListStatusClass(task) {
  const status = getExecutionListStatus(task);
  if (status === "【対応中】") return " execution-list-status-active";
  if (status === "【再開】") return " execution-list-status-resume";
  if (status === "【完了】") return " execution-list-status-done";
  return " execution-list-status-pending";
}

function openTaskFromExecutionList(taskId) {
  const nextTaskId = String(taskId || "").trim();
  if (!nextTaskId) return;
  const task = findTask(nextTaskId);
  if (!task) return;
  if (isTomorrowPrepFinalCheckTask(task)) {
    state.running = {
      ...createRunningState(),
      taskId: task.id,
      startedAt: Date.now(),
      baseSeconds: typeof task.actualSeconds === "number" ? task.actualSeconds : 0,
      isPaused: false,
      confirmingComplete: false,
      awaitingStartSupportConfirmation: false,
      startSupportId: "",
      alertAtSeconds: 0,
      taskFinishNotifyAtMs: null,
      nextAlertKind: "task-finish",
      alerting: false,
      lastAlertTarget: null
    };
    if (state.phase !== "execution") {
      changePhase("execution");
    } else {
      renderExecution();
    }
    return;
  }
  if (task.status === "done") return;
  if (state.running.taskId === nextTaskId && !state.running.isPaused) {
    changePhase("execution");
    return;
  }
  startTask(nextTaskId);
}

function renderExecutionTaskList() {
  const tasks = getExecutionListTasks();
  const collapsedTasks = getExecutionListCollapsedTasks(tasks);
  const visibleTasks = getExecutionListVisibleTasks(tasks);
  const hasHiddenTasks = tasks.length > collapsedTasks.length;

  renderScreen(`
    <div id="executionListArea"></div>
  `);

  const area = document.getElementById("executionListArea");
  if (!area) return;

  if (tasks.length === 0) {
    area.innerHTML = `<p class="notice warn">今日のタスクはありません。</p>`;
  } else {
    area.innerHTML = `
      <ul class="task-list execution-list" id="executionTaskList"></ul>
      ${hasHiddenTasks ? `<div class="home-task-more-row"><button id="toggleExecutionTaskListBtn" class="btn-quiet" type="button">${state.executionTaskListExpanded ? "折りたたむ" : "すべて見る"}</button></div>` : ""}
    `;

    const list = document.getElementById("executionTaskList");
    visibleTasks.forEach((task) => {
      const status = getExecutionListStatus(task);
      const clickable = task.status !== "done" || isTomorrowPrepFinalCheckTask(task);
      const detail = String(task.content || "").trim();
      const li = document.createElement("li");
      li.className = `task-card execution-list-card${clickable ? " selectable-card" : " execution-list-card-done"}`;
      li.dataset.taskId = task.id;
      if (clickable) {
        li.setAttribute("role", "button");
        li.setAttribute("tabindex", "0");
      } else {
        li.setAttribute("aria-disabled", "true");
      }
      li.innerHTML = `
        <div class="execution-list-line1">
          <div class="execution-list-head">
            <p class="execution-list-status${getExecutionListStatusClass(task)}">${escapeHtml(status)}</p>
            <h3>${escapeHtml(task.name)}</h3>
          </div>
          <p class="execution-list-meta">予定${task.plannedMinutes}分　実績${escapeHtml(getHomeActualText(task))}</p>
        </div>
        ${detail ? `<p class="execution-list-detail">内容：　${escapeHtml(detail)}</p>` : ""}
      `;
      list?.appendChild(li);
    });

    list?.querySelectorAll("li[data-task-id][role='button']").forEach((card) => {
      card.addEventListener("click", () => openTaskFromExecutionList(card.dataset.taskId));
      card.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        openTaskFromExecutionList(card.dataset.taskId);
      });
    });

    document.getElementById("toggleExecutionTaskListBtn")?.addEventListener("click", () => {
      state.executionTaskListExpanded = !state.executionTaskListExpanded;
      saveState();
      renderExecutionTaskList();
    });
  }

  const checklistSectionHtml = renderExecutionSubmissionChecklistSection();
  if (checklistSectionHtml) {
    area.insertAdjacentHTML("beforeend", checklistSectionHtml);
    area.querySelectorAll("button[data-open-submission-checklist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetType = String(btn.getAttribute("data-submission-target-type") || "");
        const targetId = String(btn.getAttribute("data-submission-target-id") || "");
        if (!targetType || !targetId) return;
        openSubmissionChecklistTarget(targetType, targetId, "executionList");
      });
    });
  }
}

function getExecutionSelectableTasks() {
  // Keep existing order behavior and only limit visible cards for execution selection.
  const candidates = getExecutionVisibleTasks().filter((task) => isTaskExecutionCandidate(task));
  return candidates.slice(0, EXECUTION_SELECT_LIMIT);
}

function isTomorrowPrepFinalCheckTask(task) {
  return !!task && String(task.name || "").trim() === TOMORROW_PREP_FINAL_CHECK_TASK_NAME;
}

function getTomorrowPrepTargetDateKey(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  return addDaysToDateKey(normalizedDateKey, 1);
}

function finalizeTomorrowPrepFinalCheckCompletion() {
  const task = getRunningTask();
  if (!task || !isTomorrowPrepFinalCheckTask(task)) return;

  const wasDone = task.status === "done";
  const checkDateKey = getTomorrowPrepTargetDateKey();
  const completedAt = Date.now();
  touchCheckTiming(checkDateKey, "tomorrowPrep", completedAt);
  touchCheckTiming(checkDateKey, "tomorrowPrepSchoolPrep", completedAt);
  if (!wasDone) {
    task.actualSeconds = Math.max(0, Number(getRunningElapsedSeconds()) || 0);
    task.status = "done";
    appendHistoryEvent({
      category: "task",
      type: HISTORY_EVENT_TYPE_TASK_COMPLETED,
      taskId: task.id,
      taskNameSnapshot: task.name
    });
  }

  finalizeCheckTiming(checkDateKey, "tomorrowPrep", completedAt);
  finalizeCheckTiming(checkDateKey, "tomorrowPrepSchoolPrep", completedAt);
  state.running = createRunningState();
  saveState();
  renderExecution();
}

function getTomorrowPrepScheduleForDate(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const weekdayKey = getWeekdayKeyByDateKey(normalizedDateKey);
  const rawItems = Array.isArray(TOMORROW_PREP_SCHEDULE_BY_WEEKDAY[weekdayKey])
    ? TOMORROW_PREP_SCHEDULE_BY_WEEKDAY[weekdayKey]
    : [];
  const seen = new Set();
  return rawItems.filter((item) => {
    const label = String(item || "").trim();
    if (!label || seen.has(label)) return false;
    seen.add(label);
    return true;
  });
}

function getTomorrowPrepCheckMap(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const raw = state.specialTaskChecksByDate?.[normalizedDateKey] || {};
  const out = {};
  Object.entries(raw).forEach(([key, value]) => {
    if (typeof key === "string" && key.trim()) {
      out[key] = typeof value === "boolean" ? value : String(value ?? "");
    }
  });
  return out;
}

function getTomorrowPrepItemState(checkMap, itemKey) {
  const value = checkMap[itemKey];
  if (value === "done" || value === "not-needed" || value === "pending") return value;
  return value === true ? "done" : "pending";
}

function getNextTomorrowPrepItemState(itemState) {
  const stateOrder = ["pending", "done", "not-needed"];
  const currentIndex = stateOrder.indexOf(itemState);
  return stateOrder[(currentIndex + 1) % stateOrder.length];
}

function formatTomorrowPrepSubjectGroups(items) {
  const itemsBySubject = new Map();
  items.forEach(({ subject, label }) => {
    if (!itemsBySubject.has(subject)) itemsBySubject.set(subject, []);
    itemsBySubject.get(subject).push(label);
  });
  return Array.from(itemsBySubject, ([subject, labels]) => {
    const itemSummary = labels.length === TOMORROW_PREP_CHECK_ITEM_LABELS.length
      ? `全${TOMORROW_PREP_CHECK_ITEM_LABELS.length}項目`
      : labels.join("・");
    return `${subject}（${itemSummary}）`;
  }).join("、");
}

function buildTomorrowPrepSchoolPrepSummary(items) {
  const pendingItems = items.filter((item) => item.status === "pending");
  const doneCount = items.filter((item) => item.status === "done").length;
  const unnecessaryItems = items.filter((item) => item.status === "not-needed");
  const unnecessaryCount = unnecessaryItems.length;
  const requiredCount = items.length - unnecessaryCount;
  const summary = requiredCount === 0
    ? "全項目不要"
    : `${doneCount}/${requiredCount}${pendingItems.length === 0 ? " ○" : ""}`;
  const detail = [];
  if (pendingItems.length > 0) {
    detail.push(`未確認：${formatTomorrowPrepSubjectGroups(pendingItems)}`);
  }
  if (unnecessaryCount > 0) {
    detail.push(`不要：${formatTomorrowPrepSubjectGroups(unnecessaryItems)}`);
  }
  return { summary, detail, unnecessaryCount };
}

function isJapaneseHolidayDateKey(dateKey) {
  const match = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();

  const fixedHolidays = [
    [1, 1], [1, 2], [1, 3],
    [2, 11],
    [4, 29],
    [5, 3], [5, 4], [5, 5],
    [7, 20],
    [8, 11],
    [9, 15],
    [11, 3], [11, 23],
    [12, 23]
  ];
  if (fixedHolidays.some(([m, d]) => m === month && d === day)) return true;

  const monthDayMap = {
    1: { type: "monday", index: 2 },
    2: { type: "none" },
    3: { type: "spring" },
    4: { type: "none" },
    5: { type: "none" },
    6: { type: "none" },
    7: { type: "monday", index: 3 },
    8: { type: "none" },
    9: { type: "monday", index: 3 },
    10: { type: "monday", index: 2 },
    11: { type: "none" },
    12: { type: "none" }
  };

  const monthRule = monthDayMap[month];
  if (monthRule && monthRule.type === "monday") {
    const weekStart = new Date(Date.UTC(year, month - 1, 1));
    const firstWeekday = weekStart.getUTCDay();
    const offset = (8 - firstWeekday) % 7;
    const targetDay = 1 + offset + (monthRule.index - 1) * 7;
    if (day === targetDay) return true;
  }

  if (month === 3) {
    const springEquinox = {
      2025: 20,
      2026: 20,
      2027: 21
    };
    if (springEquinox[year] && day === springEquinox[year]) return true;
  }

  if (month === 9) {
    const autumnEquinox = {
      2025: 23,
      2026: 23,
      2027: 22
    };
    if (autumnEquinox[year] && day === autumnEquinox[year]) return true;
  }

  if (weekday === 0) {
    const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
    const nextKey = `${nextDate.getUTCFullYear()}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}-${String(nextDate.getUTCDate()).padStart(2, "0")}`;
    if (isJapaneseHolidayDateKey(nextKey)) {
      return true;
    }
  }

  return false;
}

function setTomorrowPrepCheck(dateKey, key, value) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  if (!normalizedDateKey) return;
  if (!state.specialTaskChecksByDate || typeof state.specialTaskChecksByDate !== "object") {
    state.specialTaskChecksByDate = {};
  }
  const safeKey = String(key || "").trim();
  if (!safeKey) return;
  if (!state.specialTaskChecksByDate[normalizedDateKey] || typeof state.specialTaskChecksByDate[normalizedDateKey] !== "object") {
    state.specialTaskChecksByDate[normalizedDateKey] = {};
  }

  if (safeKey === "clubActivity") {
    const nextValue = value === "club-ready" || value === "club-none" ? value : "";
    if (!nextValue) {
      delete state.specialTaskChecksByDate[normalizedDateKey][safeKey];
    } else {
      state.specialTaskChecksByDate[normalizedDateKey][safeKey] = nextValue;
    }
    touchCheckTiming(normalizedDateKey, "tomorrowPrep", Date.now());
    saveState();
    return;
  }

  if (safeKey.startsWith("subject:")) {
    const nextState = ["pending", "done", "not-needed"].includes(value) ? value : "pending";
    state.specialTaskChecksByDate[normalizedDateKey][safeKey] = nextState;
    touchCheckTiming(normalizedDateKey, "tomorrowPrepSchoolPrep", Date.now());
    saveState();
    return;
  }

  state.specialTaskChecksByDate[normalizedDateKey][safeKey] = Boolean(value);
  touchCheckTiming(normalizedDateKey, "tomorrowPrepSchoolPrep", Date.now());
  saveState();
}

function renderTomorrowPrepFinalCheckScreen() {
  const targetDateKey = getTomorrowPrepTargetDateKey();
  const targetDateHeading = formatHomeDateHeading(targetDateKey);
  const weekdayKey = getWeekdayKeyByDateKey(targetDateKey);
  const isSunday = weekdayKey === "sun";
  const isHoliday = isJapaneseHolidayDateKey(targetDateKey);
  const isOffDay = isSunday || isHoliday;
  const checkMap = getTomorrowPrepCheckMap(targetDateKey);
  const selectedClubActivity = String(checkMap.clubActivity || "");
  const scheduleItems = getTomorrowPrepScheduleForDate(targetDateKey);
  const subjectRows = scheduleItems.length === 0
    ? '<p class="helper">授業はありません。</p>'
    : scheduleItems.map((subject) => {
      const subjectKey = `subject:${subject}`;
      const stateButtons = TOMORROW_PREP_CHECK_ITEM_LABELS.map((label) => {
        const itemKey = `${subjectKey}:${label}`;
        const itemState = getTomorrowPrepItemState(checkMap, itemKey);
        const stateLabel = itemState === "done" ? "済" : itemState === "not-needed" ? "不要" : "未";
        return `
          <td class="tomorrow-prep-check-cell">
            <button
              type="button"
              class="tomorrow-prep-state-button is-${itemState}"
              data-tomorrow-prep-check="${escapeHtml(itemKey)}"
              data-check-state="${itemState}"
              aria-label="${escapeHtml(subject)}：${escapeHtml(label)}（${stateLabel}）"
              ${isOffDay || checkMap.specialSchedule ? "disabled" : ""}
            >${stateLabel}</button>
          </td>
        `;
      }).join("");
      return `
        <tr class="tomorrow-prep-subject-row">
          <th scope="row" class="tomorrow-prep-subject-name">${escapeHtml(subject)}</th>
          ${stateButtons}
        </tr>
      `;
    }).join("");

  const subjectTableMarkup = scheduleItems.length === 0
    ? ""
    : `
      <div class="tomorrow-prep-subject-table-wrap">
        <table class="tomorrow-prep-subject-table">
          <thead>
            <tr>
              <th class="tomorrow-prep-subject-header">科目</th>
              <th>ノート</th>
              <th>教科書・用具</th>
              <th>提出物</th>
            </tr>
          </thead>
          <tbody>
            ${subjectRows}
          </tbody>
        </table>
      </div>
    `;

  beginCheckTiming(targetDateKey, "tomorrowPrep", Date.now());
  beginCheckTiming(targetDateKey, "tomorrowPrepSchoolPrep", Date.now());

  renderScreen(`
    <h2>夜の最終確認（声出しチェック）</h2>
    <div class="task-form-box">
      <div class="form-stack">
        <label class="option-item"><input type="checkbox" data-tomorrow-prep-check="medicine" ${checkMap.medicine ? "checked" : ""} /><span>舌下・ココア・カプセルを済ませたことの報告</span></label>
        <div>
          <p class="legend">【翌日の学校準備（${escapeHtml(targetDateHeading)}）】</p>
        </div>
        ${isOffDay ? '<p class="legend">明日は日曜日（または祝日）です</p>' : `
          <label class="option-item"><input type="checkbox" data-tomorrow-prep-check="specialSchedule" ${checkMap.specialSchedule ? "checked" : ""} /><span>特殊な時間割又は休み</span></label>
          <div class="subject-check-list ${isOffDay || checkMap.specialSchedule ? "is-disabled" : ""}">
            ${subjectTableMarkup}
          </div>
        `}
        <label class="option-item"><input type="checkbox" data-tomorrow-prep-check="calendarCheck" ${checkMap.calendarCheck ? "checked" : ""} /><span>黒ノート・カレンダーを見て「明日のやることの確認」</span></label>
        <div>
          <p class="legend">明日の部活動</p>
        </div>
        <div class="option-group tomorrow-prep-club-options">
          <label class="option-item tomorrow-prep-club-option"><input type="radio" name="tomorrowPrepClubActivity" data-tomorrow-prep-check="clubActivity" value="club-ready" ${selectedClubActivity === "club-ready" ? "checked" : ""} /><span>部活あり・準備済（物理チェッカーで確認）</span></label>
          <label class="option-item tomorrow-prep-club-option"><input type="radio" name="tomorrowPrepClubActivity" data-tomorrow-prep-check="clubActivity" value="club-none" ${selectedClubActivity === "club-none" ? "checked" : ""} /><span>部活なし</span></label>
        </div>
      </div>
      <div class="btn-row compact-stack">
        <button id="tomorrowPrepCompleteBtn" class="btn-main" type="button">声出し確認完了</button>
      </div>
    </div>
  `);

  document.querySelectorAll("button[data-tomorrow-prep-check^='subject:']").forEach((button) => {
    button.addEventListener("click", (event) => {
      const key = String(event.currentTarget.getAttribute("data-tomorrow-prep-check") || "").trim();
      if (!key.startsWith("subject:")) return;
      const targetDateKey = getTomorrowPrepTargetDateKey();
      const currentState = getTomorrowPrepItemState(getTomorrowPrepCheckMap(targetDateKey), key);
      const nextState = getNextTomorrowPrepItemState(currentState);
      const stateLabels = { pending: "未", done: "済", "not-needed": "不要" };

      setTomorrowPrepCheck(targetDateKey, key, nextState);
      event.currentTarget.dataset.checkState = nextState;
      event.currentTarget.classList.remove("is-pending", "is-done", "is-not-needed");
      event.currentTarget.classList.add(`is-${nextState}`);
      event.currentTarget.textContent = stateLabels[nextState];
      event.currentTarget.setAttribute("aria-label", `${key.slice("subject:".length).replace(":", "：")}（${stateLabels[nextState]}）`);
      touchCheckTiming(targetDateKey, "tomorrowPrep", Date.now());
    });
  });

  document.querySelectorAll("input[data-tomorrow-prep-check]").forEach((input) => {
    input.addEventListener("change", (event) => {
      const key = String(event.target.getAttribute("data-tomorrow-prep-check") || "").trim();
      if (!key) return;
      const targetDateKey = getTomorrowPrepTargetDateKey();
      if (key === "clubActivity") {
        const nextValue = String(event.target.value || "").trim();
        setTomorrowPrepCheck(targetDateKey, key, nextValue);
        touchCheckTiming(targetDateKey, "tomorrowPrep", Date.now());
        return;
      }

      const checked = Boolean(event.target.checked);
      setTomorrowPrepCheck(targetDateKey, key, checked);
      if (key === "medicine" || key === "calendarCheck") {
        touchCheckTiming(targetDateKey, "tomorrowPrepSchoolPrep", Date.now());
      }
      touchCheckTiming(targetDateKey, "tomorrowPrep", Date.now());

      if (key === "specialSchedule") {
        const shouldDisable = checked || isOffDay;
        document.querySelector(".subject-check-list")?.classList.toggle("is-disabled", shouldDisable);
        document.querySelectorAll("button[data-tomorrow-prep-check^='subject:']").forEach((subjectInput) => {
          const subjectKey = String(subjectInput.getAttribute("data-tomorrow-prep-check") || "");
          if (subjectKey.startsWith("subject:") && subjectKey.includes(":")) {
            subjectInput.disabled = shouldDisable;
          }
        });
      }
    });
  });

  document.getElementById("tomorrowPrepCompleteBtn")?.addEventListener("click", () => {
    const task = getRunningTask();
    if (!task || !isTomorrowPrepFinalCheckTask(task)) return;
    touchCheckTiming(targetDateKey, "tomorrowPrep", Date.now());
    touchCheckTiming(targetDateKey, "tomorrowPrepSchoolPrep", Date.now());
    if (task.status === "done") {
      finalizeTomorrowPrepFinalCheckCompletion();
      return;
    }
    openTaskCompleteConfirmDialog();
  });
}

function renderExecution() {
  const runningTask = getRunningTask();
  if (runningTask && isTomorrowPrepFinalCheckTask(runningTask)) {
    renderTomorrowPrepFinalCheckScreen();
    return;
  }

  const candidates = getExecutionVisibleTasks().filter((task) => isTaskExecutionCandidate(task));
  const selectableTasks = state.executionTaskListExpanded
    ? candidates
    : getExecutionSelectableTasks();

  renderScreen(`
    <h2>タスク実行</h2>
    <h2>今やることを選んでください</h2>
    <div id="runArea"></div>
    <hr class="sep" />
  `);

  const runArea = document.getElementById("runArea");

  if (runningTask && !state.running.isPaused) {
    if (state.running.alertAtSeconds == null) {
      state.running.alertAtSeconds = runningTask.plannedMinutes * 60;
    }

    const elapsed = getRunningElapsedSeconds();
    checkOverrunNotification(elapsed);

    runArea.innerHTML = `
      <div class="timer-box">
        ${renderExecutionContinueModeNotice(runningTask)}
        <p class="helper">実行中</p>
        <h3>${escapeHtml(runningTask.name)}</h3>
        <p class="planned-time-row">予定時間: ${runningTask.plannedMinutes}分</p>
        <div class="task-content-row helper"><span class="task-content-label">内容：</span><span class="task-content-text">${escapeHtml(runningTask.content)}</span></div>
        <div class="elapsed-status-row">
          <p class="elapsed" id="elapsedLabel">${formatElapsedSmart(elapsed)}</p>
        </div>
        ${renderExecutionCompleteControls()}
      </div>
    `;

    bindExecutionButtons();

    tickTimer = setInterval(() => {
      const sec = getRunningElapsedSeconds();
      updateRunningElapsedLabels(sec);
      checkOverrunNotification(sec);
      saveState();
    }, 1000);
  } else if (candidates.length > 0) {
    runArea.innerHTML = `
      <ul class="task-list" id="selectList"></ul>
      ${candidates.length > EXECUTION_SELECT_LIMIT ? `<div class="home-task-more-row"><button id="toggleExecutionTaskListBtn" class="btn-quiet" type="button">${state.executionTaskListExpanded ? "折りたたむ" : `すべて見る（全${candidates.length}件）`}</button></div>` : ""}
      <p class="notice info">開始したいタスクを選んでください。中断中は「再開」で続きから計測します。</p>
    `;
    const list = document.getElementById("selectList");
    selectableTasks.forEach((task) => {
      const isPaused = task.status === "paused";
      const actionLabel = isPaused ? "再開" : "開始";
      const statusChip = isPaused ? '<span class="status-chip">中断中</span>' : "";
      const li = document.createElement("li");
      li.className = "task-card selectable-card";
      li.dataset.taskId = task.id;
      li.setAttribute("role", "button");
      li.setAttribute("tabindex", "0");
      li.innerHTML = `<h3>${escapeHtml(task.name)} ${statusChip}</h3><p>予定時間: ${task.plannedMinutes}分</p><div class="task-content-row helper"><span class="task-content-label">内容：</span><span class="task-content-text">${escapeHtml(task.content)}</span></div><div class="btn-row compact-stack"><button type="button" class="btn-sub execution-select-btn" data-task-id="${escapeHtml(task.id)}">${actionLabel}</button></div>`;
      list.appendChild(li);
    });
    list.querySelectorAll("li[data-task-id]").forEach((card) => {
      card.addEventListener("click", () => startTask(card.dataset.taskId));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startTask(card.dataset.taskId);
        }
      });
    });
    list.querySelectorAll("button.execution-select-btn[data-task-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        startTask(btn.dataset.taskId);
      });
    });

    document.getElementById("toggleExecutionTaskListBtn")?.addEventListener("click", () => {
      state.executionTaskListExpanded = !state.executionTaskListExpanded;
      saveState();
      renderExecution();
    });
  } else {
    state.executionTaskListExpanded = false;
    runArea.innerHTML = `<p class="notice warn">未完了タスクはありません。</p>`;
  }

  const checklistSectionHtml = renderExecutionSubmissionChecklistSection();
  if (checklistSectionHtml) {
    runArea.insertAdjacentHTML("beforeend", checklistSectionHtml);
    runArea.querySelectorAll("button[data-open-submission-checklist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetType = String(btn.getAttribute("data-submission-target-type") || "");
        const targetId = String(btn.getAttribute("data-submission-target-id") || "");
        if (!targetType || !targetId) return;
        openSubmissionChecklistTarget(targetType, targetId, "execution");
      });
    });
  }

}

function updateRunningElapsedLabels(seconds) {
  const text = formatElapsedSmart(seconds);
  const mainLabel = document.getElementById("elapsedLabel");
  if (mainLabel) mainLabel.textContent = text;
  const supportLabel = document.getElementById("startSupportElapsedLabel");
  if (supportLabel) supportLabel.textContent = text;
  const statusTime = document.getElementById("executionStatusTime");
  if (statusTime) statusTime.textContent = text;
}

function renderExecutionCompleteControls() {
  if (isRunningTaskInContinueMode()) return "";
  if (state.running.alerting) return "";
  return `
    <div class="btn-row split compact-stack execution-main-actions">
      <button id="completeBtn" class="btn-ok" type="button">完了</button>
      <button id="interruptBtn" class="btn-quiet" type="button">中断</button>
    </div>
  `;
}

function renderExecutionContinueModeNotice(task) {
  if (!isRunningTaskInContinueMode()) return "";
  return `
    <div class="notice warn continue-running-notice">
      <p>🟡 もう少し続けています</p>
      <p>${escapeHtml(buildRunningReminderTaskLabel(task))}</p>
      <div class="btn-row split compact-stack">
        <button id="continueModeCompleteBtn" class="btn-ok" type="button">完了</button>
        <button id="continueModeInterruptBtn" class="btn-quiet" type="button">中断</button>
      </div>
    </div>
  `;
}

function clearExecutionConfirmStates() {
  state.running.confirmingComplete = false;
}

function bindExecutionButtons() {
  document.getElementById("completeBtn")?.addEventListener("click", openTaskCompleteConfirmDialog);
  document.getElementById("interruptBtn")?.addEventListener("click", interruptRunningTask);
  document.getElementById("continueModeCompleteBtn")?.addEventListener("click", openTaskCompleteConfirmDialog);
  document.getElementById("continueModeInterruptBtn")?.addEventListener("click", interruptRunningTask);
}

function checkOverrunNotification(elapsed) {
  const target = state.running.alertAtSeconds;
  if (target == null) return;
  if (elapsed >= target) {
    const willTrigger = state.running.lastAlertTarget !== target;
    console.log("[OverrunCheck] elapsed/target/last/willTrigger", elapsed, target, state.running.lastAlertTarget, willTrigger);
  }
  if (elapsed >= target && state.running.lastAlertTarget !== target) {
    state.running.alerting = true;
    state.running.lastAlertTarget = target;
    console.log("[OverrunNotify] local-notification driven alert path", { elapsed, target });
    saveState();
    requestPassiveRender();
  }
}

async function ensureNotificationAudioReady(fromUserAction = false) {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) {
    console.error("[Audio] AudioContext is not supported on this browser.");
    return null;
  }

  if (!notificationAudioCtx) {
    try {
      notificationAudioCtx = new AudioCtor();
      console.log("[Audio] AudioContext created", notificationAudioCtx.state);
    } catch (error) {
      console.error("[Audio] Failed to create AudioContext", error);
      return null;
    }
  }

  if (notificationAudioCtx.state === "suspended" && fromUserAction) {
    try {
      await notificationAudioCtx.resume();
      console.log("[Audio] AudioContext resumed by user action");
    } catch (error) {
      if (fromUserAction) {
        console.error("[Audio] Failed to resume AudioContext", error);
      }
    }
  }

  return notificationAudioCtx;
}

function getAlertTonePreset(toneType = "type1") {
  if (toneType === "type2") return { kind: "alarm", oscType: "square", frequencies: [900.0, 1150.0] };
  if (toneType === "type3") return { kind: "bird", oscType: "triangle", frequency: 1500.0 };
  if (toneType === "type4") return { kind: "klaxon", oscType: "sawtooth", frequencies: [440.0, 554.4] };
  if (toneType === "type5") return { kind: "buzzer", oscType: "square", frequency: 220.0 };
  return { kind: "single", oscType: "square", frequency: 1046.5 };
}

function playNotificationSound(options = {}) {
  if (!notificationAudioCtx) {
    console.error("[Audio] Notification sound skipped because AudioContext is not initialized.");
    return;
  }

  if (notificationAudioCtx.state !== "running") {
    console.error("[Audio] Notification sound skipped because AudioContext is not running.", notificationAudioCtx.state);
    return;
  }

  try {
    const volumeInput = Number(options.overrideVolume);
    const volume = Number.isFinite(volumeInput) ? Math.min(10, Math.max(1, Math.round(volumeInput))) : 5;
    const peakGain = 0.06 + volume * 0.07;
    const tone = getAlertTonePreset(String(options.overrideToneType || "type1"));
    const durationInput = Number(options.overrideDurationSeconds);
    const durationSeconds = Number.isFinite(durationInput)
      ? Math.min(10, Math.max(0.2, durationInput))
      : tone.kind === "single"
        ? 5
        : 0.25;
    const now = notificationAudioCtx.currentTime;

    if (tone.kind === "pattern") {
      const notes = Array.isArray(tone.frequencies) ? tone.frequencies : [1046.5];
      const step = Math.max(0.12, durationSeconds / notes.length);
      notes.forEach((freq, idx) => {
        const start = now + idx * step;
        const osc = notificationAudioCtx.createOscillator();
        const gain = notificationAudioCtx.createGain();
        osc.type = tone.oscType;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.8, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.08, step - 0.02));
        osc.connect(gain);
        gain.connect(notificationAudioCtx.destination);
        osc.start(start);
        osc.stop(start + Math.max(0.08, step - 0.01));
      });
      return;
    }

    if (tone.kind === "alarm") {
      const notes = Array.isArray(tone.frequencies) ? tone.frequencies : [900.0, 1150.0];
      const half = Math.max(0.08, durationSeconds / Math.max(2, notes.length * 2));
      for (let t = 0; t < durationSeconds; t += half) {
        const idx = Math.floor(t / half) % notes.length;
        const start = now + t;
        const stop = Math.min(now + durationSeconds, start + half);
        const osc = notificationAudioCtx.createOscillator();
        const gain = notificationAudioCtx.createGain();
        osc.type = tone.oscType;
        osc.frequency.setValueAtTime(notes[idx], start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, stop);
        osc.connect(gain);
        gain.connect(notificationAudioCtx.destination);
        osc.start(start);
        osc.stop(stop);
      }
      return;
    }

    if (tone.kind === "bird") {
      const chirpLen = 0.14;
      for (let t = 0; t < durationSeconds; t += 0.2) {
        const start = now + t;
        const end = Math.min(now + durationSeconds, start + chirpLen);
        const osc = notificationAudioCtx.createOscillator();
        const gain = notificationAudioCtx.createGain();
        osc.type = tone.oscType;
        osc.frequency.setValueAtTime(tone.frequency * 0.75, start);
        osc.frequency.exponentialRampToValueAtTime(tone.frequency * 1.45, end);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.7, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        osc.connect(gain);
        gain.connect(notificationAudioCtx.destination);
        osc.start(start);
        osc.stop(end);
      }
      return;
    }

    if (tone.kind === "klaxon") {
      const notes = Array.isArray(tone.frequencies) ? tone.frequencies : [440.0, 554.4];
      const period = 0.18;
      const osc = notificationAudioCtx.createOscillator();
      const gain = notificationAudioCtx.createGain();
      osc.type = tone.oscType;
      for (let t = 0; t < durationSeconds; t += period) {
        const idx = Math.floor(t / period) % notes.length;
        osc.frequency.setValueAtTime(notes[idx], now + t);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain * 0.85, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
      osc.connect(gain);
      gain.connect(notificationAudioCtx.destination);
      osc.start(now);
      osc.stop(now + durationSeconds);
      return;
    }

    if (tone.kind === "buzzer") {
      const osc = notificationAudioCtx.createOscillator();
      const gain = notificationAudioCtx.createGain();
      osc.type = tone.oscType;
      osc.frequency.setValueAtTime(tone.frequency, now);
      const pulse = 0.1;
      for (let t = 0; t < durationSeconds; t += pulse) {
        const on = now + t;
        const off = Math.min(now + durationSeconds, on + pulse * 0.55);
        gain.gain.setValueAtTime(0.0001, on);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.95, on + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, off);
      }
      osc.connect(gain);
      gain.connect(notificationAudioCtx.destination);
      osc.start(now);
      osc.stop(now + durationSeconds);
      return;
    }

    if (tone.kind === "bell") {
      const baseOsc = notificationAudioCtx.createOscillator();
      const harmOsc = notificationAudioCtx.createOscillator();
      const gain = notificationAudioCtx.createGain();
      baseOsc.type = tone.oscType;
      harmOsc.type = "triangle";
      baseOsc.frequency.setValueAtTime(tone.frequency, now);
      harmOsc.frequency.setValueAtTime(tone.frequency * 2, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain * 0.75, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
      baseOsc.connect(gain);
      harmOsc.connect(gain);
      gain.connect(notificationAudioCtx.destination);
      baseOsc.start(now);
      harmOsc.start(now);
      baseOsc.stop(now + durationSeconds);
      harmOsc.stop(now + durationSeconds);
      return;
    }

    const beepInterval = 0.18;
    const beepLength = 0.06;
    for (let t = 0; t < durationSeconds; t += beepInterval) {
      const start = now + t;
      const stop = Math.min(now + durationSeconds, start + beepLength);
      const osc = notificationAudioCtx.createOscillator();
      const gain = notificationAudioCtx.createGain();
      osc.type = tone.oscType;
      osc.frequency.setValueAtTime(tone.frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);
      osc.connect(gain);
      gain.connect(notificationAudioCtx.destination);
      osc.start(start);
      osc.stop(stop);
    }
  } catch (error) {
    console.error("[Audio] Failed to play notification sound", error);
  }
}

function runVibrationFeedback(stage = "first") {
  try {
    if (!("vibrate" in navigator)) {
      console.log("[Vibrate] navigator.vibrate is not available.");
      return;
    }
    const pattern = [0, 500, 300, 500, 300, 500, 300, 500, 300, 500, 300, 500];
    const result = navigator.vibrate(pattern);
    console.log("[Vibrate] navigator.vibrate result:", result);
  } catch (error) {
    console.error("[Vibrate] Failed to vibrate", error);
  }
}

function triggerAlertFeedback(stage = "first", options = {}) {
  playNotificationSound(options);
  runVibrationFeedback(stage);
}

function getCurrentAlertScheduleKey() {
  const task = getRunningTask();
  if (!task) return "";
  const target = Number(state.running?.alertAtSeconds);
  if (!Number.isFinite(target)) return "";
  return `${task.id}:${target}`;
}

function clearSecondAlertReservation() {
  if (secondAlertTimeoutId != null) {
    clearTimeout(secondAlertTimeoutId);
    secondAlertTimeoutId = null;
  }
  secondAlertScheduledKey = "";
}

function stopSecondAlertSoundNow() {
  secondAlertActiveOscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch (_) {
      // Oscillator may already be stopped.
    }
  });
  secondAlertActiveOscillators = [];
  secondAlertActiveGains.forEach((gain) => {
    try {
      gain.disconnect();
    } catch (_) {
      // Gain may already be disconnected.
    }
  });
  secondAlertActiveGains = [];
}

function cancelSecondAlertFollowup() {
  clearSecondAlertReservation();
  stopSecondAlertSoundNow();
}

function scheduleSecondAlertFollowup() {
  const scheduleKey = getCurrentAlertScheduleKey();
  if (!scheduleKey) return;
  if (secondAlertTimeoutId != null && secondAlertScheduledKey === scheduleKey) return;

  cancelSecondAlertFollowup();
  secondAlertScheduledKey = scheduleKey;
  secondAlertTimeoutId = setTimeout(() => {
    secondAlertTimeoutId = null;
    if (getCurrentAlertScheduleKey() !== scheduleKey) return;
    triggerSecondAlertFeedback();
  }, SECOND_ALERT_DELAY_MS);
}

function triggerSecondAlertFeedback() {
  if (!notificationAudioCtx || notificationAudioCtx.state !== "running") return;

  stopSecondAlertSoundNow();
  const now = notificationAudioCtx.currentTime;
  const interval = 0.08;
  const beepLength = 0.045;
  const cycle = 0.9;
  const gainPeak = 0.55;

  for (let t = 0; t < SECOND_ALERT_DURATION_SECONDS; t += interval) {
    const cyclePos = t % cycle;
    const inBurst = cyclePos < 0.32 || (cyclePos >= 0.45 && cyclePos < 0.77);
    if (!inBurst) continue;

    const start = now + t;
    const stop = Math.min(now + SECOND_ALERT_DURATION_SECONDS, start + beepLength);
    const osc = notificationAudioCtx.createOscillator();
    const gain = notificationAudioCtx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(Math.floor(t / interval) % 2 === 0 ? 1320 : 1760, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(gain);
    gain.connect(notificationAudioCtx.destination);
    osc.start(start);
    osc.stop(stop);

    secondAlertActiveOscillators.push(osc);
    secondAlertActiveGains.push(gain);
  }

  runVibrationFeedback("second");
}

function startAudioWarmupFromUserAction() {
  ensureNotificationAudioReady(true).catch((error) => {
    console.error("[Audio] Warmup failed", error);
  });
}

function triggerExecutionStatusBarPulse() {
  const statusBar = document.querySelector(".execution-status-bar");
  if (!statusBar) return;
  statusBar.classList.remove("execution-status-bar-pulse");
  void statusBar.offsetWidth;
  statusBar.classList.add("execution-status-bar-pulse");
  window.setTimeout(() => {
    statusBar.classList.remove("execution-status-bar-pulse");
  }, 1800);
}

function startTask(taskId) {
  if (!canExecuteCurrentHomeTasks()) return;
  const task = findTask(taskId);
  if (!task) return;

  if (isTomorrowPrepFinalCheckTask(task)) {
    const runningTask = getRunningTask();
    if (runningTask && runningTask.id !== task.id) {
      pauseCurrentRunningTask({ navigateHome: false, recordHistory: true });
    }
    state.running = {
      ...createRunningState(),
      taskId: task.id,
      startedAt: Date.now(),
      baseSeconds: typeof task.actualSeconds === "number" ? task.actualSeconds : 0,
      isPaused: false,
      confirmingComplete: false,
      awaitingStartSupportConfirmation: false,
      startSupportId: "",
      alertAtSeconds: 0,
      taskFinishNotifyAtMs: null,
      nextAlertKind: "task-finish",
      alerting: false,
      lastAlertTarget: null
    };
    saveState();
    if (state.phase !== "execution") {
      changePhase("execution");
      return;
    }
    renderExecution();
    return;
  }

  if (!isTaskExecutionCandidate(task)) return;

  const runningTask = getRunningTask();
  if (runningTask && runningTask.id !== task.id) {
    pauseCurrentRunningTask({ navigateHome: false, recordHistory: true });
  }

  const targetTask = findTask(taskId);
  if (!targetTask || !isTaskExecutionCandidate(targetTask)) return;

  cancelSecondAlertFollowup();
  cancelTaskFinishNotification(targetTask.id);
  startAudioWarmupFromUserAction();
  const startSupportId = getActiveDailySupportId(getTodayKeyJst());
  const needsStartSupportConfirmation = startSupportId === DAILY_SUPPORT_ID_VERIFY_SECONDS_BEFORE_START;
  const actualSeconds = typeof targetTask.actualSeconds === "number" ? targetTask.actualSeconds : 0;
  const alertAtSeconds = targetTask.plannedMinutes * 60;
  const shouldLogResume = targetTask.status === "paused" || actualSeconds > 0;
  targetTask.status = "pending";
  state.running = {
    taskId,
    startedAt: Date.now(),
    baseSeconds: actualSeconds,
    isPaused: false,
    confirmingComplete: false,
    awaitingStartSupportConfirmation: needsStartSupportConfirmation,
    startSupportId: needsStartSupportConfirmation ? startSupportId : "",
    alertAtSeconds,
    taskFinishNotifyAtMs: computeTaskFinishNotifyAtMs(alertAtSeconds, actualSeconds),
    nextAlertKind: "task-finish",
    alerting: false,
    lastAlertTarget: null
  };
  appendHistoryEvent({
    category: "task",
    type: shouldLogResume ? HISTORY_EVENT_TYPE_TASK_RESUMED : HISTORY_EVENT_TYPE_TASK_STARTED,
    taskId: targetTask.id,
    taskNameSnapshot: targetTask.name
  });
  saveState();
  void scheduleTaskFinishNotificationForRunningTask(targetTask, "task-finish");
  void maybePromptTaskFinishExactAlarmPermission();
  if (state.phase !== "execution") {
    changePhase("execution");
    return;
  }
  renderExecution();
  triggerExecutionStatusBarPulse();
}

function getRunningTask() {
  if (!state.running.taskId) return null;
  return findTask(state.running.taskId);
}

function getRunningElapsedSeconds() {
  if (!state.running.taskId) return 0;
  if (!state.running.startedAt) return Math.max(0, state.running.baseSeconds || 0);
  const passed = Math.floor((Date.now() - state.running.startedAt) / 1000);
  return Math.max(0, (state.running.baseSeconds || 0) + passed);
}

function getActiveDailySupportId(dateKey = getTodayKeyJst()) {
  const normalizedDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const support = state.dailySupportByDate?.[normalizedDateKey];
  return String(support?.activeSupportId || "").trim();
}

function isStartSupportModeActiveForToday() {
  return getActiveDailySupportId(getTodayKeyJst()) === DAILY_SUPPORT_ID_VERIFY_SECONDS_BEFORE_START;
}

function activateStartSupportModeForTodayIfNeeded(actualSeconds) {
  if (!Number.isFinite(Number(actualSeconds))) return;
  if (Number(actualSeconds) >= 60) return;
  const todayKey = getTodayKeyJst();
  if (!state.dailySupportByDate || typeof state.dailySupportByDate !== "object" || Array.isArray(state.dailySupportByDate)) {
    state.dailySupportByDate = createDailySupportByDate();
  }
  if (getActiveDailySupportId(todayKey) === DAILY_SUPPORT_ID_VERIFY_SECONDS_BEFORE_START) return;
  state.dailySupportByDate[todayKey] = {
    activeSupportId: DAILY_SUPPORT_ID_VERIFY_SECONDS_BEFORE_START
  };
}

function isRunningTaskInContinueMode() {
  const task = getRunningTask();
  if (!task) return false;
  if (state.running.isPaused) return false;
  if (state.running.alerting) return false;
  return state.running.nextAlertKind === "task-recheck";
}

function isRunningTaskReminderVisible() {
  return isRunningTaskInContinueMode();
}

function buildRunningReminderTaskLabel(task) {
  if (!task) return "";
  const name = String(task.name || "").trim();
  const content = String(task.content || "").trim();
  if (!content) return name;
  return `${name}：${content}`;
}

function removeStartSupportOverlay() {
  document.getElementById("startSupportOverlay")?.remove();
}

function removeRunningAlertOverlay() {
  document.getElementById("runningAlertOverlay")?.remove();
}

function getRunningAlertTitle() {
  return state.running.nextAlertKind === "task-recheck"
    ? "まだ続いていますか？"
    : "予定時間になりました";
}

function renderTaskPriorityOverlay() {
  const runningTask = getRunningTask();
  if (!runningTask || state.running.isPaused) {
    removeStartSupportOverlay();
    removeRunningAlertOverlay();
    return;
  }

  if (state.running.alerting) {
    removeStartSupportOverlay();
    const existing = document.getElementById("runningAlertOverlay");
    const overlay = existing || document.createElement("div");
    overlay.id = "runningAlertOverlay";
    overlay.className = "app-modal-overlay medicine-overlay";
    overlay.innerHTML = `
      <div class="app-modal medicine-modal task-priority-modal" role="dialog" aria-modal="true" aria-labelledby="runningAlertTitle">
        <h3 id="runningAlertTitle">${escapeHtml(getRunningAlertTitle())}</h3>
        <p class="task-priority-label">${escapeHtml(buildRunningReminderTaskLabel(runningTask))}</p>
        <div class="btn-row triple compact-stack app-modal-actions task-priority-actions">
          <button id="runningAlertCompleteBtn" class="btn-ok" type="button">完了</button>
          <button id="runningAlertInterruptBtn" class="btn-quiet" type="button">中断</button>
          <button id="runningAlertContinueBtn" class="btn-sub" type="button">もうちょっと</button>
        </div>
      </div>
    `;
    if (!existing) {
      document.body.appendChild(overlay);
    }
    document.getElementById("runningAlertCompleteBtn")?.addEventListener("click", openTaskCompleteConfirmDialog);
    document.getElementById("runningAlertInterruptBtn")?.addEventListener("click", interruptRunningTask);
    document.getElementById("runningAlertContinueBtn")?.addEventListener("click", continueRunningTaskAfterReminder);
    return;
  }

  removeRunningAlertOverlay();
  const shouldShowStartSupport = state.running.awaitingStartSupportConfirmation
    && state.running.startSupportId === DAILY_SUPPORT_ID_VERIFY_SECONDS_BEFORE_START;
  if (!shouldShowStartSupport) {
    removeStartSupportOverlay();
    return;
  }

  const existing = document.getElementById("startSupportOverlay");
  const overlay = existing || document.createElement("div");
  overlay.id = "startSupportOverlay";
  overlay.className = "app-modal-overlay medicine-overlay";
  overlay.innerHTML = `
    <div class="app-modal medicine-modal task-priority-modal" role="dialog" aria-modal="true" aria-labelledby="startSupportTitle">
      <h3 id="startSupportTitle">🟡 今日のサポート</h3>
      <p class="task-priority-message">秒が動いたことを確認してから<br />始めてください</p>
      <p class="task-priority-caption">経過時間</p>
      <p id="startSupportElapsedLabel" class="task-priority-elapsed">${escapeHtml(formatElapsedSmart(getRunningElapsedSeconds()))}</p>
      <div class="btn-row compact-stack app-modal-actions task-priority-actions">
        <button id="confirmStartSupportBtn" class="btn-main" type="button">確認しました</button>
      </div>
    </div>
  `;
  if (!existing) {
    document.body.appendChild(overlay);
  }
  document.getElementById("confirmStartSupportBtn")?.addEventListener("click", () => {
    state.running.awaitingStartSupportConfirmation = false;
    saveState();
    if (state.phase !== "execution") {
      changePhase("execution", false);
      return;
    }
    render();
  });
}

function continueRunningTaskAfterReminder() {
  const task = getRunningTask();
  if (!task || state.running.isPaused) return;
  cancelSecondAlertFollowup();
  state.running.alerting = false;
  state.running.lastAlertTarget = null;
  state.running.alertAtSeconds = getRunningElapsedSeconds() + (20 * 60);
  state.running.taskFinishNotifyAtMs = null;
  state.running.nextAlertKind = "task-recheck";
  saveState();
  void scheduleTaskFinishNotificationForRunningTask(task, "task-recheck");
  changePhase("execution", false);
}

function showTaskCompleteConfirmDialog() {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "complete-confirm-overlay";
    overlay.innerHTML = `
      <div class="complete-confirm-card" role="dialog" aria-modal="true" aria-labelledby="completeConfirmTitle">
        <h3 id="completeConfirmTitle">完了しますか？</h3>
        <div class="btn-row split compact-stack">
          <button id="confirmTaskCompleteBtn" class="btn-ok" type="button">完了する</button>
          <button id="cancelTaskCompleteBtn" class="btn-quiet" type="button">戻る</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = (result) => {
      overlay.remove();
      resolve(result);
    };

    document.getElementById("confirmTaskCompleteBtn")?.addEventListener("click", () => close(true));
    document.getElementById("cancelTaskCompleteBtn")?.addEventListener("click", () => close(false));
  });
}

async function openTaskCompleteConfirmDialog() {
  const task = getRunningTask();
  if (task && isTomorrowPrepFinalCheckTask(task)) {
    const ok = await showTaskCompleteConfirmDialog();
    if (!ok) return;
    finalizeTomorrowPrepFinalCheckCompletion();
    return;
  }

  const ok = await showTaskCompleteConfirmDialog();
  if (!ok) return;
  finalizeTaskCompletion();
}

function pauseCurrentRunningTask(options = {}) {
  const navigateHome = options.navigateHome !== false;
  const recordHistory = options.recordHistory !== false;
  const task = getRunningTask();
  if (!task) return false;
  cancelSecondAlertFollowup();
  cancelTaskFinishNotification(task.id);
  const elapsed = Math.max(1, getRunningElapsedSeconds());
  task.actualSeconds = elapsed;
  task.status = "paused";
  if (recordHistory) {
    appendHistoryEvent({
      category: "task",
      type: HISTORY_EVENT_TYPE_TASK_PAUSED,
      taskId: task.id,
      taskNameSnapshot: task.name
    });
  }
  clearExecutionConfirmStates();
  state.running = createRunningState();
  saveState();
  if (navigateHome) {
    goHome();
  } else if (state.phase === "execution") {
    renderExecution();
  }
  return true;
}

function interruptRunningTask() {
  pauseCurrentRunningTask({ navigateHome: true, recordHistory: true });
}

function resumePausedTask(taskId = "") {
  const nextTaskId = String(taskId || "").trim();
  if (!nextTaskId) return;
  const task = findTask(nextTaskId);
  if (!task || task.status !== "paused") return;
  startTask(nextTaskId);
}

function finalizeTaskCompletion() {
  const task = getRunningTask();
  if (!task) return;
  cancelSecondAlertFollowup();
  cancelTaskFinishNotification(task.id);
  task.actualSeconds = Math.max(1, getRunningElapsedSeconds());
  task.status = "done";
  activateStartSupportModeForTodayIfNeeded(task.actualSeconds);
  appendHistoryEvent({
    category: "task",
    type: HISTORY_EVENT_TYPE_TASK_COMPLETED,
    taskId: task.id,
    taskNameSnapshot: task.name
  });
  if (task.homeworkId) {
    const linkedHomework = state.homeworkTasks.find((item) => item.id === task.homeworkId);
    if (linkedHomework) {
      updateHomeworkCompletionByStandardFlow(linkedHomework, getCurrentHomeDateKey());
    }
  }
  if (task.submissionTemplateId && !task.submissionChecklistCompleted) {
    const template = findSubmissionTemplate(task.submissionTemplateId);
    if (template && template.items.length > 0) {
      state.submissionChecklistTarget = {
        targetType: "task",
        targetId: task.id,
        returnPhase: "execution"
      };
    }
  }
  state.running = createRunningState();
  saveState();
  renderExecution();
}

function formatElapsedSmart(sec) {
  if (sec < 60) return `${sec}秒`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}分${s}秒`;
}

function formatExecutionElapsedLabel(task, elapsedSeconds) {
  const elapsed = Math.max(0, Number(elapsedSeconds) || 0);
  return formatElapsedSmart(elapsed);
}

function getActiveExtendStatusText(elapsed) {
  return "";
}

function updateActiveExtendStatusLabel(elapsed) {
  const label = document.getElementById("activeExtendStatusLabel");
  if (!label) return;
  const text = getActiveExtendStatusText(elapsed);
  label.textContent = text;
  label.classList.toggle("hidden", !text);
}

function startTodayFinishFlow() {
  cancelSecondAlertFollowup();
  if (!state.resultTargetDateKey) {
    setResultTargetDateKey(getCurrentHomeDateKey());
  }
  const runningTask = getRunningTask();
  if (runningTask) {
    pauseCurrentRunningTask({ navigateHome: false, recordHistory: true });
  }
  const executionDateKey = getCurrentHomeDateKey();
  state.review = {
    pendingIds: getTasksForDate(executionDateKey)
      .filter((task) => task.status === "pending" || task.status === "paused")
      .map((task) => task.id),
    index: 0,
    pendingAction: null,
    draftMemo: ""
  };
  changePhase("review");
}

function renderReview() {
  moveReviewCursorToPending();
  const carryoverInfo = state.review.resumeFromCarryover ? getCarryoverReviewInfo() : null;
  const task = getCurrentReviewTask();
  if (!task) {
    renderScreen(`
      <h2>${carryoverInfo ? "昨日の未完了を振り返る" : "今日は終了"}</h2>
      <p class="helper">${carryoverInfo ? `前日${escapeHtml(carryoverInfo.prevDateKey)}の未完了の見直しが終わりました。今日の予定を進めてください。` : "未完了タスクの確認が終わりました。"}</p>
      <div class="btn-row compact-stack"><button id="toResultBtn" class="btn-main" type="button">${carryoverInfo ? "今日の予定へ戻る" : "結果を見る"}</button></div>
    `);
    document.getElementById("toResultBtn").addEventListener("click", () => {
      if (carryoverInfo) {
        state.review.resumeFromCarryover = false;
        state.review.carryoverSourceDateKey = "";
        saveState();
      }
      setResultTargetDateKey(getCurrentHomeDateKey());
      changePhase("result", false);
    });
    return;
  }

  renderScreen(`
    <h2>${carryoverInfo ? "昨日の未完了を振り返る" : "今日は終了"}</h2>
    <p class="helper">${carryoverInfo ? `前日${escapeHtml(carryoverInfo.prevDateKey)}の未完了${carryoverInfo.unfinished}件を、今日の行動に落とし込みます。` : "未完了タスクを1件ずつ確認します。"}</p>
    ${carryoverInfo ? `<div class="notice warn"><p>⚠ 前日の行動を振り返って、今日の対応を決めてください。</p></div>` : ""}
    <div class="task-card">
      <h3>${escapeHtml(task.name)}</h3>
      <p>予定時間: ${task.plannedMinutes}分</p>
      <div class="task-content-row"><span class="task-content-label">内容：</span><span class="task-content-text">${escapeHtml(task.content)}</span></div>
    </div>
    <div class="btn-row triple compact-stack">
      <button id="doTodayBtn" class="btn-main" type="button">今日やる</button>
      <button id="moveTomorrowBtn" class="btn-sub" type="button">明日に回す</button>
      <button id="dropTaskBtn" class="btn-danger" type="button">不要になった</button>
    </div>
    <div id="memoPanel" class="hidden">
      <label for="reviewMemo">自由記述メモ</label>
      <textarea id="reviewMemo" placeholder="理由や状況を自由に入力"></textarea>
      <div class="btn-row compact-stack"><button id="saveReviewBtn" class="btn-main" type="button">この内容で次へ</button></div>
    </div>
  `);

  document.getElementById("doTodayBtn").addEventListener("click", () => startTask(task.id));
  document.getElementById("moveTomorrowBtn").addEventListener("click", () => showMemoPanel("deferred"));
  document.getElementById("dropTaskBtn").addEventListener("click", () => showMemoPanel("discarded"));

  if (state.review.pendingAction === "deferred" || state.review.pendingAction === "discarded") {
    showMemoPanel(state.review.pendingAction, true);
  }
}

function moveReviewCursorToPending() {
  while (state.review.index < state.review.pendingIds.length) {
    const task = findTask(state.review.pendingIds[state.review.index]);
    if (task && (task.status === "pending" || task.status === "paused")) return;
    state.review.index += 1;
  }
}

function getCurrentReviewTask() {
  return findTask(state.review.pendingIds[state.review.index]);
}

function showMemoPanel(action, restore = false) {
  state.review.pendingAction = action;
  if (!restore) state.review.draftMemo = "";
  saveState();

  const panel = document.getElementById("memoPanel");
  const memoEl = document.getElementById("reviewMemo");
  panel.classList.remove("hidden");
  memoEl.value = state.review.draftMemo || "";
  memoEl.addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.review.draftMemo = e.target.value;
    saveState();
  });

  document.getElementById("saveReviewBtn").onclick = () => {
    const task = getCurrentReviewTask();
    if (!task) return;
    task.status = action;
    task.closeAction = action;
    task.memo = memoEl.value.trim();
    if (state.review.resumeFromCarryover) {
      state.review.resumeFromCarryover = false;
      state.review.carryoverSourceDateKey = "";
    }
    state.review.index += 1;
    state.review.pendingAction = null;
    state.review.draftMemo = "";
    saveState();
    renderReview();
  };
}

function needsReturnCheck() {
  if (!hasDepartureCheckActivated()) return false;
  if (state.planTimes.returnHome === "none" || state.returnCheck.done) return false;
  const now = getNowInJst();
  const rt = getDateTimeToday(state.planTimes.returnHome);
  return rt && now >= rt;
}

function getReturnCheckReminderStatus() {
  if (!hasDepartureCheckActivated()) return "none";
  if (state.planTimes.returnHome === "none" || state.returnCheck.done) return "none";
  const returnAt = getDateTimeToday(state.planTimes.returnHome);
  if (!returnAt) return "none";

  const now = getNowInJst();
  if (now >= returnAt) return "overdue";

  const leadMs = returnAt.getTime() - now.getTime();
  if (leadMs <= 30 * 60 * 1000) return "before30";
  return "none";
}

function getReturnCheckReminderContent(status) {
  if (status === "overdue") {
    return {
      title: "帰宅時チェックが未完了です。",
      body: "帰宅が遅れそうな場合は、保護者へ連絡してください。"
    };
  }
  return {
    title: "帰宅予定時刻が近づいています。",
    body: "帰宅が遅れそうな場合は、早めに保護者へ連絡しましょう。"
  };
}

function syncReturnCheckReminderState() {
  let changed = false;
  const status = getReturnCheckReminderStatus();
  const nowMs = Date.now();
  const snoozeUntil = Number(state.returnCheck.reminderSnoozeUntil || 0);

  if (status === "none") {
    if (state.returnCheck.reminderVisible) {
      state.returnCheck.reminderVisible = false;
      changed = true;
    }
    return changed;
  }

  if (!state.returnCheck.reminderPromptTriggered) {
    state.returnCheck.reminderPromptTriggered = true;
    state.returnCheck.reminderVisible = true;
    changed = true;
  }

  if (snoozeUntil > nowMs) {
    if (state.returnCheck.reminderVisible) {
      state.returnCheck.reminderVisible = false;
      changed = true;
    }
    return changed;
  }

  if (state.returnCheck.reminderDeferred && state.phase === "home" && !state.returnCheck.reminderVisible) {
    state.returnCheck.reminderVisible = true;
    changed = true;
  }

  return changed;
}

function getCurrentJstTimeLabel() {
  const now = getNowInJst();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function removeMedicineReminderOverlay() {
  document.getElementById("medicineReminderOverlay")?.remove();
}

function applyMedicineDoseStatus(type, done) {
  const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  const target = type === MEDICINE_TYPE_RED ? reminder.red : reminder.blue;
  const wasDone = Boolean(target.done);
  target.done = Boolean(done);
  target.doneAt = done ? getCurrentJstTimeLabel() : "";

  if (!wasDone && done) {
    appendHistoryEvent({
      category: "check",
      type: type === MEDICINE_TYPE_RED
        ? HISTORY_EVENT_TYPE_MEDICINE_RED_COMPLETED
        : HISTORY_EVENT_TYPE_MEDICINE_BLUE_COMPLETED
    });
  }

  const pendingTypes = getPendingMedicineTypes(reminder);
  if (pendingTypes.length === 0) {
    reminder.snoozeUntil = 0;
    reminder.forceOpen = true;
  } else {
    reminder.snoozeUntil = 0;
    reminder.forceOpen = false;
  }

  state.medicineReminder = reminder;
  saveState();
  requestMedicineReminderNotificationRefresh();
  render();
}

function snoozeMedicineReminder() {
  const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  reminder.snoozeUntil = getNowInJst().getTime() + (15 * 60 * 1000);
  reminder.forceOpen = false;
  state.medicineReminder = reminder;
  saveState();
  requestMedicineReminderNotificationRefresh();
  render();
}

function renderMedicineReminderOverlay() {
  const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  state.medicineReminder = reminder;

  if (!shouldShowMedicineReminderOverlayNow()) {
    removeMedicineReminderOverlay();
    return;
  }

  const allDone = isMedicineDoneAll(reminder);
  const existing = document.getElementById("medicineReminderOverlay");
  const overlay = existing || document.createElement("div");
  overlay.id = "medicineReminderOverlay";
  overlay.className = "app-modal-overlay medicine-overlay";

  overlay.innerHTML = `
    <div class="app-modal medicine-modal" role="dialog" aria-modal="true" aria-labelledby="medicineReminderTitle">
      <h3 id="medicineReminderTitle">💊 薬を飲みましたか？</h3>
      <p class="medicine-modal-sub">毎日18:00から確認します。両方完了するまで15分おきにお知らせします。</p>
      <div class="medicine-dose-grid">
        <div class="medicine-dose-card medicine-dose-blue">
          <p class="medicine-dose-title">青の薬</p>
          <p class="medicine-dose-status">${reminder.blue.done ? `完了（${escapeHtml(reminder.blue.doneAt || "時刻なし")}）` : "未完了"}</p>
          <div class="btn-row compact-stack">
            ${reminder.blue.done
    ? '<button class="btn-quiet medicine-action-btn" type="button" data-medicine-undo="blue">取り消し</button>'
    : '<button class="btn-main medicine-action-btn" type="button" data-medicine-done="blue">飲んだ</button>'}
          </div>
        </div>
        <div class="medicine-dose-card medicine-dose-red">
          <p class="medicine-dose-title">赤の薬</p>
          <p class="medicine-dose-status">${reminder.red.done ? `完了（${escapeHtml(reminder.red.doneAt || "時刻なし")}）` : "未完了"}</p>
          <div class="btn-row compact-stack">
            ${reminder.red.done
    ? '<button class="btn-quiet medicine-action-btn" type="button" data-medicine-undo="red">取り消し</button>'
    : '<button class="btn-main medicine-action-btn" type="button" data-medicine-done="red">飲んだ</button>'}
          </div>
        </div>
      </div>
      <div class="btn-row split compact-stack app-modal-actions medicine-modal-actions">
        <button id="medicineSnoozeBtn" class="btn-sub" type="button" ${allDone ? "disabled" : ""}>15分後</button>
        <button id="closeMedicineReminderBtn" class="btn-main" type="button" ${allDone ? "" : "disabled"}>閉じる</button>
      </div>
      <p class="helper medicine-footer">${allDone ? "今日の薬はすべて完了しました。" : "未完了の薬があるため、この画面は閉じられません。"}</p>
    </div>
  `;

  if (!existing) {
    document.body.appendChild(overlay);
  }

  overlay.querySelectorAll("button[data-medicine-done]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = String(btn.getAttribute("data-medicine-done") || "");
      if (type !== MEDICINE_TYPE_BLUE && type !== MEDICINE_TYPE_RED) return;
      applyMedicineDoseStatus(type, true);
    });
  });

  overlay.querySelectorAll("button[data-medicine-undo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = String(btn.getAttribute("data-medicine-undo") || "");
      if (type !== MEDICINE_TYPE_BLUE && type !== MEDICINE_TYPE_RED) return;
      applyMedicineDoseStatus(type, false);
    });
  });

  document.getElementById("medicineSnoozeBtn")?.addEventListener("click", () => {
    if (allDone) return;
    snoozeMedicineReminder();
  });

  document.getElementById("closeMedicineReminderBtn")?.addEventListener("click", () => {
    if (!isMedicineDoneAll(state.medicineReminder)) return;
    closeMedicineReminderOverlay();
  });
}

function removeReturnCheckReminderOverlay() {
  document.getElementById("returnCheckReminderOverlay")?.remove();
}

function renderReturnCheckReminderOverlay() {
  const status = getReturnCheckReminderStatus();
  const shouldShow = Boolean(currentUser)
    && status !== "none"
    && !state.returnCheck.done
    && state.returnCheck.reminderVisible;

  if (!shouldShow) {
    removeReturnCheckReminderOverlay();
    return;
  }

  const existing = document.getElementById("returnCheckReminderOverlay");
  const content = getReturnCheckReminderContent(status);

  const overlay = existing || document.createElement("div");
  overlay.id = "returnCheckReminderOverlay";
  overlay.className = "app-modal-overlay";
  overlay.innerHTML = `
    <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="returnCheckReminderTitle">
      <h3 id="returnCheckReminderTitle">${escapeHtml(content.title)}</h3>
      <p>${escapeHtml(content.body)}</p>
      <div class="btn-row split compact-stack app-modal-actions">
        <button id="returnReminderLaterBtn" class="btn-quiet" type="button">あとで</button>
        <button id="goReturnCheckBtn" class="btn-main" type="button">帰宅時チェックへ</button>
      </div>
    </div>
  `;

  if (!existing) {
    document.body.appendChild(overlay);
  }

  document.getElementById("returnReminderLaterBtn")?.addEventListener("click", () => {
    state.returnCheck.reminderVisible = false;
    state.returnCheck.reminderDeferred = true;
    state.returnCheck.reminderSnoozeUntil = Date.now() + 3 * 60 * 1000;
    saveState();
    removeReturnCheckReminderOverlay();
  });

  document.getElementById("goReturnCheckBtn")?.addEventListener("click", () => {
    state.returnCheck.reminderVisible = false;
    state.returnCheck.reminderDeferred = false;
    state.returnCheck.reminderSnoozeUntil = 0;
    saveState();
    changePhase("returnCheck", false);
  });
}

function renderReturnCheck() {
  const shouldShowClubQuestion = getCurrentHomeDateKey() === getTodayKeyJst();
  renderScreen(`
    <h2>帰宅時チェック</h2>
    <div class="task-form-box">
      <div class="form-stack">
        <div>
          <p class="legend">宿題・課題を黒ノートに</p>
          <div class="option-group">
            <label class="option-item"><input type="radio" name="homeworkStatusAnswer" value="written" ${state.returnCheck.answers.homeworkStatus === "written" ? "checked" : ""} />記載済</label>
            <label class="option-item"><input type="radio" name="homeworkStatusAnswer" value="todo" ${state.returnCheck.answers.homeworkStatus === "todo" ? "checked" : ""} />まだなのですぐ書く</label>
            <label class="option-item"><input type="radio" name="homeworkStatusAnswer" value="none" ${state.returnCheck.answers.homeworkStatus === "none" ? "checked" : ""} />本日無し</label>
          </div>
        </div>
        <div>
          <p class="legend">学校で配布されたプリント</p>
          <div class="option-group">
            <label class="option-item"><input type="radio" name="printStatusAnswer" value="got" ${state.returnCheck.answers.printStatus === "got" ? "checked" : ""} />もらった</label>
            <label class="option-item"><input type="radio" name="printStatusAnswer" value="none" ${state.returnCheck.answers.printStatus === "none" ? "checked" : ""} />本日無し</label>
          </div>
        </div>
        <div><label for="troubleAnswer">共有事項、困ったことの報告</label><input id="troubleAnswer" type="text" value="${escapeHtml(state.returnCheck.answers.trouble)}" placeholder="例: あり（内容） / なし" /></div>
        <div><label for="replyAnswer">家庭教師・親への返信（依頼されたことの回答）</label><input id="replyAnswer" type="text" value="${escapeHtml(state.returnCheck.answers.reply)}" placeholder="例: LINEで返信した" /></div>
        ${shouldShowClubQuestion ? `
        <div>
          <p class="legend">今日は部活動の日でしたか？</p>
          <div class="option-group">
            <label class="option-item"><input type="radio" name="clubActivityDayAnswer" value="yes" ${state.returnCheck.answers.clubActivityDay === "yes" ? "checked" : ""} />はい</label>
            <label class="option-item"><input type="radio" name="clubActivityDayAnswer" value="no" ${state.returnCheck.answers.clubActivityDay === "no" ? "checked" : ""} />いいえ</label>
          </div>
        </div>
        ` : ""}
      </div>
      <div class="btn-row split compact-stack">
        <button id="copyReturnCheckBtn" class="btn-sub" type="button">チェック内容をコピー</button>
        <button id="finishReturnCheckBtn" class="btn-main" type="button">帰宅時に上記を対応し共有した</button>
      </div>
      <p id="returnCheckCopyMsg" class="helper" aria-live="polite"></p>
    </div>
  `);

  const copyMsgEl = document.getElementById("returnCheckCopyMsg");
  const refreshCopyText = () => {
    return buildReturnCheckCopyText();
  };

  document.getElementById("copyReturnCheckBtn").addEventListener("click", async () => {
    const ok = await copyToClipboard(refreshCopyText());
    if (copyMsgEl) copyMsgEl.textContent = ok ? "コピーしました" : "コピーに失敗しました";
  });
  beginCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());

  document.querySelectorAll("input[name='homeworkStatusAnswer']").forEach((input) => {
    input.addEventListener("change", (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      state.returnCheck.answers.homeworkStatus = target.value;
      touchCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());
      saveState();
      refreshCopyText();
    });
  });
  document.querySelectorAll("input[name='printStatusAnswer']").forEach((input) => {
    input.addEventListener("change", (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      state.returnCheck.answers.printStatus = target.value;
      touchCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());
      saveState();
      refreshCopyText();
    });
  });
  document.getElementById("troubleAnswer").addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.returnCheck.answers.trouble = e.target.value;
    touchCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());
    saveState();
    refreshCopyText();
  });
  document.getElementById("replyAnswer").addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    state.returnCheck.answers.reply = e.target.value;
    touchCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());
    saveState();
    refreshCopyText();
  });
  document.querySelectorAll("input[name='clubActivityDayAnswer']").forEach((input) => {
    input.addEventListener("change", (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      state.returnCheck.answers.clubActivityDay = target.value;
      touchCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());
      saveState();
      refreshCopyText();
    });
  });
  document.getElementById("finishReturnCheckBtn").addEventListener("click", finishReturnCheck);
}

function finalizeReturnCheckTimingIfNeeded(dateKey = getTodayKeyJst()) {
  const result = finalizeCheckTiming(dateKey, "returnCheck", Date.now());
  if (state.returnCheck && Number(state.returnCheck.completedAtMs || 0) > 0) {
    result.completedAtMs = Number(state.returnCheck.completedAtMs || 0);
  }
  return result;
}

function buildReturnCheckCopyText() {
  const a = state.returnCheck.answers;
  const homeworkStatusLabel = a.homeworkStatus === "written"
    ? "記載済"
    : a.homeworkStatus === "todo"
      ? "まだなのですぐ書く"
      : a.homeworkStatus === "none"
        ? "本日無し"
        : "(未選択)";
  const printStatusLabel = a.printStatus === "got"
    ? "もらった"
    : a.printStatus === "none"
      ? "本日無し"
      : "(未選択)";
  return [
    "【帰宅時チェック】",
    `宿題・課題を黒ノートに: ${homeworkStatusLabel}`,
    `学校で配布されたプリント: ${printStatusLabel}`,
    `共有事項、困ったことの報告: ${a.trouble || "(未入力)"}`,
    `家庭教師・親への返信（依頼されたことの回答）: ${a.reply || "(未入力)"}`,
    `部活動の日: ${a.clubActivityDay === "yes" ? "はい" : a.clubActivityDay === "no" ? "いいえ" : "(未選択)"}`
  ].join("\n");
}

function finishReturnCheck() {
  const a = state.returnCheck.answers;
  const homeworkStatusLabel = a.homeworkStatus === "written"
    ? "記載済"
    : a.homeworkStatus === "todo"
      ? "まだなのですぐ書く"
      : a.homeworkStatus === "none"
        ? "本日無し"
        : "(未選択)";
  const printStatusLabel = a.printStatus === "got"
    ? "もらった"
    : a.printStatus === "none"
      ? "本日無し"
      : "(未選択)";

  if (!["written", "todo", "none"].includes(a.homeworkStatus)) {
    window.alert("宿題・課題を黒ノートにを選択してください。");
    return;
  }
  if (!["got", "none"].includes(a.printStatus)) {
    window.alert("学校で配布されたプリントを選択してください。");
    return;
  }

  touchCheckTiming(getTodayKeyJst(), "returnCheck", Date.now());
  const alertDateKey = getTodayKeyJst();
  if (["written", "todo"].includes(a.homeworkStatus)) {
    upsertReturnCheckHomeworkAlert(alertDateKey);
  } else {
    clearReturnCheckHomeworkAlert(alertDateKey);
  }

  state.returnCheck.reportText = [
    "【帰宅後報告】",
    `宿題・課題を黒ノートに: ${homeworkStatusLabel}`,
    `学校で配布されたプリント: ${printStatusLabel}`,
    `困ったこと: ${a.trouble || "(未入力)"}`,
    `返信: ${a.reply || "(未入力)"}`,
    `部活動の日: ${a.clubActivityDay === "yes" ? "はい" : a.clubActivityDay === "no" ? "いいえ" : "(未選択)"}`
  ].join("\n");
  state.clubAfterCheck = normalizeClubAfterCheckState({
    ...state.clubAfterCheck,
    dateKey: getTodayKeyJst(),
    wasClubDay: a.clubActivityDay === "yes",
    checkedItems: a.clubActivityDay === "yes"
      ? state.clubAfterCheck?.checkedItems
      : CLUB_AFTER_CHECK_ITEM_LABELS.map(() => false),
    done: a.clubActivityDay === "yes" ? Boolean(state.clubAfterCheck?.done) : false,
    completedAtMs: a.clubActivityDay === "yes" ? Number(state.clubAfterCheck?.completedAtMs || 0) : 0,
    completedAtTimeLabel: a.clubActivityDay === "yes" ? String(state.clubAfterCheck?.completedAtTimeLabel || "") : ""
  }, getTodayKeyJst());
  state.phase = "returnReport";
  saveState();
  cancelDepartureNotification();
  render();
}

function renderReturnReport() {
  renderScreen(`
    <h2>帰宅後報告</h2>
    <div id="returnReportText" class="report-box"></div>
    <div class="btn-row compact-stack">
      <button id="sentReturnBtn" class="btn-quiet" type="button">送信しました</button>
    </div>
    <p id="returnReportMsg" class="helper"></p>
  `);
  document.getElementById("returnReportText").textContent = state.returnCheck.reportText || "";
  document.getElementById("sentReturnBtn").addEventListener("click", () => {
    finalizeReturnCheckSubmission();
    saveState();
    changePhase("home", false);
  });
}

function finalizeReturnCheckSubmission() {
  if (state.returnCheck.done) return;
  state.returnCheck.done = true;
  const returnCompletedEvent = appendHistoryEvent({
    category: "check",
    type: HISTORY_EVENT_TYPE_CHECK_RETURN_COMPLETED
  });
  state.returnCheck.completedAtMs = Number(returnCompletedEvent?.occurredAtMs || 0);
  state.returnCheck.completedAtTimeLabel = String(returnCompletedEvent?.timeLabel || "");
  state.returnCheck.reminderVisible = false;
  state.returnCheck.reminderDeferred = false;
  state.returnCheck.reminderPromptTriggered = false;
  state.returnCheck.reminderSnoozeUntil = 0;
  saveState();
}

function shouldShowClubAfterCheckHomeNotice() {
  const clubAfterCheck = normalizeClubAfterCheckState(state.clubAfterCheck, getTodayKeyJst());
  state.clubAfterCheck = clubAfterCheck;
  if (getCurrentHomeDateKey() !== getTodayKeyJst()) return false;
  if (!state.returnCheck.done) return false;
  if (!clubAfterCheck.wasClubDay) return false;
  return !clubAfterCheck.done;
}

function renderClubAfterCheck() {
  state.clubAfterCheck = normalizeClubAfterCheckState(state.clubAfterCheck, getTodayKeyJst());
  const allChecked = state.clubAfterCheck.checkedItems.every(Boolean);
  renderScreen(`
    <h2>⚾ 部活後チェック</h2>
    <p>気遣いとは、「自分が汚したもの・使ったもの・伝えるべきこと」を、自分で最後まで責任を持つことです。</p>
    <div class="task-card">
      <div class="form-stack">
        ${CLUB_AFTER_CHECK_ITEM_LABELS.map((label, index) => `
          <label class="option-item"><input type="checkbox" data-club-after-check-item="${index}" ${state.clubAfterCheck.checkedItems[index] ? "checked" : ""} />${escapeHtml(label)}</label>
        `).join("")}
      </div>
    </div>
    <div class="btn-row compact-stack">
      <button id="openClubAfterCheckConfirmBtn" class="btn-main" type="button" ${allChecked ? "" : "disabled"}>親に確認してもらう</button>
    </div>
  `);

  document.querySelectorAll("input[data-club-after-check-item]").forEach((input) => {
    input.addEventListener("change", (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      const index = Number(target.getAttribute("data-club-after-check-item"));
      if (!Number.isInteger(index) || index < 0 || index >= CLUB_AFTER_CHECK_ITEM_LABELS.length) return;
      state.clubAfterCheck.checkedItems[index] = Boolean(target.checked);
      saveState();
      renderClubAfterCheck();
    });
  });
  document.getElementById("openClubAfterCheckConfirmBtn")?.addEventListener("click", () => changePhase("clubAfterCheckConfirm"));
}

function renderClubAfterCheckConfirm() {
  state.clubAfterCheck = normalizeClubAfterCheckState(state.clubAfterCheck, getTodayKeyJst());
  renderScreen(`
    <h2>⚾ 部活後チェック</h2>
    <p>気遣いとは、「自分が汚したもの・使ったもの・伝えるべきこと」を、自分で最後まで責任を持つことです。</p>
    <div class="task-card">
      <p class="club-after-check-alert">帰宅時チェックの内容をＬＩＮＥ後、</p>
      <p>①〜⑧が終わっているか確認してください。</p>
      <div class="form-stack">
        ${CLUB_AFTER_CHECK_ITEM_LABELS.map((label, index) => `
          <p>${state.clubAfterCheck.checkedItems[index] ? "☑" : "□"} ${escapeHtml(label)}</p>
        `).join("")}
      </div>
    </div>
    <div class="btn-row split compact-stack">
      <button id="completeClubAfterCheckBtn" class="btn-main" type="button">完了</button>
      <button id="backToClubAfterCheckBtn" class="btn-quiet" type="button">戻る</button>
    </div>
  `);

  document.getElementById("completeClubAfterCheckBtn")?.addEventListener("click", completeClubAfterCheck);
  document.getElementById("backToClubAfterCheckBtn")?.addEventListener("click", () => changePhase("home", false));
}

function completeClubAfterCheck() {
  const completedEvent = appendHistoryEvent({
    category: "check",
    type: HISTORY_EVENT_TYPE_CLUB_AFTER_CHECK_COMPLETED
  });
  state.clubAfterCheck.wasClubDay = true;
  state.clubAfterCheck.done = true;
  state.clubAfterCheck.completedAtMs = Number(completedEvent?.occurredAtMs || 0);
  state.clubAfterCheck.completedAtTimeLabel = String(completedEvent?.timeLabel || "");
  saveState();
  changePhase("home", false);
}

function renderResult() {
  const targetDateKey = getResultTargetDateKey();
  const targetTasks = getTasksForDate(targetDateKey);
  const done = targetTasks.filter((t) => t.status === "done");
  const deferred = targetTasks.filter((t) => t.status === "deferred");
  const discarded = targetTasks.filter((t) => t.status === "discarded");
  const unfinished = targetTasks.length - done.length;
  const totalPlanned = sumPlanned(targetTasks);
  const totalActual = sumActualMinutes(targetTasks);
  const report = buildResultReportText(targetTasks, done, deferred, discarded, unfinished, totalActual, targetDateKey);
  renderScreen(`
    <h3>保護者への報告文</h3>
    <div id="resultReportText" class="report-box result-report-box"></div>
    <div class="btn-row compact-stack">
      <button id="endDayBtn" class="btn-danger" type="button">1日の終了へ</button>
    </div>

    <div class="summary result-summary-compact">
      <div class="result-inline-row">
        <p>完了数 ${done.length}件</p>
        <p>未完了数 ${unfinished}件</p>
      </div>
      <div class="result-inline-row">
        <p>予定 ${formatMinutesAsHourMinute(totalPlanned)}</p>
        <p>実績 ${formatMinutesAsHourMinute(totalActual)}</p>
      </div>
    </div>
    <h3>保護者への報告事項（各タスク）</h3>
    <ul class="result-list" id="taskResultList"></ul>
  `);

  const list = document.getElementById("taskResultList");
  targetTasks.forEach((task) => {
    const reportedName = getReportedTaskName(task);
    const li = document.createElement("li");
    li.className = "result-card result-card-compact";
    li.innerHTML = `
      <p class="result-item-head">項目：${escapeHtml(reportedName)}（${getTaskStatusLabel(task.status)}）</p>
      <p class="result-item-meta">${escapeHtml(reportedName)}　予定 ${task.plannedMinutes}分　実績 ${secondsToMinutes(task.actualSeconds)}分</p>
      <div class="task-content-row result-item-content"><span class="task-content-label">内容：</span><span class="task-content-text">${escapeHtml(task.content || "(未入力)")}</span></div>
      ${(task.status === "deferred" || task.status === "discarded") ? `<p class="result-item-content">メモ：${escapeHtml(task.memo || "(未入力)")}</p>` : ""}
    `;
    list.appendChild(li);
  });

  document.getElementById("resultReportText").innerHTML = buildResultReportHtml(targetTasks, done.length, totalActual, targetDateKey);
  document.getElementById("endDayBtn").addEventListener("click", () => {
    setResultTargetDateKey(targetDateKey);
    changePhase("dayEnd");
  });
}

function renderDayEnd() {
  const targetDateKey = getResultTargetDateKey();
  const targetTasks = getTasksForDate(targetDateKey);
  const done = targetTasks.filter((t) => t.status === "done");
  const deferred = targetTasks.filter((t) => t.status === "deferred");
  const discarded = targetTasks.filter((t) => t.status === "discarded");
  const unfinished = targetTasks.filter((t) => t.status !== "done").length;
  const totalActual = sumActualMinutes(targetTasks);
  const report = buildResultReportText(targetTasks, done, deferred, discarded, unfinished, totalActual, targetDateKey);

  renderScreen(`
    <h2>1日の終了</h2>
    <p class="helper">明日の予定作成に進む前に、報告文をコピーしてください。</p>
    <div id="dayEndReport" class="report-box"></div>
    <div class="btn-row compact-stack">
      <button id="copyDayEndBtn" class="btn-main" type="button">コピーして終了</button>
    </div>
    <p id="dayEndMsg" class="helper"></p>
  `);

  document.getElementById("dayEndReport").innerHTML = buildResultReportHtml(targetTasks, done.length, totalActual, targetDateKey);
  document.getElementById("copyDayEndBtn").addEventListener("click", async () => {
    if (!confirmLargeActualGapBeforeSend()) return;
    const ok = await copyToClipboard(report);
    document.getElementById("dayEndMsg").textContent = ok ? "コピーしました" : "コピーに失敗しました";
    if (ok) {
      state.previousDayArchive = createPreviousDayArchive(state.dateKey);
      state.lastResultReportText = report;
      state.dayClosed = true;
      state.homeDisplayDateKey = addDaysToDateKey(state.dateKey, 1);
      state.homeViewMode = "current";
      state.homeTaskListExpanded = false;
      state.phase = "home";
      state.goPressedAt = null;
      state.running = createRunningState();
      state.review = createReviewState();
      saveState();
      render();
    }
  });
}

function buildResultReportText(targetTasks, done, deferred, discarded, unfinished, totalActual, dateKeyOverride = getResultTargetDateKey()) {
  const dateKey = normalizeTaskDateKey(dateKeyOverride) || normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
  const dateMatch = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const title = dateMatch
    ? `${Number(dateMatch[2])}月${Number(dateMatch[3])}日結果`
    : "本日結果";
  const unfinishedNames = targetTasks
    .filter((task) => task.status !== "done")
    .map((task) => getReportedTaskName(task))
    .join("、");
  const lines = [
    `【${title}】`,
    `完了：${done.length}/${targetTasks.length}件${unfinishedNames ? `（未完了：${unfinishedNames}）` : ""}`,
    `時間：予定${formatMinutesAsHourMinute(sumPlanned(targetTasks))}／実績${formatMinutesAsHourMinute(totalActual)}`,
    "",
    "■ 学習実績（予定→実績・分）"
  ];

  targetTasks.forEach((task, index) => {
    const taskLines = getResultReportTaskLines(task, index);
    lines.push(taskLines.mainLine);
    if (taskLines.memoLine) lines.push(taskLines.memoLine);
  });

  const extraLines = buildDayEndCompactExtraReportLines(dateKey);
  if (extraLines.length > 0) {
    lines.push("", "■ その他の完了記録");
    lines.push(...extraLines);
  }

  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
}

function buildResultReportHtml(targetTasks, doneCount, totalActual, dateKeyOverride = getResultTargetDateKey()) {
  const dateKey = normalizeTaskDateKey(dateKeyOverride) || normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
  const dateMatch = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const title = dateMatch
    ? `${Number(dateMatch[2])}月${Number(dateMatch[3])}日結果`
    : "本日結果";
  const unfinishedNames = targetTasks
    .filter((task) => task.status !== "done")
    .map((task) => getReportedTaskName(task))
    .join("、");

  const lines = [
    `<p>【${escapeHtml(title)}】</p>`,
    `<p>完了：${doneCount}/${targetTasks.length}件${unfinishedNames ? `（未完了：${escapeHtml(unfinishedNames)}）` : ""}</p>`,
    `<p>時間：予定${formatMinutesAsHourMinute(sumPlanned(targetTasks))}／実績${formatMinutesAsHourMinute(totalActual)}</p>`,
    '<div class="result-report-gap"></div>',
    '<p>■ 学習実績（予定→実績・分）</p>'
  ];

  targetTasks.forEach((task, index) => {
    const taskLines = getResultReportTaskLines(task, index);
    lines.push('<div class="result-report-task">');
    lines.push(`<p>${escapeHtml(taskLines.mainLine)}</p>`);
    if (taskLines.memoLine) lines.push(`<p>${escapeHtml(taskLines.memoLine)}</p>`);
    lines.push('</div>');
  });

  const extraLines = buildDayEndCompactExtraReportLines(dateKey);
  if (extraLines.length > 0) {
    lines.push('<div class="result-report-gap"></div>');
    lines.push('<div class="result-report-task">');
    lines.push('<p>■ その他の完了記録</p>');
    extraLines.forEach((line) => {
      const className = line.startsWith("未確認：") ? ' class="result-report-unconfirmed"' : "";
      lines.push(`<p${className}>${escapeHtml(line)}</p>`);
    });
    lines.push('</div>');
  }

  return `<div class="result-report-lines">${lines.join("")}</div>`;
}

function getResultReportTaskLines(task, index) {
  const taskName = String(task?.name || task?.taskName || "").trim();
  const content = String(task?.content || "").trim();
  const contentText = content && content !== taskName ? `　${content}` : "";
  const statusMark = task?.status === "done" ? "○" : "×";
  const mainLine = `${toCircledNumber(index + 1)} ${statusMark} ${getReportedTaskName(task)}${contentText} ${task?.plannedMinutes || 0}→${secondsToMinutes(task?.actualSeconds)}`
    .trim();
  const memoLine = task?.status === "deferred" || task?.status === "discarded"
    ? `　メモ：${task?.memo || "(未入力)"}`
    : "";
  return { mainLine, memoLine };
}

function hasLargeActualGap(task) {
  const plannedMinutes = sanitizeMinutes(task?.plannedMinutes);
  const actualMinutes = secondsToMinutes(task?.actualSeconds);
  if (!plannedMinutes || !actualMinutes) return false;
  return actualMinutes >= plannedMinutes * 2 && actualMinutes - plannedMinutes >= 30;
}

function getTasksWithLargeActualGap() {
  return getTasksForDate(getResultTargetDateKey()).filter((task) => hasLargeActualGap(task));
}

function confirmLargeActualGapBeforeSend() {
  if (getTasksWithLargeActualGap().length === 0) return true;
  return window.confirm([
    "予定と実績の差が大きいタスクがあります。",
    "",
    "実績に誤りがないか確認してから送信してください。"
  ].join("\n"));
}

function getDepartureCheckSelectionOptions(kind) {
  return kind === "readiness"
    ? [
        { value: "done", label: "完了" },
        { value: "none", label: "なし" }
      ]
    : [
        { value: "ready", label: "準備済" },
        { value: "none", label: "なし" }
      ];
}

function getDepartureCheckAnswerMap() {
  if (!state.departureCheck || typeof state.departureCheck.answerMap !== "object") {
    state.departureCheck.answerMap = {};
  }
  return state.departureCheck.answerMap;
}

function getDepartureCheckSelection(itemText) {
  return String(getDepartureCheckAnswerMap()[itemText] || "");
}

function setDepartureCheckSelection(itemText, value) {
  const safeValue = value === "done" || value === "none" || value === "ready" ? value : "";
  const map = getDepartureCheckAnswerMap();
  if (!safeValue) {
    delete map[itemText];
  } else {
    map[itemText] = safeValue;
  }
  state.departureCheck.answerMap = map;
  saveState();
}

function resetDepartureCheckForCurrentDate() {
  const currentDateKey = normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
  const storedDateKey = normalizeTaskDateKey(state.departureCheck.dateKey) || currentDateKey;
  if (storedDateKey !== currentDateKey) {
    state.departureCheck.answerMap = {};
    state.departureCheck.phoneChecked = false;
    state.departureCheck.dateKey = currentDateKey;
    state.departureCheck.completedIndices = [];
    state.departureCheck.remainingIndices = Array.from({ length: DEPARTURE_CHECK_ITEMS.length }, (_, idx) => idx);
    state.departureCheck.done = false;
    saveState();
  }
}

function canCompleteDepartureCheck() {
  const answers = getDepartureCheckAnswerMap();
  const readinessDone = DEPARTURE_CHECK_READINESS_ITEMS.every((item) => Boolean(answers[item]));
  const belongingsDone = DEPARTURE_CHECK_BELONGINGS_ITEMS.every((item) => Boolean(answers[item]));
  const phoneDone = Boolean(state.departureCheck.phoneChecked);
  return readinessDone && belongingsDone && phoneDone;
}

function makeDepartureCheckItemKey(itemText, kind) {
  const safeText = String(itemText || "").trim();
  const codeHex = Array.from(safeText)
    .map((char) => char.charCodeAt(0).toString(16).padStart(4, "0"))
    .join("");
  return `departure-check-${kind}-${codeHex || "item"}`;
}

function renderDepartureCheckTableRow(itemText, kind = "readiness") {
  const options = getDepartureCheckSelectionOptions(kind);
  const selectedValue = getDepartureCheckSelection(itemText);
  const inputName = makeDepartureCheckItemKey(itemText, kind);
  return `
    <tr>
      <th scope="row" class="departure-check-item-name">${escapeHtml(itemText)}</th>
      ${options.map((option) => {
        const inputId = `${inputName}-${option.value}`;
        return `
        <td class="departure-check-choice-cell">
          <label class="departure-check-choice-option" aria-label="${escapeHtml(option.label)}">
            <input
              id="${inputId}"
              type="radio"
              name="${escapeHtml(inputName)}"
              value="${option.value}"
              ${selectedValue === option.value ? "checked" : ""}
              data-departure-check-item="${escapeHtml(itemText)}"
              data-departure-check-value="${option.value}"
            />
            <span class="sr-only">${escapeHtml(option.label)}</span>
          </label>
        </td>
      `;
      }).join("")}
    </tr>
  `;
}

function renderDepartureCheck() {
  if (!hasPendingDepartureCheck()) {
    state.phase = "home";
    saveState();
    return renderHome();
  }

  resetDepartureCheckForCurrentDate();
  normalizeDepartureCheckQueue();
  const departureDisplayDateKey = getCurrentHomeDateKey();
  const belongingsSummary = getBelongingsSummaryForDate(departureDisplayDateKey);
  const queue = Array.isArray(state.departureCheck.remainingIndices) ? state.departureCheck.remainingIndices : [];
  const done = recomputeDepartureCheckCompletion(belongingsSummary.mergedItems);

  if (done) {
    state.departureCheck.lastAutoPromptAt = 0;
    state.phase = "home";
    saveState();
    return renderHome();
  }

  const readinessOptions = getDepartureCheckSelectionOptions("readiness");
  const belongingsOptions = getDepartureCheckSelectionOptions("belongings");
  const readinessHeader = readinessOptions.map((option) => `<th class="departure-check-option-header">${escapeHtml(option.label)}</th>`).join("");
  const belongingsHeader = belongingsOptions.map((option) => `<th class="departure-check-option-header">${escapeHtml(option.label)}</th>`).join("");

  renderScreen(`
    <h2>出発前チェック</h2>
    <div class="task-card departure-check-card departure-check-summary-card">
      <div class="departure-check-summary-row">
        <span class="departure-check-summary-label">今日の予定</span>
        <span>出発 ${formatTimeForDisplay(state.planTimes.departure)}</span>
        <span>帰宅 ${formatTimeForDisplay(state.planTimes.returnHome)}</span>
      </div>
    </div>
    <div class="task-card departure-check-card">
      <h3>① 身支度・行動確認</h3>
      <table class="departure-check-table">
        <thead>
          <tr>
            <th class="departure-check-item-header">項目</th>
            ${readinessHeader}
          </tr>
        </thead>
        <tbody>
          ${DEPARTURE_CHECK_READINESS_ITEMS.map((item) => renderDepartureCheckTableRow(item, "readiness")).join("")}
        </tbody>
      </table>
    </div>
    <div class="task-card departure-check-card">
      <h3>② 持ち物の声出し確認</h3>
      <p class="helper departure-check-helper">現物を目視・指差し・声出しで確認すること</p>
      <table class="departure-check-table departure-check-table-belongings">
        <thead>
          <tr>
            <th class="departure-check-item-header departure-check-item-header-belongings">持ち物</th>
            <th class="departure-check-option-header">準備済</th>
            <th class="departure-check-option-header">なし</th>
          </tr>
        </thead>
        <tbody>
          ${DEPARTURE_CHECK_BELONGINGS_ITEMS.map((item) => renderDepartureCheckTableRow(item, "belongings")).join("")}
        </tbody>
      </table>
    </div>
    <div class="task-card departure-check-card">
      <h3>③ 出発直前</h3>
      <label class="departure-check-final-row">
        <input type="checkbox" id="departurePhoneCheckBox" ${state.departureCheck.phoneChecked ? "checked" : ""} />
        <span>${escapeHtml(DEPARTURE_CHECK_FINAL_ITEM)}</span>
      </label>
      <div class="btn-row compact-stack">
        <button id="departNowBtn" class="btn-main" type="button" ${canCompleteDepartureCheck() ? "" : "disabled"}>出発</button>
      </div>
    </div>
    <div class="btn-row compact-stack">
      <button id="backHomeFromDepartureBtn" class="btn-quiet" type="button">ホームへ戻る</button>
    </div>
  `);

  if (!Number(state.departureCheck?.startedAtMs || 0)) {
    beginCheckTiming(departureDisplayDateKey, "departureCheck", Date.now());
  }

  document.querySelectorAll("input[data-departure-check-item]").forEach((input) => {
    input.addEventListener("change", (event) => {
      const itemText = String(event.target.getAttribute("data-departure-check-item") || "");
      const value = String(event.target.getAttribute("data-departure-check-value") || "");
      if (!itemText) return;
      setDepartureCheckSelection(itemText, value);
      touchCheckTiming(departureDisplayDateKey, "departureCheck", Date.now());
      const btn = document.getElementById("departNowBtn");
      if (btn) btn.disabled = !canCompleteDepartureCheck();
    });
  });

  const phoneCheckBox = document.getElementById("departurePhoneCheckBox");
  phoneCheckBox?.addEventListener("change", (event) => {
    state.departureCheck.phoneChecked = Boolean(event.target.checked);
    touchCheckTiming(departureDisplayDateKey, "departureCheck", Date.now());
    const btn = document.getElementById("departNowBtn");
    if (btn) btn.disabled = !canCompleteDepartureCheck();
    saveState();
  });

  document.getElementById("departNowBtn")?.addEventListener("click", () => {
    if (!canCompleteDepartureCheck()) {
      setUiNotice("error", "全ての確認を完了してから出発してください。", { autoHideMs: 2200 });
      return;
    }
    touchCheckTiming(departureDisplayDateKey, "departureCheck", Date.now());
    state.departureCheck.remainingIndices = [];
    state.departureCheck.completedIndices = DEPARTURE_CHECK_ITEMS.map((_, index) => index);
    state.departureCheck.done = true;
    state.departureCheck.activatedOnce = true;
    state.departureCheck.lastAutoPromptAt = 0;
    const departureCompletedEvent = appendHistoryEvent({ category: "check", type: HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED });
    state.departureCheck.completedAtMs = Number(departureCompletedEvent?.occurredAtMs || 0);
    state.departureCheck.completedAtTimeLabel = String(departureCompletedEvent?.timeLabel || "");
    finalizeCheckTiming(departureDisplayDateKey, "departureCheck", Number(departureCompletedEvent?.occurredAtMs || Date.now()));
    saveState();
    renderHome();
  });

  document.getElementById("backHomeFromDepartureBtn").addEventListener("click", goHome);
}

function normalizeDepartureCheckState(raw) {
  const base = { ...createDepartureCheckState(), ...(raw || {}) };
  if (Array.isArray(raw?.remainingIndices)) {
    base.remainingIndices = raw.remainingIndices
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < DEPARTURE_CHECK_ITEMS.length);

    const hasCompleted = Array.isArray(raw?.completedIndices) && raw.completedIndices.length > 0;
    const isMarkedDone = Boolean(raw?.done);
    const looksLikeFreshUninitialized = base.remainingIndices.length === 0 && !hasCompleted && !isMarkedDone;
    if (looksLikeFreshUninitialized) {
      base.remainingIndices = Array.from({ length: DEPARTURE_CHECK_ITEMS.length }, (_, i) => i);
    }
  } else if (typeof raw?.index === "number") {
    const idx = Math.max(0, Math.min(DEPARTURE_CHECK_ITEMS.length, Math.floor(base.index)));
    base.completedIndices = Array.isArray(raw?.completedIndices) && raw.completedIndices.length > 0
      ? raw.completedIndices
      : Array.from({ length: idx }, (_, i) => i);
    base.remainingIndices = Array.from({ length: DEPARTURE_CHECK_ITEMS.length - idx }, (_, i) => i + idx);
  } else {
    base.remainingIndices = Array.from({ length: DEPARTURE_CHECK_ITEMS.length }, (_, i) => i);
  }

  base.completedIndices = Array.isArray(base.completedIndices)
    ? Array.from(new Set(base.completedIndices.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n < DEPARTURE_CHECK_ITEMS.length)))
    : [];

  const remainingSet = new Set(base.remainingIndices);
  base.completedIndices = base.completedIndices.filter((idx) => !remainingSet.has(idx));
  base.answerMap = base.answerMap && typeof base.answerMap === "object" ? { ...base.answerMap } : {};
  base.phoneChecked = Boolean(base.phoneChecked);
  base.activatedOnce = Boolean(base.activatedOnce);
  base.belongingChecked = base.belongingChecked && typeof base.belongingChecked === "object" ? { ...base.belongingChecked } : {};
  base.lastAutoPromptAt = typeof base.lastAutoPromptAt === "number" ? base.lastAutoPromptAt : 0;
  base.done = Boolean(base.done) && base.remainingIndices.length === 0;
  if (base.done) {
    base.activatedOnce = true;
  }
  base.completedAtMs = Number.isFinite(Number(base.completedAtMs)) ? Math.max(0, Number(base.completedAtMs)) : 0;
  base.completedAtTimeLabel = base.done ? String(base.completedAtTimeLabel || "") : "";
  delete base.index;
  return base;
}

function hasDepartureCheckActivated() {
  return Boolean(state?.departureCheck?.activatedOnce);
}

function renderPlanningAutoBelongings(autoItems) {
  if (!Array.isArray(autoItems) || autoItems.length === 0) {
    return "<li>自動取得はありません。</li>";
  }
  return autoItems
    .map((item) => `<li>${escapeHtml(item.name)}${item.tagText ? `（${escapeHtml(item.tagText)}）` : ""}</li>`)
    .join("");
}

function renderPlanningManualBelongings(manualItems) {
  if (!Array.isArray(manualItems) || manualItems.length === 0) {
    return "<li>追加はありません。</li>";
  }
  return manualItems
    .map((name) => `<li>${escapeHtml(name)} <button type=\"button\" class=\"btn-mini btn-danger\" data-daily-belonging-name=\"${encodeURIComponent(name)}\">削除</button></li>`)
    .join("");
}

function addDailySpecialBelonging(dateKey, name) {
  const key = String(dateKey || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
  const current = normalizeBelongingsList(state.dailySpecialBelongingsByDate[key] || []);
  if (!current.includes(name)) current.push(name);
  state.dailySpecialBelongingsByDate[key] = current;
}

function removeDailySpecialBelonging(dateKey, name) {
  const key = String(dateKey || "");
  if (!state.dailySpecialBelongingsByDate[key]) return;
  state.dailySpecialBelongingsByDate[key] = normalizeBelongingsList(state.dailySpecialBelongingsByDate[key]).filter((item) => item !== name);
  if (state.dailySpecialBelongingsByDate[key].length === 0) {
    delete state.dailySpecialBelongingsByDate[key];
  }
}

function getBelongingsSummaryForDate(dateKey) {
  const autoMap = new Map();
  const addAuto = (name, tag) => {
    const normalizedName = normalizeBelongingName(name);
    if (!normalizedName) return;
    const key = normalizedName.toLowerCase();
    const current = autoMap.get(key) || { name: normalizedName, tags: new Set() };
    if (tag) current.tags.add(tag);
    autoMap.set(key, current);
  };

  const dueHomework = state.homeworkTasks.filter((item) => item.deadlineDate === dateKey);
  dueHomework.forEach((item) => addAuto(item.name, "提出"));

  const weekdayKey = getWeekdayKeyByDateKey(dateKey);
  state.recurringPlans
    .filter((plan) => isRecurringPlanForWeekday(plan, weekdayKey))
    .forEach((plan) => {
      normalizeBelongingsList(plan.belongings).forEach((name) => addAuto(name, plan.name));
    });

  const autoItems = Array.from(autoMap.values()).map((item) => ({
    name: item.name,
    tagText: Array.from(item.tags).join("・")
  }));

  const autoNameSet = new Set(autoItems.map((item) => item.name.toLowerCase()));
  const manualRaw = normalizeBelongingsList(state.dailySpecialBelongingsByDate?.[dateKey] || []);
  const manualItems = manualRaw.filter((name) => !autoNameSet.has(name.toLowerCase()));
  const mergedItems = Array.from(new Set([...autoItems.map((item) => item.name), ...manualItems]));
  return { autoItems, manualItems, mergedItems };
}

function renderDepartureBelongingsChecklist(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "<li>持ち物はありません。</li>";
  }
  const checkedMap = state.departureCheck.belongingChecked || {};
  return items
    .map((name) => {
      const checked = checkedMap[name] ? "checked" : "";
      return `<li><label><input type=\"checkbox\" data-belonging-check=\"${encodeURIComponent(name)}\" ${checked} /> ${escapeHtml(name)}</label></li>`;
    })
    .join("");
}

function normalizeDepartureCheckQueue() {
  state.departureCheck = normalizeDepartureCheckState(state.departureCheck);
}

function areDepartureBelongingsComplete(items) {
  if (!Array.isArray(items) || items.length === 0) return true;
  const checkedMap = state.departureCheck.belongingChecked || {};
  return items.every((name) => Boolean(checkedMap[name]));
}

function recomputeDepartureCheckCompletion(belongingsItems = null) {
  const wasDone = Boolean(state.departureCheck.done);
  const queue = Array.isArray(state.departureCheck.remainingIndices) ? state.departureCheck.remainingIndices : [];
  const fixedDone = queue.length === 0;
  const resolvedBelongings = Array.isArray(belongingsItems)
    ? belongingsItems
    : getBelongingsSummaryForDate(state.dateKey).mergedItems;
  const belongingsDone = areDepartureBelongingsComplete(resolvedBelongings);
  state.departureCheck.done = fixedDone && belongingsDone;
  if (state.departureCheck.done) {
    state.departureCheck.activatedOnce = true;
  }
  if (!wasDone && state.departureCheck.done) {
    const departureCompletedEvent = appendHistoryEvent({
      category: "check",
      type: HISTORY_EVENT_TYPE_CHECK_DEPARTURE_COMPLETED
    });
    state.departureCheck.completedAtMs = Number(departureCompletedEvent?.occurredAtMs || 0);
    state.departureCheck.completedAtTimeLabel = String(departureCompletedEvent?.timeLabel || "");
  }
  if (state.departureCheck.done) {
    state.departureCheck.lastAutoPromptAt = 0;
  }
  return state.departureCheck.done;
}

function markDepartureItemDone(itemIndex) {
  normalizeDepartureCheckQueue();
  const queue = state.departureCheck.remainingIndices || [];
  const current = queue[0];
  if (typeof current !== "number") {
    recomputeDepartureCheckCompletion();
    return;
  }
  if (!state.departureCheck.completedIndices.includes(current)) {
    state.departureCheck.completedIndices.push(current);
  }
  state.departureCheck.remainingIndices = queue.slice(1);
  recomputeDepartureCheckCompletion();
}

function rotateDepartureItem(itemIndex) {
  normalizeDepartureCheckQueue();
  const queue = state.departureCheck.remainingIndices || [];
  const current = queue[0];
  if (typeof current !== "number") return;
  if (queue.length <= 1) return;
  state.departureCheck.remainingIndices = [...queue.slice(1), current];
}

function isAnyDepartureCheckIncomplete() {
  return hasPendingDepartureCheck();
}

function hasPendingDepartureCheck() {
  normalizeDepartureCheckQueue();
  recomputeDepartureCheckCompletion();
  return state.planTimes.departure !== "none" && !state.departureCheck.done;
}

function getDepartureTimingInfo() {
  if (!hasPendingDepartureCheck()) return null;
  const dt = getDateTimeToday(state.planTimes.departure);
  if (!dt) return null;
  const now = getNowInJst();
  const msUntil = dt.getTime() - now.getTime();
  const minutesUntil = Math.max(0, Math.ceil(msUntil / 60000));
  return { msUntil, minutesUntil, departureAt: dt, now };
}

function getDepartureReminderForHome(info = null) {
  const departureInfo = info || getDepartureTimingInfo();
  if (!departureInfo) return null;
  if (departureInfo.msUntil > 60 * 60000) return null;
  return { minutesLeft: departureInfo.minutesUntil };
}

function getDepartureCheckUnfinishedSummary() {
  normalizeDepartureCheckQueue();
  const departureDisplayDateKey = normalizeTaskDateKey(getCurrentHomeDateKey()) || getTodayKeyJst();
  const belongingsSummary = getBelongingsSummaryForDate(departureDisplayDateKey);
  const remainingFixed = Array.isArray(state.departureCheck.remainingIndices)
    ? state.departureCheck.remainingIndices
    : [];
  const checkedMap = state.departureCheck.belongingChecked || {};
  const remainingBelongings = Array.isArray(belongingsSummary.mergedItems)
    ? belongingsSummary.mergedItems.filter((name) => !Boolean(checkedMap[name]))
    : [];
  const summaryItems = [
    ...remainingFixed.map((idx) => DEPARTURE_CHECK_ITEMS[idx]).filter(Boolean),
    ...remainingBelongings
  ];
  if (summaryItems.length === 0) return null;
  const firstItem = summaryItems[0];
  const extraCount = Math.max(0, summaryItems.length - 1);
  return { total: summaryItems.length, firstItem, extraCount };
}

function shouldShowDepartureCheckUnfinishedCard() {
  if (state.phase !== "home") return false;
  const departureInfo = getDepartureTimingInfo();
  if (!departureInfo || departureInfo.msUntil > 20 * 60000) return false;
  const summary = getDepartureCheckUnfinishedSummary();
  return Boolean(summary && summary.total > 0);
}

function renderDepartureCheckUnfinishedCard() {
  if (!shouldShowDepartureCheckUnfinishedCard()) return "";
  const summary = getDepartureCheckUnfinishedSummary();
  if (!summary || summary.total <= 0) return "";
  const extraText = summary.extraCount > 0 ? `　ほか${summary.extraCount}件` : "";
  return `
    <div class="notice warn departure-check-unfinished-card">
      <p>⚠ 出発前チェック　未完了</p>
      <p>${escapeHtml(summary.firstItem)}${escapeHtml(extraText)}</p>
      <div class="btn-row compact-stack">
        <button id="continueDepartureCheckBtn" class="btn-sub" type="button">チェックを続ける</button>
      </div>
    </div>
  `;
}

function shouldAutoPromptDepartureCheck() {
  const info = getDepartureTimingInfo();
  if (!info) return false;
  if (info.msUntil >= 15 * 60000) return false;

  const nowMs = info.now.getTime();
  const lastMs = Number(state.departureCheck.lastAutoPromptAt || 0);
  if (!lastMs) return true;
  return nowMs - lastMs >= 3 * 60 * 1000;
}

function getDateTimeToday(hhmm) {
  if (hhmm === "none") return null;
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const now = getNowInJst();
  const [h, m] = hhmm.split(":").map(Number);
  const dt = new Date(now);
  dt.setHours(h, m, 0, 0);
  return dt;
}

function renderExecutionStatusBar() {
  const runningTask = getRunningTask();
  if (!runningTask || state.running.isPaused) return "";

  const elapsedText = formatElapsedSmart(getRunningElapsedSeconds());
  return `
    <div class="execution-status-bar" role="status" aria-live="polite">
      <div class="execution-status-main">
        <span class="execution-status-badge">▶ 実行中</span>
        <span class="execution-status-task">${escapeHtml(runningTask.name)}</span>
      </div>
      <span id="executionStatusTime" class="execution-status-time">${elapsedText}</span>
    </div>
  `;
}

function clearExecutionStatusBarTimer() {
  if (executionStatusBarTimer) {
    clearInterval(executionStatusBarTimer);
    executionStatusBarTimer = null;
  }
}

function ensureExecutionStatusBarTimer() {
  const runningTask = getRunningTask();
  if (!runningTask || state.running.isPaused) {
    clearExecutionStatusBarTimer();
    return;
  }
  if (executionStatusBarTimer) return;

  executionStatusBarTimer = setInterval(() => {
    const liveTask = getRunningTask();
    if (!liveTask || state.running.isPaused) {
      clearExecutionStatusBarTimer();
      return;
    }
    const statusTime = document.getElementById("executionStatusTime");
    if (!statusTime) return;
    statusTime.textContent = formatElapsedSmart(getRunningElapsedSeconds());
  }, 1000);
}

function clearViewportScrollLock() {
  if (document.body) {
    document.body.style.overflow = "";
    document.body.style.overflowY = "";
    document.body.style.height = "";
    document.body.style.maxHeight = "";
    document.body.style.position = "";
  }
  if (document.documentElement) {
    document.documentElement.style.overflow = "";
    document.documentElement.style.overflowY = "";
    document.documentElement.style.height = "";
    document.documentElement.style.maxHeight = "";
    document.documentElement.style.position = "";
  }
}

function ensureDepartureCheckViewportScroll() {
  if (state.phase !== "departureCheck") {
    clearViewportScrollLock();
    return;
  }
  if (document.body) {
    document.body.style.overflowY = "auto";
    document.body.style.overflowX = "hidden";
    document.body.style.maxHeight = "none";
    document.body.style.height = "auto";
  }
  if (document.documentElement) {
    document.documentElement.style.overflowY = "auto";
    document.documentElement.style.overflowX = "hidden";
    document.documentElement.style.maxHeight = "none";
    document.documentElement.style.height = "auto";
  }
}

function renderScreen(content) {
  if (state.phase === "departureCheck") {
    ensureDepartureCheckViewportScroll();
  } else {
    clearViewportScrollLock();
  }
  if (state.phase !== "home") {
    if (todayLabel) todayLabel.textContent = `本日：${getTodayDisplayJst()}`;
    if (syncHeaderLabel) syncHeaderLabel.textContent = "";
    if (headerHomeActions) headerHomeActions.innerHTML = "";
  }
  app.innerHTML = `${renderDepartureCheckUnfinishedCard()}${renderExecutionStatusBar()}${renderTopNav()}${renderUiNotice()}${content}`;
  ensureExecutionStatusBarTimer();
  bindTopNav();
  renderReturnCheckReminderOverlay();
  renderSubmissionChecklistOverlay();
  renderMedicineReminderOverlay();
  renderTaskPriorityOverlay();
}

function renderTopNav() {
  if (state.phase === "home") return "";
  const primaryLabel = "ホーム";
  const showTodayTaskBtn = true;
  return `
    <div class="top-nav">
      <button id="homeBtn" class="btn-mini btn-quiet" type="button" ${getBusyDisabledAttr()}>${primaryLabel}</button>
      ${showTodayTaskBtn ? `<button id="todayTaskTopBtn" class="btn-mini btn-quiet" type="button" ${getBusyDisabledAttr()}>今日のタスク</button>` : ""}
    </div>
  `;
}

function bindTopNav() {
  const homeBtn = document.getElementById("homeBtn");
  const todayTaskTopBtn = document.getElementById("todayTaskTopBtn");
  homeBtn?.addEventListener("click", goHome);
  todayTaskTopBtn?.addEventListener("click", () => changePhase("executionList", false));
}

function bindTextAction(id, onActivate) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("click", onActivate);
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onActivate();
  });
}

async function performLogout() {
  try {
    await signOut(auth);
  } catch (_) {
    alert("ログアウトに失敗しました。通信状態を確認して再試行してください。");
  }
}

function goHome() {
  if (state.phase === "home") return;
  if (state.phase === "settings") {
    void stopNotificationSoundPreview();
  }
  state.homeReturnPhase = state.phase;
  state.navHistory.push(state.phase);
  state.phase = "home";
  saveState();
  render();
}

function goBack() {
  if (state.navHistory.length === 0) return;
  state.phase = state.navHistory.pop();
  saveState();
  render();
}

function changePhase(next, pushHistory = true) {
  if (state.phase === "settings" && next !== "settings") {
    void stopNotificationSoundPreview();
  }
  if (next === "execution" || next === "executionList" || next === "homeworkList" || next === "completionHistory") {
    const availability = getHomeActionAvailability();
    if (next === "execution" && !availability.canOpenExecution) return;
    if (next === "homeworkList" && !availability.canOpenHomework) return;
    if (next === "completionHistory" && !availability.canOpenCompletionHistory) return;
  }
  if (pushHistory && state.phase !== next) state.navHistory.push(state.phase);
  if (state.phase !== next && (next === "execution" || next === "executionList")) {
    state.executionTaskListExpanded = false;
  }
  if (state.phase !== next && next === "planning") {
    planningCollapseState = createPlanningCollapseState();
  }
  if (next === "departureCheck") {
    state.departureCheck.activatedOnce = true;
  }
  if (state.phase !== next) {
    removeSubmissionChecklistOverlay();
  }
  state.phase = next;
  if (next !== "home") state.homeReturnPhase = next;
  saveState();
  render();
}

function applyRecurringPlansForSelectedDateIfNeeded() {
  const targetDateKey = getPlanningTargetDateKey();
  if (!targetDateKey) return;
  if (!state.recurringPlansAppliedByDate || typeof state.recurringPlansAppliedByDate !== "object") {
    state.recurringPlansAppliedByDate = {};
  }
  if (state.recurringPlansAppliedByDate[targetDateKey] === true) {
    // Recovery for stale synced flags: if no tasks exist at all, allow rebuilding recurring tasks once.
    if (Array.isArray(state.tasks) && state.tasks.length === 0) {
      delete state.recurringPlansAppliedByDate[targetDateKey];
    } else {
      return;
    }
  }

  const weekdayKey = getWeekdayKeyByDateKey(targetDateKey);
  const applicable = state.recurringPlans.filter((plan) => isRecurringPlanForWeekday(plan, weekdayKey));
  const existingPairs = new Set(
    state.tasks
      .map((task) => {
        const planId = String(task?.recurringPlanId || "");
        const dateKey = String(task?.recurringDateKey || "");
        if (!planId || !dateKey) return "";
        return `${dateKey}::${planId}`;
      })
      .filter(Boolean)
  );
  applicable.forEach((plan) => {
    const pairKey = `${targetDateKey}::${plan.id}`;
    if (existingPairs.has(pairKey)) return;
    state.tasks.push(createTask(plan.name, plan.plannedMinutes, plan.content, {
      recurringPlanId: plan.id,
        recurringDateKey: targetDateKey,
        submissionTemplateId: plan.submissionTemplateId
    }));
    existingPairs.add(pairKey);
  });

  state.recurringPlansAppliedByDate[targetDateKey] = true;
  state.recurringSyncDateKey = targetDateKey;
}

function isRecurringPlanForWeekday(plan, weekdayKey) {
  if (!plan) return false;
  if (plan.repeatType === "daily") return true;
  if (!Array.isArray(plan.days)) return false;
  return plan.days.includes(weekdayKey);
}

function getSortedPendingHomeworkTasks() {
  const todayKey = getTodayKeyJst();
  return state.homeworkTasks
    .filter((item) => {
      if (!item) return false;
      if (!item.done) return true;
      const completedAtMs = Number(item.completedAtMs) || 0;
      const completedDateKey = normalizeTaskDateKey(item.completedDateKey)
        || (completedAtMs > 0 ? getHistoryDateKeyFromTimestampMs(completedAtMs) : "");
      return completedDateKey === todayKey;
    })
    .slice()
    .sort((a, b) => {
      if (a.deadlineDate === b.deadlineDate) return a.name.localeCompare(b.name, "ja");
      return a.deadlineDate.localeCompare(b.deadlineDate);
    });
}

function getHomeworkPendingCount() {
  return getSortedPendingHomeworkTasks().length;
}

function getDateKeyDayNumber(dateKey) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

function getHomeworkRemainingDaysLabel(dateKey, baseDateKey = getCurrentHomeDateKey()) {
  const dueDayNumber = getDateKeyDayNumber(dateKey);
  const baseDayNumber = getDateKeyDayNumber(baseDateKey) ?? getDateKeyDayNumber(getTodayKeyJst());
  if (dueDayNumber === null || baseDayNumber === null) return "";
  const diffDays = dueDayNumber - baseDayNumber;
  if (diffDays > 0) return `提出まであと${diffDays}日`;
  if (diffDays === 0) return "今日提出";
  return "提出期限超過";
}

function formatHomeworkDeadlineLabel(dateKey) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "締切未設定";
  const weekdayKey = getWeekdayKeyByDateKey(dateKey);
  const weekdayLabel = RECURRING_DAY_LABELS[weekdayKey] || "";
  return `${Number(m[2])}/${Number(m[3])}（${weekdayLabel}）締切`;
}

function getHomeworkDeadlineDisplayParts(dateKey) {
  return {
    deadlineLabel: formatHomeworkDeadlineLabel(dateKey),
    remainingLabel: getHomeworkRemainingDaysLabel(dateKey)
  };
}

function formatHomeworkDeadlineWithRemainingLabel(dateKey) {
  const { deadlineLabel, remainingLabel } = getHomeworkDeadlineDisplayParts(dateKey);
  return remainingLabel ? `${deadlineLabel}　${remainingLabel}` : deadlineLabel;
}

function renderHomeHomeworkSummary(pendingHomework) {
  if (!Array.isArray(pendingHomework) || pendingHomework.length === 0) return "";
  const itemsHtml = pendingHomework.map((item) => {
    const deadlineInfo = getHomeworkDeadlineDisplayParts(item.deadlineDate);
    return `
    <p class="homework-summary-line"><span class="homework-summary-name">${escapeHtml(item.name)}</span><span class="homework-summary-meta"><span>${escapeHtml(deadlineInfo.deadlineLabel)}</span>${deadlineInfo.remainingLabel ? `<span class="homework-remaining-label">${escapeHtml(deadlineInfo.remainingLabel)}</span>` : ""}</span></p>
  `;
  }).join("");
  return `
    <div class="summary home-homework-summary">
      <p>宿題・課題</p>
      ${itemsHtml}
    </div>
  `;
}

function formatMedicineDoseSummaryRow(label, dose) {
  if (dose?.done && dose?.doneAt) return `${label}：完了（${dose.doneAt}）`;
  if (dose?.done) return `${label}：完了`;
  return `${label}：未完了`;
}

function renderHomeMedicineSummary() {
  const reminder = normalizeMedicineReminderState(state.medicineReminder, state.dateKey);
  const allDone = isMedicineDoneAll(reminder);
  const statusLabel = allDone ? "今日は完了" : "未完了";
  const cardRoleAttr = allDone
    ? ""
    : 'role="button" tabindex="0" id="openMedicineReminderCard" aria-label="今日の薬確認を開く"';
  return `
    <div class="summary home-medicine-summary ${allDone ? "is-done" : "is-pending"}" ${cardRoleAttr}>
      <p class="home-medicine-title">💊 今日の薬（18:00開始）</p>
      <p class="home-medicine-status">${escapeHtml(statusLabel)}</p>
      <p class="home-medicine-line">${escapeHtml(formatMedicineDoseSummaryRow("青の薬", reminder.blue))}</p>
      <p class="home-medicine-line">${escapeHtml(formatMedicineDoseSummaryRow("赤の薬", reminder.red))}</p>
      ${allDone ? "" : `<div class="btn-row compact-stack"><button id="openMedicineReminderBtn" class="btn-sub" type="button">確認する</button></div>`}
    </div>
  `;
}

function getHomeCompletedCheckSummaryEntries(dateKey = getTodayKeyJst()) {
  const targetDateKey = normalizeTaskDateKey(dateKey) || getTodayKeyJst();
  const entries = [];

  if (state.departureCheck?.done && normalizeTaskDateKey(state.departureCheck?.dateKey || targetDateKey) === targetDateKey) {
    entries.push({
      kind: "departure",
      name: "出発前チェック",
      status: "完了",
      completedAtMs: Number(state.departureCheck?.completedAtMs || 0),
      completedAtLabel: String(state.departureCheck?.completedAtTimeLabel || "--:--")
    });
  }

  if (state.returnCheck?.done && Number(state.returnCheck?.completedAtMs || 0) > 0) {
    const checkDateKey = getHistoryDateKeyFromTimestampMs(Number(state.returnCheck.completedAtMs));
    if (checkDateKey === targetDateKey) {
      entries.push({
        kind: "return",
        name: "帰宅時チェック",
        status: "完了",
        completedAtMs: Number(state.returnCheck.completedAtMs || 0),
        completedAtLabel: String(state.returnCheck.completedAtTimeLabel || formatHistoryEventTime({ occurredAtMs: state.returnCheck.completedAtMs }))
      });
    }
  }

  if (state.clubAfterCheck?.done && normalizeTaskDateKey(state.clubAfterCheck?.dateKey || targetDateKey) === targetDateKey) {
    entries.push({
      kind: "clubAfter",
      name: "部活後チェック",
      status: "完了",
      completedAtMs: Number(state.clubAfterCheck?.completedAtMs || 0),
      completedAtLabel: String(state.clubAfterCheck?.completedAtTimeLabel || "--:--")
    });
  }

  const tomorrowPrepTask = getTasksForDate(targetDateKey).find((task) => isTomorrowPrepFinalCheckTask(task) && task.status === "done");
  if (tomorrowPrepTask) {
    const taskCompletedAt = Number(tomorrowPrepTask.completedAtMs || 0) || Number(tomorrowPrepTask.actualSeconds || 0) ? Date.now() : 0;
    const historyEvent = Array.isArray(state.historyEventsByDate?.[targetDateKey])
      ? state.historyEventsByDate[targetDateKey].find((event) => String(event?.taskId || "") === String(tomorrowPrepTask.id || "") && event?.taskNameSnapshot === TOMORROW_PREP_FINAL_CHECK_TASK_NAME)
      : null;
    const completedAtMs = Number(historyEvent?.occurredAtMs || tomorrowPrepTask.completedAtMs || 0);
    entries.push({
      kind: "tomorrowPrep",
      name: "明日の準備・最終確認",
      status: "完了",
      completedAtMs,
      completedAtLabel: historyEvent?.timeLabel || String(tomorrowPrepTask.completedAtTimeLabel || "--:--") || "--:--"
    });
  }

  return entries
    .filter((entry) => Number.isFinite(Number(entry.completedAtMs)) && Number(entry.completedAtMs) > 0)
    .sort((a, b) => Number(a.completedAtMs || 0) - Number(b.completedAtMs || 0));
}

function renderHomeCompletedCheckSummary() {
  const todayKey = getTodayKeyJst();
  if (normalizeTaskDateKey(getCurrentHomeDateKey()) !== todayKey) return "";
  const entries = getHomeCompletedCheckSummaryEntries(todayKey);
  if (!entries.length) return "";
  return `
    <div class="summary home-completed-check-summary">
      <p class="home-completed-check-title">✅ 今日の完了チェック</p>
      <div class="home-completed-check-list">
        ${entries.map((entry) => `
          <button type="button" class="home-completed-check-card" data-home-completed-check-kind="${escapeHtml(entry.kind)}" aria-label="${escapeHtml(entry.name)}の完了内容を確認">
            <span class="home-completed-check-name">${escapeHtml(entry.name)}</span>
            <span class="home-completed-check-status">${escapeHtml(entry.status)}</span>
            <span class="home-completed-check-time">${escapeHtml(entry.completedAtLabel || "--:--")}</span>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function getCompletedCheckReviewMarkup(kind) {
  if (kind === "departure") {
    const items = [
      ...DEPARTURE_CHECK_READINESS_ITEMS.map((itemText) => ({ label: itemText, value: getDepartureCheckSelection(itemText) })),
      ...DEPARTURE_CHECK_BELONGINGS_ITEMS.map((itemText) => ({ label: itemText, value: getDepartureCheckSelection(itemText) }))
    ];
    const listHtml = items.map(({ label, value }) => `<li><span>${escapeHtml(label)}</span><strong>${escapeHtml(value === "done" || value === "ready" ? "完了" : value === "none" ? "なし" : "未入力")}</strong></li>`).join("");
    return `
      <h3>出発前チェック</h3>
      <p class="home-completed-check-review-meta">完了時間：${escapeHtml(String(state.departureCheck?.completedAtTimeLabel || "--:--"))}</p>
      <ul class="home-completed-check-review-list">${listHtml}</ul>
      <p class="home-completed-check-review-meta">出発直前：${state.departureCheck?.phoneChecked ? "完了" : "未完了"}</p>
    `;
  }

  if (kind === "return") {
    const answerMap = [
      ["宿題・課題を黒ノートに", state.returnCheck.answers.homeworkStatus === "written" ? "記載済" : state.returnCheck.answers.homeworkStatus === "todo" ? "まだなのですぐ書く" : state.returnCheck.answers.homeworkStatus === "none" ? "本日無し" : "未選択"],
      ["学校で配布されたプリント", state.returnCheck.answers.printStatus === "got" ? "もらった" : state.returnCheck.answers.printStatus === "none" ? "本日無し" : "未選択"],
      ["共有事項、困ったことの報告", state.returnCheck.answers.trouble || "(未入力)"],
      ["家庭教師・親への返信", state.returnCheck.answers.reply || "(未入力)"],
      ["部活動の日", state.returnCheck.answers.clubActivityDay === "yes" ? "はい" : state.returnCheck.answers.clubActivityDay === "no" ? "いいえ" : "未選択"]
    ];
    const listHtml = answerMap.map(([label, value]) => `<li><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></li>`).join("");
    return `
      <h3>帰宅時チェック</h3>
      <p class="home-completed-check-review-meta">完了時間：${escapeHtml(String(state.returnCheck?.completedAtTimeLabel || "--:--"))}</p>
      <ul class="home-completed-check-review-list">${listHtml}</ul>
    `;
  }

  if (kind === "clubAfter") {
    const listHtml = CLUB_AFTER_CHECK_ITEM_LABELS.map((label, index) => `<li><span>${state.clubAfterCheck?.checkedItems?.[index] ? "☑" : "□"}</span><strong>${escapeHtml(label)}</strong></li>`).join("");
    return `
      <h3>部活後チェック</h3>
      <p class="home-completed-check-review-meta">完了時間：${escapeHtml(String(state.clubAfterCheck?.completedAtTimeLabel || "--:--"))}</p>
      <ul class="home-completed-check-review-list">${listHtml}</ul>
    `;
  }

  if (kind === "tomorrowPrep") {
    const targetDateKey = getTomorrowPrepTargetDateKey();
    const scheduleItems = getTomorrowPrepScheduleForDate(targetDateKey);
    const checkMap = getTomorrowPrepCheckMap(targetDateKey);
    const isOffDay = getWeekdayKeyByDateKey(targetDateKey) === "sun" || isJapaneseHolidayDateKey(targetDateKey);
    if (isOffDay || checkMap.specialSchedule) {
      const reason = checkMap.specialSchedule ? "対象外（特別日程）" : "対象外（休日）";
      return `
        <h3>明日の準備・最終確認</h3>
        <p class="home-completed-check-review-meta">対象日：${escapeHtml(formatHomeDateHeading(targetDateKey))}</p>
        <p>${reason}</p>
      `;
    }
    const listHtml = scheduleItems.map((subject) => {
      const itemEntries = TOMORROW_PREP_CHECK_ITEM_LABELS.map((label) => {
        const itemKey = `subject:${subject}:${label}`;
        const itemState = getTomorrowPrepItemState(checkMap, itemKey);
        const stateLabel = itemState === "done" ? "済" : itemState === "not-needed" ? "不要" : "未";
        return `<li><span>${stateLabel}</span><strong>${escapeHtml(subject)}：${escapeHtml(label)}</strong></li>`;
      }).join("");
      return itemEntries;
    }).join("");
    return `
      <h3>明日の準備・最終確認</h3>
      <p class="home-completed-check-review-meta">対象日：${escapeHtml(formatHomeDateHeading(targetDateKey))}</p>
      <ul class="home-completed-check-review-list">${listHtml}</ul>
    `;
  }

  return "";
}

function openHomeCompletedCheckReview(kind) {
  const reviewHtml = getCompletedCheckReviewMarkup(kind);
  if (!reviewHtml) return;
  const overlay = document.createElement("div");
  overlay.className = "app-modal-overlay completed-check-review-overlay";
  overlay.id = "completedCheckReviewOverlay";
  overlay.innerHTML = `
    <div class="app-modal completed-check-review-modal" role="dialog" aria-modal="true" aria-label="完了したチェックの確認">
      ${reviewHtml}
      <div class="btn-row compact-stack">
        <button type="button" class="btn-main" data-close-completed-check-review>閉じる</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelectorAll("[data-close-completed-check-review]").forEach((button) => {
    button.addEventListener("click", () => overlay.remove());
  });
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) overlay.remove();
  });
}

function buildDateKeyFromDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatPlanningDateChoice(dateKey, suffixText) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return suffixText;
  const weekdayKey = getWeekdayKeyByDateKey(dateKey);
  const weekdayLabel = RECURRING_DAY_LABELS[weekdayKey] || "";
  return `${Number(m[2])}/${Number(m[3])}（${weekdayLabel}） ${suffixText}`;
}

function getPlanningDateChoices() {
  const todayDateKey = getTodayKeyJst();
  const tomorrowDateKey = addDaysToDateKey(todayDateKey, 1);
  return {
    todayDateKey,
    tomorrowDateKey,
    todayLabel: formatPlanningDateChoice(todayDateKey, "今日"),
    tomorrowLabel: formatPlanningDateChoice(tomorrowDateKey, "明日")
  };
}

function getDaySwitchTestSnapshotKey() {
  return "selfsupportapp-day-switch-test-snapshot";
}

function getDaySwitchTestSnapshot() {
  try {
    const raw = localStorage.getItem(getDaySwitchTestSnapshotKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_) {
    return null;
  }
}

function setDaySwitchTestSnapshot(snapshot) {
  localStorage.setItem(getDaySwitchTestSnapshotKey(), JSON.stringify(snapshot));
}

function clearDaySwitchTestSnapshot() {
  localStorage.removeItem(getDaySwitchTestSnapshotKey());
}

function runDaySwitchTest() {
  const storedSnapshot = daySwitchTestSnapshot || getDaySwitchTestSnapshot();
  const snapshot = storedSnapshot || structuredClone(state);
  if (!storedSnapshot) {
    setDaySwitchTestSnapshot(snapshot);
    daySwitchTestSnapshot = snapshot;
  }
  if (daySwitchTestSyncWritesBlockedSnapshot === null) {
    daySwitchTestSyncWritesBlockedSnapshot = syncWritesBlocked;
  }
  syncWritesBlocked = true;
  const baseDateKey = normalizeTaskDateKey(state.dateKey) || getTodayKeyJst();
  daySwitchTestTodayKeyOverride = addDaysToDateKey(baseDateKey, 1);
  const nextState = normalizeLoadedState(snapshot);
  replaceState(nextState);
  state.phase = "home";
  state.homeViewMode = "current";
  state.previousDayArchive = normalizePreviousDayArchive(state.previousDayArchive);
  daySwitchTestMessage = `翌日切替テストを実行しました（表示日: ${daySwitchTestTodayKeyOverride}）`;
  saveState({ skipRemote: true });
  render();
}

function restoreDaySwitchTest() {
  const snapshot = daySwitchTestSnapshot || getDaySwitchTestSnapshot();
  if (!snapshot) {
    daySwitchTestMessage = "元に戻せる保存済み状態がありません。";
    renderSettings();
    return;
  }
  daySwitchTestTodayKeyOverride = "";
  daySwitchTestSnapshot = null;
  clearDaySwitchTestSnapshot();
  if (daySwitchTestSyncWritesBlockedSnapshot !== null) {
    syncWritesBlocked = daySwitchTestSyncWritesBlockedSnapshot;
    daySwitchTestSyncWritesBlockedSnapshot = null;
  }
  const restoredState = normalizeLoadedState(snapshot);
  restoredState.phase = snapshot.phase === "settings" ? "settings" : "home";
  restoredState.homeViewMode = "current";
  restoredState.planFor = "today";
  restoredState.dayClosed = false;
  restoredState.goPressedAt = null;
  restoredState.previousDayPending = null;
  replaceState(restoredState);
  daySwitchTestMessage = "元の状態へ戻しました。";
  saveState({ skipRemote: true });
  render();
}

function formatPlanningMonthDayText(dateKey) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "--/--";
  return `${Number(m[2])}/${Number(m[3])}`;
}

function showNextDayViewConfirmDialog(nextDateKey) {
  return new Promise((resolve) => {
    document.getElementById("nextDayViewConfirmOverlay")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "nextDayViewConfirmOverlay";
    overlay.className = "app-modal-overlay";
    overlay.innerHTML = `
      <div class="app-modal" role="dialog" aria-modal="true" aria-labelledby="nextDayViewConfirmTitle">
        <h3 id="nextDayViewConfirmTitle">⚠ 確認</h3>
        <p>翌日（${escapeHtml(formatPlanningMonthDayText(nextDateKey))}）の予定の表示ですが、</p>
        <p>問題ないですか？</p>
        <div class="btn-row split compact-stack app-modal-actions">
          <button id="nextDayViewConfirmYesBtn" class="btn-main" type="button">はい</button>
          <button id="nextDayViewConfirmCancelBtn" class="btn-quiet" type="button">キャンセル</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const closeWith = (result) => {
      overlay.remove();
      resolve(Boolean(result));
    };

    document.getElementById("nextDayViewConfirmYesBtn")?.addEventListener("click", () => closeWith(true));
    document.getElementById("nextDayViewConfirmCancelBtn")?.addEventListener("click", () => closeWith(false));
  });
}

function addRecurringPlansToDate(dateKey, planIds = []) {
  const selectedDateKey = normalizeTaskDateKey(dateKey);
  if (!selectedDateKey) return { added: 0, skipped: 0 };
  const targetPlans = state.recurringPlans.filter((plan) => planIds.includes(plan.id));
  const existingPairs = new Set(
    getTasksForDate(selectedDateKey)
      .map((task) => {
        const planId = String(task?.recurringPlanId || "");
        if (!planId) return "";
        return `${selectedDateKey}::${planId}`;
      })
      .filter(Boolean)
  );
  let added = 0;
  let skipped = 0;
  targetPlans.forEach((plan) => {
    const pairKey = `${selectedDateKey}::${plan.id}`;
    if (existingPairs.has(pairKey)) {
      skipped += 1;
      return;
    }
    state.tasks.push(createTask(plan.name, plan.plannedMinutes, plan.content, {
      recurringPlanId: plan.id,
      recurringDateKey: selectedDateKey,
      targetDateKey: selectedDateKey,
      submissionTemplateId: plan.submissionTemplateId
    }));
    existingPairs.add(pairKey);
    added += 1;
  });
  return { added, skipped };
}

const GPT_IMPORT_SCHEMA = "selfsupport-study-plan";
const GPT_IMPORT_MAX_TASKS = 30;

function normalizeGptPlannedStartTime(value) {
  const m = String(value ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "";
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return "";
  return `${String(hour).padStart(2, "0")}:${m[2]}`;
}

const GPT_PLAN_TIME_FIELDS = [
  { key: "wakeUp", label: "起床" },
  { key: "departure", label: "出発" },
  { key: "returnHome", label: "帰宅" },
  { key: "studyStart", label: "学習開始" }
];

// Omitted/null/empty entries keep the current value; invalid ones are errors.
function parseGptPlanTimes(raw) {
  const values = {};
  if (raw === undefined || raw === null) return { values };
  if (typeof raw !== "object" || Array.isArray(raw)) return { error: "planTimes はオブジェクトで指定してください。" };
  // Tolerate case/underscore variants (e.g. "wake_up", "studystart"); reject unknown keys instead of silently dropping them.
  const canonical = new Map(GPT_PLAN_TIME_FIELDS.map(({ key }) => [key.toLowerCase(), key]));
  const seen = {};
  for (const rawKey of Object.keys(raw)) {
    const key = canonical.get(rawKey.toLowerCase().replace(/[^a-z0-9]/g, ""));
    if (!key) return { error: `planTimes に未対応の項目「${rawKey}」があります。使用できるのは wakeUp / departure / returnHome / studyStart です。` };
    if (key in seen) return { error: `planTimes.${key} が重複して指定されています。` };
    seen[key] = raw[rawKey];
  }
  for (const { key } of GPT_PLAN_TIME_FIELDS) {
    const value = seen[key];
    if (value === undefined || value === null || value === "") continue;
    const normalized = normalizeGptPlannedStartTime(value);
    if (!normalized) return { error: `planTimes.${key} は HH:MM 形式（24時間表記）にしてください。` };
    values[key] = normalized;
  }
  return { values };
}

// Study tasks are the plain ones; recurring (fixed) and homework-linked tasks are kept.
// The final-check task is kept unless it was itself created by a GPT import.
function isGptReplaceableStudyTask(task) {
  if (task.recurringPlanId || task.homeworkId) return false;
  return !isTomorrowPrepFinalCheckTask(task) || Boolean(task.gptImportId);
}

function normalizeGptMatchName(name) {
  return String(name || "").normalize("NFKC").replace(/\s+/g, "").toLowerCase();
}

// A task counts as having results once it was started, has recorded time/memo, or is running.
function gptTaskHasActuals(task, dateKey) {
  if (task.status !== "pending") return true;
  if (Number(task.actualSeconds) > 0) return true;
  if (String(task.memo || "").trim() || String(task.closeAction || "").trim()) return true;
  if (state.running?.taskId === task.id) return true;
  const events = state.historyEventsByDate?.[dateKey];
  return Array.isArray(events) && events.some((event) => event
    && event.taskId === task.id && String(event.type || "").startsWith("task_"));
}

// Pure: classifies the import against current tasks without changing any data.
function analyzeGptImport(items, dateKey) {
  const existing = getTasksForDate(dateKey);
  const study = existing.filter(isGptReplaceableStudyTask);
  const kept = study.filter((task) => gptTaskHasActuals(task, dateKey));
  const unstarted = study.filter((task) => !gptTaskHasActuals(task, dateKey));
  const protectedPool = existing.filter((task) => !isGptReplaceableStudyTask(task) && !task.homeworkId);
  const used = new Set();
  const rows = items.map((item, index) => ({ index, name: item.name, action: "new" }));
  const normNames = items.map((item) => normalizeGptMatchName(item.name));

  items.forEach((item, index) => {
    if (!item.taskKey) return;
    const keptHit = kept.find((task) => !used.has(task.id) && task.gptTaskKey === item.taskKey);
    if (keptHit) {
      used.add(keptHit.id);
      rows[index] = { ...rows[index], action: "skip_kept", taskId: keptHit.id };
      return;
    }
    const pendingHit = unstarted.find((task) => !used.has(task.id) && task.gptTaskKey === item.taskKey);
    if (pendingHit) {
      used.add(pendingHit.id);
      rows[index] = { ...rows[index], action: "update", taskId: pendingHit.id };
    }
  });

  const keysCompatible = (item, task) => !item.taskKey || !task.gptTaskKey || item.taskKey === task.gptTaskKey;
  items.forEach((item, index) => {
    if (rows[index].taskId) return;
    const protectedHit = protectedPool.find((task) => !used.has(task.id) && normalizeGptMatchName(task.name) === normNames[index]);
    if (protectedHit) {
      used.add(protectedHit.id);
      rows[index] = {
        ...rows[index],
        action: "protected_dup",
        taskId: protectedHit.id,
        dupLabel: protectedHit.recurringPlanId ? "定期予定" : "最終確認",
        dupHasActuals: gptTaskHasActuals(protectedHit, dateKey)
      };
      return;
    }
    const pendingHit = unstarted.find((task) => !used.has(task.id) && normalizeGptMatchName(task.name) === normNames[index] && keysCompatible(item, task));
    if (pendingHit) {
      used.add(pendingHit.id);
      rows[index] = { ...rows[index], action: "update", taskId: pendingHit.id };
      return;
    }
    const keptHit = kept.find((task) => !used.has(task.id) && normalizeGptMatchName(task.name) === normNames[index] && keysCompatible(item, task));
    if (keptHit) {
      used.add(keptHit.id);
      rows[index] = { ...rows[index], action: "skip_candidate", taskId: keptHit.id };
    }
  });

  const matchedIds = new Set(rows.map((row) => row.taskId).filter(Boolean));
  return {
    rows,
    keptTasks: kept.map((task) => ({ id: task.id, name: task.name, matched: matchedIds.has(task.id) })),
    deleteTasks: unstarted.filter((task) => !matchedIds.has(task.id)).map((task) => ({ id: task.id, name: task.name }))
  };
}

function parseGptPlanJson(rawText, planningDateKey) {
  const text = String(rawText || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  if (!text) return { error: "JSONを貼り付けてください。" };
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { error: "JSONの形式が正しくありません。GPTの出力をそのまま貼り付けてください。" };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "JSONの形式が正しくありません。" };
  if (data.schema !== GPT_IMPORT_SCHEMA || data.version !== 1) {
    return { error: `schema は "${GPT_IMPORT_SCHEMA}"、version は 1 を指定してください。` };
  }

  const targetDateKey = normalizeTaskDateKey(data.targetDate);
  const dayNumber = getDateKeyDayNumber(targetDateKey);
  if (!targetDateKey || dayNumber === null || new Date(dayNumber * 86400000).toISOString().slice(0, 10) !== targetDateKey) {
    return { error: "targetDate は YYYY-MM-DD 形式の実在する日付にしてください。" };
  }
  if (dayNumber < getDateKeyDayNumber(getTodayKeyJst())) {
    return { error: "過去の日付の予定は取り込めません。当日または翌日以降の日付にしてください。" };
  }
  if (targetDateKey !== normalizeTaskDateKey(planningDateKey)) {
    return { error: `取込対象日（${targetDateKey}）が、いま開いている予定入力の日付（${planningDateKey}）と違います。` };
  }

  const importId = data.importId === undefined || data.importId === null ? "" : String(data.importId).trim();
  if (importId.length > 64) return { error: "importId は64文字以内にしてください。" };

  if (!Array.isArray(data.tasks) || data.tasks.length === 0) return { error: "tasks が空です。" };
  if (data.tasks.length > GPT_IMPORT_MAX_TASKS) return { error: `tasks は${GPT_IMPORT_MAX_TASKS}件までです。` };

  const items = [];
  for (let i = 0; i < data.tasks.length; i += 1) {
    const raw = data.tasks[i];
    const label = `tasks[${i + 1}]`;
    if (!raw || typeof raw !== "object") return { error: `${label}: 形式が正しくありません。` };
    let name = String(raw.name ?? "").trim();
    if (!name) return { error: `${label}: name がありません。` };
    const minutes = Number(raw.plannedMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600) {
      return { error: `${label}: plannedMinutes は1〜600の整数にしてください。` };
    }
    if (raw.problemCount !== undefined && raw.problemCount !== null) {
      const count = Number(raw.problemCount);
      if (!Number.isInteger(count) || count < 1 || count > 999) {
        return { error: `${label}: problemCount は1〜999の整数にしてください。` };
      }
      if (!/\d+\s*題/.test(name)) name = `${name}（${count}題）`;
    }
    if (name.length > 60) return { error: `${label}: name が長すぎます（60文字以内）。` };
    let plannedStartTime = "";
    if (raw.plannedStartTime !== undefined && raw.plannedStartTime !== null && raw.plannedStartTime !== "") {
      plannedStartTime = normalizeGptPlannedStartTime(raw.plannedStartTime);
      if (!plannedStartTime) return { error: `${label}: plannedStartTime は HH:MM 形式にしてください。` };
    }
    let order = i + 1;
    if (raw.order !== undefined && raw.order !== null) {
      order = Number(raw.order);
      if (!Number.isInteger(order) || order < 1) return { error: `${label}: order は1以上の整数にしてください。` };
    }
    let taskKey = "";
    if (raw.taskKey !== undefined && raw.taskKey !== null && raw.taskKey !== "") {
      taskKey = String(raw.taskKey).trim();
      if (!/^[A-Za-z0-9_-]{1,32}$/.test(taskKey)) return { error: `${label}: taskKey は半角英数字・-・_ の32文字以内にしてください。` };
      if (items.some((item) => item.taskKey === taskKey)) return { error: `${label}: taskKey「${taskKey}」が重複しています。` };
    }
    items.push({ name, plannedMinutes: minutes, plannedStartTime, taskKey, order, index: i });
  }
  items.sort((a, b) => (a.order - b.order) || (a.index - b.index));

  const planTimesResult = parseGptPlanTimes(data.planTimes);
  if (planTimesResult.error) return { error: planTimesResult.error };

  const existing = getTasksForDate(targetDateKey);
  const tasks = items.map(({ name, plannedMinutes, plannedStartTime, taskKey }) => ({ name, plannedMinutes, plannedStartTime, taskKey }));
  return {
    plan: {
      importId,
      targetDateKey,
      isToday: targetDateKey === getTodayKeyJst(),
      tasks,
      planTimeChanges: GPT_PLAN_TIME_FIELDS.map(({ key, label }) => ({
        key,
        label,
        before: state.planTimes?.[key] || "",
        after: planTimesResult.values[key] || ""
      })),
      analysis: analyzeGptImport(tasks, targetDateKey),
      alreadyImported: Boolean(importId) && existing.some((task) => task.gptImportId === importId)
    }
  };
}

function applyGptPlanImport(plan, choices = {}) {
  const dateKey = plan.targetDateKey;
  if (getDateKeyDayNumber(dateKey) < getDateKeyDayNumber(getTodayKeyJst())) return false;
  const analysis = plan.analysis;
  const byId = new Map(state.tasks.map((task) => [task.id, task]));
  const removeIds = new Set(analysis.deleteTasks.map((task) => task.id));
  const updateIds = new Set();
  const block = [];

  plan.tasks.forEach((item, index) => {
    const row = analysis.rows[index];
    const makeNew = () => createTask(item.name, item.plannedMinutes, "", {
      targetDateKey: dateKey,
      plannedStartTime: item.plannedStartTime,
      gptImportId: plan.importId,
      gptTaskKey: item.taskKey
    });
    if (row.action === "update") {
      const base = byId.get(row.taskId);
      updateIds.add(row.taskId);
      block.push({
        ...base,
        name: item.name,
        plannedMinutes: item.plannedMinutes,
        plannedStartTime: item.plannedStartTime || null,
        gptImportId: plan.importId || base.gptImportId || null,
        gptTaskKey: item.taskKey || base.gptTaskKey || null
      });
    } else if (row.action === "new") {
      block.push(makeNew());
    } else if (row.action === "skip_candidate" && choices.addCandidate?.[index]) {
      block.push(makeNew());
    } else if (row.action === "protected_dup" && choices.dupPriority?.[index] === "import" && !row.dupHasActuals) {
      removeIds.add(row.taskId);
      block.push(makeNew());
    }
  });

  const keptIds = new Set(analysis.keptTasks.map((task) => task.id));
  const rest = [];
  let anchor = null;
  let lastKeptIndex = -1;
  state.tasks.forEach((task) => {
    if (isTaskForDate(task, dateKey) && (removeIds.has(task.id) || updateIds.has(task.id))) {
      if (anchor === null) anchor = rest.length;
      return;
    }
    rest.push(task);
    if (keptIds.has(task.id)) lastKeptIndex = rest.length - 1;
  });
  const insertAt = anchor === null ? rest.length : Math.max(anchor, lastKeptIndex + 1);
  rest.splice(insertAt, 0, ...block);
  state.tasks = rest;
  let departureChanged = false;
  (plan.planTimeChanges || []).forEach((change) => {
    if (!change.after || change.after === state.planTimes[change.key]) return;
    state.planTimes[change.key] = change.after;
    if (change.key === "departure") departureChanged = true;
  });
  if (departureChanged) refreshDepartureNotification();
  if (state.planningForm.mode === "edit") state.planningForm = createPlanningForm();
  return true;
}

function renderGptImportPanel() {
  const panel = gptImportPanel;
  if (!panel.open) return "";
  const preview = panel.preview;
  let previewHtml = "";
  if (preview) {
    const total = preview.tasks.reduce((sum, item) => sum + item.plannedMinutes, 0);
    const analysis = preview.analysis;
    const choices = panel.choices || {};
    const rowHtml = (row) => {
      const item = preview.tasks[row.index];
      const time = `<span>${item.plannedMinutes}分</span>${item.plannedStartTime ? ` <span>（${escapeHtml(item.plannedStartTime)}〜）</span>` : ""}`;
      const label = `${escapeHtml(item.name)} ${time}`;
      if (row.action === "skip_candidate") {
        return `<li>${label}<br><label class="helper"><input type="checkbox" data-gpt-add-candidate="${row.index}" ${choices.addCandidate?.[row.index] ? "checked" : ""}> 実績のある同名タスクとは別に追加する（未チェックなら追加しません）</label></li>`;
      }
      if (row.action === "protected_dup") {
        if (row.dupHasActuals) {
          return `<li>${label}<br><span class="helper">同名の${row.dupLabel}に実績があるため、アプリ側を残し取り込みません。</span></li>`;
        }
        const pick = choices.dupPriority?.[row.index] === "import" ? "import" : "app";
        return `<li>${label}<br><span class="helper">同名の${row.dupLabel}が登録済みです。</span>
          <label class="helper"><input type="radio" name="gptDup${row.index}" data-gpt-dup-priority="${row.index}" value="app" ${pick === "app" ? "checked" : ""}> アプリ側を残す（取り込まない）</label>
          <label class="helper"><input type="radio" name="gptDup${row.index}" data-gpt-dup-priority="${row.index}" value="import" ${pick === "import" ? "checked" : ""}> 取込を優先（この日のアプリ側タスクを外す）</label></li>`;
      }
      return `<li>${label}</li>`;
    };
    const rowsOf = (...actions) => analysis.rows.filter((row) => actions.includes(row.action));
    const section = (title, html) => (html ? `<p class="helper"><strong>${title}</strong></p>${html}` : "");
    const listOf = (rows) => (rows.length ? `<ol class="confirm-list">${rows.map(rowHtml).join("")}</ol>` : "");
    const namesOf = (tasks) => (tasks.length ? `<ul class="confirm-list">${tasks.map((task) => `<li>${escapeHtml(task.name)}</li>`).join("")}</ul>` : "");
    const timeCell = (value) => escapeHtml(formatTimeForDisplay(value || ""));
    const planTimeHtml = `<table class="gpt-plan-times" style="width:100%;text-align:left"><thead><tr><th>項目</th><th>変更前</th><th>変更後</th></tr></thead><tbody>${
      preview.planTimeChanges.map((change) => `<tr><td>${change.label}</td><td>${timeCell(change.before)}</td><td>${
        !change.after ? "JSON指定なし（変更しません）" : (change.after !== change.before ? `<strong>${timeCell(change.after)}</strong>` : "変更なし")
      }</td></tr>`).join("")
    }</tbody></table>`;
    const keptHtml = analysis.keptTasks.length
      ? `<ul class="confirm-list">${analysis.keptTasks.map((task) => `<li>${escapeHtml(task.name)}${task.matched ? "（GPTの予定と同じタスクとして取込済み扱い）" : ""}</li>`).join("")}</ul>`
      : "";
    previewHtml = `
      <p class="helper">${escapeHtml(formatHomeDateHeading(preview.targetDateKey))}${preview.isToday ? "（当日）" : ""} の学習予定を取り込みます。まだ登録していません。</p>
      ${preview.alreadyImported ? '<p class="helper">※ 同じ importId を取込済みです。再取込すると未着手タスクの手動修正は上書きされます。</p>' : ""}
      ${section("基本予定時刻", planTimeHtml)}
      ${section("新規登録するタスク", listOf(rowsOf("new")))}
      ${section("更新するタスク（未着手）", listOf(rowsOf("update")))}
      ${section("保持する実績付きタスク（変更しません）", keptHtml)}
      ${section("削除する未着手タスク", namesOf(analysis.deleteTasks))}
      ${section("重複の可能性があるタスク", listOf(rowsOf("skip_candidate", "protected_dup")))}
      ${section("取込済みとして追加しないタスク", listOf(rowsOf("skip_kept")))}
      <p class="helper">GPT予定の合計 ${escapeHtml(formatStudyTotalDuration(total))}（${preview.tasks.length}件）。定期予定・宿題・生活管理には影響しません。</p>
      <div class="btn-row compact-stack">
        <button id="gptImportApplyBtn" class="btn-main" type="button" ${getBusyDisabledAttr()}>この内容で登録</button>
        <button id="gptImportCancelBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>キャンセル</button>
      </div>
    `;
  }
  return `
    <div class="task-card">
      <h3>GPTから予定を取り込む</h3>
      <textarea id="gptImportText" rows="8" placeholder="GPTが出力したJSONを貼り付け">${escapeHtml(panel.text)}</textarea>
      ${panel.error ? `<p class="helper" role="alert">${escapeHtml(panel.error)}</p>` : ""}
      <div class="btn-row compact-stack">
        <button id="gptImportPreviewBtn" class="btn-sub" type="button" ${getBusyDisabledAttr()}>内容を確認</button>
        <button id="gptImportCloseBtn" class="btn-quiet" type="button" ${getBusyDisabledAttr()}>閉じる</button>
      </div>
      ${previewHtml}
    </div>
  `;
}

function bindGptImportEvents() {
  document.getElementById("openGptImportBtn")?.addEventListener("click", () => {
    gptImportPanel = { ...gptImportPanel, open: !gptImportPanel.open };
    renderPlanning();
  });
  document.getElementById("gptImportText")?.addEventListener("input", (e) => {
    if (shouldSkipInputWhileComposing(e)) return;
    gptImportPanel.text = e.target.value;
    gptImportPanel.preview = null;
    gptImportPanel.error = "";
  });
  document.getElementById("gptImportPreviewBtn")?.addEventListener("click", () => {
    const text = document.getElementById("gptImportText")?.value || "";
    const result = parseGptPlanJson(text, getPlanningTargetDateKey());
    gptImportPanel = { open: true, text, preview: result.plan || null, error: result.error || "", choices: {} };
    renderPlanning();
  });
  document.querySelectorAll("[data-gpt-add-candidate]").forEach((el) => {
    el.addEventListener("change", () => {
      const choices = gptImportPanel.choices || (gptImportPanel.choices = {});
      choices.addCandidate = { ...(choices.addCandidate || {}), [el.getAttribute("data-gpt-add-candidate")]: el.checked };
    });
  });
  document.querySelectorAll("[data-gpt-dup-priority]").forEach((el) => {
    el.addEventListener("change", () => {
      if (!el.checked) return;
      const choices = gptImportPanel.choices || (gptImportPanel.choices = {});
      choices.dupPriority = { ...(choices.dupPriority || {}), [el.getAttribute("data-gpt-dup-priority")]: el.value };
    });
  });
  document.getElementById("gptImportCancelBtn")?.addEventListener("click", () => {
    gptImportPanel = { open: true, text: gptImportPanel.text, preview: null, error: "", choices: {} };
    renderPlanning();
  });
  document.getElementById("gptImportCloseBtn")?.addEventListener("click", () => {
    gptImportPanel = { open: false, text: "", preview: null, error: "" };
    renderPlanning();
  });
  document.getElementById("gptImportApplyBtn")?.addEventListener("click", () => {
    const preview = gptImportPanel.preview;
    if (!preview) return;
    const current = parseGptPlanJson(gptImportPanel.text, getPlanningTargetDateKey());
    if (!current.plan) {
      gptImportPanel.error = current.error;
      gptImportPanel.preview = null;
      renderPlanning();
      return;
    }
    if (JSON.stringify(current.plan.analysis) !== JSON.stringify(preview.analysis)
      || JSON.stringify(current.plan.planTimeChanges) !== JSON.stringify(preview.planTimeChanges)
      || current.plan.targetDateKey !== preview.targetDateKey) {
      gptImportPanel = { ...gptImportPanel, preview: current.plan, choices: {}, error: "状況が変わったため確認内容を更新しました。内容を確認して、もう一度登録してください。" };
      renderPlanning();
      return;
    }
    const removeCount = current.plan.analysis.deleteTasks.length;
    if (removeCount > 0
      && !window.confirm(`未着手の学習タスク${removeCount}件を削除し、GPTの予定を登録します。実績のあるタスクは変更しません。よろしいですか？`)) {
      return;
    }
    if (!applyGptPlanImport(current.plan, gptImportPanel.choices || {})) return;
    saveState();
    gptImportPanel = { open: false, text: "", preview: null, error: "" };
    setUiNotice("success", `GPTの予定を取り込みました（${current.plan.tasks.length}件）`, { autoHideMs: 2600 });
    renderPlanning();
  });
}

function getPlanningTargetDateKey() {
  return normalizeTaskDateKey(state.planningTargetDateKey)
    || normalizeTaskDateKey(getDisplayedHomeDateKey())
    || normalizeTaskDateKey(getCurrentHomeDateKey())
    || getTodayKeyJst();
}

function getWeekdayKeyByDateKey(dateKey) {
  const m = String(dateKey || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "sun";
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const keys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return keys[dt.getDay()] || "sun";
}

function findTask(id) {
  return state.tasks.find((t) => t.id === id);
}

function getPlanningFormTaskName() {
  const direct = String(state.planningForm.taskName || "").trim();
  if (direct) return direct;
  if (state.planningForm.taskNameChoice === TASK_NAME_NEW) return String(state.planningForm.customTaskName || "").trim();
  return String(state.planningForm.taskNameChoice || "").trim();
}

function getPlanningFormMinutes() {
  return sanitizeMinutes(state.planningForm.customMinutes || state.planningForm.minutesChoice);
}

function getSortedTaskNameOptions() {
  return [...state.taskNameStats]
    .sort((a, b) => {
      if (b.lastUsedAt !== a.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
      return a.name.localeCompare(b.name, "ja");
    })
    .slice(0, 10);
}

function updateTotalPlanned(tasks = getPlanningVisibleTasks()) {
  const totalEl = document.getElementById("totalPlanned");
  if (!totalEl) return;
  totalEl.textContent = `学習予定時間の合計 ${formatStudyTotalDuration(sumPlanned(tasks))}`;
}

function getCounts(tasks = state.tasks) {
  const source = Array.isArray(tasks) ? tasks : [];
  const done = source.filter((t) => t.status === "done").length;
  return { total: source.length, done, unfinished: source.length - done };
}

function sumPlanned(tasks = state.tasks) {
  const source = Array.isArray(tasks) ? tasks : [];
  return source.reduce((sum, t) => sum + sanitizeMinutes(t.plannedMinutes), 0);
}

function sumActualMinutes(tasks = state.tasks) {
  const source = Array.isArray(tasks) ? tasks : [];
  return source.reduce((sum, t) => sum + secondsToMinutes(t.actualSeconds), 0);
}

function secondsToMinutes(sec) {
  if (typeof sec !== "number" || sec <= 0) return 0;
  return Math.ceil(sec / 60);
}

function formatMinutesAsHourMinute(minutes) {
  const total = sanitizeMinutesOrZero(minutes);
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  return `${hour}時間${minute}分`;
}

function formatStudyTotalDuration(minutes) {
  const total = sanitizeMinutesOrZero(minutes);
  if (total > 60) return formatMinutesAsHourMinute(total);
  return `${total}分`;
}

function toCircledNumber(n) {
  const circled = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩", "⑪", "⑫", "⑬", "⑭", "⑮", "⑯", "⑰", "⑱", "⑲", "⑳"];
  if (n >= 1 && n <= circled.length) return circled[n - 1];
  return `${n}`;
}

function splitReportContent(text, chunkSize) {
  const source = String(text || "").trim();
  if (!source) return ["(未入力)"];
  const out = [];
  const minTail = Math.max(8, Math.floor(chunkSize * 0.4));
  for (let i = 0; i < source.length;) {
    const remaining = source.length - i;
    if (remaining <= chunkSize) {
      out.push(source.slice(i));
      break;
    }

    let take = chunkSize;
    if (remaining - chunkSize < minTail) {
      // Avoid a tiny trailing line by balancing the current/next lines.
      take = Math.ceil(remaining / 2);
    }

    out.push(source.slice(i, i + take));
    i += take;
  }
  return out;
}

function sanitizeMinutes(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(600, Math.max(1, Math.round(n)));
}

function sanitizeMinutesOrZero(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n);
}

function sanitizeTimeValue(value, fallback) {
  return /^\d{2}:\d{2}$/.test(value) ? value : fallback;
}

function formatTimeForDisplay(value) {
  if (value === "none") return "なし";
  if (!value) return "--:--";
  const [h, m] = value.split(":");
  return `${Number(h)}:${m}`;
}

function renderHourOptions(selected) {
  const h = Number.isFinite(selected) ? selected : 7;
  return Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${i === h ? "selected" : ""}>${String(i).padStart(2, "0")}</option>`).join("");
}

function renderMinute5Options(selected) {
  const m = Number.isFinite(selected) ? selected : 0;
  const list = [];
  for (let i = 0; i < 60; i += 5) {
    list.push(`<option value="${i}" ${i === m ? "selected" : ""}>${String(i).padStart(2, "0")}</option>`);
  }
  return list.join("");
}

function getTimeParts(value, fallback) {
  const base = /^\d{2}:\d{2}$/.test(value) ? value : fallback;
  const [h, m] = base.split(":").map(Number);
  const minute = Math.floor(m / 5) * 5;
  return { hour: h, minute };
}

function formatHHMM(hour, minute) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function getTaskStatusLabel(status) {
  if (status === "done") return "完了";
  if (status === "deferred") return "明日に回す";
  if (status === "discarded") return "不要になった";
  return "未完了";
}

function getReportedTaskName(task) {
  const taskName = String(task?.name || task?.taskName || "").trim();
  return task?.recurringPlanId ? `★${taskName}` : taskName;
}

function clearTickTimer() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function ensurePhaseRefreshTimer() {
  if (phaseRefreshTimer) return;
  phaseRefreshTimer = setInterval(() => {
    if (!authReady || !currentUser || !syncReady) return;
    const promptStateChanged = syncReturnCheckReminderState();
    if (promptStateChanged) {
      saveState();
    }
    renderReturnCheckReminderOverlay();
    renderMedicineReminderOverlay();
    if (state.running.taskId && !state.running.isPaused) {
      checkOverrunNotification(getRunningElapsedSeconds());
      if (state.phase === "execution") return;
    }
    requestPassiveRender();
  }, 10000);
}

function clearPhaseRefreshTimer() {
  if (!phaseRefreshTimer) return;
  clearInterval(phaseRefreshTimer);
  phaseRefreshTimer = null;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
