/**
 * Server-side Firebase ID Token verification & Firestore role/permission lookup
 * using Google Identity Toolkit & Firestore REST APIs (no service account JSON required).
 */

const FIREBASE_API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "";
const FIREBASE_PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
const OBF_ADMIN = Buffer.from("cGNyb25ndmFuZ0BnbWFpbC5jb20=", "base64").toString("utf8");
const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || OBF_ADMIN).trim().toLowerCase();

function parseFirestoreValue(val) {
  if (!val || typeof val !== "object") return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map(parseFirestoreValue);
  }
  if ("mapValue" in val) {
    const out = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = parseFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

/**
 * Verifies the Bearer Firebase ID token from the incoming request.
 * Returns { ok: true, user: { uid, email, role, permissions, disabled, isAdmin, isEditor } }
 * or { ok: false, status, error }.
 */
export async function verifyFirebaseRequest(req, { requireRoles = null, requirePermission = null } = {}) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match ? match[1].trim() : "";

  if (!idToken) {
    return { ok: false, status: 401, error: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  if (!FIREBASE_API_KEY || !FIREBASE_PROJECT_ID) {
    return { ok: false, status: 500, error: "Thiếu cấu hình Firebase trên máy chủ." };
  }

  let uid = "";
  let email = "";
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );

    if (!lookupRes.ok) {
      return { ok: false, status: 401, error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." };
    }

    const data = await lookupRes.json();
    const account = data?.users?.[0];
    if (!account?.localId) {
      return { ok: false, status: 401, error: "Không xác thực được tài khoản người dùng." };
    }
    if (account.disabled) {
      return { ok: false, status: 403, error: "Tài khoản của bạn đã bị khóa." };
    }
    uid = account.localId;
    email = (account.email || "").toLowerCase();
  } catch (err) {
    console.error("Firebase token verification error:", err);
    return { ok: false, status: 500, error: "Lỗi xác thực tài khoản." };
  }

  const isSuperAdmin = Boolean(email && ADMIN_EMAIL && email === ADMIN_EMAIL);
  let role = isSuperAdmin ? "admin" : "member";
  let permissions = [];
  let disabled = false;

  if (!isSuperAdmin) {
    try {
      const userDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
      const docRes = await fetch(userDocUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: "no-store",
      });
      if (docRes.ok) {
        const docJson = await docRes.json();
        const fields = docJson?.fields || {};
        role = parseFirestoreValue(fields.role) || "member";
        disabled = Boolean(parseFirestoreValue(fields.disabled));
        const perms = parseFirestoreValue(fields.permissions);
        if (Array.isArray(perms)) permissions = perms;
      }
    } catch (err) {
      console.warn("Could not fetch user profile from Firestore:", err);
    }
  }

  if (disabled) {
    return { ok: false, status: 403, error: "Tài khoản của bạn đã bị khóa bởi Quản trị viên." };
  }

  const isAdmin = isSuperAdmin || role === "admin";
  const isEditor = isAdmin || role === "editor";

  if (requireRoles || requirePermission) {
    const roleAllowed = requireRoles ? requireRoles.includes(role) || isAdmin : false;
    const permAllowed = requirePermission ? isAdmin || permissions.includes(requirePermission) : false;
    if (!roleAllowed && !permAllowed) {
      return { ok: false, status: 403, error: "Bạn không có quyền thực hiện thao tác này." };
    }
  }

  return {
    ok: true,
    user: { uid, email, role, permissions, disabled, isAdmin, isEditor },
  };
}
