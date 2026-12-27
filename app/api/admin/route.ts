import { createHmac, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Redis } from "@upstash/redis";
import { NextRequest, NextResponse } from "next/server";
import { getMapListings, mapListingKey } from "../../lib/map-listings-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REPO = process.env.GITHUB_REPO || "KriskoAdam/adhdslovakia";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const COOKIE = "adhd_admin";

function sessionToken() {
  const pw = process.env.ADMIN_PASSWORD || "";
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const sig = createHmac("sha256", pw).update(String(exp)).digest("hex");
  return `${exp}.${sig}`;
}
function authed(req: NextRequest) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const v = req.cookies.get(COOKIE)?.value || "";
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = createHmac("sha256", pw).update(exp).digest("hex");
  try { return timingSafeEqual(Buffer.from(sig), Buffer.from(expected)); } catch { return false; }
}

async function gh(pathname: string, init?: RequestInit) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("missing_github_token");
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${pathname}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) throw new Error(`github_${res.status}`);
  return res.json();
}
async function ghPut(pathname: string, contentB64: string, message: string) {
  let sha: string | undefined;
  try { sha = (await gh(`${pathname}?ref=${BRANCH}`)).sha; } catch { /* new file */ }
  return gh(pathname, { method: "PUT", body: JSON.stringify({ message, content: contentB64, branch: BRANCH, ...(sha ? { sha } : {}) }) });
}
async function ghDelete(pathname: string, message: string) {
  const cur = await gh(`${pathname}?ref=${BRANCH}`);
  return gh(pathname, { method: "DELETE", body: JSON.stringify({ message, sha: cur.sha, branch: BRANCH }) });
}

function localArticles() {
  const out: Record<string, unknown>[] = [];
  for (const locale of ["sk", "en"]) {
    const dir = path.join(process.cwd(), "content/clanky", locale);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      out.push({ locale, slug: f.replace(/\.md$/, ""), ...data, date: String(data.date ?? ""), body: content.trim() });
    }
  }
  return out;
}
function readJson(p: string) {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8")); } catch { return []; }
}

export async function GET(req: NextRequest) {
  const setup = { passwordSet: !!process.env.ADMIN_PASSWORD, githubSet: !!process.env.GITHUB_TOKEN };
  if (!authed(req)) return NextResponse.json({ authed: false, setup });
  return NextResponse.json({
    authed: true, setup,
    articles: localArticles(),
    videos: readJson("content/videos.json"),
    centres: readJson("content/map-centres.json"),
    listings: await getMapListings(),
  }, { headers: { "Cache-Control": "no-store" } });
}

const slugOk = (s: string) => /^[a-z0-9][a-z0-9-]{0,120}$/.test(s);
const yaml = (v: string) => `'${String(v ?? "").replace(/'/g, "''")}'`;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (body.action === "login") {
    if (!process.env.ADMIN_PASSWORD) return NextResponse.json({ error: "ADMIN_PASSWORD nie je nastavené vo Verceli." }, { status: 503 });
    if (body.password !== process.env.ADMIN_PASSWORD) return NextResponse.json({ error: "Nesprávne heslo." }, { status: 401 });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, sessionToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
    return res;
  }
  if (!authed(req)) return NextResponse.json({ error: "Neprihlásený." }, { status: 401 });
  if (body.action === "logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }
  try {
    if (body.action === "saveArticle") {
      const a = body.article;
      if (!["sk", "en"].includes(a.locale) || !slugOk(a.slug) || !a.title?.trim()) return NextResponse.json({ error: "Chýba názov alebo adresa článku." }, { status: 400 });
      const fm = ["---", `title: ${yaml(a.title)}`, `date: ${a.date || new Date().toLocaleDateString("sk-SK")}`, `category: ${yaml(a.category || "science")}`, `excerpt: ${yaml(a.excerpt || "")}`, `readTime: ${yaml(a.readTime || "4 min čítania")}`];
      if (a.coverImage) fm.push(`coverImage: ${a.coverImage}`);
      if (a.ogImage) fm.push(`ogImage: ${a.ogImage}`);
      fm.push(`translationKey: ${yaml(a.translationKey || a.slug)}`, "---", "", a.body || "", "");
      const md = fm.join("\n");
      await ghPut(`content/clanky/${a.locale}/${a.slug}.md`, Buffer.from(md).toString("base64"), `admin: článok ${a.slug} (${a.locale})`);
      if (a.oldSlug && a.oldSlug !== a.slug && slugOk(a.oldSlug)) await ghDelete(`content/clanky/${a.locale}/${a.oldSlug}.md`, `admin: premenovanie článku ${a.oldSlug}`);
      return NextResponse.json({ ok: true });
    }
    if (body.action === "deleteArticle") {
      if (!["sk", "en"].includes(body.locale) || !slugOk(body.slug)) return NextResponse.json({ error: "Neplatný článok." }, { status: 400 });
      await ghDelete(`content/clanky/${body.locale}/${body.slug}.md`, `admin: zmazanie článku ${body.slug}`);
      return NextResponse.json({ ok: true });
    }
    if (body.action === "uploadImage") {
      const name = String(body.name || "obrazok.jpg").toLowerCase().replace(/[^a-z0-9.-]+/g, "-").slice(0, 80);
      if (!/\.(jpg|jpeg|png|webp|gif|svg)$/.test(name) || !body.data) return NextResponse.json({ error: "Nepodporovaný obrázok." }, { status: 400 });
      const file = `${Date.now()}-${name}`;
      await ghPut(`public/images/${file}`, body.data, `admin: obrázok ${file}`);
      return NextResponse.json({ ok: true, url: `/images/${file}` });
    }
    if (body.action === "saveVideos") {
      await ghPut("content/videos.json", Buffer.from(JSON.stringify(body.videos, null, 2)).toString("base64"), "admin: odporúčané videá");
      return NextResponse.json({ ok: true });
    }
    if (body.action === "saveCentres") {
      await ghPut("content/map-centres.json", Buffer.from(JSON.stringify(body.centres, null, 2)).toString("base64"), "admin: mapa odborníkov");
      return NextResponse.json({ ok: true });
    }
    if (body.action === "saveListing" || body.action === "deleteListing") {
      const redis = Redis.fromEnv();
      const listings = await getMapListings();
      const next = body.action === "deleteListing"
        ? listings.filter((l) => l.id !== body.id)
        : listings.map((l) => (l.id === body.listing.id ? { ...l, ...body.listing } : l));
      await redis.del(mapListingKey);
      if (next.length) await redis.rpush(mapListingKey, ...next.map((l) => JSON.stringify(l)));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Neznáma akcia." }, { status: 400 });
  } catch (e) {
    const msg = e instanceof Error && e.message === "missing_github_token"
      ? "Chýba GITHUB_TOKEN vo Verceli, ukladanie zatiaľ nefunguje."
      : "Uloženie zlyhalo. Skontroluj GITHUB_TOKEN a skús znova.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
