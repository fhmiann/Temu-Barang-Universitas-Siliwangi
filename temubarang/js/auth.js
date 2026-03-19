/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Auth Module (Supabase Auth)
═══════════════════════════════════════════════════════════ */

let currentUser = null;

// ── LOGIN ─────────────────────────────────────────────────
window.doLogin = async function () {
  const email = document.getElementById("login-email").value.trim();
  const pass = document.getElementById("login-pass").value.trim();

  if (!email) {
    showToast("⚠️ Masukkan email kampus kamu!", "warning");
    return;
  }
  if (!pass) {
    showToast("⚠️ Masukkan password!", "warning");
    return;
  }

  // Validasi domain email kampus
  if (
    !email.endsWith("@student.unsil.ac.id") &&
    !email.endsWith("@unsil.ac.id")
  ) {
    showToast("❌ Hanya email resmi Unsil yang diizinkan!", "error");
    return;
  }

  setLoginLoading(true);

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: pass,
  });

  if (error) {
    setLoginLoading(false);
    if (error.message.includes("Invalid login")) {
      showToast("❌ Email atau password salah!", "error");
    } else {
      showToast("❌ " + error.message, "error");
    }
    return;
  }

  await loadUserSession(data.user);
};

// ── REGISTER  ──
window.doRegister = async function (email, password, name, faculty, campus) {
  if (
    !email.endsWith("@student.unsil.ac.id") &&
    !email.endsWith("@unsil.ac.id")
  ) {
    showToast("❌ Hanya email resmi Unsil yang diizinkan!", "error");
    return false;
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: { name, faculty, campus }, // dikirim ke trigger handle_new_user
    },
  });

  if (error) {
    showToast("❌ " + error.message, "error");
    return false;
  }
  showToast("📧 Cek email kampusmu untuk verifikasi akun!", "success");
  return true;
};

// ── LOGOUT ────────────────────────────────────────────────
window.doLogout = async function () {
  await supabaseClient.auth.signOut();
  currentUser = null;

  document.getElementById("app").style.display = "none";
  document.getElementById("auth-screen").style.display = "flex";

  document.getElementById("login-email").value = "";
  document.getElementById("login-pass").value = "";

  if (typeof showToast === "function") {
    showToast("Berhasil keluar dari akun.", "success");
  }
};

// ── LOAD SESSION ──────────────────────────────────────────
async function loadUserSession(authUser) {
  const profile = await dbGetProfile(authUser.id);

  if (!profile) {
    const nim = authUser.email.split("@")[0];
    currentUser = {
      id: authUser.id,
      nim,
      name: nim,
      email: authUser.email,
      faculty: "",
      campus: "",
      role:
        authUser.email.includes("admin") && !authUser.email.includes("student")
          ? "admin"
          : "student",
    };
  } else {
    currentUser = {
      id: profile.id,
      nim: profile.nim,
      name: profile.name,
      email: profile.email,
      faculty: profile.faculty || "",
      campus: profile.campus || "",
      role: profile.role || "student",
      bio: profile.bio || "",
      joined: profile.created_at
        ? new Date(profile.created_at).toLocaleDateString("id-ID", {
            month: "short",
            year: "numeric",
          })
        : "-",
    };
  }

  setLoginLoading(false);
  document.getElementById("auth-screen").style.display = "none";
  document.getElementById("app").style.display = "block";

  updateSidebarProfile();

  if (typeof renderPosts === "function") {
    await renderPosts();
  }
}

// ── RESTORE SESSION saat halaman dibuka ulang ─────────────
async function restoreSession() {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();

  const loader = document.getElementById("global-loader");
  if (loader) loader.style.display = "none";

  if (session?.user) {
    await loadUserSession(session.user);
  } else {
    document.getElementById("app").style.display = "none";
    document.getElementById("auth-screen").style.display = "flex";
  }
}

// ── UPDATE SIDEBAR ────────────────────────────────────────
function updateSidebarProfile() {
  if (!currentUser) return;

  const initials =
    typeof getInitials === "function"
      ? getInitials(currentUser.name)
      : currentUser.name.substring(0, 2).toUpperCase();

  const ids = {
    "sidebar-avatar": initials,
    "sidebar-name": currentUser.name,
    "sidebar-handle": "@" + currentUser.nim,
    "detail-input-avatar": initials,
    "profile-view-avatar": initials,
  };

  for (const [id, value] of Object.entries(ids)) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  // Tampilkan admin panel jika role admin
  const adminSection = document.getElementById("nav-admin-section");
  if (adminSection) {
    adminSection.style.display =
      currentUser.role === "admin" ? "block" : "none";
  }

  const mNavAdmin = document.getElementById("mnav-admin");
  if (mNavAdmin) {
    mNavAdmin.style.display = currentUser.role === "admin" ? "flex" : "none";
  }
}

// ── UI HELPERS ────────────────────────────────────────────
function setLoginLoading(loading) {
  const btn = document.querySelector("#auth-screen .btn-primary");
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading ? "⏳ Memuat..." : "🔐 Masuk ke TemuBarang";
}

// ── INIT: restore session + Enter key login ───────────────

(async function initAuth() {
  // Enter key
  ["login-email", "login-pass"].forEach((id) => {
    const el = document.getElementById(id);
    if (el)
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") window.doLogin();
      });
  });

  await restoreSession();
})();

window.togglePassword = function () {
  const passInput = document.getElementById("login-pass");
  const toggleIcon = document.getElementById("toggle-password");

  if (passInput.type === "password") {
    passInput.type = "text"; // Tampilkan teks
    toggleIcon.textContent = "🙈"; // Ubah ke ikon mata tertutup
  } else {
    passInput.type = "password"; // Sembunyikan teks
    toggleIcon.textContent = "👁️"; // Ubah ke ikon mata terbuka
  }
};
