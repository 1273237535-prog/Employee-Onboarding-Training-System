const mobileButtons = document.querySelectorAll("[data-mobile-screen]");
const mobileScreens = document.querySelectorAll("[data-screen]");
const mobileTabButtons = document.querySelectorAll(".h5-tabbar [data-mobile-goto]");
const mobileBackButton = document.querySelector("[data-mobile-back]");
const adminButtons = document.querySelectorAll("[data-admin-view]");
const adminViews = document.querySelectorAll("[data-view]");
const adminTitle = document.querySelector("[data-admin-title]");
const toast = document.querySelector(".prototype-toast");

const apiBase = getApiBase();
const apiTimeoutMs = 2800;
const adminTitles = {
  dashboard: "进度结果看板",
  project: "培训项目管理",
  create: "创建 / 编辑培训项目",
  map: "学习地图配置",
  checkpoint: "关卡编辑",
  resource: "学习资料管理",
  question: "题库管理",
  exam: "考试配置",
  student: "学员明细与个人档案",
  followup: "需跟进学员",
  permission: "权限规则",
  notice: "钉钉消息提醒",
};

const mobileParents = {
  entry: "entry",
  auth: "entry",
  home: "map",
  map: "home",
  level: "map",
  course: "map",
  category: "course",
  reader: "course",
  exam: "level",
  result: "exam",
  progress: "home",
  message: "home",
};

const mobileRootScreens = new Set(["home", "map", "progress"]);

const mobileTabScreens = {
  home: "home",
  message: "home",
  map: "map",
  level: "map",
  course: "map",
  category: "map",
  reader: "map",
  exam: "map",
  result: "map",
  progress: "progress",
};

const mobileTitles = {
  entry: "钉钉学习入口",
  auth: "身份识别",
  home: "新人入职培训",
  map: "学习地图",
  level: "关卡详情",
  course: "知识库学习",
  category: "学习单元",
  reader: "知识库文档",
  exam: "关卡考试",
  result: "通关结果",
  progress: "我的进度",
  message: "钉钉提醒",
};

function isMobileRootScreen(screen) {
  return mobileRootScreens.has(screen);
}

function getMobileTabScreen(screen) {
  return mobileTabScreens[screen] || "";
}

function resetMobileHistory() {
  mobileHistory.length = 0;
}

const statusMeta = {
  locked: ["未解锁", "gray"],
  available: ["可学习", "info"],
  in_progress: ["学习中", "info"],
  quiz_ready: ["可测验", "warn"],
  failed: ["测验失败", "danger"],
  not_started: ["未开始", "gray"],
  learning: ["学习中", "info"],
  pending_exam: ["待考试", "warn"],
  exam_failed: ["考试未通过", "danger"],
  passed: ["已通关", "success"],
  overdue: ["已逾期", "expired"],
  none: ["无需跟进", "info"],
  needs_follow_up: ["需跟进", "danger"],
  resolved: ["已处理", "success"],
  draft: ["草稿", "gray"],
  published: ["已发布", "success"],
  offline: ["已下线", "expired"],
};

const resourceTypeText = {
  article: "图文",
  pdf: "PDF",
  video: "视频",
  external_link: "链接",
  dingtalk_doc: "钉钉文档",
};

const questionTypeText = {
  single: "单选",
  multiple: "多选",
  judgment: "判断",
  fill_blank: "填空题",
  single_choice: "单选题",
  multiple_choice: "多选题",
  subjective: "主观题",
};

