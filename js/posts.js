/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Post Render Module (Supabase)
═══════════════════════════════════════════════════════════ */

var currentTab = "all";
var currentFilter = "all";

// ── LOADING PLACEHOLDER ───────────────────────────────────
function loadingHTML(text = "Memuat...") {
  return `<div class="empty-state" style="padding:40px 20px;">
    <div class="empty-icon" style="animation:pulse 1.5s infinite">⏳</div>
    <div class="empty-sub">${text}</div>
  </div>`;
}

// ── FILTER RESOLVER ───────────────────────────────────────
function resolveFilters() {
  const filters = {};
  if (currentTab === "lost") filters.type = "lost";
  if (currentTab === "found") filters.type = "found";
  if (currentTab === "done") filters.status = "done";

  if (currentFilter === "kampus1") filters.campus = "Kampus 1";
  if (currentFilter === "kampus2") filters.campus = "Kampus 2";
  if (!["all", "kampus1", "kampus2"].includes(currentFilter)) {
    filters.faculty = currentFilter;
  }
  return filters;
}

// ── RENDER FEED ───────────────────────────────────────────
async function renderPosts(containerId = "posts-container") {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = loadingHTML("Memuat laporan...");

  const posts = await dbGetPosts(resolveFilters());

  if (posts.length === 0) {
    el.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📭</div>
      <div class="empty-text">Tidak ada laporan</div>
      <div class="empty-sub">Belum ada laporan yang sesuai filter</div>
    </div>`;
    return;
  }
  el.innerHTML = posts.map((p) => renderPostCard(p)).join("");
}

// ── RENDER SINGLE CARD ────────────────────────────────────
function renderPostCard(p) {
  const isLost = p.type === "lost";
  const isDone = p.status === "done";
  const isClaimed = p.status === "claimed";
  const isDispute = p.status === "dispute";
  const isMyPost = p.author.id === currentUser.id;

  const typeBadge = isLost
    ? `<span class="badge badge-lost">🔍 Dicari</span>`
    : `<span class="badge badge-found">✅ Ditemukan</span>`;

  const statusBadge = isDone
    ? `<span class="badge badge-done">🏁 Selesai</span>`
    : isClaimed
      ? `<span class="badge badge-found" style="background:rgba(16,185,129,0.2)">🔒 Diklaim</span>`
      : isDispute
        ? `<span class="dispute-tag">⚠️ Sengketa</span>`
        : `<span class="badge badge-open">📢 Aktif</span>`;

  const isClaimantMe = isClaimed && p.claimedBy?.id === currentUser.id;
  const showLocation = !p.locationHidden || isMyPost || isClaimantMe || isDone;
  const locationHtml = showLocation
    ? `📍 ${[p.locationDetail, p.faculty, p.campus].filter(Boolean).join(", ")}`
    : `<span class="location-hidden">📍 ${p.faculty}, ${p.campus}</span>
       <span style="font-size:11px;color:var(--text3)">&nbsp;(tersembunyi)</span>`;

  const imageHtml = p.imageUrl
    ? `<img src="${p.imageUrl}" style="width: 100%; height: 180px; object-fit: cover; border-radius: 8px; margin: 12px 0; border: 1px solid rgba(255,255,255,0.1);" loading="lazy" alt="Foto Laporan">`
    : p.hasImage
      ? `<div class="post-image-placeholder">${p.emoji}</div>`
      : "";

  const claimedHtml = p.claimedBy
    ? `
    <div class="claimed-by">
      <span class="claimed-by-label">Diklaim oleh:</span>
      <span class="claimed-by-user">${p.claimedBy.handle}</span>
      <span style="font-size:12px;color:var(--text3);margin-left:auto">${p.claimedBy.time}</span>
    </div>`
    : "";

  const seenHtml =
    p.seenBy.length > 0
      ? `
    <div class="seen-by-strip">
      <span class="seen-count">👁️ Pernah dilihat:</span>
      ${p.seenBy.map((s) => `<span class="seen-user">${s.handle}</span>`).join('<span style="color:var(--text3)">·</span>')}
    </div>`
      : "";

  const actionsHtml = buildPostActions(
    p,
    isLost,
    isDone,
    isClaimed,
    isDispute,
    isMyPost,
  );

  return `
  <div class="post-card" onclick="openDetail('${p.id}')">
    <div class="post-header">
      <div class="avatar">${getInitials(p.author.name)}</div>
      <div class="post-meta">
        <div class="post-author">
          <span class="post-name">${p.author.name}</span>
          <span class="post-handle">${p.author.handle}</span>
          <span style="color:var(--text3)">·</span>
          <span class="post-time">${p.time}</span>
        </div>
        <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap;">${typeBadge}${statusBadge}</div>
      </div>
    </div>
    <div class="post-body">
      <div class="post-title">${p.title}</div>
      <div class="post-desc">${p.desc}</div>
      ${imageHtml}
      <div class="post-location">${locationHtml}</div>
      ${seenHtml}
      ${claimedHtml}
    </div>
    <div class="post-actions">${actionsHtml}</div>
  </div>`;
}

function buildPostActions(p, isLost, isDone, isClaimed, isDispute, isMyPost) {
  let html = "";
  if (!isDone) {
    if (!isLost && !isClaimed && !isDispute)
      html += `<button class="action-btn btn-claim" onclick="event.stopPropagation();startClaim('${p.id}')">🙋 Barang Saya</button>`;
    if (isLost && !isMyPost && !p.seenBy.find((s) => s.id === currentUser.id))
      html += `<button class="action-btn btn-seen" onclick="event.stopPropagation();markSeen('${p.id}')">👁️ Pernah Lihat</button>`;
    if (isMyPost && isLost)
      html += `<button class="action-btn btn-close" onclick="event.stopPropagation();closePost('${p.id}')">🏁 Tandai Selesai</button>`;
  }
  html += `<button class="action-btn btn-comment" onclick="event.stopPropagation();openDetail('${p.id}')">💬 ${p.comments.length} Komentar</button>`;
  if (!isMyPost && !isDone)
    html += `<button class="action-btn btn-report" onclick="event.stopPropagation();openReport('${p.id}')">🚨 Lapor</button>`;
  return html;
}

// ── EXPLORE / SEARCH ──────────────────────────────────────
async function renderExplore(query) {
  const container = document.getElementById("explore-results");
  if (!container) return;
  container.innerHTML = loadingHTML("Mencari...");

  const results = await dbSearchPosts(query);

  if (results.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div>
      <div class="empty-text">Tidak ada hasil</div>
      <div class="empty-sub">Coba kata kunci lain</div></div>`;
    return;
  }
  container.innerHTML = results.map((p) => renderPostCard(p)).join("");
}

