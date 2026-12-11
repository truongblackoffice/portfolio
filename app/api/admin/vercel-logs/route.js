import { NextResponse } from "next/server";
import { verifyFirebaseRequest } from "@/lib/firebaseServerAuth";

const DEFAULT_PROJECT_ID = "prj_ENJHQ9yRqQhmvYNJDm5uUhTP8Pfo";
const DEFAULT_TEAM_ID = "team_zMSSnQUqn18FPFIBgwUk4DMb";

export async function GET(req) {
  const auth = await verifyFirebaseRequest(req, { requireRoles: ["admin"] });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const token = (process.env.VERCEL_TOKEN || "").trim();
  if (!token) {
    return NextResponse.json({
      needsToken: true,
      error: "Chưa cấu hình VERCEL_TOKEN trên máy chủ.",
    });
  }

  const projectId = (process.env.VERCEL_PROJECT_ID || DEFAULT_PROJECT_ID).trim();
  const teamId = (process.env.VERCEL_TEAM_ID || DEFAULT_TEAM_ID).trim();
  const teamQs = teamId ? `&teamId=${encodeURIComponent(teamId)}` : "";

  try {
    const { searchParams } = new URL(req.url);
    const deploymentId = (searchParams.get("deploymentId") || "").trim();

    if (deploymentId) {
      // Lấy Build Logs chi tiết cho 1 deployment
      const url = `https://api.vercel.com/v3/deployments/${encodeURIComponent(deploymentId)}/events?limit=200${teamQs}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        const txt = await res.text();
        return NextResponse.json(
          { error: `Vercel API trả về lỗi (${res.status}): ${txt.slice(0, 180)}` },
          { status: res.status }
        );
      }
      const raw = await res.json();
      const events = (Array.isArray(raw) ? raw : []).map((ev, i) => ({
        id: ev.serial || `${ev.created || i}-${i}`,
        type: ev.type || "stdout",
        created: ev.created || ev.date || null,
        text: ev.text || ev.payload?.text || "",
      })).filter((ev) => ev.text);

      return NextResponse.json({ deploymentId, events });
    }

    // Lấy danh sách 12 bản Deploy gần nhất
    const url = `https://api.vercel.com/v6/deployments?projectId=${encodeURIComponent(projectId)}&limit=12${teamQs}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json(
        { error: `Vercel API trả về lỗi (${res.status}): ${txt.slice(0, 180)}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    const deployments = (data.deployments || []).map((d) => ({
      id: d.uid || d.id,
      state: d.state || d.readyState || "UNKNOWN",
      target: d.target || "preview",
      url: d.url ? `https://${d.url}` : "",
      inspectorUrl: d.inspectorUrl || "",
      created: d.created || d.createdAt || null,
      commitMessage: d.meta?.githubCommitMessage || "",
      commitSha: (d.meta?.githubCommitSha || "").slice(0, 7),
      branch: d.meta?.githubCommitRef || "",
    }));

    return NextResponse.json({ deployments });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Lỗi kết nối Vercel API." }, { status: 500 });
  }
}
