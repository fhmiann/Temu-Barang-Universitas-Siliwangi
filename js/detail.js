/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Detail & Comments Module (Supabase)
═══════════════════════════════════════════════════════════ */

let currentPostId = null;

async function openDetail(postId) {
  currentPostId = postId;

  // Tampilkan modal dulu dengan loading
  document.getElementById("detail-title").textContent = "⏳ Memuat...";
  document.getElementById("detail-content").innerHTML = loadingHTML(
    "Memuat detail laporan...",
  );
  document.getElementById("detail-modal").style.display = "flex";

  const p = await dbGetPostById(postId);
  if (!p) {
    document.getElementById("detail-content").innerHTML =
      '<div class="empty-state"><div class="empty-icon">❌</div><div class="empty-text">Laporan tidak ditemukan</div></div>';
    return;
  }

  const isLost = p.type === "lost";
  const isDone = p.status === "done";
  const isClaimed = p.status === "claimed";
  const isMyPost = p.author.id === currentUser.id;
  const isClaimantMe = isClaimed && p.claimedBy?.id === currentUser.id;
  const showLocation = !p.locationHidden || isMyPost || isClaimantMe || isDone;

  document.getElementById("detail-title").textContent = p.title;

  let locationHtml = "";
  if (showLocation) {
    locationHtml = `<span class="location-revealed">📍 ${[p.locationDetail, p.faculty, p.campus].filter(Boolean).join(", ")}</span>`;
  } else {
    locationHtml = `<span class="location-hidden">📍 ${p.faculty}, ${p.campus} — <span style="filter: blur(4px); user-select: none;">Detail Rahasia</span></span>
       <span style="font-size:12px;color:var(--text3)"> (tersembunyi untuk publik)</span>`;
  }

  const actionsBig = buildDetailActions(p, isLost, isDone, isClaimed, isMyPost);
  const commentsHtml = renderComments(p.comments);
  const seenHtml =
    p.seenBy.length > 0
      ? `
    <div class="seen-by-strip" style="margin-bottom:14px;">
      <span class="seen-count">👁️ Pernah dilihat oleh:</span>
      ${p.seenBy.map((s) => `<span class="seen-user">${s.handle}</span>`).join("")}
    </div>`
      : "";

  const imageHtml = p.imageUrl
    ? `<img src="${p.imageUrl}" style="width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px; margin-bottom: 14px; border: 1px solid rgba(255,255,255,0.1);" alt="Foto Barang">`
    : p.hasImage
      ? `<div class="post-image-placeholder" style="height:200px;font-size:64px;margin-bottom:14px;">${p.emoji}</div>`
      : "";

  document.getElementById("detail-content").innerHTML = `
    <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap;">
      ${
        p.type === "lost"
          ? '<span class="badge badge-lost">🔍 Barang Dicari</span>'
          : '<span class="badge badge-found">✅ Barang Ditemukan</span>'
      }
      ${
        isDone
          ? '<span class="badge badge-done">🏁 Selesai</span>'
          : isClaimed
            ? '<span class="badge badge-found">🔒 Diklaim</span>'
            : p.status === "dispute"
              ? '<span class="dispute-tag">⚠️ Sengketa</span>'
              : '<span class="badge badge-open">📢 Aktif</span>'
      }
    </div>
    <div style="margin-bottom:8px;font-size:14px;color:var(--text2);">
      Oleh <strong>${p.author.name}</strong> (${p.author.handle}) · ${p.time}
    </div>
    <p style="font-size:15px;color:var(--text2);margin-bottom:14px;line-height:1.7;">${p.desc}</p>
    
    ${imageHtml}
    
    <div style="margin-bottom:16px;">${locationHtml}</div>
    ${
      p.claimedBy
        ? `
      <div class="claimed-by">
        <span class="claimed-by-label">🔒 Diklaim oleh:</span>
        <span class="claimed-by-user">${p.claimedBy.handle} (${p.claimedBy.name})</span>
        <span style="font-size:12px;color:var(--text3);margin-left:auto">${p.claimedBy.time}</span>
      </div>`
        : ""
    }
    ${seenHtml}
    ${actionsBig ? `<div class="post-actions" style="margin:14px 0;">${actionsBig}</div>` : ""}
    <div class="comment-section">
      <div class="comment-title">💬 Komentar & Update Lokasi</div>
      ${commentsHtml || '<div style="color:var(--text3);font-size:14px;padding:8px 0;">Belum ada komentar. Jadilah yang pertama!</div>'}
    </div>`;
}

function buildDetailActions(p, isLost, isDone, isClaimed, isMyPost) {
  let html = "";
  if (!isDone) {
    if (!isLost && !isClaimed && p.status !== "dispute")
      html += `<button class="action-btn btn-claim" style="padding:10px 20px;font-size:14px;" onclick="startClaim('${p.id}')">🙋 Ini Barang Saya</button>`;
    if (isLost && !isMyPost && !p.seenBy.find((s) => s.id === currentUser.id))
      html += `<button class="action-btn btn-seen" style="padding:10px 20px;font-size:14px;" onclick="markSeen('${p.id}')">👁️ Saya Pernah Lihat</button>`;
    if (isMyPost && isLost)
      html += `<button class="action-btn btn-close" style="padding:10px 20px;font-size:14px;" onclick="closePost('${p.id}')">🏁 Tandai Selesai</button>`;
    if (!isMyPost)
      html += `<button class="action-btn btn-report" onclick="openReport('${p.id}')">🚨 Lapor Admin</button>`;
  }
  return html;
}

function renderComments(comments) {
  if (!comments || comments.length === 0) return "";
  return comments
    .map(
      (c) => `
    <div class="comment">
      <div class="avatar sm">${getInitials(c.author.name)}</div>
      <div class="comment-body">
        <div class="comment-author-line">
          <span class="comment-author">${c.author.name}</span>
          <span style="font-size:12px;color:var(--text3);font-family:'DM Mono',monospace">${c.author.handle}</span>
          <span class="comment-time">${c.time}</span>
          ${c.isLocationUpdate ? '<span class="comment-update-badge">📍 Update Lokasi</span>' : ""}
        </div>
        <div class="comment-text">${c.text}</div>
      </div>
    </div>`,
    )
    .join("");
}

async function submitComment() {
  const input = document.getElementById("detail-comment-input");
  const text = input.value.trim();
  if (!text) {
    showToast("⚠️ Komentar tidak boleh kosong!", "warning");
    return;
  }
  if (!currentPostId) return;

  // Cek apakah ini update lokasi (user sudah tekan "Pernah Lihat")
  const post = await dbGetPostById(currentPostId);
  const isLost = post?.type === "lost";
  const hasSeen = post?.seenBy?.find((s) => s.id === currentUser.id);
  const isLocationUpdt = !!(isLost && hasSeen);

  const sendBtn = document.querySelector(".btn-send");
  if (sendBtn) sendBtn.disabled = true;

  const ok = await dbAddComment(currentPostId, text, isLocationUpdt);

  if (sendBtn) sendBtn.disabled = false;

  if (!ok) {
    showToast("❌ Gagal mengirim komentar", "error");
    return;
  }

  input.value = "";
  await openDetail(currentPostId);
  await renderPosts();
  showToast("💬 Komentar terkirim!", "success");
}
