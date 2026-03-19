/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Profile Module (Supabase)
═══════════════════════════════════════════════════════════ */

async function showProfile(user) {
  if (!user) return;
  const profileView = document.getElementById("profile-view");
  profileView.style.display = "block";

  document.getElementById("profile-view-name").textContent =
    user.name || "Profil";
  document.getElementById("profile-posts-list").innerHTML =
    loadingHTML("Memuat riwayat...");

  const myPosts = await dbGetPostsByUser(user.id);
  const donePosts = myPosts.filter((p) => p.status === "done").length;
  const actPosts = myPosts.filter((p) =>
    ["open", "claimed"].includes(p.status),
  ).length;

  const initials = getInitials(user.name);
  document.getElementById("profile-view-avatar").textContent = initials;
  document.getElementById("profile-view-name").textContent = user.name;
  document.getElementById("profile-view-posts-count").textContent =
    myPosts.length + " postingan";
  document.getElementById("profile-view-fullname").textContent = user.name;
  document.getElementById("profile-view-handle").textContent =
    "@" + user.nim + " · " + (user.email || "unsil.ac.id");

  const bio = document.getElementById("profile-view-bio");
  const meta = document.getElementById("profile-view-meta");
  if (bio)
    bio.textContent =
      user.bio ||
      `Mahasiswa ${user.faculty || ""} | ${user.campus || ""} Unsil`;
  if (meta)
    meta.innerHTML = `
    <span>🏛️ ${user.faculty || "-"}</span>
    <span>📍 ${user.campus || "-"}</span>
    <span>📅 Bergabung ${user.joined || "-"}</span>
    ${user.role === "admin" ? '<span class="admin-badge">🛡️ Admin</span>' : ""}`;

  const statsEl = document.getElementById("profile-view-stats");
  if (statsEl)
    statsEl.innerHTML = `
    <div class="profile-stat">
      <span class="profile-stat-num">${myPosts.length}</span>
      <span class="profile-stat-label">&nbsp;laporan</span>
    </div>
    <div class="profile-stat">
      <span class="profile-stat-num" style="color:var(--found)">${donePosts}</span>
      <span class="profile-stat-label">&nbsp;berhasil</span>
    </div>
    <div class="profile-stat">
      <span class="profile-stat-num" style="color:var(--lost)">${actPosts}</span>
      <span class="profile-stat-label">&nbsp;aktif</span>
    </div>`;

  const container = document.getElementById("profile-posts-list");
  if (myPosts.length === 0) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📭</div>
      <div class="empty-text">Belum ada laporan</div>
      <div class="empty-sub">Buat laporan pertama!</div>
    </div>`;
  } else {
    container.innerHTML = myPosts.map((p) => renderPostCard(p)).join("");
  }
}
