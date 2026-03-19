/* ═══════════════════════════════════════════════════════════
   TEMUBARANG UNSIL – Database Layer (Supabase)
═══════════════════════════════════════════════════════════ */

// ── HELPER: format waktu relatif ──────────────────────────
function timeAgoFromISO(isoString) {
  if (!isoString) return "baru saja";
  const diff = Math.floor((Date.now() - new Date(isoString)) / 1000);
  if (diff < 60) return "baru saja";
  if (diff < 3600) return Math.floor(diff / 60) + "mnt yang lalu";
  if (diff < 86400) return Math.floor(diff / 3600) + "j yang lalu";
  if (diff < 604800) return Math.floor(diff / 86400) + " hari lalu";
  return new Date(isoString).toLocaleDateString("id-ID");
}

// ── HELPER: mapping row Supabase ke format app ────────────
function mapPost(row) {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    title: row.title,
    desc: row.description || "",
    campus: row.campus,
    faculty: row.faculty,
    locationDetail: row.location_detail || "",
    locationHidden: row.location_hidden,
    emoji: row.emoji || "📦",
    imageUrl: row.image_url || null, // Sudah benar mengambil dari image_url
    hasImage: !!row.image_url,
    author: {
      id: row.profiles?.id || row.author_id,
      name: row.profiles?.name || "Pengguna",
      handle: "@" + (row.profiles?.nim || row.author_id?.substring(0, 8)),
    },
    claimedBy: row.claimed_profile
      ? {
          id: row.claimed_profile.id,
          name: row.claimed_profile.name,
          handle: "@" + row.claimed_profile.nim,
          time: timeAgoFromISO(row.claimed_at),
        }
      : null,
    disputeReported: row.dispute_reported || false,
    time: timeAgoFromISO(row.created_at),
    seenBy: (row.seen_by_list || []).map((s) => ({
      id: s.profiles?.id || s.user_id,
      name: s.profiles?.name || "",
      handle: "@" + (s.profiles?.nim || ""),
      time: timeAgoFromISO(s.created_at),
    })),
    comments: (row.comments_list || []).map((c) => ({
      author: {
        id: c.profiles?.id || c.author_id,
        name: c.profiles?.name || "Pengguna",
        handle: "@" + (c.profiles?.nim || ""),
      },
      text: c.text,
      time: timeAgoFromISO(c.created_at),
      isLocationUpdate: c.is_location_update || false,
    })),
  };
}

// ══════════════════════════════════════════════════════════
// POSTS
// ══════════════════════════════════════════════════════════

async function dbGetPosts({
  type = null,
  status = null,
  campus = null,
  faculty = null,
} = {}) {
  let query = supabaseClient
    .from("posts")
    .select(
      `
      *,
      profiles:profiles!author_id ( id, name, nim ),
      claimed_profile:profiles!claimed_by_id ( id, name, nim ),
      seen_by_list:seen_by ( user_id, created_at, profiles ( id, name, nim ) ),
      comments_list:comments ( id, text, is_location_update, created_at, author_id,
        profiles ( id, name, nim )
      )
    `,
    )
    .order("created_at", { ascending: false });

  if (type) query = query.eq("type", type);
  if (status) query = query.eq("status", status);
  if (campus) query = query.eq("campus", campus);
  if (faculty) query = query.ilike("faculty", `%${faculty}%`);

  const { data, error } = await query;
  if (error) {
    console.error("dbGetPosts:", error.message);
    return [];
  }
  return (data || []).map(mapPost);
}

async function dbGetPostById(id) {
  const { data, error } = await supabaseClient
    .from("posts")
    .select(
      `
      *,
      profiles:profiles!author_id ( id, name, nim ),
      claimed_profile:profiles!claimed_by_id ( id, name, nim ),
      seen_by_list:seen_by ( user_id, created_at, profiles ( id, name, nim ) ),
      comments_list:comments ( id, text, is_location_update, created_at, author_id,
        profiles ( id, name, nim )
      )
    `,
    )
    .eq("id", id)
    .single();

  if (error) {
    console.error("dbGetPostById:", error.message);
    return null;
  }
  return mapPost(data);
}

async function dbCreatePost({
  type,
  title,
  desc,
  campus,
  faculty,
  locationDetail,
  emoji,
  imageUrl,
}) {
  const { data, error } = await supabaseClient
    .from("posts")
    .insert({
      type,
      title,
      description: desc,
      campus,
      faculty,
      location_detail: locationDetail,
      location_hidden: type === "found",
      emoji: emoji || (type === "found" ? "📦" : "❓"),
      image_url: imageUrl, // <-- Data foto sekarang disimpan ke database!
      author_id: currentUser.id,
      status: "open",
    })
    .select()
    .single();

  if (error) {
    console.error("dbCreatePost:", error.message);
    return null;
  }
  return data;
}

async function dbClaimPost(postId) {
  const { error } = await supabaseClient
    .from("posts")
    .update({
      status: "claimed",
      location_hidden: false,
      claimed_by_id: currentUser.id,
      claimed_at: new Date().toISOString(),
    })
    .eq("id", postId)
    .eq("status", "open");

  if (error) {
    console.error("dbClaimPost:", error.message);
    return false;
  }
  await dbAddComment(
    postId,
    `🔒 Barang diklaim oleh @${currentUser.nim} (${currentUser.name}). Jejak digital tercatat permanen.`,
    false,
  );
  return true;
}

async function dbClosePost(postId) {
  const { error } = await supabaseClient
    .from("posts")
    .update({ status: "done" })
    .eq("id", postId)
    .eq("author_id", currentUser.id);

  if (error) {
    console.error("dbClosePost:", error.message);
    return false;
  }
  await dbAddComment(
    postId,
    "🏁 Laporan ini telah ditandai SELESAI oleh pemilik.",
    false,
  );
  return true;
}

