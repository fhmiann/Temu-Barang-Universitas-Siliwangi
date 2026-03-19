/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Post Creation Module (Supabase)
═══════════════════════════════════════════════════════════ */

let postType = "found";
let selectedImageFile = null;

window.openPostModal = function () {
  document.getElementById("post-modal").style.display = "flex";
  window.selectType("found");
};

window.selectType = function (type) {
  postType = type;
  document.getElementById("type-lost").classList.remove("active");
  document.getElementById("type-found").classList.remove("active");
  document.getElementById("type-" + type).classList.add("active");

  const hint = document.getElementById("post-type-hint");
  const locLabel = document.getElementById("location-label");

  if (type === "found") {
    hint.style.cssText =
      "background:var(--found-bg);border:1px solid var(--found-border);color:var(--found);font-size:13px;padding:10px 14px;border-radius:var(--radius-sm);margin-bottom:16px;";
    hint.textContent =
      "✅ Kamu menemukan barang milik orang lain. Lokasi penemuanmu akan tersembunyi hingga ada yang mengklaim.";
    locLabel.textContent = "Lokasi Penemuan (akan disembunyikan dari publik) *";
  } else {
    hint.style.cssText =
      "background:var(--lost-bg);border:1px solid var(--lost-border);color:var(--lost);font-size:13px;padding:10px 14px;border-radius:var(--radius-sm);margin-bottom:16px;";
    hint.textContent =
      '🔍 Kamu melaporkan barangmu yang hilang. Orang lain dapat menekan "Pernah Lihat" dan memberi update lokasi.';
    locLabel.textContent = "Perkiraan Lokasi Terakhir *";
  }
};

window.triggerImgUpload = function () {
  document.getElementById("post-image-input").click();
};

window.handleImageSelection = function (event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast("⚠️ Ukuran foto maksimal 5MB ya!", "warning");
    document.getElementById("post-image-input").value = "";
    return;
  }

  selectedImageFile = file;

  const reader = new FileReader();
  reader.onload = function (e) {
    document.getElementById("image-preview").src = e.target.result;
    document.getElementById("image-preview-container").style.display = "block";
  };
  reader.readAsDataURL(file);
};

window.removeSelectedImage = function () {
  selectedImageFile = null;
  document.getElementById("post-image-input").value = "";
  document.getElementById("image-preview-container").style.display = "none";
  document.getElementById("image-preview").src = "";
};

window.submitPost = async function () {
  const title = document.getElementById("post-title").value.trim();
  const desc = document.getElementById("post-desc").value.trim();
  const campus = document.getElementById("post-campus").value;
  const faculty = document.getElementById("post-faculty").value;
  const locationDetail = document
    .getElementById("post-location-detail")
    .value.trim();

  if (!title) {
    showToast("⚠️ Nama/deskripsi barang wajib diisi!", "warning");
    return;
  }
  if (!campus) {
    showToast("⚠️ Pilih kampus terlebih dahulu!", "warning");
    return;
  }
  if (!faculty) {
    showToast("⚠️ Pilih fakultas/gedung terlebih dahulu!", "warning");
    return;
  }

  const submitBtn = document.querySelector("#post-modal .btn-submit");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "⏳ Mengirim...";
  }

  let imageUrl = null;
  if (selectedImageFile) {
    showToast("⏳ Sedang mengunggah foto...", "");
    imageUrl = await dbUploadImage(selectedImageFile);

    if (!imageUrl) {
      showToast("❌ Gagal mengunggah foto. Coba lagi.", "error");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "🚀 Kirim Laporan";
      }
      return;
    }
  }

  const result = await dbCreatePost({
    type: postType,
    title,
    desc: desc || "Tidak ada keterangan tambahan.",
    campus,
    faculty,
    locationDetail,
    emoji: postType === "found" ? "📦" : "❓",
    imageUrl: imageUrl, // Simpan link gambar ke database
  });

  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = "🚀 Kirim Laporan";
  }

  if (!result) {
    showToast("Gagal mengirim laporan. Coba lagi.", "error");
    return;
  }

  closeModal("post-modal");
  window.clearPostForm();
  await renderPosts();
  showToast("Laporan berhasil dikirim!", "success");
};

window.clearPostForm = function () {
  ["post-title", "post-desc", "post-location-detail"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const c = document.getElementById("post-campus");
  const f = document.getElementById("post-faculty");
  if (c) c.value = "";
  if (f) f.value = "";

  window.removeSelectedImage();
};