function searchPosts(q) {
  renderExplore(q);
}

// ── MY POSTS ──────────────────────────────────────────────
async function renderMyPosts() {
  const container = document.getElementById("myposts-list");
  if (!container) return;
  container.innerHTML = loadingHTML("Memuat postingan...");

  const posts = await dbGetPostsByUser(currentUser.id);

  if (posts.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div>
      <div class="empty-text">Belum ada laporan</div>
      <div class="empty-sub">Buat laporan pertamamu!</div></div>`;
    return;
  }
  container.innerHTML = posts.map((p) => renderPostCard(p)).join("");
}

// ── NOTIFICATIONS ─────────────────────────────────────────
async function renderNotifications() {
  const container = document.getElementById("notif-list");
  if (!container) return;
  container.innerHTML = loadingHTML("Memuat notifikasi...");

  const notifs = await dbGetNotifications();
  await dbMarkNotifsRead();

  if (notifs.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔔</div>
      <div class="empty-text">Tidak ada notifikasi</div></div>`;
    return;
  }

  container.innerHTML = notifs
    .map(
      (n) => `
    <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;gap:12px;align-items:flex-start;background:${n.read ? "transparent" : "rgba(37,99,235,0.04)"}">
      <div style="font-size:24px">${n.icon}</div>
      <div style="flex:1">
        <div style="font-size:14px;color:var(--text);margin-bottom:4px">${n.text}</div>
        <div style="font-size:12px;color:var(--text3);font-family:'DM Mono',monospace">${n.time}</div>
      </div>
      ${!n.read ? '<div style="width:8px;height:8px;border-radius:50%;background:var(--accent);flex-shrink:0;margin-top:4px"></div>' : ""}
    </div>`,
    )
    .join("");
}