async function dbReportDispute(postId) {
  const { error } = await supabaseClient
    .from("posts")
    .update({ dispute_reported: true, status: "dispute" })
    .eq("id", postId);

  if (error) {
    console.error("dbReportDispute:", error.message);
    return false;
  }
  return true;
}

async function dbAdminCancelClaim(postId, canceledHandle, canceledName) {
  const { error } = await supabaseClient
    .from("posts")
    .update({
      status: "open",
      location_hidden: true,
      claimed_by_id: null,
      claimed_at: null,
      dispute_reported: false,
    })
    .eq("id", postId);

  if (error) {
    console.error("dbAdminCancelClaim:", error.message);
    return false;
  }
  await dbAddComment(
    postId,
    `⚠️ [ADMIN] Klaim oleh ${canceledHandle} (${canceledName}) dibatalkan karena tidak sah. Catatan ini tersimpan permanen sebagai jejak digital.`,
    false,
  );
  return true;
}

async function dbAdminResolve(postId) {
  const { error } = await supabaseClient
    .from("posts")
    .update({ status: "done", dispute_reported: false })
    .eq("id", postId);

  if (error) {
    console.error("dbAdminResolve:", error.message);
    return false;
  }
  await dbAddComment(
    postId,
    "🏁 [ADMIN] Postingan ditutup oleh Admin Unsil.",
    false,
  );
  return true;
}

// ══════════════════════════════════════════════════════════
// COMMENTS
// ══════════════════════════════════════════════════════════

async function dbAddComment(postId, text, isLocationUpdate = false) {
  if (!currentUser?.id) return false;
  const { error } = await supabaseClient.from("comments").insert({
    post_id: postId,
    author_id: currentUser.id,
    text,
    is_location_update: isLocationUpdate,
  });

  if (error) {
    console.error("dbAddComment:", error.message);
    return false;
  }
  return true;
}

// ══════════════════════════════════════════════════════════
// SEEN BY
// ══════════════════════════════════════════════════════════

async function dbMarkSeen(postId) {
  const { error } = await supabaseClient
    .from("seen_by")
    .insert({ post_id: postId, user_id: currentUser.id });

  // error '23505' = unique violation = sudah pernah seen, anggap sukses
  if (error && error.code !== "23505") {
    console.error("dbMarkSeen:", error.message);
    return false;
  }
  return true;
}

// ══════════════════════════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════════════════════════

async function dbGetNotifications() {
  const { data, error } = await supabaseClient
    .from("notifications")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("dbGetNotifications:", error.message);
    return [];
  }
  return (data || []).map((n) => ({
    id: n.id,
    icon: n.icon,
    text: n.text,
    read: n.read,
    time: timeAgoFromISO(n.created_at),
  }));
}

async function dbSendNotification(toUserId, icon, text) {
  if (!toUserId) return;
  const { error } = await supabaseClient
    .from("notifications")
    .insert({ user_id: toUserId, icon, text });

  if (error) console.error("dbSendNotification:", error.message);
}

async function dbMarkNotifsRead() {
  await supabaseClient
    .from("notifications")
    .update({ read: true })
    .eq("user_id", currentUser.id)
    .eq("read", false);
}

// ══════════════════════════════════════════════════════════
// PROFILES
// ══════════════════════════════════════════════════════════

async function dbGetProfile(userId) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) {
    console.error("dbGetProfile:", error.message);
    return null;
  }
  return data;
}

async function dbGetPostsByUser(userId) {
  const { data, error } = await supabaseClient
    .from("posts")
    .select(
      `
      *,
      profiles:profiles!author_id ( id, name, nim ),
      claimed_profile:profiles!claimed_by_id ( id, name, nim ),
      seen_by_list:seen_by ( user_id, created_at, profiles ( id, name, nim ) ),
      comments_list:comments ( id, text, is_location_update, created_at, author_id,
        profiles ( id, name, nim )
      )
    `,
    )
    .eq("author_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("dbGetPostsByUser:", error.message);
    return [];
  }
  return (data || []).map(mapPost);
}

// ══════════════════════════════════════════════════════════
// SEARCH
// ══════════════════════════════════════════════════════════

async function dbSearchPosts(query) {
  if (!query || query.trim() === "") return dbGetPosts();

  const { data, error } = await supabaseClient
    .from("posts")
    .select(
      `
      *,
      profiles:profiles!author_id ( id, name, nim ),
      claimed_profile:profiles!claimed_by_id ( id, name, nim ),
      seen_by_list:seen_by ( user_id, created_at, profiles ( id, name, nim ) ),
      comments_list:comments ( id, text, is_location_update, created_at, author_id,
        profiles ( id, name, nim )
      )
    `,
    )
    .or(
      `title.ilike.%${query}%,description.ilike.%${query}%,faculty.ilike.%${query}%,campus.ilike.%${query}%`,
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("dbSearchPosts:", error.message);
    return [];
  }
  return (data || []).map(mapPost);
}

// Fungsi untuk upload gambar ke Supabase Storage
async function dbUploadImage(file) {
  try {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `laporan/${fileName}`;

    const { data, error } = await supabaseClient.storage
      .from("post-images")
      .upload(filePath, file);

    if (error) {
      console.error("Error upload Supabase:", error);
      return null;
    }

    const { data: urlData } = supabaseClient.storage
      .from("post-images")
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (err) {
    console.error("Fatal error upload:", err);
    return null;
  }
}
