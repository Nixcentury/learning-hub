const supportedLanguages = new Set(["th", "en"]);
const initialLanguage = new URLSearchParams(location.search).get("lang");

function setLanguage(language, bilingual = false) {
  const nextLanguage = supportedLanguages.has(language) ? language : "th";
  document.documentElement.lang = nextLanguage;
  document.documentElement.dataset.hubLanguageMode = bilingual ? "both" : nextLanguage;
  const both = bilingual && Boolean(window.LearningHubTools?.renderBilingualLabel) && !document.body.hasAttribute("data-classroom-page");
  document.documentElement.toggleAttribute("data-bilingual", both);

  document.querySelectorAll("[data-th][data-en]").forEach((element) => {
    if (both) window.LearningHubTools.renderBilingualLabel(element);
    else element.textContent = element.dataset[nextLanguage];
  });

  document.querySelectorAll("[data-aria-th][data-aria-en]").forEach((element) => {
    element.setAttribute(
      "aria-label",
      nextLanguage === "th" ? element.dataset.ariaTh : element.dataset.ariaEn,
    );
  });
}

function setRole(role) {
  const nextRole = ["student", "teacher", "admin"].includes(role)
    ? role
    : "student";
  document.body.dataset.role = nextRole;

  // Classroom needs verified identity + a UID-bound role, not the legacy role string.
  if (document.body.hasAttribute("data-classroom-page")) return;
  document.querySelectorAll("[data-role-view]").forEach((element) => {
    const acceptedRoles = element.dataset.roleView.split(" ");
    element.hidden = !acceptedRoles.includes(nextRole);
  });
}

window.addEventListener("message", (event) => {
  if (parent === window || event.source !== parent || event.origin !== location.origin || event.data?.type !== "learning-hub-context") return;
  setLanguage(event.data.language, event.data.bilingual === true);
  setRole(event.data.role);
  document.dispatchEvent(new CustomEvent("hub-page-context", { detail: event.data }));
});

setLanguage(initialLanguage);
setRole("student");
if (parent !== window) parent.postMessage({ type: "learning-hub-page-ready" }, location.origin === "null" ? "*" : location.origin);