const formalQuestionStats = {
  "lianqi-company-profile": { total: 15, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "lianqi-brand-overview": { total: 15, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "lianqi-development-history": { total: 15, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "lianqi-culture": { total: 24, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "zhuji-proactive": { total: 20, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "zhuji-passion": { total: 20, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "zhuji-structured-thinking": { total: 15, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "zhuji-personal-efficiency": { total: 20, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "zhuji-customer-service": { total: 32, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "zhuji-operations": { total: 32, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "jindan-business-system": { total: 32, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "jindan-culture-subtle": { total: 32, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "jindan-org-development": { total: 20, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "jindan-product-business": { total: 32, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "jindan-management": { total: 24, types: ["fill_blank", "single_choice", "multiple_choice"], subjective: 0 },
  "jindan-user-first": { total: 32, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "yuanying-effective-manager": { total: 25, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "yuanying-good-to-great": { total: 25, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 2 },
  "yuanying-built-to-last": { total: 25, types: ["fill_blank", "single_choice", "multiple_choice", "subjective"], subjective: 1 },
};

const formalLearningStages = [
  {
    id: "stage-intro",
    title: "使用说明",
    description: "展示《学习通关手册》使用规则，不设置正式考试。",
    checkpoints: [
      {
        id: "intro-pass-manual-rules",
        title: "《学习通关手册》使用说明",
        requiredFor: ["all"],
        examRequired: false,
        sourceDocs: ["醉清风学习通关手册目录", "学习成长手册改版"],
      },
    ],
  },
  {
    id: "stage-lianqi",
    title: "炼气期：成为合格的醉清风人",
    description: "完成公司基础认知、品牌、发展历程和企业文化学习。",
    checkpoints: [
      { id: "lianqi-company-profile", title: "公司简介", requiredFor: ["all"], examRequired: true, sourceDocs: ["炼气期-成为一名合格的醉清风人"] },
      { id: "lianqi-brand-overview", title: "品牌概况", requiredFor: ["all"], examRequired: true, sourceDocs: ["炼气期-成为一名合格的醉清风人"] },
      { id: "lianqi-development-history", title: "发展历程", requiredFor: ["all"], examRequired: true, sourceDocs: ["炼气期-成为一名合格的醉清风人"] },
      { id: "lianqi-culture", title: "企业文化", requiredFor: ["all"], examRequired: true, sourceDocs: ["企业文化资料", "炼气期-成为一名合格的醉清风人"] },
    ],
  },
  {
    id: "stage-zhuji",
    title: "筑基期：成为盈利的醉清风人",
    description: "完成通用能力训练，并按岗位展示客服岗、运营岗条件关。",
    checkpoints: [
      { id: "zhuji-proactive", title: "醉清风第一课：积极主动", requiredFor: ["all"], examRequired: true, sourceDocs: ["筑基期-成为盈利的醉清风人"] },
      { id: "zhuji-passion", title: "醉清风第二课：热情", requiredFor: ["all"], examRequired: true, sourceDocs: ["筑基期-成为盈利的醉清风人"] },
      { id: "zhuji-structured-thinking", title: "结构化思维", requiredFor: ["all"], examRequired: true, sourceDocs: ["筑基期-成为盈利的醉清风人"] },
      { id: "zhuji-personal-efficiency", title: "个人效率提升", requiredFor: ["all"], examRequired: true, sourceDocs: ["筑基期-成为盈利的醉清风人"] },
      { id: "zhuji-customer-service", title: "客服岗：必备通关", requiredFor: ["role_customer_service", "role_operations"], examRequired: true, sourceDocs: ["客服岗必备通关"] },
      { id: "zhuji-operations", title: "运营岗：必备通关", requiredFor: ["role_operations"], examRequired: true, sourceDocs: ["运营岗必备通关"] },
    ],
  },
  {
    id: "stage-jindan",
    title: "金丹期：成为醉清风的骨干",
    description: "面向骨干和管理路径，覆盖经营、组织、产品、管理和用户第一。",
    checkpoints: [
      { id: "jindan-business-system", title: "经营全盘论", requiredFor: ["backbone", "m_role", "management_trainee", "optional_growth"], examRequired: true, sourceDocs: ["金丹期-成为醉清风的骨干"] },
      { id: "jindan-culture-subtle", title: "企业文化润物细无声", requiredFor: ["backbone", "m_role", "management_trainee", "optional_growth"], examRequired: true, sourceDocs: ["金丹期-成为醉清风的骨干"] },
      { id: "jindan-org-development", title: "组织发展三要素", requiredFor: ["backbone", "m_role", "management_trainee", "optional_growth"], examRequired: true, sourceDocs: ["金丹期-成为醉清风的骨干"] },
      { id: "jindan-product-business", title: "围绕产品做业务", requiredFor: ["backbone", "m_role", "management_trainee", "optional_growth"], examRequired: true, sourceDocs: ["金丹期-成为醉清风的骨干"] },
      { id: "jindan-management", title: "提升管理水平", requiredFor: ["backbone", "m_role", "management_trainee", "optional_growth"], examRequired: true, sourceDocs: ["金丹期-成为醉清风的骨干"] },
      { id: "jindan-user-first", title: "永远的用户第一", requiredFor: ["backbone", "m_role", "management_trainee", "optional_growth"], examRequired: true, sourceDocs: ["金丹期-成为醉清风的骨干"] },
    ],
  },
  {
    id: "stage-yuanying",
    title: "元婴期：成为醉清风有效的管理者",
    description: "管理路径阅读关，只使用手册摘录或签核后的内容进入题库。",
    checkpoints: [
      { id: "yuanying-effective-manager", title: "《卓有成效的管理者》读书摘录", requiredFor: ["m_role_level2_plus", "aspiring_manager"], examRequired: true, sourceDocs: ["元婴期-管理者阅读摘录"] },
      { id: "yuanying-good-to-great", title: "《从优秀到卓越》读书摘录", requiredFor: ["m_role_level2_plus", "aspiring_manager"], examRequired: true, sourceDocs: ["元婴期-管理者阅读摘录"] },
      { id: "yuanying-built-to-last", title: "《基业长青》参考阅读", requiredFor: ["m_role_level2_plus", "aspiring_manager"], examRequired: true, sourceDocs: ["元婴期-管理者阅读摘录"] },
    ],
  },
  {
    id: "stage-continuous-learning",
    title: "持续学习：学习记录、反思、改进",
    description: "默认做提交记录，不做标准客观题。",
    checkpoints: [
      {
        id: "continuous-learning-record",
        title: "学习记录、反思、改进",
        requiredFor: ["all"],
        examRequired: false,
        sourceDocs: ["持续学习记录"],
      },
    ],
  },
];

let toastTimer;
let activeMobileScreen = document.querySelector(".phone-screen.is-active")?.dataset.screen || "home";
const mobileHistory = [];
const productStatus = createProductStatus();
const appState = createDemoState();

function getApiBase() {
  const query = new URLSearchParams(window.location.search);
  const configured = query.get("api") || window.__ONBOARDING_API_BASE__;
  if (configured) return String(configured).replace(/\/$/, "");
  if (window.location.protocol.startsWith("http") && window.location.port === "3000") {
    return `${window.location.origin}/api/v1`;
  }
  return "http://localhost:3000/api/v1";
}

function createProductStatus() {
  const element = document.createElement("div");
  element.className = "product-status is-loading";
  element.innerHTML = "<strong>连接中</strong><span>正在连接后端服务</span>";
  document.body.prepend(element);
  return element;
}

function setProductStatus(mode, title, detail) {
  productStatus.className = `product-status is-${mode}`;
  productStatus.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span>`;
}

function showToast(message) {
  if (!toast || !message) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

function updateMobileTopbar(screen) {
  const title = document.querySelector(".h5-title");
  if (!title) return;
  const img = title.querySelector("img");
  title.textContent = "";
  if (img) title.appendChild(img);
  title.append(document.createTextNode(mobileTitles[screen] || "新人入职培训"));
  mobileBackButton?.classList.toggle("is-root", screen === "entry" || isMobileRootScreen(screen));
  document.querySelector(".phone-frame")?.setAttribute("data-active-screen", screen);
}

function activateMobile(screen, options = {}) {
  if (!screen || !document.querySelector(`[data-screen="${screen}"]`)) return;
  if (screen === activeMobileScreen) {
    updateMobileTabs(screen);
    updateMobileTopbar(screen);
    if (screen === "exam" && !appState.activeAttempt) renderExamIntro();
    return;
  }
  if (isMobileRootScreen(screen)) {
    resetMobileHistory();
  } else if (!options.fromHistory) {
    mobileHistory.push(activeMobileScreen);
  }
  activeMobileScreen = screen;
  mobileButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.mobileScreen === screen);
  });
  mobileScreens.forEach((panel) => {
    const active = panel.dataset.screen === screen;
    panel.classList.toggle("is-active", active);
    if (active) panel.scrollTop = 0;
  });
  updateMobileTabs(screen);
  if (screen === "exam" && !appState.activeAttempt) renderExamIntro();
  updateMobileTopbar(screen);
}

function updateMobileTabs(screen) {
  const activeTab = getMobileTabScreen(screen);
  mobileTabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.mobileGoto === activeTab);
  });
}

function goBackMobile() {
  if (isMobileRootScreen(activeMobileScreen)) {
    resetMobileHistory();
    showToast(`已在${mobileTitles[activeMobileScreen] || "当前页面"}`);
    updateMobileTopbar(activeMobileScreen);
    return;
  }
  const fallback = mobileHistory.pop() || mobileParents[activeMobileScreen] || "home";
  if (fallback === activeMobileScreen) {
    showToast(`已在${mobileTitles[activeMobileScreen] || "当前页面"}`);
    updateMobileTopbar(activeMobileScreen);
    return;
  }
  activateMobile(fallback, { fromHistory: true });
  showToast(`已返回：${mobileTitles[fallback] || "上一页"}`);
}

function activateAdmin(view) {
  adminButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.adminView === view);
  });
  adminViews.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.view === view);
  });
  if (adminTitle) adminTitle.textContent = adminTitles[view] || "运营后台";
}

document.addEventListener(
  "click",
  (event) => {
    const action = event.target.closest("[data-action]");
    if (action) {
      event.preventDefault();
      runAction(action.dataset.action, action);
      return;
    }

    const resource = event.target.closest("[data-resource-id]");
    if (resource) {
      event.preventDefault();
      openResource(resource.dataset.resourceId);
      return;
    }

    const knowledgeDocument = event.target.closest("[data-knowledge-document-id]");
    if (knowledgeDocument) {
      event.preventDefault();
      event.stopPropagation();
      openKnowledgeDocument(knowledgeDocument.dataset.knowledgeDocumentId);
      return;
    }

    const knowledgeCategory = event.target.closest("[data-knowledge-category-id]");
    if (knowledgeCategory) {
      event.preventDefault();
      openKnowledgeCategory(knowledgeCategory.dataset.knowledgeCategoryId);
      return;
    }

    const readerSection = event.target.closest("[data-reader-section-target]");
    if (readerSection) {
      event.preventDefault();
      openReaderSection(readerSection.dataset.readerSectionTarget);
      return;
    }

    const readerSummary = event.target.closest(".reader-section summary");
    if (readerSummary) {
      const section = readerSummary.closest(".reader-section");
      window.setTimeout(() => saveReaderSection(section?.dataset.readerSectionId), 0);
    }

    const adminCheckpoint = event.target.closest("[data-admin-checkpoint-id]");
    if (adminCheckpoint) {
      event.preventDefault();
      selectCheckpoint(adminCheckpoint.dataset.adminCheckpointId);
      activateAdmin("checkpoint");
      return;
    }

    const checkpoint = event.target.closest("[data-checkpoint-id]");
    if (checkpoint) {
      event.preventDefault();
      const selected = getCheckpointById(checkpoint.dataset.checkpointId);
      if (selected && checkpointUiState(selected).key === "locked") {
        showToast("请先通过前一关，再解锁本关");
        return;
      }
      selectCheckpoint(checkpoint.dataset.checkpointId);
      activateMobile(checkpoint.dataset.targetScreen || "level");
      return;
    }

    const option = event.target.closest("[data-option-id]");
    if (option) {
      event.preventDefault();
      toggleExamOption(option.dataset.questionId, option.dataset.optionId);
      return;
    }

    const mobileSwitch = event.target.closest("[data-mobile-screen]");
    if (mobileSwitch) {
      event.preventDefault();
      activateMobile(mobileSwitch.dataset.mobileScreen);
      return;
    }

    const mobileGoto = event.target.closest("[data-mobile-goto]");
    if (mobileGoto) {
      event.preventDefault();
      const target = mobileGoto.dataset.mobileGoto;
      if (target === "exam") {
        beginExamFlow();
      } else {
        activateMobile(target);
      }
      showToast(mobileGoto.dataset.toast);
      return;
    }

    const adminSwitch = event.target.closest("[data-admin-view]");
    if (adminSwitch) {
      event.preventDefault();
      activateAdmin(adminSwitch.dataset.adminView);
    }
  },
  true,
);

mobileBackButton?.addEventListener("click", goBackMobile);

document.querySelectorAll("[data-modal-open]").forEach((element) => {
  element.addEventListener("click", () => {
    const modal = document.querySelector(`[data-modal="${element.dataset.modalOpen}"]`);
    modal?.classList.add("is-open");
    modal?.setAttribute("aria-hidden", "false");
  });
});

document.querySelectorAll("[data-modal-close]").forEach((button) => {
  button.addEventListener("click", () => {
    button.closest(".prototype-modal")?.classList.remove("is-open");
    button.closest(".prototype-modal")?.setAttribute("aria-hidden", "true");
    showToast(button.dataset.toast);
  });
});

document.querySelectorAll(".prototype-modal").forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document.querySelectorAll(".prototype-modal.is-open").forEach((modal) => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    });
  }
});

async function runAction(action, element) {
  if (action === "start-entry") {
    activateMobile("auth");
    showToast("正在使用钉钉免登识别身份");
    return;
  }
  if (action === "confirm-auth") {
    activateMobile("map");
    showToast("身份已确认，进入学习地图");
    return;
  }
  if (action === "complete-resource") return completeActiveResource(element);
  if (action === "begin-exam") return beginExamFlow();
  if (action === "retry-exam") return beginExamFlow();
  if (action === "open-exam-record") return openExamRecord();
  if (action === "prev-question") return moveExamQuestion(-1);
  if (action === "next-question") return moveExamQuestion(1);
  if (action === "submit-exam") return submitExamFlow();
  if (action === "send-reminder") return sendReminder();
}

async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), options.timeoutMs || apiTimeoutMs);
  try {
    const response = await fetch(`${apiBase}${path}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) {
      const message = Array.isArray(data?.message) ? data.message.join("；") : data?.message;
      throw new Error(message || `HTTP ${response.status}`);
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("后端连接超时");
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

async function bootstrapProduct() {
  renderAll();
  updateMobileTopbar(activeMobileScreen);

  try {
    const [learnerAuth, adminAuth] = await Promise.all([login("learner"), login("hr_admin")]);
    appState.online = true;
    appState.learnerToken = learnerAuth.accessToken;
    appState.adminToken = adminAuth.accessToken;
    appState.user = { ...appState.user, ...learnerAuth.user };
    appState.admin = adminAuth.user;

    await refreshLearnerData();
    await refreshKnowledgeBase();
    await refreshAdminData();
    renderAll();
    setProductStatus("online", "后端已连接", "数据来自 NestJS + Prisma 接口");
  } catch (error) {
    appState.online = false;
    renderAll();
    setProductStatus("offline", "演示数据模式", `未连接后端：${error.message}`);
  }
}

async function login(authCode) {
  return apiRequest("/auth/dingtalk/login", {
    method: "POST",
    body: { authCode },
  });
}

async function refreshLearnerData() {
  const training = await apiRequest("/me/training", { token: appState.learnerToken });
  if (!training?.project?.id) throw new Error(training?.message || "暂无已分配培训项目，请先执行种子数据");

  const [mapData, myProgress] = await Promise.all([
    apiRequest(`/me/projects/${training.project.id}/map`, { token: appState.learnerToken }),
    apiRequest("/me/progress", { token: appState.learnerToken }),
  ]);

  appState.training = training;
  appState.mapData = mapData;
  appState.myProgress = myProgress;
  const current = getCurrentCheckpoint();
  appState.activeCheckpointId = current?.id || mapData.map.checkpoints[0]?.id || null;
  appState.activeResourceId = getActiveResource()?.id || current?.resources?.[0]?.id || null;
}

async function refreshKnowledgeBase() {
  appState.knowledgeBase.categories = await apiRequest("/knowledge-base/categories", {
    token: appState.learnerToken,
    timeoutMs: 8000,
  });
  applyKnowledgeLearningModel();
}

async function refreshAdminData() {
  const [dashboard, students, projects, resources, questions, exams] = await Promise.all([
    apiRequest("/admin/dashboard", { token: appState.adminToken }),
    apiRequest("/admin/students?page=1&pageSize=8", { token: appState.adminToken }),
    apiRequest("/admin/training-projects?page=1&pageSize=8", { token: appState.adminToken }),
    apiRequest("/admin/resources?page=1&pageSize=20", { token: appState.adminToken }),
    apiRequest("/admin/questions?page=1&pageSize=20", { token: appState.adminToken }),
    apiRequest("/admin/exams?page=1&pageSize=20", { token: appState.adminToken }),
  ]);

  appState.dashboard = dashboard;
  appState.students = students;
  appState.projects = projects;
  appState.resources = resources;
  appState.questions = questions;
  appState.exams = exams;

  const projectId = projects.items?.[0]?.id;
  if (projectId) {
    appState.adminProject = await apiRequest(`/admin/training-projects/${projectId}`, { token: appState.adminToken });
  }
}

function renderAll() {
  renderHome();
  renderMap();
  renderCheckpoint();
  renderCourse();
  renderCategory();
  renderReader();
  renderExamIntro();
  renderResult();
  renderProgress();
  renderAdminDashboard();
  renderAdminProjectList();
  renderAdminMap();
  renderAdminResources();
  renderAdminQuestions();
  renderAdminExam();
  renderAdminStudent();
  renderAdminFollowups();
}

function renderHome() {
  const project = appState.mapData.project;
  const result = appState.training.result || appState.demoResult;
  const current = getCurrentCheckpoint();
  const checkpoints = getCheckpoints();
  const total = checkpoints.length;
  const passed = checkpoints.filter((checkpoint) => checkpoint.status === "passed").length;
  const bestScore = getBestScore();
  const progress = Number(result?.overallProgress ?? 0);

  setText('[data-screen="home"] .hero-card h3', `Hi，${appState.user.name}`);
  setText(
    '[data-screen="home"] .hero-card p',
    `欢迎加入醉清风，继续完成${shortCheckpointName(current)}，截止 ${formatDate(project?.deadlineAt)}。`,
  );
  setRing('[data-screen="home"] .hero-card .progress-ring', progress);

  const statCards = document.querySelectorAll('[data-screen="home"] .stat-card');
  setCardValue(statCards[0], "已通关", `${passed}/${total}`);
  setCardValue(statCards[1], "最好成绩", bestScore ? String(bestScore) : "-");

  setText(".current-task .card-title span", checkpointStatusLabel(current));
  const taskStatus = document.querySelector(".current-task .card-title span");
  if (taskStatus) taskStatus.dataset.mobileGoto = "map";
  setText(
    ".current-task p",
    current ? `${current.name}：${checkpointSummary(current)}。` : "暂无学习任务。",
  );
  const resourceRate = current ? requiredResourceRate(current) : 0;
  const progressBar = document.querySelector(".current-task .task-progress span");
  if (progressBar) progressBar.style.width = `${resourceRate}%`;
  const taskAction = document.querySelector('[data-screen="home"] .current-task .primary-button');
  if (taskAction) {
    taskAction.removeAttribute("data-action");
    taskAction.removeAttribute("data-mobile-goto");
    const currentState = checkpointUiState(current).key;
    if (["quiz_ready", "failed"].includes(currentState)) {
      taskAction.dataset.action = "begin-exam";
      taskAction.textContent = currentState === "failed" ? "重新测验" : "去参加测验";
    } else if (currentState === "locked") {
      taskAction.dataset.mobileGoto = "map";
      taskAction.textContent = "查看学习地图";
    } else {
      taskAction.dataset.mobileGoto = "course";
      taskAction.textContent = "继续学习";
    }
  }

  const lessonList = document.querySelector('[data-screen="home"] .lesson-list');
  if (lessonList) {
    lessonList.innerHTML = checkpoints
      .map(
        (checkpoint) => `
          <div class="lesson-item ${lessonClass(checkpoint)}" data-checkpoint-id="${escapeHtml(checkpoint.id)}" data-target-screen="level">
            <span class="lesson-dot"></span>
            <div>
              <strong>${escapeHtml(checkpoint.name)}</strong>
              <small>${escapeHtml(checkpointSummary(checkpoint))}</small>
            </div>
          </div>
        `,
      )
      .join("");
  }
}

function renderMap() {
  const map = appState.mapData.map;
  setText(".map-header h3", map?.name || "新人入职考试地图");
  setText(".map-header p", map?.description || "按阶段完成学习通关、测验、岗位条件关和持续学习记录。");

  const path = document.querySelector(".map-path");
  if (!path) return;
  const stages = getMapStages();
  path.innerHTML = stages.length
    ? stages
        .map(
          (stage) => `
            <section class="map-stage">
              <div class="map-stage-heading">
                <strong>${escapeHtml(stage.title)}</strong>
                <span>${escapeHtml(stage.description || `${stage.checkpoints.length} 个关卡`)}</span>
              </div>
              <div class="map-stage-list">
                ${(stage.checkpoints || []).map((checkpoint) => renderCheckpointCard(checkpoint)).join("")}
              </div>
            </section>
          `,
        )
        .join("")
    : getCheckpoints().map((checkpoint) => renderCheckpointCard(checkpoint)).join("");
}

function renderCheckpointCard(checkpoint) {
  return `
    <article class="checkpoint ${checkpointClass(checkpoint)}" data-checkpoint-id="${escapeHtml(checkpoint.id)}" data-target-screen="level">
      <span class="checkpoint-index">${String(checkpoint.sortOrder || getCheckpointIndex(checkpoint) + 1).padStart(2, "0")}</span>
      <div>
        <h4>${escapeHtml(shortCheckpointName(checkpoint))}</h4>
        <p>${escapeHtml(checkpointSummary(checkpoint))}</p>
      </div>
      ${checkpointStatusBadge(checkpoint)}
    </article>
  `;
}

function renderCheckpoint() {
  const checkpoint = getCurrentCheckpoint();
  if (!checkpoint) return;

  if (checkpoint.categoryId) {
    renderExamEntry(checkpoint);
    return;
  }

  const required = checkpoint.resources?.filter((resource) => resource.required) || [];
  const completed = required.filter((resource) => resource.status === "completed").length;
  const state = checkpointUiState(checkpoint);

  setText('[data-screen="level"] .course-cover .pill', checkpoint.stageTitle || "关卡详情");
  setText('[data-screen="level"] .course-cover h3', checkpoint.name);
  setText('[data-screen="level"] .course-cover p', checkpoint.description || `${checkpoint.name}说明`);
  setText('[data-screen="level"] .content-card .card-title span', checkpoint.exam ? `${checkpoint.exam.passScore} 分及格` : "资料完成即记录");

  const ruleItems = document.querySelectorAll('[data-screen="level"] .rule-grid div');
  ruleItems.forEach((item) => {
    item.classList.remove("is-clickable");
    item.removeAttribute("data-action");
  });
  setRule(ruleItems[0], "必学资料", `${completed}/${required.length} 已完成`);
  setRule(ruleItems[1], "正式题库", checkpoint.exam ? `${checkpoint.exam.questionCount} 题${checkpoint.exam.subjectiveCount ? ` · ${checkpoint.exam.subjectiveCount} 道主观题` : ""}` : "不设置正式考试");
  setRule(ruleItems[2], "必修范围", checkpoint.requiredForLabel || "全员");

  const cards = document.querySelectorAll('[data-screen="level"] .content-card');
  const taskCard = cards[1];
  const legacyAction = taskCard?.querySelector(":scope > .primary-button");
  if (legacyAction) {
    legacyAction.hidden = false;
    legacyAction.removeAttribute("data-mobile-goto");
    legacyAction.removeAttribute("data-action");
    if (["quiz_ready", "failed", "passed"].includes(state.key)) {
      legacyAction.dataset.action = "begin-exam";
      legacyAction.textContent = state.key === "failed" ? "重新测验" : state.key === "passed" ? "再测一次" : "开始测验";
    } else if (!checkpoint.exam && requiredResourceDone(checkpoint)) {
      legacyAction.dataset.mobileGoto = "progress";
      legacyAction.textContent = "查看学习记录";
    } else {
      legacyAction.dataset.mobileGoto = "course";
      legacyAction.textContent = "开始学习资料";
    }
  }
  taskCard?.querySelector(".card-title h4") && (taskCard.querySelector(".card-title h4").textContent = "本关任务");
  taskCard?.querySelector(".card-title span") && (taskCard.querySelector(".card-title span").textContent = state.label);
  const checklist = taskCard?.querySelector(".task-checklist");
  if (checklist) {
    const resourceItems = (checkpoint.resources || [])
      .map(
        (resource) => `
          <div class="${resource.status === "completed" ? "done" : ""}" data-resource-id="${escapeHtml(resource.id)}">
            <span></span>${escapeHtml(resource.name)}
          </div>
        `,
      )
      .join("");
    const examItem = checkpoint.exam
      ? `<div class="${checkpoint.status === "passed" ? "done" : ""}" data-action="begin-exam"><span></span>${state.key === "failed" ? "重新参加" : "参加"}${escapeHtml(checkpoint.exam.name)}</div>`
      : `<div class="${checkpoint.status === "passed" ? "done" : ""}"><span></span>完成学习记录</div>`;
    checklist.innerHTML = resourceItems + examItem;
  }
}

function renderExamEntry(checkpoint) {
  setText('[data-screen="level"] .course-cover .pill', "考试入口");
  setText('[data-screen="level"] .course-cover h3', checkpoint.name);
  setText('[data-screen="level"] .course-cover p', checkpoint.description);
  setText('[data-screen="level"] .content-card .card-title h4', "考试规则");
  setText('[data-screen="level"] .content-card .card-title span', `${checkpoint.exam.passScore} 分及格`);

  const ruleItems = document.querySelectorAll('[data-screen="level"] .rule-grid div');
  setRule(ruleItems[0], "考试范围", checkpoint.categoryTitle);
  setRule(ruleItems[1], "参考文档", `${checkpoint.documentCount || 0} 篇`);
  const latestRecord = getLatestExamRecord(checkpoint);
  setRule(ruleItems[2], "记录方式", latestRecord ? `最近 ${latestRecord.score} 分 · 点击查看记录` : "暂无记录 · 考后可查看答题");
  if (ruleItems[2]) {
    ruleItems[2].dataset.action = "open-exam-record";
    ruleItems[2].classList.add("is-clickable");
  }

  const cards = document.querySelectorAll('[data-screen="level"] .content-card');
  const taskCard = cards[1];
  taskCard?.querySelector(".card-title h4") && (taskCard.querySelector(".card-title h4").textContent = "考试入口");
  taskCard?.querySelector(".card-title span") && (taskCard.querySelector(".card-title span").textContent = statusLabel(checkpoint.status));
  const checklist = taskCard?.querySelector(".task-checklist");
  if (checklist) {
    checklist.innerHTML = `
      <button class="exam-entry-panel" type="button" data-action="begin-exam">
        <span>${String(checkpoint.sortOrder || "").padStart(2, "0")}</span>
        <strong>开始${escapeHtml(checkpoint.exam.name)}</strong>
        <small>${escapeHtml(checkpoint.exam.questionCount)} 题 · 总分 ${escapeHtml(checkpoint.exam.totalScore)} · ${escapeHtml(checkpoint.exam.durationMinutes)} 分钟 · 覆盖 ${escapeHtml(checkpoint.categoryTitle)}</small>
      </button>
      <button class="secondary-action" type="button" data-mobile-goto="course">返回知识库</button>
    `;
  }
  const legacyAction = taskCard?.querySelector(":scope > .primary-button");
  if (legacyAction) legacyAction.hidden = true;
}

function renderCourse() {
  const checkpoint = getCurrentCheckpoint();
  const required = checkpoint?.resources?.filter((resource) => resource.required) || [];
  const completed = required.filter((resource) => resource.status === "completed").length;

  setText('[data-screen="course"] .course-cover .pill', shortCheckpointName(checkpoint));
  setText('[data-screen="course"] .course-cover h3', "完成本关学习资料");
  setText(
    '[data-screen="course"] .course-cover p',
    checkpoint?.exam
      ? `必学 ${completed}/${required.length} · 全部完成后才能参加测验`
      : `必学 ${completed}/${required.length} · 完成后记录到学习进度`,
  );

  const list = document.querySelector('[data-screen="course"] .resource-list');
  if (list) {
    list.innerHTML = (checkpoint?.resources || [])
      .map(
        (resource) => `
          <article class="resource-card ${resource.status === "completed" ? "done" : "active"}" data-resource-id="${escapeHtml(resource.id)}">
            <span class="resource-type">${escapeHtml(resourceTypeText[resource.type] || resource.type)}</span>
            <div>
              <h4>${escapeHtml(resource.name)}</h4>
              <p>${resource.required ? "必学" : "选学"} · ${resource.status === "completed" ? "已完成" : "未完成"}</p>
            </div>
            <span class="${resource.status === "completed" ? "check-mark" : "open-mark"}"></span>
          </article>
        `,
      )
      .join("");
  }

  const action = document.querySelector('[data-screen="course"] .sticky-action');
  if (action) {
    action.removeAttribute("data-action");
    action.removeAttribute("data-mobile-goto");
    action.removeAttribute("data-toast");
    if (checkpoint?.exam) {
      action.dataset.action = "begin-exam";
      action.textContent = requiredResourceDone(checkpoint) ? "去参加测验" : "完成资料后参加测验";
    } else {
      action.dataset.mobileGoto = requiredResourceDone(checkpoint) ? "progress" : "course";
      action.textContent = requiredResourceDone(checkpoint) ? "查看学习记录" : "完成资料后记录进度";
    }
  }
}

function renderCategory() {
  const category = getActiveKnowledgeCategory() || appState.knowledgeBase.categories?.[0];
  if (!category) return;

  setText('[data-screen="category"] .course-cover .pill', category.order <= 3 ? "考试范围" : "拓展阅读");
  setText('[data-screen="category"] .course-cover h3', category.title);
  setText('[data-screen="category"] .course-cover p', `${category.documentCount || category.documents?.length || 0} 篇文档 · 选择一篇开始阅读`);

  const list = document.querySelector('[data-screen="category"] .resource-list');
  if (list) {
    list.innerHTML = (category.documents || [])
      .map(
        (document, index) => `
          <article class="resource-card knowledge-card active" data-knowledge-document-id="${escapeHtml(document.id)}">
            <span class="resource-type">${String(index + 1).padStart(2, "0")}</span>
            <div>
              <h4>${escapeHtml(document.title)}</h4>
              <p>${escapeHtml(document.excerpt || "点击进入这篇知识库文档")}</p>
            </div>
            <span class="open-mark"></span>
          </article>
        `,
      )
      .join("");
  }

  const action = document.querySelector('[data-screen="category"] .sticky-action');
  if (action) {
    action.dataset.mobileGoto = "course";
    action.textContent = "返回知识库";
  }
}

function renderReader() {
  const knowledgeDocument = appState.knowledgeBase.activeDocument;
  if (knowledgeDocument) {
    const cleanContent = cleanMarkdownForReader(knowledgeDocument.content || "");
    const sections = splitMarkdownSections(cleanContent);
    setText(".reader-cover .resource-type", "知识库");
    setText(".reader-cover h3", knowledgeDocument.title);
    setText(".reader-cover p", `${knowledgeDocument.category} · ${sections.length} 个章节 · ${formatDate(knowledgeDocument.updatedAt)} 更新`);

    const body = document.querySelector(".reader-body");
    if (body) {
      body.innerHTML = renderReadableDocument(knowledgeDocument, sections);
    }

    const complete = document.querySelector(".reader-actions .primary-button");
    if (complete) {
      complete.dataset.mobileGoto = "course";
      complete.removeAttribute("data-action");
      complete.removeAttribute("data-toast");
      complete.textContent = "返回知识库";
    }
    return;
  }

  const resource = getActiveResource();
  if (!resource) return;
  setText(".reader-cover .resource-type", resourceTypeText[resource.type] || resource.type);
  setText(".reader-cover h3", resource.name);
  setText(".reader-cover p", `${resource.required ? "必学" : "选学"} · 自动记录学习完成状态`);

  const body = document.querySelector(".reader-body");
  if (body) {
    body.innerHTML = `
      <h4>学习目标</h4>
      <p>${escapeHtml(resource.contentBody || `${resource.name}示例内容。阅读完成后可返回关卡任务继续学习或参加测验。`)}</p>
      <div class="reader-note">
        <strong>重点提示</strong>
        <span>完成必学资料后会自动记录学习进度；如果本关需要测验，资料完成后再参加。</span>
      </div>
      <h4>学习内容</h4>
      <p>请先看完本页要点，再点击完成学习。后续可以回到学习地图查看本关状态和下一步。</p>
    `;
  }

  const complete = document.querySelector(".reader-actions .primary-button");
  if (complete) {
    complete.dataset.action = "complete-resource";
    complete.removeAttribute("data-mobile-goto");
    complete.textContent = "完成学习";
  }
}

function renderExamIntro() {
  if (appState.activeAttempt) return renderExam();
  const checkpoint = getCurrentCheckpoint();
  const exam = checkpoint?.exam;
  setText(".exam-header h3", exam?.name || "暂无考试");
  setText(".exam-header .timer", exam ? `${exam.durationMinutes}:00` : "--");
  const progress = document.querySelector(".exam-progress span");
  if (progress) progress.style.width = "0%";
  const card = document.querySelector(".question-card");
  if (card) {
    card.innerHTML = exam
      ? `
        <small>${escapeHtml(shortCheckpointName(checkpoint))} · 正式题库 ${exam.questionCount} 题 · ${exam.passScore} 分及格</small>
        <h4>${escapeHtml(requiredResourceDone(checkpoint) ? "资料已完成，可以开始测验。" : "请先完成必学资料，再开始测验。")}</h4>
        <button type="button" data-action="begin-exam">${escapeHtml(requiredResourceDone(checkpoint) ? "开始考试" : "去完成资料")}</button>
      `
      : "<small>当前关卡</small><h4>这个关卡不需要考试。</h4>";
  }
  const actions = document.querySelector(".exam-actions");
  if (actions) {
    actions.innerHTML = exam
      ? `
        <button type="button" data-mobile-goto="level">返回关卡</button>
        <button class="primary-button" type="button" data-action="begin-exam">开始考试</button>
      `
      : `
        <button type="button" data-mobile-goto="level">返回关卡</button>
        <button class="primary-button" type="button" data-mobile-goto="course">继续学习</button>
      `;
  }
}

function renderExam() {
  const attempt = appState.activeAttempt;
  if (!attempt) return renderExamIntro();
  const questions = attempt.questions || [];
  const question = questions[appState.activeQuestionIndex] || questions[0];
  if (!question) return renderExamIntro();

  setText(".exam-header h3", attempt.examName || getCurrentCheckpoint()?.exam?.name || "关卡测验");
  const progress = document.querySelector(".exam-progress span");
  if (progress) progress.style.width = `${Math.round(((appState.activeQuestionIndex + 1) / questions.length) * 100)}%`;
  const selected = appState.examAnswers[question.id] || [];
  const card = document.querySelector(".question-card");
  if (card) {
    card.innerHTML = `
      <small>${escapeHtml(questionTypeText[question.type] || question.type)} ${appState.activeQuestionIndex + 1}/${questions.length} · 总分 ${attempt.totalScore || 100}</small>
      <h4>${escapeHtml(question.content)}</h4>
      ${question.options
        .map(
          (option, index) => `
            <button class="${selected.includes(option.id) ? "selected" : ""}" type="button" data-question-id="${escapeHtml(question.id)}" data-option-id="${escapeHtml(option.id)}">
              ${String.fromCharCode(65 + index)}. ${escapeHtml(option.content)}
            </button>
          `,
        )
        .join("")}
    `;
  }
  const actions = document.querySelector(".exam-actions");
  if (actions) {
    const isLast = appState.activeQuestionIndex >= questions.length - 1;
    actions.innerHTML = `
      <button type="button" data-action="prev-question">上一题</button>
      <button class="primary-button" type="button" data-action="${isLast ? "submit-exam" : "next-question"}">${isLast ? "提交试卷" : "下一题"}</button>
    `;
  }
}

function renderResult(result = appState.lastExamResult) {
  const checkpoint = getCurrentCheckpoint();
  const exam = checkpoint?.exam;
  const score = result?.score ?? exam?.lastScore ?? exam?.bestScore ?? 0;
  const passed = result?.passed ?? exam?.passed ?? checkpoint?.status === "passed";
  const resultCard = document.querySelector(".result-card");
  if (resultCard) {
    resultCard.querySelector(".result-medal").textContent = passed ? "PASS" : "RETRY";
    setText(".result-card h3", `${shortCheckpointName(checkpoint)}${passed ? "已通关" : "未通过"}`);
    setText(
      ".result-card p",
      `本次成绩 ${score} 分，答对 ${result?.correctCount ?? "-"} / ${result?.totalQuestions ?? exam?.questionCount ?? "-"} 题，${passed ? "已达到" : "未达到"} ${exam?.passScore || 80} 分及格线。`,
    );
    const rows = resultCard.querySelectorAll(".score-row div");
    setScore(rows[0], "最近成绩", score || "-");
    setScore(rows[1], "最好成绩", Math.max(Number(score || 0), Number(exam?.bestScore || 0)) || "-");
    setScore(rows[2], "考试次数", exam?.attemptCount || (result ? 1 : 0));
  }

  const nextCard = document.querySelector('[data-screen="result"] .content-card');
  if (nextCard) {
    const nextCheckpoint = getNextCheckpoint(checkpoint);
    const primaryAction = passed
      ? nextCheckpoint
        ? `<button class="primary-button" type="button" data-checkpoint-id="${escapeHtml(nextCheckpoint.id)}" data-target-screen="level">学习下一关</button>`
        : `<button class="primary-button" type="button" data-mobile-goto="progress">查看整体进度</button>`
      : `<button class="primary-button" type="button" data-action="retry-exam">重新测验</button>`;
    const guidance = passed
      ? nextCheckpoint
        ? `${shortCheckpointName(nextCheckpoint)}已解锁，可以继续学习下一关。`
        : "正式学习地图已全部完成，可以查看个人进度。"
      : "本次未通过，当前关卡不会解锁下一关。你可以重新测验，或回到资料页补学后再试。";
    nextCard.innerHTML = `
      <div class="card-title">
        <h4>${passed ? "下一步" : "未通过处理"}</h4>
        <span>${result?.submittedAt ? formatDate(result.submittedAt) : "本次"}</span>
      </div>
      <p>${escapeHtml(guidance)}</p>
      <div class="result-actions">
        ${primaryAction}
        <button type="button" data-mobile-goto="course">${passed ? "复习资料" : "返回资料补学"}</button>
        <button type="button" data-mobile-goto="map">返回学习地图</button>
      </div>
      <div class="answer-review-title">答题回顾</div>
      ${renderAnswerReview(result)}
    `;
  }
}

function renderAnswerReview(result) {
  const details = result?.details || [];
  if (!details.length) return "<p>暂无答题记录，完成考试后会显示你的答案和正确答案。</p>";
  return `
    <div class="answer-review-list">
      ${details
        .map(
          (detail) => `
            <details class="answer-review-item">
              <summary>
                <span class="${detail.correct ? "is-right" : "is-wrong"}">${detail.correct ? "正确" : "错误"}</span>
                <strong>${String(detail.index).padStart(2, "0")}. ${escapeHtml(detail.content)}</strong>
              </summary>
              <p>你的答案：${escapeHtml(optionLabels(detail, detail.selectedOptionIds) || "未作答")}</p>
              <p>正确答案：${escapeHtml(optionLabels(detail, detail.correctOptionIds))}</p>
            </details>
          `,
        )
        .join("")}
    </div>
  `;
}

function optionLabels(detail, optionIds = []) {
  const options = detail.options || [];
  return optionIds
    .map((id) => {
      const option = options.find((item) => item.id === id);
      if (!option) return "";
      const index = options.findIndex((item) => item.id === id);
      return `${String.fromCharCode(65 + index)}. ${option.content}`;
    })
    .filter(Boolean)
    .join("；");
}

function renderProgress() {
  const result = appState.training.result || appState.demoResult;
  const checkpoints = getCheckpoints();
  const passed = checkpoints.filter((checkpoint) => checkpoint.status === "passed").length;
  const total = checkpoints.length;
  const progress = Number(result?.overallProgress || 0);
  const project = appState.mapData.project;

  setText(".progress-summary h3", `整体完成 ${progress}%`);
  setText(".progress-summary p", `已完成 ${passed} 个关卡，${nextCheckpointText()}，培训截止前还剩 ${daysLeft(project?.deadlineAt)} 天。`);
  setRing(".progress-summary .progress-ring", progress);
  const rows = document.querySelectorAll(".progress-row div");
  setScore(rows[0], "已完成", passed);
  setScore(rows[1], "最高分", getBestScore() || "-");
  setScore(rows[2], "截止", formatDate(project?.deadlineAt));

  const list = document.querySelector('[data-screen="progress"] .record-list');
  if (list) {
    list.innerHTML = checkpoints
      .map((checkpoint) => {
        const score = checkpoint.exam?.bestScore;
        const detail = score ? `${score} 分 · ${statusLabel(checkpoint.status)}` : checkpointSummary(checkpoint);
        return `<div><strong>${escapeHtml(shortCheckpointName(checkpoint))}</strong><span>${escapeHtml(detail)}</span></div>`;
      })
      .join("");
  }
}

function renderAdminDashboard() {
  const metrics = appState.dashboard.metrics;
  const kpis = document.querySelectorAll(".kpi-card");
  setKpi(kpis[0], "应学习人数", metrics.expectedLearners, "当前项目覆盖人数");
  setKpi(kpis[1], "已完成人数", metrics.completedLearners, `完成率 ${metrics.completionRate}%`);
  setKpi(kpis[2], "考试通过率", `${metrics.examPassRate}%`, `平均分 ${metrics.averageScore}`);
  setKpi(kpis[3], "逾期未完成", metrics.overdueLearners, "需钉钉提醒");

  const barList = document.querySelector(".bar-list");
  if (barList) {
    const departments = appState.dashboard.departmentCompletion.length
      ? appState.dashboard.departmentCompletion
      : [{ department: "暂无部门数据", completionRate: 0 }];
    barList.innerHTML = departments
      .slice(0, 5)
      .map(
        (item) => `<div><span>${escapeHtml(item.department)}</span><strong style="width: ${Number(item.completionRate) || 0}%"></strong><em>${Number(item.completionRate) || 0}%</em></div>`,
      )
      .join("");
  }

  const stageStack = document.querySelector(".stage-stack");
  if (stageStack) {
    const distribution = appState.dashboard.checkpointDistribution.length
      ? appState.dashboard.checkpointDistribution
      : getCheckpoints().map((checkpoint) => ({ checkpoint: checkpoint.name, passed: checkpoint.status === "passed" ? 1 : 0 }));
    stageStack.innerHTML = distribution
      .slice(0, 4)
      .map((item) => {
        const total = ["not_started", "learning", "pending_exam", "exam_failed", "passed", "overdue"].reduce(
          (sum, key) => sum + Number(item[key] || 0),
          0,
        );
        const height = total ? Math.max(24, Math.round((Number(item.passed || 0) / total) * 100)) : 24;
        return `<span style="height: ${height}%">${escapeHtml(shortName(item.checkpoint))}</span>`;
      })
      .join("");
  }

  renderAdminScoreStats();

  const table = document.querySelector('[data-view="dashboard"] .data-table');
  if (table) {
    table.innerHTML = tableRows(
      ["姓名", "部门", "当前关卡", "进度", "成绩", "尝试次数", "最近学习", "跟进", "状态"],
      getAdminStudents().map((student) => [
        student.name,
        student.department || "-",
        student.currentCheckpoint || "-",
        `${student.progress}%`,
        displayScore(student),
        attemptCount(student),
        formatLearningTime(student.lastLearnedAt),
        statusBadge(followUpInfo(student).status),
        statusBadge(student.status),
      ]),
    );
  }
}

function renderAdminScoreStats() {
  const grid = document.querySelector(".score-stat-grid");
  if (!grid) return;
  const stats = getScoreStats();
  grid.innerHTML = [
    ["平均分", stats.averageScore || "-", "已提交测验学员"],
    ["90 分以上", stats.excellent, "掌握优秀"],
    ["80-89 分", stats.passed, "达到通关线"],
    ["80 分以下", stats.atRisk, "建议复学或重考"],
  ]
    .map(
      ([label, value, note]) => `
        <article>
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
          <small>${escapeHtml(note)}</small>
        </article>
      `,
    )
    .join("");
}

function renderAdminProjectList() {
  const list = document.querySelector(".project-list");
  if (!list) return;
  list.innerHTML = (appState.projects.items || [])
    .map(
      (project) => `
        <article data-admin-view="create">
          ${statusBadge(project.status)}
          <strong>${escapeHtml(project.name)}</strong>
          <small>${project.learningMap?.checkpoints?.length || 0} 个关卡 · ${formatDate(project.deadlineAt)} 截止</small>
        </article>
      `,
    )
    .join("");
}

function renderAdminMap() {
  const project = appState.adminProject || appState.mapData;
  const checkpoints = project.learningMap?.checkpoints || getCheckpoints();
  const list = document.querySelector(".admin-map-list");
  if (list) {
    list.innerHTML = checkpoints
      .map(
        (checkpoint, index) => `
          <article data-admin-checkpoint-id="${escapeHtml(checkpoint.id)}">
            <strong>${String(index + 1).padStart(2, "0")} ${escapeHtml(shortCheckpointName(checkpoint))}</strong>
            <span>${escapeHtml(resourceCompletionText(checkpoint))} · ${checkpoint.exam || checkpoint.requiresExam ? "需要考试" : "无需考试"} · ${statusLabel(checkpoint.status)}</span>
          </article>
        `,
      )
      .join("");
  }

  const current = getCurrentCheckpoint();
  const compactInputs = document.querySelectorAll('[data-view="checkpoint"] .compact-form input');
  if (compactInputs[0]) compactInputs[0].value = current?.name || "";
  if (compactInputs[1]) compactInputs[1].value = String(current?.sortOrder || "");
  if (compactInputs[2]) compactInputs[2].value = current?.exam?.passScore || 80;
  if (compactInputs[3]) compactInputs[3].value = current?.exam?.maxAttempts || "不限";
}

function renderAdminResources() {
  const table = document.querySelector(".resource-table");
  if (!table) return;
  const resources = appState.resources.items?.length ? appState.resources.items : flattenResources();
  table.innerHTML = tableRows(
    ["资料名称", "类型", "所属关卡", "必学", "状态"],
    resources.map((resource) => [
      resource.name,
      resourceTypeText[resource.type] || resource.type,
      resource.checkpoint?.name || checkpointNameById(resource.checkpointId),
      resource.required ? "是" : "否",
      resource.enabled === false ? "停用" : "启用",
    ]),
  );
}

function renderAdminQuestions() {
  const table = document.querySelector(".question-table");
  if (!table) return;
  table.innerHTML = tableRows(
    ["题目内容", "题型", "所属关卡", "分值", "状态"],
    (appState.questions.items || []).map((question) => [
      question.content,
      questionTypeText[question.type] || question.type,
      question.checkpoint?.name || checkpointNameById(question.checkpointId),
      question.score,
      question.enabled === false ? "停用" : "启用",
    ]),
  );
}

function renderAdminExam() {
  const exam = getCurrentCheckpoint()?.exam || appState.exams.items?.[0];
  const fields = document.querySelectorAll(".exam-config-grid div strong");
  if (fields[0]) fields[0].textContent = exam?.name || "-";
  if (fields[1]) fields[1].textContent = `${exam?.questionCount || 0} 题`;
  if (fields[2]) fields[2].textContent = `${exam?.totalScore || 100} / ${exam?.passScore || 80}`;
  if (fields[3]) fields[3].textContent = `${exam?.durationMinutes || 20} 分钟`;

  const firstQuestion = appState.questions.items?.[0];
  setText(".question-manage small", firstQuestion ? `${questionTypeText[firstQuestion.type] || firstQuestion.type}题 · ${firstQuestion.score} 分` : "题库");
  setText(".question-manage h4", firstQuestion?.content || "暂无题目");
  setText(".question-manage p", firstQuestion?.analysis || "题目解析会在提交后按考试配置展示。");
}

function renderAdminStudent() {
  const student = getAdminStudents()[0];
  if (!student) return;
  setText(".student-detail aside strong", student.name);
  setText(".student-detail aside span", `${student.department || "-"} · ${student.entryBatch || "-"}`);
  setRing(".student-detail .progress-ring", student.progress || 0);
  const followUp = followUpInfo(student);
  setText(".student-followup-note strong", statusLabel(followUp.status));
  setText(".student-followup-note span", followUp.reason);

  const metricCards = document.querySelectorAll(".student-metrics article");
  setScore(metricCards[0], "尝试次数", attemptCount(student));
  setScore(metricCards[1], "最好成绩", bestScoreText(student));
  setScore(metricCards[2], "最近学习", formatLearningTime(student.lastLearnedAt));

  const list = document.querySelector('[data-view="student"] .record-list');
  if (list) {
    const records = student.progressRecords?.length ? student.progressRecords : buildStudentProgressRecords(student);
    list.innerHTML = records
      .map((record) => `<div><strong>${escapeHtml(record.title)}</strong><span>${escapeHtml(record.detail)}</span></div>`)
      .join("");
  }
}

function renderAdminFollowups() {
  const list = document.querySelector('[data-view="followup"] .followup-list');
  if (!list) return;
  const learners = getFollowUpStudents();
  if (!learners.length) {
    list.innerHTML = `
      <article class="empty-followup">
        <div>
          <strong>暂无需跟进学员</strong>
          <p>当前没有多次失败、长时间未开始、关键关卡未通过或逾期记录。</p>
        </div>
        ${statusBadge("none")}
      </article>
    `;
    return;
  }
  list.innerHTML = learners
    .map((student) => {
      const followUp = followUpInfo(student);
      return `
        <article>
          <div>
            <strong>${escapeHtml(student.name)} · ${escapeHtml(student.department || "-")}</strong>
            <p>${escapeHtml(followUp.reason)} · 当前关卡：${escapeHtml(student.currentCheckpoint || "-")} · 最近学习：${escapeHtml(formatLearningTime(student.lastLearnedAt))}</p>
          </div>
          ${statusBadge(followUp.status)}
        </article>
      `;
    })
    .join("");
}

function getAdminStudents() {
  return appState.students?.items || [];
}

function getFollowUpStudents() {
  return getAdminStudents().filter((student) => followUpInfo(student).status === "needs_follow_up");
}

function displayScore(student) {
  const score = student.latestScore ?? student.bestScore;
  return typeof score === "number" ? score : score || "-";
}

function bestScoreText(student) {
  const score = student.bestScore ?? student.latestScore;
  return typeof score === "number" ? `${score} 分` : score || "-";
}

function attemptCount(student) {
  return Number(student.attemptCount ?? student.attempts ?? student.examAttemptCount ?? 0);
}

function getScoreStats() {
  const students = getAdminStudents();
  const scores = students
    .map((student) => Number(student.bestScore ?? student.latestScore))
    .filter((score) => Number.isFinite(score) && score > 0);
  const averageScore = appState.dashboard?.metrics?.averageScore || (scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0);
  return {
    averageScore,
    excellent: scores.filter((score) => score >= 90).length,
    passed: scores.filter((score) => score >= 80 && score < 90).length,
    atRisk: scores.filter((score) => score < 80).length,
  };
}

function followUpInfo(student) {
  if (student.followUpStatus) {
    return {
      status: student.followUpStatus,
      reason: student.followUpReason || defaultFollowUpReason(student.followUpStatus),
    };
  }
  if (student.overdue || student.status === "overdue") {
    return { status: "needs_follow_up", reason: "逾期未完成，建议通过钉钉提醒并同步部门负责人" };
  }
  if (student.status === "exam_failed" || (attemptCount(student) >= 3 && Number(student.latestScore || 0) < 80)) {
    return { status: "needs_follow_up", reason: "多次失败，关键关卡未通过，需要复学或辅导" };
  }
  if (Number(student.progress || 0) === 0 && staleLearningTime(student.lastLearnedAt)) {
    return { status: "needs_follow_up", reason: "长时间未开始，需确认新人是否收到培训入口" };
  }
  if (student.status === "passed") {
    return { status: "resolved", reason: "已完成培训闭环，无需继续跟进" };
  }
  return { status: "none", reason: "学习节奏正常" };
}

function defaultFollowUpReason(status) {
  if (status === "needs_follow_up") return "多次失败、长时间未开始或关键关卡未通过";
  if (status === "resolved") return "管理员已处理或学员已补齐进度";
  return "学习节奏正常";
}

function staleLearningTime(value) {
  if (!value) return true;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return Date.now() - date.getTime() > 2 * 86400000;
}

function formatLearningTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString() === date.toDateString();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  if (sameDay) return `今天 ${time}`;
  if (yesterday) return `昨天 ${time}`;
  return `${date.getMonth() + 1}/${date.getDate()} ${time}`;
}

function buildStudentProgressRecords(student) {
  const scoreText = displayScore(student);
  return getCheckpoints().map((checkpoint, index) => {
    const active = checkpoint.name === student.currentCheckpoint || shortCheckpointName(checkpoint) === student.currentCheckpoint;
    const passed = Number(student.progress || 0) >= Math.round(((index + 1) / Math.max(getCheckpoints().length, 1)) * 100);
    const status = active ? statusLabel(student.status) : passed ? "已通关" : "未开始";
    const score = active && scoreText !== "-" ? `${scoreText} 分` : checkpoint.exam?.bestScore ? `${checkpoint.exam.bestScore} 分` : "暂无成绩";
    return {
      title: shortCheckpointName(checkpoint),
      detail: `${status} · ${score} · 最近学习 ${formatLearningTime(student.lastLearnedAt)}`,
    };
  });
}

async function openResource(resourceId) {
  appState.knowledgeBase.activeDocument = null;
  appState.activeResourceId = resourceId;
  renderReader();
  activateMobile("reader");
  if (!appState.online) return;
  try {
    await apiRequest(`/me/resources/${resourceId}/start`, { method: "POST", token: appState.learnerToken });
  } catch (error) {
    showToast(`学习记录开始失败：${error.message}`);
  }
}

async function openKnowledgeCategory(categoryId) {
  const category = appState.knowledgeBase.categories.find((item) => item.id === categoryId);
  if (!category) {
    showToast("这个知识库板块还没有文档");
    return;
  }
  appState.knowledgeBase.activeCategoryId = category.id;
  renderCategory();
  activateMobile("category");
}

function getActiveKnowledgeCategory() {
  return (
    appState.knowledgeBase.categories?.find((item) => item.id === appState.knowledgeBase.activeCategoryId) ||
    appState.knowledgeBase.categories?.[0] ||
    null
  );
}

async function openPrimaryKnowledgeDocument(categoryId) {
  const category = appState.knowledgeBase.categories.find((item) => item.id === categoryId);
  const documentId = category?.primaryDocumentId || category?.documents?.[0]?.id;
  if (!documentId) {
    showToast("这个知识库板块还没有文档");
    return;
  }
  await openKnowledgeDocument(documentId);
}

async function openKnowledgeDocument(documentId) {
  const localDocument = findLocalKnowledgeDocument(documentId);
  if (!appState.online) {
    appState.knowledgeBase.activeDocument = localDocument || {
      id: documentId,
      title: "知识库文档",
      category: "本地演示",
      updatedAt: new Date().toISOString(),
      content: "# 知识库文档\n\n后端未连接时展示演示内容。"
    };
    renderReader();
    activateMobile("reader");
    return;
  }

  try {
    appState.knowledgeBase.activeDocument = await apiRequest(`/knowledge-base/documents/${encodeURIComponent(documentId)}`, {
      token: appState.learnerToken,
      timeoutMs: 10000,
    });
    renderReader();
    activateMobile("reader");
  } catch (error) {
    showToast(`文档打开失败：${error.message}`);
  }
}

async function completeActiveResource() {
  const resource = getActiveResource();
  if (!resource) return;
  if (!appState.online) {
    resource.status = "completed";
    updateCheckpointAfterLearning(getCurrentCheckpoint());
    recalculateDemoProgress();
    renderAll();
    activateMobile("course");
    showToast("已记录学习完成");
    return;
  }

  try {
    await apiRequest(`/me/resources/${resource.id}/complete`, { method: "POST", token: appState.learnerToken });
    await refreshLearnerData();
    renderAll();
    activateMobile("course");
    showToast("已记录学习完成");
  } catch (error) {
    showToast(`保存失败：${error.message}`);
  }
}

async function beginExamFlow() {
  const checkpoint = getCurrentCheckpoint();
  if (!checkpoint?.exam) {
    if (!requiredResourceDone(checkpoint)) {
      showToast("当前节点不设考试，请先完成学习资料");
      activateMobile("course");
      return;
    }
    showToast("当前节点不设考试，学习记录已同步");
    activateMobile("progress");
    return;
  }
  if (!requiredResourceDone(checkpoint)) {
    showToast("请先完成必学资料");
    activateMobile("course");
    return;
  }

  if (!appState.online || checkpoint.exam.localOnly) {
    appState.activeAttempt = createLocalAttempt(checkpoint);
    appState.examAnswers = {};
    appState.activeQuestionIndex = 0;
    renderExam();
    activateMobile("exam");
    return;
  }

  try {
    const attempt = await apiRequest(`/me/exams/${checkpoint.exam.id}/attempts`, {
      method: "POST",
      token: appState.learnerToken,
    });
    const questions = attempt.questionSnapshot?.questions || [];
    appState.activeAttempt = {
      id: attempt.id,
      examId: attempt.examId,
      examName: checkpoint.exam.name,
      passScore: checkpoint.exam.passScore,
      questions,
    };
    appState.examAnswers = {};
    appState.activeQuestionIndex = 0;
    renderExam();
    activateMobile("exam");
  } catch (error) {
    showToast(`无法开始考试：${error.message}`);
  }
}

function toggleExamOption(questionId, optionId) {
  const attempt = appState.activeAttempt;
  const question = attempt?.questions.find((item) => item.id === questionId);
  if (!question) return;
  const current = appState.examAnswers[questionId] || [];
  if (question.type === "multiple") {
    appState.examAnswers[questionId] = current.includes(optionId)
      ? current.filter((item) => item !== optionId)
      : [...current, optionId];
  } else {
    appState.examAnswers[questionId] = [optionId];
  }
  renderExam();
}

function moveExamQuestion(direction) {
  const total = appState.activeAttempt?.questions?.length || 0;
  appState.activeQuestionIndex = Math.max(0, Math.min(total - 1, appState.activeQuestionIndex + direction));
  renderExam();
}

async function submitExamFlow() {
  const attempt = appState.activeAttempt;
  if (!attempt) return;
  const missingIndex = attempt.questions.findIndex((question) => !(appState.examAnswers[question.id] || []).length);
  const missing = attempt.questions[missingIndex];
  if (missing) {
    appState.activeQuestionIndex = Math.max(0, missingIndex);
    renderExam();
    showToast("还有题目未作答");
    return;
  }
  const answers = attempt.questions.map((question) => ({
    questionId: question.id,
    selectedOptionIds: appState.examAnswers[question.id] || [],
  }));

  if (!appState.online || attempt.localOnly) {
    const result = scoreLocalAttempt(attempt, answers);
    applyLocalExamResult(result);
    renderAll();
    activateMobile("result");
    showToast("考试已提交，通关结果已生成");
    return;
  }

  try {
    const result = await apiRequest(`/me/exam-attempts/${attempt.id}/submit`, {
      method: "POST",
      token: appState.learnerToken,
      body: { answers },
    });
    appState.lastExamResult = result;
    appState.activeAttempt = null;
    await refreshLearnerData();
    renderAll();
    renderResult(result);
    activateMobile("result");
    showToast("考试已提交，通关结果已生成");
  } catch (error) {
    showToast(`提交失败：${error.message}`);
  }
}

async function sendReminder() {
  if (!appState.online) {
    showToast("演示模式下已模拟发送提醒");
    return;
  }
  const student = appState.students.items?.[0];
  const projectId = appState.mapData.project?.id;
  if (!student || !projectId) return;
  try {
    await apiRequest("/admin/notifications/manual", {
      method: "POST",
      token: appState.adminToken,
      body: {
        userIds: [student.userId],
        projectId,
        type: "deadline_soon",
        title: "新人入职培训提醒",
        markdown: "请尽快完成当前关卡学习与考试。",
      },
    });
    showToast("钉钉提醒已入队");
  } catch (error) {
    showToast(`提醒发送失败：${error.message}`);
  }
}

function selectCheckpoint(id) {
  appState.activeCheckpointId = id;
  const checkpoint = getCurrentCheckpoint();
  appState.activeResourceId = checkpoint?.resources?.[0]?.id || null;
  appState.activeAttempt = null;
  renderCheckpoint();
  renderCourse();
  renderReader();
  renderExamIntro();
}

function getCurrentCheckpoint() {
  const checkpoints = getCheckpoints();
  return (
    checkpoints.find((checkpoint) => checkpoint.id === appState.activeCheckpointId) ||
    checkpoints.find((checkpoint) => checkpoint.id === appState.training.result?.currentCheckpointId) ||
    checkpoints.find((checkpoint) => checkpointUiState(checkpoint).key !== "locked" && checkpoint.status !== "passed") ||
    checkpoints.find((checkpoint) => checkpoint.status !== "passed") ||
    checkpoints[0]
  );
}

function getCheckpointById(id) {
  return getCheckpoints().find((checkpoint) => checkpoint.id === id) || null;
}

function getCheckpointIndex(checkpoint) {
  return getCheckpoints().findIndex((item) => item.id === checkpoint?.id);
}

function getNextCheckpoint(checkpoint) {
  const index = getCheckpointIndex(checkpoint);
  if (index < 0) return null;
  return getCheckpoints()[index + 1] || null;
}

function previousCheckpointsPassed(checkpoint) {
  const index = getCheckpointIndex(checkpoint);
  if (index <= 0) return index === 0;
  return getCheckpoints().slice(0, index).every((item) => item.status === "passed");
}

function checkpointUiState(checkpoint) {
  if (!checkpoint) return { key: "locked", label: "未解锁", className: "gray" };
  if (checkpoint.status === "passed") return { key: "passed", label: "已通关", className: "success" };
  if (checkpoint.status === "exam_failed") return { key: "failed", label: "测验失败", className: "danger" };
  if (checkpoint.status === "overdue") return { key: "overdue", label: "已逾期", className: "expired" };
  if (!previousCheckpointsPassed(checkpoint)) return { key: "locked", label: "未解锁", className: "gray" };
  if (checkpoint.status === "pending_exam") return { key: "quiz_ready", label: "可测验", className: "warn" };
  if (checkpoint.status === "learning") return { key: "in_progress", label: "学习中", className: "info" };
  return { key: "available", label: "可学习", className: "info" };
}

function getActiveResource() {
  const checkpoint = getCurrentCheckpoint();
  return (
    checkpoint?.resources?.find((resource) => resource.id === appState.activeResourceId) ||
    checkpoint?.resources?.[0] ||
    null
  );
}

function getCheckpoints() {
  return appState.mapData.map?.checkpoints || [];
}

function getMapStages() {
  const stages = appState.mapData.map?.stages || [];
  if (stages.length) return stages;
  const grouped = new Map();
  getCheckpoints().forEach((checkpoint) => {
    const stageId = checkpoint.stageId || "stage-default";
    if (!grouped.has(stageId)) {
      grouped.set(stageId, {
        id: stageId,
        title: checkpoint.stageTitle || "学习地图",
        description: "按关卡顺序完成学习和测验。",
        checkpoints: [],
      });
    }
    grouped.get(stageId).checkpoints.push(checkpoint);
  });
  return Array.from(grouped.values());
}

function requiredResourceDone(checkpoint) {
  const required = checkpoint?.resources?.filter((resource) => resource.required) || [];
  return required.length === 0 || required.every((resource) => resource.status === "completed");
}

function requiredResourceRate(checkpoint) {
  const required = checkpoint?.resources?.filter((resource) => resource.required) || [];
  if (!required.length) return 100;
  const completed = required.filter((resource) => resource.status === "completed").length;
  return Math.round((completed / required.length) * 100);
}

function updateCheckpointAfterLearning(checkpoint) {
  if (!checkpoint || ["passed", "exam_failed", "overdue"].includes(checkpoint.status)) return;
  if (requiredResourceDone(checkpoint)) {
    checkpoint.status = checkpoint.requiresExam ? "pending_exam" : "passed";
  } else if ((checkpoint.resources || []).some((resource) => resource.status === "completed" || resource.status === "learning")) {
    checkpoint.status = "learning";
  }
}

function unlockNextCheckpoint(checkpoint) {
  const next = getNextCheckpoint(checkpoint);
  if (next && next.status === "not_started") {
    next.status = "learning";
  }
}

function recalculateDemoProgress() {
  const checkpoints = getCheckpoints();
  const passed = checkpoints.filter((checkpoint) => checkpoint.status === "passed").length;
  const current = checkpoints.find((checkpoint) => checkpoint.status !== "passed") || checkpoints[checkpoints.length - 1] || null;
  const progress = checkpoints.length ? Math.round((passed / checkpoints.length) * 100) : 0;
  appState.training.result = {
    ...(appState.training.result || {}),
    currentCheckpointId: current?.id || null,
    overallProgress: progress,
    finalStatus: checkpoints.length && passed === checkpoints.length ? "passed" : "learning",
  };
  appState.demoResult = {
    ...(appState.demoResult || {}),
    overallProgress: progress,
    finalStatus: appState.training.result.finalStatus,
  };
  appState.training.stats = {
    ...(appState.training.stats || {}),
    totalCheckpoints: checkpoints.length,
    passedCheckpoints: passed,
    pendingExam: checkpoints.filter((checkpoint) => checkpoint.status === "pending_exam").length,
    failedExam: checkpoints.filter((checkpoint) => checkpoint.status === "exam_failed").length,
  };
}

function resourceCompletionText(checkpoint) {
  if (checkpoint?.categoryId) return `${checkpoint.documentCount || 0} 篇参考文档`;
  const required = checkpoint?.resources?.filter((resource) => resource.required) || [];
  const completed = required.filter((resource) => resource.status === "completed").length;
  return `资料 ${completed}/${required.length}`;
}

function checkpointSummary(checkpoint) {
  const state = checkpointUiState(checkpoint);
  if (state.key === "locked") return "前一关通关后解锁";
  const examText = checkpoint.exam
    ? checkpoint.exam.passed
      ? `${checkpoint.exam.bestScore} 分`
      : state.key === "quiz_ready"
        ? "等待测验"
        : state.key === "failed"
          ? "可重试"
          : "需要测验"
    : "无需考试";
  return `${resourceCompletionText(checkpoint)} · ${examText} · ${state.label}`;
}

function checkpointClass(checkpoint) {
  const state = checkpointUiState(checkpoint).key;
  if (state === "passed") return "passed";
  if (state === "locked") return "locked";
  if (state === "failed") return "failed";
  return "testing";
}

function lessonClass(checkpoint) {
  if (checkpoint.status === "passed") return "complete";
  if (checkpointUiState(checkpoint).key === "locked") return "locked";
  if (checkpoint.id === appState.activeCheckpointId) return "active";
  return "";
}

function statusLabel(status) {
  return statusMeta[status]?.[0] || status || "-";
}

function statusBadge(status) {
  const [label, className] = statusMeta[status] || [status || "-", "gray"];
  return `<span class="status-tag ${className}">${escapeHtml(label)}</span>`;
}

function checkpointStatusLabel(checkpoint) {
  return checkpointUiState(checkpoint).label;
}

function checkpointStatusBadge(checkpoint) {
  const state = checkpointUiState(checkpoint);
  return `<span class="status-tag ${state.className}">${escapeHtml(state.label)}</span>`;
}

function getBestScore() {
  const scores = getCheckpoints()
    .map((checkpoint) => checkpoint.exam?.bestScore)
    .filter((score) => typeof score === "number");
  return scores.length ? Math.max(...scores) : null;
}

function nextCheckpointText() {
  const next = getCheckpoints().find((checkpoint) => checkpoint.status !== "passed");
  return next ? `${shortCheckpointName(next)}${checkpointStatusLabel(next)}` : "全部关卡已完成";
}

function flattenResources() {
  return getCheckpoints().flatMap((checkpoint) =>
    (checkpoint.resources || []).map((resource) => ({ ...resource, checkpoint })),
  );
}

function checkpointNameById(id) {
  return getCheckpoints().find((checkpoint) => checkpoint.id === id)?.name || "-";
}

function shortCheckpointName(checkpoint) {
  const name = typeof checkpoint === "string" ? checkpoint : checkpoint?.name;
  return shortName(name || "当前关卡").replace(/关卡$/, "");
}

function shortName(name) {
  return String(name || "").replace(/关卡/g, "").replace(/考试/g, "");
}

function resourceHelp(resource) {
  if (resource.type === "video") return "视频课程";
  if (resource.type === "pdf") return "PDF";
  if (resource.type === "dingtalk_doc") return "钉钉文档";
  if (resource.type === "external_link") return "外部链接";
  return "阅读资料";
}

function findLocalKnowledgeDocument(documentId) {
  for (const category of appState.knowledgeBase.categories || []) {
    const document = category.documents?.find((item) => item.id === documentId);
    if (document) {
      return {
        ...document,
        category: category.title,
        content:
          document.content ||
          `# ${document.title}\n\n这是 ${category.title} 板块中的知识库文档。后端连接后会读取 Obsidian 原始 Markdown 文件。`
      };
    }
  }
  return null;
}

function cleanMarkdownForReader(markdown) {
  return String(markdown || "")
    .replace(/\r\n/g, "\n")
    .replace(/^>\s*(板块|来源|来源\s*PDF|钉钉原文|NodeId|整理时间)[:：].*(?:\n|$)/gm, "")
    .replace(/\[([^\]]+)\]\(https?:\/\/alidocs\.dingtalk\.com[^\)]*\)/g, "$1")
    .replace(/<span\b[^>]*>/gi, "")
    .replace(/<\/span>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/&nbsp;/gi, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitMarkdownSections(markdown) {
  const lines = cleanMarkdownForReader(markdown).split(/\r?\n/);
  const documentTitle = lines.find((line) => line.trim().startsWith("# "))?.replace(/^#\s+/, "").trim();
  const sections = [];
  let current = { title: "导读", lines: [] };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("# ")) continue;
    const heading = trimmed.match(/^#{2,3}\s+(.+)$/);
    if (heading) {
      if (current.lines.some((item) => item.trim())) sections.push(current);
      current = { title: stripInlineMarkdown(heading[1]), lines: [] };
      continue;
    }
    current.lines.push(line);
  }
  if (current.lines.some((item) => item.trim())) sections.push(current);

  const usableSections = sections.length
    ? sections
    : chunkParagraphs(lines.filter((line) => line.trim()), documentTitle || "正文");

  return usableSections.map((section, index) => ({
    ...section,
    id: `section-${index + 1}`,
    index: index + 1,
    minutes: Math.max(1, Math.ceil(section.lines.join("").length / 520))
  }));
}

function chunkParagraphs(lines, title) {
  const chunks = [];
  for (let index = 0; index < lines.length; index += 6) {
    chunks.push({
      title: chunks.length ? `${title} ${chunks.length + 1}` : title,
      lines: lines.slice(index, index + 6)
    });
  }
  return chunks;
}

function renderReadableDocument(document, sections) {
  if (!sections.length) return "<p>这篇文档暂时没有可展示内容。</p>";
  const savedSection = getReaderSection(document.id);
  const openSectionId = sections.some((section) => section.id === savedSection) ? savedSection : sections[0].id;

  return `
    <div class="reader-directory">
      <div>
        <strong>章节目录</strong>
        <span>${sections.length} 个章节 · 按章节阅读</span>
      </div>
      <div class="reader-section-tabs">
        ${sections
          .map(
            (section) => `
              <button class="${section.id === openSectionId ? "is-active" : ""}" type="button" data-reader-section-target="${escapeHtml(section.id)}">
                ${String(section.index).padStart(2, "0")} ${escapeHtml(section.title)}
              </button>
            `,
          )
          .join("")}
      </div>
    </div>
    <div class="reader-section-list">
      ${sections
        .map(
          (section) => `
            <details class="reader-section" data-reader-section-id="${escapeHtml(section.id)}" ${section.id === openSectionId ? "open" : ""}>
              <summary>
                <span>${String(section.index).padStart(2, "0")}</span>
                <strong>${escapeHtml(section.title)}</strong>
                <small>约 ${section.minutes} 分钟</small>
              </summary>
              <div class="reader-section-content">${renderMarkdown(section.lines.join("\n"))}</div>
            </details>
          `,
        )
        .join("")}
    </div>
  `;
}

function openReaderSection(sectionId) {
  if (!sectionId) return;
  const section = document.querySelector(`[data-reader-section-id="${CSS.escape(sectionId)}"]`);
  if (!section) return;
  section.open = true;
  saveReaderSection(sectionId);
  document.querySelectorAll("[data-reader-section-target]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.readerSectionTarget === sectionId);
  });
  section.scrollIntoView({ block: "start", behavior: "smooth" });
}

function saveReaderSection(sectionId) {
  const documentId = appState.knowledgeBase.activeDocument?.id;
  if (!documentId || !sectionId) return;
  window.localStorage?.setItem(readerProgressKey(documentId), sectionId);
}

function getReaderSection(documentId) {
  if (!documentId) return null;
  return window.localStorage?.getItem(readerProgressKey(documentId));
}

function readerProgressKey(documentId) {
  return `zqf-reader-section:${documentId}`;
}

function stripInlineMarkdown(value) {
  return String(value || "")
    .replace(/<span\b[^>]*>/gi, "")
    .replace(/<\/span>/gi, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .trim();
}

function renderMarkdown(markdown) {
  const lines = String(markdown || "").split(/\r?\n/);
  const html = [];
  let listOpen = false;

  const closeList = () => {
    if (listOpen) {
      html.push("</ul>");
      listOpen = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = Math.min(4, heading[1].length + 2);
      html.push(`<h${level}>${formatInlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      if (!listOpen) {
        html.push("<ul>");
        listOpen = true;
      }
      html.push(`<li>${formatInlineMarkdown(bullet[1])}</li>`);
      continue;
    }
    closeList();
    html.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
  }
  closeList();
  return html.join("");
}

function formatInlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
}

function createLocalAttempt(checkpoint) {
  const questions = checkpoint.questions || [
    {
      id: "local-q1",
      content: `完成${shortCheckpointName(checkpoint)}必学资料后，下一步应该做什么？`,
      type: "single",
      score: 100,
      correctOptionIds: ["local-q1-b"],
      options: [
        { id: "local-q1-a", content: "等待线下确认" },
        { id: "local-q1-b", content: `参加${shortCheckpointName(checkpoint)}测验` },
        { id: "local-q1-c", content: "跳过当前关卡" },
      ],
    },
  ];
  return {
    id: `local-${Date.now()}`,
    examId: checkpoint.exam.id,
    examName: checkpoint.exam.name,
    passScore: checkpoint.exam.passScore,
    totalScore: checkpoint.exam.totalScore,
    localOnly: true,
    questions,
  };
}

function scoreLocalAttempt(attempt, answers) {
  const answerMap = new Map(answers.map((answer) => [answer.questionId, answer.selectedOptionIds.slice().sort()]));
  const details = attempt.questions.map((question, index) => {
    const selected = answerMap.get(question.id) || [];
    const correct = (question.correctOptionIds || []).slice().sort();
    const same = selected.length === correct.length && selected.every((id, index) => id === correct[index]);
    return {
      index: index + 1,
      questionId: question.id,
      content: question.content,
      type: question.type,
      score: question.score,
      earnedScore: same ? question.score : 0,
      correct: same,
      selectedOptionIds: selected,
      correctOptionIds: correct,
      options: question.options
    };
  });
  const score = details.reduce((sum, detail) => sum + detail.earnedScore, 0);
  return {
    id: `record-${Date.now()}`,
    examId: attempt.examId,
    examName: attempt.examName,
    score,
    totalScore: details.reduce((sum, detail) => sum + detail.score, 0),
    passScore: attempt.passScore,
    passed: score >= attempt.passScore,
    correctCount: details.filter((detail) => detail.correct).length,
    totalQuestions: details.length,
    submittedAt: new Date().toISOString(),
    details
  };
}

function applyLocalExamResult(result) {
  const checkpoint = getCurrentCheckpoint();
  if (!checkpoint?.exam) return;
  checkpoint.exam.attemptCount = Number(checkpoint.exam.attemptCount || 0) + 1;
  checkpoint.exam.lastScore = result.score;
  checkpoint.exam.bestScore = Math.max(Number(checkpoint.exam.bestScore || 0), result.score);
  checkpoint.exam.passed = Boolean(checkpoint.exam.passed || result.passed);
  checkpoint.exam.history = [result, ...(checkpoint.exam.history || [])].slice(0, 10);
  checkpoint.status = result.passed ? "passed" : "exam_failed";
  if (result.passed) unlockNextCheckpoint(checkpoint);
  appState.lastExamResult = result;
  appState.activeAttempt = null;
  recalculateDemoProgress();
  saveExamHistory(checkpoint);
}

function openExamRecord() {
  const checkpoint = getCurrentCheckpoint();
  const record = getLatestExamRecord(checkpoint);
  if (!record) {
    showToast("暂无答题记录，完成考试后可查看");
    return;
  }
  appState.lastExamResult = record;
  renderResult(record);
  activateMobile("result");
}

function getLatestExamRecord(checkpoint) {
  return checkpoint?.exam?.history?.[0] || null;
}

function hydrateExamHistory(checkpoint) {
  const history = loadExamHistory(checkpoint.id);
  if (!history.length) return;
  checkpoint.exam.history = history;
  checkpoint.exam.attemptCount = history.length;
  checkpoint.exam.lastScore = history[0].score;
  checkpoint.exam.bestScore = Math.max(...history.map((record) => Number(record.score || 0)));
  checkpoint.exam.passed = history.some((record) => record.passed);
  checkpoint.status = checkpoint.exam.passed ? "passed" : "exam_failed";
}

function saveExamHistory(checkpoint) {
  if (!checkpoint?.id || !checkpoint.exam?.history) return;
  window.localStorage?.setItem(examHistoryKey(checkpoint.id), JSON.stringify(checkpoint.exam.history));
}

function loadExamHistory(checkpointId) {
  try {
    const raw = window.localStorage?.getItem(examHistoryKey(checkpointId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function examHistoryKey(checkpointId) {
  return `zqf-exam-history:${checkpointId}`;
}

function setText(selector, text) {
  const element = document.querySelector(selector);
  if (element) element.textContent = text ?? "";
}

function setStrong(row, value) {
  const strong = row?.querySelector("strong");
  if (strong) strong.textContent = value ?? "";
}

function setCardValue(card, label, value) {
  if (!card) return;
  const span = card.querySelector("span");
  const strong = card.querySelector("strong");
  if (span) span.textContent = label;
  if (strong) strong.textContent = value;
}

function setRule(item, label, value) {
  if (!item) return;
  item.querySelector("strong").textContent = label;
  item.querySelector("span").textContent = value;
}

function setScore(item, label, value) {
  if (!item) return;
  item.querySelector("span").textContent = label;
  item.querySelector("strong").textContent = value;
}

function setKpi(card, label, value, note) {
  if (!card) return;
  card.querySelector("span").textContent = label;
  card.querySelector("strong").textContent = value;
  card.querySelector("small").textContent = note;
}

function setRing(selectorOrElement, value) {
  const element = typeof selectorOrElement === "string" ? document.querySelector(selectorOrElement) : selectorOrElement;
  if (!element) return;
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  element.style.setProperty("--value", safeValue);
  const span = element.querySelector("span");
  if (span) span.textContent = `${safeValue}%`;
}

function tableRows(headers, rows) {
  return `
    <div class="table-row table-head">${headers.map((header) => `<span>${escapeHtml(header)}</span>`).join("")}</div>
    ${rows
      .map(
        (row) => `
          <div class="table-row">
            ${row.map((cell) => `<span>${typeof cell === "string" && cell.includes("status-tag") ? cell : escapeHtml(cell)}</span>`).join("")}
          </div>
        `,
      )
      .join("")}
  `;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function daysLeft(value) {
  if (!value) return 0;
  const deadline = new Date(value).getTime();
  const diff = deadline - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function applyKnowledgeLearningModel() {
  const learningMap = createLearningMapModel();
  const checkpoints = learningMap.checkpoints;
  if (!checkpoints.length) return;

  const project = {
    ...(appState.mapData.project || appState.training.project || {}),
    name: "醉清风学习通关手册",
    type: "正式内容包"
  };
  const passedCheckpoints = checkpoints.filter((checkpoint) => checkpoint.status === "passed").length;

  appState.mapData = {
    ...appState.mapData,
    project,
    map: {
      ...(appState.mapData.map || {}),
      id: learningMap.id,
      name: learningMap.name,
      description: learningMap.description,
      version: learningMap.version,
      stages: learningMap.stages,
      checkpoints
    }
  };
  appState.training.project = project;
  appState.training.result = {
    ...(appState.training.result || {}),
    currentCheckpointId: checkpoints[0].id,
    overallProgress: Math.round((passedCheckpoints / checkpoints.length) * 100),
    finalStatus: passedCheckpoints === checkpoints.length ? "passed" : "learning"
  };
  appState.training.stats = {
    totalCheckpoints: checkpoints.length,
    passedCheckpoints,
    pendingExam: checkpoints.length - passedCheckpoints,
    failedExam: checkpoints.filter((checkpoint) => checkpoint.status === "exam_failed").length
  };
  appState.activeCheckpointId = checkpoints.some((checkpoint) => checkpoint.id === appState.activeCheckpointId)
    ? appState.activeCheckpointId
    : checkpoints[0].id;
  appState.activeResourceId = null;
}

function buildKnowledgeCheckpoints(categories = []) {
  const examCategories = categories.filter((category) => Number(category.order) <= 3).slice(0, 3);
  return examCategories.map((category, index) => {
    const checkpoint = {
      id: `cp-knowledge-${index + 1}`,
      name: `${category.title}考试`,
      description: knowledgeExamDescription(category.title),
      categoryId: category.id,
      categoryTitle: category.title,
      documentCount: category.documentCount || category.documents?.length || 0,
      sortOrder: index + 1,
      status: "pending_exam",
      requiresExam: true,
      resources: [],
      questions: knowledgeExamQuestions(index + 1, category.title, category.documents || []),
      exam: {
        id: `exam-knowledge-${index + 1}`,
        name: `${category.title}测验`,
        questionCount: 20,
        totalScore: 100,
        passScore: 80,
        durationMinutes: 20,
        allowRetake: true,
        localOnly: true,
        attemptCount: 0,
        bestScore: null,
        lastScore: null,
        passed: false,
        history: []
      }
    };
    hydrateExamHistory(checkpoint);
    return checkpoint;
  });
}

function knowledgeExamDescription(title) {
  const descriptions = {
    企业文化: "考察公司历史、使命愿景价值观和企业文化的基础理解。",
    品牌与产品: "考察品牌规范、产品知识和对外表达的一致性。",
    用户体验与销售服务理念: "考察用户体验、销售服务方法和长期服务意识。"
  };
  return descriptions[title] || `考察${title}的核心知识点。`;
}

function knowledgeExamQuestions(order, title, documents = []) {
  const documentNames = documents.map((document) => document.title).filter(Boolean);
  const primaryDoc = documentNames[0] || `${title}主文档`;
  const secondDoc = documentNames[1] || `${title}补充文档`;
  const thirdDoc = documentNames[2] || `${title}案例文档`;
  const questionBank = {
    1: [
      knowledgeQuestion(`${title}-q1`, "企业文化学习最核心的目的是什么？", "single", 5, ["b"], [
        ["a", "记住所有年份和人名"],
        ["b", "理解公司从哪里来、相信什么、日常该如何行动"],
        ["c", "只了解创始人的个人经历"]
      ]),
      knowledgeQuestion(`${title}-q2`, "哪些内容属于企业文化考试范围？", "multiple", 5, ["a", "b"], [
        ["a", "企业历史与创业历程"],
        ["b", "使命愿景价值观与企业文化"],
        ["c", "单个商品的参数表"]
      ]),
      knowledgeQuestion(`${title}-q3`, "阅读《老杨的创业心路历程》时，最应该关注哪类信息？", "single", 5, ["c"], [
        ["a", "只背诵每一年发生了什么"],
        ["b", "只看个人故事，不联系岗位"],
        ["c", "理解创业选择背后的判断、坚持和价值观"]
      ]),
      knowledgeQuestion(`${title}-q4`, "企业文化中的“本分”更接近哪种行为要求？", "single", 5, ["b"], [
        ["a", "只完成自己眼前的任务"],
        ["b", "守住长期正确的事情，面对诱惑和压力也不走偏"],
        ["c", "遇到问题先推给别人"]
      ]),
      knowledgeQuestion(`${title}-q5`, "哪些做法更符合新人学习企业文化的方式？", "multiple", 5, ["a", "c"], [
        ["a", "结合历史故事理解公司为什么这样做"],
        ["b", "只看标题，不读关键案例"],
        ["c", "把价值观转成自己的工作判断标准"]
      ]),
      knowledgeQuestion(`${title}-q6`, `《${primaryDoc}》这类历史文档更适合作为什么？`, "single", 5, ["a"], [
        ["a", "理解公司发展脉络的入口"],
        ["b", "替代所有岗位培训"],
        ["c", "只供管理层阅读的材料"]
      ]),
      knowledgeQuestion(`${title}-q7`, "使命、愿景、价值观学习后，最重要的是形成统一行动方向。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q8`, "新人遇到业务选择时，企业文化能提供什么帮助？", "single", 5, ["b"], [
        ["a", "替代所有专业判断"],
        ["b", "提供判断方向和行为边界"],
        ["c", "只用于对外宣传"]
      ]),
      knowledgeQuestion(`${title}-q9`, "哪些内容能帮助理解醉清风文化？", "multiple", 5, ["a", "b", "c"], [
        ["a", "创业历程"],
        ["b", "问答类文档"],
        ["c", "文化标准解析"]
      ]),
      knowledgeQuestion(`${title}-q10`, "企业文化考试不是为了考倒新人，而是帮助新人校准共同语言。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q11`, "阅读“问老杨”类文档时，比较好的方法是什么？", "single", 5, ["a"], [
        ["a", "把问答背后的原则整理成自己的工作提醒"],
        ["b", "只摘抄有趣段落"],
        ["c", "只看和自己部门有关的一题"]
      ]),
      knowledgeQuestion(`${title}-q12`, "企业文化里的历史故事和价值观之间是什么关系？", "single", 5, ["c"], [
        ["a", "完全无关"],
        ["b", "历史故事只负责增加趣味"],
        ["c", "历史故事帮助解释价值观为什么形成"]
      ]),
      knowledgeQuestion(`${title}-q13`, "哪些行为更容易破坏文化传承？", "multiple", 5, ["b", "c"], [
        ["a", "主动复盘关键故事"],
        ["b", "只喊口号不落实"],
        ["c", "遇到问题只看短期利益"]
      ]),
      knowledgeQuestion(`${title}-q14`, "新人读完企业文化后，应该能说清公司为什么重视长期信任。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q15`, "面对不确定问题时，文化学习最能帮助新人做到什么？", "single", 5, ["a"], [
        ["a", "有原则地判断和沟通"],
        ["b", "避免所有讨论"],
        ["c", "只等待上级给答案"]
      ]),
      knowledgeQuestion(`${title}-q16`, "企业文化单元中，哪些材料可以一起互相印证？", "multiple", 5, ["a", "b"], [
        ["a", "创业历程"],
        ["b", "文化手册和标准解析"],
        ["c", "商品售后参数表"]
      ]),
      knowledgeQuestion(`${title}-q17`, "“知所先后，则近道矣”更强调学习要先抓住关键顺序。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q18`, `《${secondDoc}》这类文化文档最适合沉淀什么？`, "single", 5, ["b"], [
        ["a", "临时活动话术"],
        ["b", "组织共同相信并持续执行的原则"],
        ["c", "个人无关记录"]
      ]),
      knowledgeQuestion(`${title}-q19`, "企业文化考试通过后，代表新人已经不需要继续理解文化。", "judgment", 5, ["a"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q20`, "企业文化学习最终要落到哪些地方？", "multiple", 5, ["a", "b", "c"], [
        ["a", "日常协作"],
        ["b", "用户服务"],
        ["c", "业务判断"]
      ])
    ],
    2: [
      knowledgeQuestion(`${title}-q1`, "品牌与产品学习最应该帮助新人建立什么能力？", "single", 5, ["b"], [
        ["a", "随意创造新的品牌表达"],
        ["b", "用统一、专业、准确的方式理解并表达品牌和产品"],
        ["c", "只记住视觉素材颜色"]
      ]),
      knowledgeQuestion(`${title}-q2`, "哪些内容属于品牌与产品考试范围？", "multiple", 5, ["a", "c"], [
        ["a", "企业品牌与品牌规范"],
        ["b", "个人日常周报"],
        ["c", "企业产品与产品知识"]
      ]),
      knowledgeQuestion(`${title}-q3`, "对外表达品牌时，统一规范比临场发挥更重要。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q4`, `阅读《${primaryDoc}》时，最应该关注什么？`, "single", 5, ["b"], [
        ["a", "只关注排版是否好看"],
        ["b", "品牌定位、表达边界和对外一致性"],
        ["c", "只找可以复制的图片"]
      ]),
      knowledgeQuestion(`${title}-q5`, "产品知识学习的目标是什么？", "single", 5, ["c"], [
        ["a", "只背商品名称"],
        ["b", "把产品说得越夸张越好"],
        ["c", "理解产品解决什么用户问题以及如何准确表达"]
      ]),
      knowledgeQuestion(`${title}-q6`, "哪些行为有助于维护品牌一致性？", "multiple", 5, ["a", "b"], [
        ["a", "使用统一的品牌规范"],
        ["b", "对外沟通前确认表达是否准确"],
        ["c", "随意改写品牌口径"]
      ]),
      knowledgeQuestion(`${title}-q7`, "品牌规范只影响设计岗位，和销售、运营无关。", "judgment", 5, ["a"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q8`, "新人介绍产品时，应该优先做到什么？", "single", 5, ["a"], [
        ["a", "真实、准确、贴合用户需求"],
        ["b", "越热闹越好"],
        ["c", "回避用户真实问题"]
      ]),
      knowledgeQuestion(`${title}-q9`, "品牌和产品为什么要合并学习？", "single", 5, ["b"], [
        ["a", "因为它们完全一样"],
        ["b", "品牌决定用户如何理解我们，产品决定我们如何解决问题"],
        ["c", "为了减少阅读页数量"]
      ]),
      knowledgeQuestion(`${title}-q10`, "哪些材料可以帮助理解品牌与产品？", "multiple", 5, ["a", "b", "c"], [
        ["a", "品牌白皮书"],
        ["b", "品牌标准简介"],
        ["c", "产品知识和常见词语解释"]
      ]),
      knowledgeQuestion(`${title}-q11`, "专业品牌表达需要避免什么？", "single", 5, ["c"], [
        ["a", "准确说明"],
        ["b", "尊重用户"],
        ["c", "夸大承诺和随意包装"]
      ]),
      knowledgeQuestion(`${title}-q12`, "对产品不了解时，更好的做法是什么？", "single", 5, ["b"], [
        ["a", "凭感觉回答"],
        ["b", "回到知识库查证或向专业同事确认"],
        ["c", "直接跳过用户问题"]
      ]),
      knowledgeQuestion(`${title}-q13`, "产品知识可以帮助新人更好理解用户场景。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q14`, "哪些属于不合适的品牌表达？", "multiple", 5, ["b", "c"], [
        ["a", "遵守品牌规范"],
        ["b", "不同渠道随意换口径"],
        ["c", "为了成交夸大产品效果"]
      ]),
      knowledgeQuestion(`${title}-q15`, `《${secondDoc}》这类资料适合用来做什么？`, "single", 5, ["a"], [
        ["a", "补充品牌规范和实际使用场景"],
        ["b", "替代全部考试"],
        ["c", "忽略品牌要求"]
      ]),
      knowledgeQuestion(`${title}-q16`, "品牌表达和产品知识结合后，用户更容易获得清晰可信的信息。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q17`, "学习产品常见词语解释的价值是什么？", "single", 5, ["c"], [
        ["a", "让话术更复杂"],
        ["b", "只为了考试"],
        ["c", "减少误解，提升沟通准确性"]
      ]),
      knowledgeQuestion(`${title}-q18`, "品牌与产品考试最关注哪类能力？", "single", 5, ["a"], [
        ["a", "准确理解并稳定表达"],
        ["b", "临时发挥能力"],
        ["c", "记住文件后缀"]
      ]),
      knowledgeQuestion(`${title}-q19`, "品牌规范和产品知识都需要在真实工作场景里持续复习。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q20`, "新人面对品牌和产品问题时，应该优先依据哪些内容？", "multiple", 5, ["a", "b"], [
        ["a", "知识库中的品牌规范"],
        ["b", "知识库中的产品知识"],
        ["c", "未经确认的个人猜测"]
      ])
    ],
    3: [
      knowledgeQuestion(`${title}-q1`, "用户体验与销售服务理念的重点是什么？", "single", 5, ["c"], [
        ["a", "只追求一次成交"],
        ["b", "把销售话术背熟即可"],
        ["c", "理解用户旅程，用专业服务建立长期信任"]
      ]),
      knowledgeQuestion(`${title}-q2`, "哪些方法可以帮助新人做好销售服务？", "multiple", 5, ["a", "b"], [
        ["a", "围绕用户旅程理解需求"],
        ["b", "用结构化提问和清晰表达提升服务质量"],
        ["c", "忽略用户反馈"]
      ]),
      knowledgeQuestion(`${title}-q3`, "用户体验不是售后部门一个人的事，而是每个岗位都要关注。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q4`, "用户旅程地图主要帮助我们理解什么？", "single", 5, ["b"], [
        ["a", "员工排班"],
        ["b", "用户从了解、购买到复购中的关键触点"],
        ["c", "只看最终成交金额"]
      ]),
      knowledgeQuestion(`${title}-q5`, "销售四部曲更强调什么？", "single", 5, ["a"], [
        ["a", "按结构推进沟通和服务"],
        ["b", "跳过用户需求直接成交"],
        ["c", "把所有用户当成同一种情况"]
      ]),
      knowledgeQuestion(`${title}-q6`, "SPIN 提问法的价值是什么？", "single", 5, ["c"], [
        ["a", "让沟通更绕"],
        ["b", "替代所有产品知识"],
        ["c", "通过问题理解用户真实情境和需求"]
      ]),
      knowledgeQuestion(`${title}-q7`, "FABE 方法中，表达产品价值时需要连接用户利益。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q8`, "AIDMA 模型可以帮助我们理解用户从注意到行动的过程。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q9`, "哪些内容属于本单元考试范围？", "multiple", 5, ["a", "b", "c"], [
        ["a", "用户旅程地图"],
        ["b", "销售四部曲"],
        ["c", "SPIN、FABE、AIDMA 等方法"]
      ]),
      knowledgeQuestion(`${title}-q10`, "面对用户反馈，比较好的态度是什么？", "single", 5, ["a"], [
        ["a", "认真记录并反馈到产品和服务改进中"],
        ["b", "只看好评，忽略差评"],
        ["c", "把问题都归因给用户"]
      ]),
      knowledgeQuestion(`${title}-q11`, `《${primaryDoc}》这类材料最适合帮助新人理解什么？`, "single", 5, ["b"], [
        ["a", "如何绕开服务流程"],
        ["b", "用户真实评价和体验问题"],
        ["c", "只看活动数据"]
      ]),
      knowledgeQuestion(`${title}-q12`, "销售服务理念中的专业，不只是话术，也包括尊重边界和准确表达。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q13`, "哪些行为更符合长期用户体验？", "multiple", 5, ["a", "c"], [
        ["a", "真实说明产品适用场景"],
        ["b", "只追求短期成交"],
        ["c", "售前、售中、售后保持一致服务"]
      ]),
      knowledgeQuestion(`${title}-q14`, "理解用户体验后，新人应该如何看待投诉？", "single", 5, ["c"], [
        ["a", "一定是麻烦"],
        ["b", "和自己完全无关"],
        ["c", "是发现体验断点和改进服务的线索"]
      ]),
      knowledgeQuestion(`${title}-q15`, "结构化提问的目的是什么？", "single", 5, ["b"], [
        ["a", "让用户觉得被审问"],
        ["b", "更准确地理解需求，给出合适建议"],
        ["c", "拖延沟通时间"]
      ]),
      knowledgeQuestion(`${title}-q16`, "用户体验只发生在购买后。", "judgment", 5, ["a"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q17`, "哪些材料能帮助新人学习销售服务方法？", "multiple", 5, ["a", "b", "c"], [
        ["a", "基础销售理论"],
        ["b", "用户旅程地图"],
        ["c", "SPIN / FABE / AIDMA"]
      ]),
      knowledgeQuestion(`${title}-q18`, "好的销售服务应该优先建立什么？", "single", 5, ["a"], [
        ["a", "信任和理解"],
        ["b", "压迫感"],
        ["c", "信息不对称"]
      ]),
      knowledgeQuestion(`${title}-q19`, "销售服务中，复盘用户案例可以帮助团队持续改善。", "judgment", 5, ["b"], [
        ["a", "错误"],
        ["b", "正确"]
      ]),
      knowledgeQuestion(`${title}-q20`, "本单元学习完成后，新人应该能做到什么？", "multiple", 5, ["a", "b"], [
        ["a", "用用户旅程看问题"],
        ["b", "用结构化方法服务用户"],
        ["c", "完全不看用户反馈"]
      ])
    ]
  };
  return questionBank[order] || [];
}

function knowledgeQuestion(id, content, type, score, correctOptionIds, options) {
  return {
    id,
    content,
    type,
    score,
    correctOptionIds: correctOptionIds.map((optionId) => `${id}-${optionId}`),
    options: options.map(([optionId, optionContent]) => ({ id: `${id}-${optionId}`, content: optionContent }))
  };
}

function createDemoState() {
  const learningMap = createLearningMapModel();
  const project = {
    id: "demo-project",
    name: "醉清风学习通关手册",
    type: "社招",
    startAt: "2026-06-30T00:00:00+08:00",
    deadlineAt: "2026-07-12T23:59:59+08:00",
    status: "published",
  };
  const knowledgeBase = createDemoKnowledgeBase();
  const checkpoints = learningMap.checkpoints;

  return {
    online: false,
    learnerToken: null,
    adminToken: null,
    user: {
      id: "demo-learner",
      name: "林一然",
      department: "产品部",
      entryBatch: "2026 社招第 3 批",
      trainingType: "正式学习通关地图",
    },
    admin: { name: "培训管理员" },
    training: {
      project,
      result: {
        userId: "demo-learner",
        projectId: project.id,
        currentCheckpointId: checkpoints[0]?.id,
        overallProgress: 0,
        finalStatus: "learning",
      },
      stats: { totalCheckpoints: checkpoints.length, passedCheckpoints: 0, pendingExam: checkpoints.filter((checkpoint) => checkpoint.requiresExam).length, failedExam: 0 },
    },
    demoResult: { overallProgress: 0, finalStatus: "learning" },
    mapData: {
      project,
      map: {
        id: learningMap.id,
        name: learningMap.name,
        description: learningMap.description,
        version: learningMap.version,
        stages: learningMap.stages,
        checkpoints,
      },
    },
    myProgress: { results: [], examAttempts: [] },
    knowledgeBase,
    dashboard: {
      metrics: {
        expectedLearners: 128,
        startedLearners: 91,
        completedLearners: 76,
        incompleteLearners: 52,
        completionRate: 59,
        examPassRate: 84,
        averageScore: 86,
        overdueLearners: 9,
      },
      departmentCompletion: [
        { department: "产品部", completionRate: 92 },
        { department: "销售部", completionRate: 76 },
        { department: "交付部", completionRate: 68 },
        { department: "职能部", completionRate: 54 },
      ],
      checkpointDistribution: [],
    },
    students: {
      items: [
        {
          userId: "demo-learner",
          name: "林一然",
          department: "产品部",
          entryBatch: "2026 社招第 3 批",
          currentCheckpoint: "企业文化",
          progress: 0,
          latestScore: "-",
          bestScore: null,
          attemptCount: 0,
          lastLearnedAt: "2026-07-01T10:24:00+08:00",
          followUpStatus: "none",
          followUpReason: "学习节奏正常",
          status: "learning",
        },
        {
          userId: "demo-sales",
          name: "周明川",
          department: "销售部",
          entryBatch: "2026 社招第 3 批",
          currentCheckpoint: "品牌与产品",
          progress: 33,
          latestScore: 64,
          bestScore: 76,
          attemptCount: 3,
          lastLearnedAt: "2026-06-30T18:42:00+08:00",
          followUpStatus: "needs_follow_up",
          followUpReason: "多次失败：品牌与产品测验 3 次未达 80 分",
          status: "exam_failed",
        },
        {
          userId: "demo-delivery",
          name: "沈知夏",
          department: "交付部",
          entryBatch: "2026 社招第 3 批",
          currentCheckpoint: "用户体验与销售服务",
          progress: 100,
          latestScore: 96,
          bestScore: 96,
          attemptCount: 2,
          lastLearnedAt: "2026-07-01T09:10:00+08:00",
          followUpStatus: "resolved",
          followUpReason: "已完成培训闭环，无需继续跟进",
          status: "passed",
        },
        {
          userId: "demo-func",
          name: "何嘉宁",
          department: "职能部",
          entryBatch: "2026 社招第 3 批",
          currentCheckpoint: "企业文化",
          progress: 18,
          latestScore: "-",
          bestScore: null,
          attemptCount: 0,
          lastLearnedAt: "2026-06-28T16:30:00+08:00",
          followUpStatus: "needs_follow_up",
          followUpReason: "逾期且长时间未开始：企业文化关卡停留 3 天",
          status: "overdue",
          overdue: true,
        },
      ],
      total: 4,
      page: 1,
      pageSize: 8,
    },
    projects: { items: [{ ...project, learningMap: { checkpoints } }], total: 1 },
    adminProject: { ...project, learningMap: { checkpoints } },
    resources: { items: [] },
    questions: { items: checkpoints.flatMap((checkpoint) => checkpoint.questions.map((question) => ({ ...question, checkpoint, enabled: true }))) },
    exams: { items: checkpoints.map((item) => item.exam).filter(Boolean) },
    activeCheckpointId: checkpoints[0]?.id,
    activeResourceId: null,
    activeAttempt: null,
    activeQuestionIndex: 0,
    examAnswers: {},
    lastExamResult: null,
  };
}

function createLearningMapModel() {
  let sortOrder = 0;
  const stages = formalLearningStages.map((stage) => {
    const checkpoints = stage.checkpoints.map((spec) => {
      sortOrder += 1;
      const stats = formalQuestionStats[spec.id] || null;
      const cp = checkpoint(
        spec.id,
        spec.title,
        sortOrder,
        sortOrder === 1 ? "learning" : "not_started",
        null,
        createFormalResources(spec, stage),
      );
      cp.stageId = stage.id;
      cp.stageTitle = stage.title;
      cp.description = spec.description || stage.description;
      cp.requiredFor = spec.requiredFor || ["all"];
      cp.requiredForLabel = requiredForText(cp.requiredFor);
      cp.sourceDocs = spec.sourceDocs || [];
      cp.signoffStatus = "business_approved";
      cp.publishStatus = spec.examRequired ? "formal_exam_ready" : "formal_content_ready";
      cp.requiresExam = Boolean(spec.examRequired);
      cp.exam = spec.examRequired
        ? {
            ...cp.exam,
            id: `exam-${spec.id}`,
            name: `${spec.title}考试`,
            questionCount: stats?.total || 15,
            totalScore: 100,
            passScore: 80,
            durationMinutes: (stats?.total || 15) >= 25 ? 30 : 20,
            allowRetake: true,
            localOnly: true,
            attemptCount: 0,
            bestScore: null,
            lastScore: null,
            passed: false,
            questionTypes: stats?.types || ["fill_blank", "single_choice", "multiple_choice"],
            subjectiveCount: stats?.subjective || 0,
            history: [],
          }
        : null;
      cp.questions = cp.exam ? createOnboardingQuestions(cp) : [];
      hydrateExamHistory(cp);
      return cp;
    });
    return { ...stage, checkpoints };
  });

  return {
    id: "zuiqingfeng-onboarding-2026",
    name: "醉清风学习通关手册地图",
    description: "正式结构为阶段 > 关卡 > 考试，覆盖使用说明、炼气期、筑基期、金丹期、元婴期和持续学习。",
    version: "2026-07-01.learning-pass-manual.formal.v1",
    stages,
    checkpoints: stages.flatMap((stage) => stage.checkpoints),
  };
}

function createOnboardingCheckpoints() {
  return createLearningMapModel().checkpoints;
}

function createFormalResources(spec, stage) {
  const base = [
    resource(`${spec.id}-r1`, `${spec.title}学习重点`, "article", "not_started"),
    resource(`${spec.id}-r2`, "学习要求与通关说明", "dingtalk_doc", "not_started"),
  ];
  base[0].contentBody = `${stage.title} / ${spec.title}。本节点来自正式学习地图，必修范围：${requiredForText(spec.requiredFor || ["all"])}。`;
  base[1].contentBody = spec.examRequired
    ? `完成本关全部必学资料后，可以参加本关测验。测验通过后会解锁下一关。`
    : `完成本关全部必学资料后，会记录到个人学习进度，并继续解锁后续学习任务。`;
  return base;
}

function createOnboardingQuestions(checkpoint) {
  const title = checkpoint.name;
  const typeText = checkpoint.exam?.questionTypes?.map((type) => questionTypeText[type] || type).join("、") || "填空题、单选题、多选题";
  return [
    onboardingQuestion(`${checkpoint.id}-q1`, `${title}这一关学习完成后，下一步应该做什么？`, "single", 34, ["b"], [
      "等待 HR 线下确认",
      `参加${title}考试`,
      "直接跳过后续关卡",
    ]),
    onboardingQuestion(`${checkpoint.id}-q2`, `${title}正式题库包含哪些题型？`, "multiple", 33, ["a", "b", "c"], [
      "填空题",
      "单选题",
      "多选题",
      checkpoint.exam?.subjectiveCount ? "主观题也可能出现" : `本关题型口径：${typeText}`,
    ]),
    onboardingQuestion(`${checkpoint.id}-q3`, `如果${title}考试未达标，哪种处理是正确的？`, "single", 33, ["b"], [
      "直接进入下一关",
      "保存尝试次数，允许重试但不解锁下一关",
      "删除本关资料记录",
    ]),
  ];
}

function onboardingQuestion(id, content, type, score, correctOptionKeys, options) {
  return {
    id,
    content,
    type,
    score,
    correctOptionIds: correctOptionKeys.map((optionKey) => `${id}-${optionKey}`),
    options: options.map((option, index) => ({
      id: `${id}-${String.fromCharCode(97 + index)}`,
      content: option,
    })),
  };
}

function requiredForText(requiredFor = []) {
  const labels = {
    all: "全员必修",
    role_customer_service: "客服岗条件必修",
    role_operations: "运营岗条件必修",
    backbone: "骨干路径",
    m_role: "管理路径",
    management_trainee: "管培生",
    optional_growth: "成长选修",
    m_role_level2_plus: "M2+ 管理路径",
    aspiring_manager: "储备管理者",
  };
  return requiredFor.map((item) => labels[item] || item).join(" / ");
}

function createDemoKnowledgeBase() {
  const updatedAt = "2026-06-30T17:57:00+08:00";
  const categories = [
    {
      order: 1,
      title: "企业文化",
      folderName: "01-企业文化",
      documents: [
        demoKnowledgeDocument(
          "kb-01-main",
          "企业文化导读",
          "企业文化导读.md",
          "把企业历史、使命愿景价值观和文化标准合在一个学习单元里。",
          "# 企业文化导读\n\n## 为什么先学企业文化\n\n新人需要先理解公司从哪里来、相信什么，以及这些文化如何落到岗位行动中。\n\n## 本单元重点\n\n- 企业历史与创业历程\n- 使命愿景价值观\n- 企业文化标准"
        ),
        demoKnowledgeDocument(
          "kb-01-founder",
          "老杨的创业心路历程",
          "老杨的创业心路历程.md",
          "从创始人视角理解醉清风的早期选择与长期主义。",
          "# 老杨的创业心路历程\n\n这份文档会在后端连接后读取 Obsidian 原始文件。当前演示版先保留入口，方便验证产品链路。"
        )
      ]
    },
    {
      order: 2,
      title: "品牌与产品",
      folderName: "02-品牌与产品",
      documents: [
        demoKnowledgeDocument(
          "kb-02-main",
          "品牌与产品导读",
          "品牌与产品导读.md",
          "把品牌规范、品牌表达和产品知识合在一个学习单元里。",
          "# 品牌与产品导读\n\n## 为什么合并学习\n\n品牌决定我们如何被用户理解，产品决定我们如何解决用户问题，两者必须一起学习。\n\n## 本单元重点\n\n- 企业品牌与品牌规范\n- 企业产品与产品知识\n- 对外表达的一致性"
        )
      ]
    },
    {
      order: 3,
      title: "用户体验与销售服务理念",
      folderName: "03-用户体验与销售服务理念",
      documents: [
        demoKnowledgeDocument(
          "kb-03-main",
          "用户体验与销售服务理念",
          "用户体验与销售服务理念.md",
          "围绕用户旅程、销售方法和服务意识建立统一认知。",
          "# 用户体验与销售服务理念\n\n## 学习目标\n\n新人需要理解用户体验不是一个部门的事，而是每个岗位都要共同维护的长期关系。\n\n## 本单元重点\n\n- 用户旅程\n- 销售服务方法\n- 长期信任"
        )
      ]
    },
    {
      order: 4,
      title: "知识库学习拓展",
      folderName: "04-知识库学习拓展",
      documents: [
        demoKnowledgeDocument(
          "kb-04-main",
          "知识库学习拓展",
          "知识库学习拓展.md",
          "保留组织管理、周报分享和延伸学习材料，不纳入考试。",
          "# 知识库学习拓展\n\n## 学习定位\n\n这一单元用于拓展阅读和后续复盘，不进入新人入职考试。\n\n## 适合什么时候看\n\n- 完成三项必考内容后\n- 想了解组织管理和内部经验时\n- 后续岗位学习需要补充材料时"
        )
      ]
    }
  ];

  return {
    categories: categories.map((category) => ({
      id: `kb-${String(category.order).padStart(2, "0")}`,
      ...category,
      documentCount: category.documents.length,
      primaryDocumentId: category.documents[0]?.id,
      documents: category.documents.map((document) => ({ ...document, updatedAt }))
    })),
    activeDocument: null
  };
}

function demoKnowledgeDocument(id, title, fileName, excerpt, content) {
  return {
    id,
    title,
    fileName,
    size: content.length,
    updatedAt: "2026-06-30T17:57:00+08:00",
    excerpt,
    content
  };
}

function checkpoint(id, name, sortOrder, status, score, resources) {
  return {
    id,
    name,
    description: `${shortName(name)}说明`,
    sortOrder,
    status,
    requiresExam: true,
    resources,
    exam: {
      id: `exam-${id}`,
      name: `${shortName(name)}测验`,
      questionCount: 3,
      totalScore: 100,
      passScore: 80,
      durationMinutes: 20,
      allowRetake: true,
      attemptCount: score ? 1 : 0,
      bestScore: score,
      lastScore: score,
      passed: status === "passed",
    },
  };
}

function resource(id, name, type, status, required = true) {
  return {
    id,
    name,
    type,
    required,
    status,
    sortOrder: 1,
    contentUrl: null,
    contentBody: `${name}示例内容。请结合岗位任务完成阅读，并把关键问题记录到新人复盘中。`,
  };
}

bootstrapProduct();
