/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Admin Panel Module (Supabase)
═══════════════════════════════════════════════════════════ */

async function renderAdmin() {
  const container = document.getElementById("admin-list");
  if (!container) return;
  container.innerHTML = loadingHTML("Memuat data admin...");

  // Ambil semua post
  const allPosts = await dbGetPosts();
  const disputes = allPosts.filter(
    (p) => p.disputeReported || p.status === "dispute",
  );

  const total = allPosts.length;
  const open = allPosts.filter((p) => p.status === "open").length;
  const done = allPosts.filter((p) => p.status === "done").length;
  const disp = disputes.length;

  container.innerHTML = `
    <!-- Stats -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px;">
      ${adminStatCard("📋", "Total", total, "var(--text2)")}
      ${adminStatCard("📢", "Aktif", open, "var(--accent-light)")}
      ${adminStatCard("🏁", "Selesai", done, "var(--done)")}
      ${adminStatCard("⚠️", "Sengketa", disp, "var(--danger)")}
    </div>

    <!-- Sengketa -->
    <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:12px;">
      ⚠️ Sengketa Aktif
      ${disp > 0 ? `<span style="background:var(--danger);color:#fff;padding:2px 8px;border-radius:50px;font-size:12px;margin-left:6px">${disp}</span>` : ""}
    </div>
    ${
      disp === 0
        ? '<div style="text-align:center;padding:32px;color:var(--text3);background:var(--surface);border-radius:var(--radius);border:1px solid var(--border);margin-bottom:20px">✅ Tidak ada sengketa aktif</div>'
        : disputes.map((p) => adminDisputeCard(p)).join("")
    }

    <!-- Semua Postingan -->
    <div style="font-size:14px;font-weight:700;color:var(--text);margin:20px 0 12px;">📋 Semua Postingan</div>
    ${allPosts.map((p) => adminPostRow(p)).join("")}`;
}

function adminStatCard(icon, label, count, color) {
  return `<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:14px;text-align:center;">
    <div style="font-size:20px;margin-bottom:4px">${icon}</div>
    <div style="font-size:22px;font-weight:800;color:${color}">${count}</div>
    <div style="font-size:11px;color:var(--text3);font-family:'DM Mono',monospace">${label}</div>
  </div>`;
}

function adminDisputeCard(p) {
  return `
  <div style="background:var(--surface);border:1px solid var(--danger);border-radius:var(--radius);padding:16px;margin-bottom:12px;">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
      <span class="dispute-tag">⚠️ Sengketa</span>
      <span style="font-size:15px;font-weight:700">${p.emoji} ${p.title}</span>
    </div>
    <div style="font-size:13px;color:var(--text2);margin-bottom:4px">Pelapor: <strong>${p.author.name}</strong> (${p.author.handle})</div>
    ${p.claimedBy ? `<div style="font-size:13px;color:var(--lost);margin-bottom:12px">Diklaim oleh: <strong>${p.claimedBy.name}</strong> (${p.claimedBy.handle})</div>` : ""}
    <div style="font-size:12px;color:var(--text3);margin-bottom:14px">📍 ${p.faculty}, ${p.campus}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button onclick="adminCancelClaim('${p.id}','${p.claimedBy?.handle || ""}','${p.claimedBy?.name || ""}')"
        style="background:var(--danger-bg);color:var(--danger);border:1px solid rgba(239,68,68,0.3);padding:8px 14px;border-radius:var(--radius-sm);font-size:13px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif">
        ❌ Batalkan Klaim
      </button>
      <button onclick="adminResolve('${p.id}')"
        style="background:var(--found-bg);color:var(--found);border:1px solid var(--found-border);padding:8px 14px;border-radius:var(--radius-sm);font-size:13px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif">
        ✅ Tandai Selesai
      </button>
      <button onclick="openDetail('${p.id}')"
        style="background:none;color:var(--text2);border:1px solid var(--border);padding:8px 14px;border-radius:var(--radius-sm);font-size:13px;cursor:pointer;font-family:'DM Sans',sans-serif">
        👁️ Lihat Detail
      </button>
    </div>
  </div>`;
}

function adminPostRow(p) {
  const statusColor =
    p.status === "done"
      ? "var(--done)"
      : p.status === "claimed"
        ? "var(--found)"
        : p.status === "dispute"
          ? "var(--danger)"
          : "var(--text2)";

  return `
  <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px 14px;margin-bottom:8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
    <div style="font-size:20px">${p.emoji}</div>
    <div style="flex:1;min-width:0;">
      <div style="font-size:14px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.title}</div>
      <div style="font-size:12px;color:var(--text3);font-family:'DM Mono',monospace">${p.author.handle} · ${p.faculty}, ${p.campus}</div>
    </div>
    <span style="font-size:12px;font-weight:700;color:${statusColor};background:rgba(0,0,0,0.3);padding:3px 10px;border-radius:50px;white-space:nowrap">${p.status.toUpperCase()}</span>
    <button onclick="openDetail('${p.id}')" style="background:none;color:var(--text3);border:1px solid var(--border);padding:6px 12px;border-radius:var(--radius-sm);font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif">Detail</button>
    ${p.status !== "done" ? `<button onclick="adminForceClose('${p.id}')" style="background:none;color:var(--done);border:1px solid rgba(99,102,241,0.3);padding:6px 12px;border-radius:var(--radius-sm);font-size:12px;cursor:pointer;font-family:'DM Sans',sans-serif">Tutup</button>` : ""}
  </div>`;
}

// ── ADMIN ACTIONS ─────────────────────────────────────────
async function adminCancelClaim(postId, canceledHandle, canceledName) {
  showToast("⏳ Membatalkan klaim...", "");
  const ok = await dbAdminCancelClaim(postId, canceledHandle, canceledName);
  if (!ok) {
    showToast("❌ Gagal membatalkan klaim", "error");
    return;
  }
  await renderAdmin();
  await renderPosts();
  showToast(
    "✅ Klaim dibatalkan. Jejak digital tersimpan permanen.",
    "success",
  );
}

async function adminResolve(postId) {
  showToast("⏳ Menutup postingan...", "");
  const ok = await dbAdminResolve(postId);
  if (!ok) {
    showToast("❌ Gagal menutup postingan", "error");
    return;
  }
  await renderAdmin();
  await renderPosts();
  showToast("🏁 Postingan ditandai Selesai oleh Admin.", "success");
}

async function adminForceClose(postId) {
  await adminResolve(postId);
}
