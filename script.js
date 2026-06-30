const mobileButtons = document.querySelectorAll("[data-mobile-screen]");
const mobileScreens = document.querySelectorAll("[data-screen]");
const mobileTabButtons = document.querySelectorAll(".h5-tabbar [data-mobile-goto]");
const mobileBackButton = document.querySelector("[data-mobile-back]");
const adminButtons = document.querySelectorAll("[data-admin-view]");
const adminViews = document.querySelectorAll("[data-view]");
const adminTitle = document.querySelector("[data-admin-title]");
const toast = document.querySelector(".prototype-toast");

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
  permission: "权限规则",
  notice: "钉钉消息提醒",
};

const mobileParents = {
  workbench: "workbench",
  identity: "workbench",
  home: "identity",
  map: "home",
  level: "map",
  course: "level",
  reader: "course",
  exam: "level",
  result: "exam",
  progress: "home",
  message: "home",
};

const mobileTitles = {
  workbench: "钉钉工作台",
  identity: "身份识别",
  home: "新人入职培训",
  map: "学习地图",
  level: "关卡详情",
  course: "学习资料",
  reader: "资料详情",
  exam: "关卡考试",
  result: "通关结果",
  progress: "我的进度",
  message: "钉钉提醒",
};

let toastTimer;
let activeMobileScreen = document.querySelector(".phone-screen.is-active")?.dataset.screen || "workbench";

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
  mobileBackButton?.classList.toggle("is-root", screen === "workbench");
}

function activateMobile(screen) {
  if (!screen || !document.querySelector(`[data-screen="${screen}"]`)) return;
  activeMobileScreen = screen;
  mobileButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.mobileScreen === screen);
  });
  mobileScreens.forEach((panel) => {
    const active = panel.dataset.screen === screen;
    panel.classList.toggle("is-active", active);
    if (active) panel.scrollTop = 0;
  });
  mobileTabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.mobileGoto === screen);
  });
  updateMobileTopbar(screen);
}

function goBackMobile() {
  const fallback = mobileParents[activeMobileScreen] || "home";
  const target = fallback;
  if (target === activeMobileScreen) {
    showToast("已在流程起点：钉钉工作台");
    updateMobileTopbar(activeMobileScreen);
    return;
  }
  activateMobile(target);
  showToast(`已返回：${mobileTitles[target] || "上一页"}`);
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

mobileButtons.forEach((button) => {
  button.addEventListener("click", () => activateMobile(button.dataset.mobileScreen));
});

document.addEventListener(
  "click",
  (event) => {
    const mobileSwitch = event.target.closest("[data-mobile-screen]");
    if (mobileSwitch) {
      event.preventDefault();
      activateMobile(mobileSwitch.dataset.mobileScreen);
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

document.querySelectorAll("[data-mobile-goto]").forEach((element) => {
  element.addEventListener("click", () => {
    activateMobile(element.dataset.mobileGoto);
    showToast(element.dataset.toast);
  });
});

mobileBackButton?.addEventListener("click", goBackMobile);

adminButtons.forEach((button) => {
  button.addEventListener("click", () => activateAdmin(button.dataset.adminView));
});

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

updateMobileTopbar(activeMobileScreen);
