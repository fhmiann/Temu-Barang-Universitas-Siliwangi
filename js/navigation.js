/* ═══════════════════════════════════════
   TEMUBARANG UNSIL – Navigation Module
═══════════════════════════════════════ */

var currentTab = "all";
var currentFilter = "all";

const VIEWS = [
  "feed-view",
  "profile-view",
  "explore-view",
  "notifications-view",
  "myposts-view",
  "admin-view",
];

function switchNav(view) {
  VIEWS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });

  document
    .querySelectorAll(".nav-item, .mobile-nav-btn")
    .forEach((el) => el.classList.remove("active"));
  const navEl = document.getElementById("nav-" + view);
  const mNavEl = document.getElementById("mnav-" + view);
  if (navEl) navEl.classList.add("active");
  if (mNavEl) mNavEl.classList.add("active");

  switch (view) {
    case "home":
      document.getElementById("feed-view").style.display = "block";
      break;
    case "profile":
      showProfile(currentUser);
      break;
    case "explore":
      document.getElementById("explore-view").style.display = "block";
      renderExplore("");
      break;
    case "notifications":
      document.getElementById("notifications-view").style.display = "block";
      renderNotifications();
      break;
    case "myposts":
      document.getElementById("myposts-view").style.display = "block";
      renderMyPosts();
      break;
    case "admin":
      document.getElementById("admin-view").style.display = "block";
      renderAdmin();
      break;
  }
}

function showFeed() {
  switchNav("home");
}

function switchTab(el, tab) {
  document
    .querySelectorAll(".tab")
    .forEach((t) => t.classList.remove("active"));
  el.classList.add("active");
  currentTab = tab;
  renderPosts();
}

function setFilter(el, filter) {
  document
    .querySelectorAll(".filter-chip")
    .forEach((c) => c.classList.remove("active"));
  el.classList.add("active");
  currentFilter = filter;
  renderPosts();
}
