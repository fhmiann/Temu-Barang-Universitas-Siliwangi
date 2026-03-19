/* ═══════════════════════════════════════
   TEMUBARANG UNSIL – Utilities Module
═══════════════════════════════════════ */

/* ── TOAST ── */
let _toastTimeout;
function showToast(msg, type = "") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  clearTimeout(_toastTimeout);

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  document.body.appendChild(toast);

  _toastTimeout = setTimeout(() => toast.remove(), 3500);
}

/* ── MODAL HELPERS ── */
function openModal(id) {
  document.getElementById(id).style.display = "flex";
}
function closeModal(id) {
  document.getElementById(id).style.display = "none";
}
function closeModalOutside(e, id) {
  if (e.target.id === id) closeModal(id);
}

/* ── STRING HELPERS ── */
function getInitials(name) {
  if (!name) return "??";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
}

function formatName(str) {
  return str
    .split(/[\.\-\_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function timeAgo(dateStr) {
  return dateStr || "baru saja";
}
