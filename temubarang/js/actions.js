/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Post Actions Module (Supabase)
   claim · seen · close · report
═══════════════════════════════════════════════════════════ */

let countdownTimer = null;
let pendingClaimPostId = null;

// ══ CLAIM FLOW ════════════════════════════════════════════
function startClaim(postId) {
  pendingClaimPostId = postId;
  const modal = document.getElementById("countdown-modal");
  const numEl = document.getElementById("countdown-num");
  const confirmBtn = document.getElementById("btn-confirm-claim");

  modal.style.display = "flex";
  confirmBtn.style.display = "none"; // Sembunyikan tombol saat hitung mundur

  let count = 5;
  numEl.textContent = count;

  countdownTimer = setInterval(() => {
    count--;
    if (count > 0) {
      numEl.textContent = count;
      // Gunakan ?. agar aman dari error 'null'
      const label = document.getElementById("countdown-label");
      if (label) label.style.display = "block";
    } else {
      clearInterval(countdownTimer);
      numEl.textContent = "Siap?";
      numEl.style.fontSize = "32px"; // Sesuaikan ukuran teks agar muat di lingkaran

      // Sembunyikan 'detik' dengan aman
      const label = document.getElementById("countdown-label");
      if (label) label.style.display = "none";

      confirmBtn.style.display = "inline-block";
    }
  }, 1000);
}

function cancelCountdown() {
  clearInterval(countdownTimer);
  document.getElementById("countdown-modal").style.display = "none";
  pendingClaimPostId = null;

  // Kembalikan ukuran teks ke normal untuk klaim berikutnya
  const numEl = document.getElementById("countdown-num");
  if (numEl) numEl.style.fontSize = "";

  showToast("Klaim dibatalkan", "warning");
}

async function confirmClaim() {
  document.getElementById("countdown-modal").style.display = "none";
  const postId = pendingClaimPostId;
  pendingClaimPostId = null;
  if (!postId) return;

  showToast("⏳ Memproses klaim...", "");

  const ok = await dbClaimPost(postId);
  if (!ok) {
    showToast("❌ Gagal mengklaim. Mungkin sudah diklaim orang lain.", "error");
    return;
  }

  // Kirim notifikasi ke pemilik post
  const post = await dbGetPostById(postId);
  if (post?.author?.id && post.author.id !== currentUser.id) {
    await dbSendNotification(
      post.author.id,
      "🙋",
      `@${currentUser.nim} mengklaim barangmu "${post.title}".`,
    );
  }

  await renderPosts();
  if (currentPostId === postId) await openDetail(postId);
  showToast(
    "✅ Klaim berhasil! Lokasi barang sekarang terbuka untukmu.",
    "success",
  );
}

// ══ SEEN FLOW ═════════════════════════════════════════════
async function markSeen(postId) {
  showToast("⏳ Mencatat...", "");

  const ok = await dbMarkSeen(postId);
  if (!ok) {
    showToast('Kamu sudah menekan "Pernah Lihat" sebelumnya', "warning");
    return;
  }

  // Kirim notifikasi ke pemilik post
  const post = await dbGetPostById(postId);
  if (post?.author?.id && post.author.id !== currentUser.id) {
    await dbSendNotification(
      post.author.id,
      "👁️",
      `@${currentUser.nim} menekan "Pernah Lihat" pada laporanmu "${post.title}". Periksa komentar untuk update lokasi.`,
    );
  }

  await renderPosts();
  if (currentPostId === postId) await openDetail(postId);
  showToast(
    "👁️ Tercatat! Tolong tulis info lokasi terbaru di kolom komentar ya.",
    "success",
  );

  setTimeout(() => {
    const ta = document.getElementById("detail-comment-input");
    if (ta) ta.focus();
  }, 300);
}

// ══ CLOSE POST ════════════════════════════════════════════
async function closePost(postId) {
  showToast("⏳ Menutup laporan...", "");

  const ok = await dbClosePost(postId);
  if (!ok) {
    showToast(
      "❌ Gagal menutup. Hanya pembuat laporan yang bisa menutup.",
      "error",
    );
    return;
  }

  await renderPosts();
  if (currentPostId === postId) await openDetail(postId);
  showToast("🏁 Laporan ditandai Selesai!", "success");
}

// ══ REPORT ════════════════════════════════════════════════
let reportTargetPostId = null;

function openReport(postId) {
  reportTargetPostId = postId;
  document.getElementById("report-modal").style.display = "flex";
}

async function submitReport() {
  const postId = reportTargetPostId;
  reportTargetPostId = null;
  closeModal("report-modal");

  if (!postId) return;

  showToast("⏳ Mengirim laporan...", "");

  const ok = await dbReportDispute(postId);
  if (!ok) {
    showToast("❌ Gagal mengirim laporan", "error");
    return;
  }

  // Notifikasi ke semua admin (ambil dari profiles)
  const { data: admins } = await supabaseClient
    .from("profiles")
    .select("id")
    .eq("role", "admin");

  const post = await dbGetPostById(postId);
  (admins || []).forEach((a) => {
    dbSendNotification(
      a.id,
      "🚨",
      `Laporan sengketa masuk untuk postingan "${post?.title || postId}". Segera ditinjau.`,
    );
  });

  await renderPosts();
  showToast(
    "🚨 Laporan dikirim ke Admin Unsil. Tim akan meninjau dalam 1x24 jam.",
    "warning",
  );
}
