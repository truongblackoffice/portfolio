import { seedPosts, seedDocuments } from "@/lib/seed";

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";

function fromFsValue(v) {
  if (!v || typeof v !== "object") return undefined;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return Boolean(v.booleanValue);
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  return undefined;
}

async function fetchPublicCollection(collectionId, filters = []) {
  if (!PROJECT_ID) return [];
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/(default)/documents:runQuery`;

  const fieldFilters = filters.map(([fieldPath, val]) => ({
    fieldFilter: {
      field: { fieldPath },
      op: "EQUAL",
      value: typeof val === "boolean" ? { booleanValue: val } : { stringValue: String(val) },
    },
  }));

  const structuredQuery = {
    from: [{ collectionId }],
    ...(fieldFilters.length === 1
      ? { where: fieldFilters[0] }
      : fieldFilters.length > 1
        ? { where: { compositeFilter: { op: "AND", filters: fieldFilters } } }
        : {}),
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery }),
    next: { revalidate: 3600 },
  });

  if (!res.ok) return [];
  const rows = await res.json();
  if (!Array.isArray(rows)) return [];

  return rows
    .filter((r) => r?.document?.name)
    .map((r) => {
      const id = r.document.name.split("/").pop();
      const fields = r.document.fields || {};
      return {
        id,
        slug: fromFsValue(fields.slug),
        published: fromFsValue(fields.published),
        createdAt: fromFsValue(fields.createdAt),
        _deleted: fromFsValue(fields._deleted),
      };
    });
}

export default async function sitemap() {
  const baseUrl = "https://manhtruong.io.vn";
  const now = new Date();

  const staticRoutes = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/quiz`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/documents`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  let posts = [];
  let docs = [];
  let quizzes = [];
  let topics = [];

  try {
    const [fetchedPosts, fetchedDocs, fetchedQuizzes, fetchedTopics] = await Promise.all([
      fetchPublicCollection("posts", [["published", true], ["membersOnly", false]]),
      fetchPublicCollection("documents", [["membersOnly", false]]),
      fetchPublicCollection("quizzes", [["published", true], ["membersOnly", false]]),
      fetchPublicCollection("quizTopics"),
    ]);
    posts = fetchedPosts || [];
    docs = fetchedDocs || [];
    quizzes = fetchedQuizzes || [];
    topics = fetchedTopics || [];
  } catch {
    posts = [];
  }

  // Merge seedPosts that aren't already in Firestore
  const existingSlugs = new Set(posts.map((p) => p.slug || p.id));
  for (const s of seedPosts) {
    if (s.published !== false && !existingSlugs.has(s.slug || s.id)) {
      posts.push(s);
    }
  }

  const existingDocIds = new Set(docs.map((d) => d.slug || d.id));
  for (const d of seedDocuments || []) {
    if (!d.membersOnly && d.published !== false && !existingDocIds.has(d.slug || d.id)) {
      docs.push(d);
    }
  }

  const postRoutes = posts
    .filter((p) => p && !p._deleted && p.published !== false)
    .map((p) => ({
      url: `${baseUrl}/blog/${p.slug || p.id}`,
      lastModified: p.createdAt ? new Date(p.createdAt) : now,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const quizRoutes = quizzes
    .filter((q) => q && q.published !== false)
    .map((q) => ({
      url: `${baseUrl}/quiz/${q.id}`,
      lastModified: q.createdAt ? new Date(q.createdAt) : now,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const topicRoutes = topics
    .filter((t) => t && t.id)
    .map((t) => ({
      url: `${baseUrl}/quiz/topic/${t.id}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const docRoutes = docs
    .filter((d) => d && !d._deleted && d.published !== false && (d.slug || d.id))
    .map((d) => ({
      url: `${baseUrl}/documents/${d.slug || d.id}`,
      lastModified: d.createdAt ? new Date(d.createdAt) : now,
      changeFrequency: "monthly",
      priority: 0.78,
    }));

  return [...staticRoutes, ...postRoutes, ...docRoutes, ...quizRoutes, ...topicRoutes];
}
