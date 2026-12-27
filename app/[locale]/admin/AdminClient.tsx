"use client";
import { useEffect, useRef, useState } from "react";

type Any = Record<string, any>;
const input = "w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-base text-gray-900";
const btn = "rounded-xl bg-green-700 px-4 py-3 font-bold text-white active:scale-[.98]";
const btn2 = "rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-800";
const card = "rounded-2xl border border-gray-200 bg-white p-4 shadow-sm";

async function api(body: Any) {
  const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Chyba");
  return d;
}
const slugify = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

function preview(md: string) {
  const esc = md.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return esc.split("\n").map((l) => {
    let h = l.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/!\[(.*?)\]\((.*?)\)/g, '<img alt="$1" src="$2" style="max-width:100%;border-radius:12px"/>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#15803d;text-decoration:underline">$1</a>');
    if (h.startsWith("### ")) return `<h3 style="font-size:20px;font-weight:800;margin:14px 0 6px">${h.slice(4)}</h3>`;
    if (h.startsWith("## ")) return `<h2 style="font-size:24px;font-weight:800;margin:18px 0 8px">${h.slice(3)}</h2>`;
    if (h.startsWith("# ")) return `<h1 style="font-size:28px;font-weight:800;margin:18px 0 8px">${h.slice(2)}</h1>`;
    if (h.startsWith("- ")) return `<li style="margin-left:20px">${h.slice(2)}</li>`;
    if (h.startsWith("> ")) return `<blockquote style="border-left:4px solid #16a34a;padding-left:12px;color:#555">${h.slice(2)}</blockquote>`;
    return h.trim() ? `<p style="margin:8px 0;line-height:1.6">${h}</p>` : "";
  }).join("");
}

export default function AdminClient() {
  const [state, setState] = useState<Any | null>(null);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("clanky");
  const [article, setArticle] = useState<Any | null>(null);
  const [videos, setVideos] = useState<Any[]>([]);
  const [centres, setCentres] = useState<Any[]>([]);
  const [listings, setListings] = useState<Any[]>([]);
  const [search, setSearch] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const load = async () => {
    const d = await (await fetch("/api/admin")).json();
    setState(d);
    if (d.authed) { setVideos(d.videos || []); setCentres(d.centres || []); setListings(d.listings || []); }
  };
  useEffect(() => {
    load();
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/admin-sw.js").catch(() => {});
  }, []);

  const run = async (fn: () => Promise<void>, ok: string) => {
    setMsg("Ukladám…");
    try { await fn(); setMsg(ok); } catch (e) { setMsg(e instanceof Error ? e.message : "Chyba"); }
  };

  if (!state) return <main className="p-6 text-center">Načítavam admin…</main>;

  if (!state.authed) return (
    <main className="mx-auto max-w-md p-5 pt-16">
      <div className={card}>
        <h1 className="text-2xl font-extrabold">ADHD Slovakia admin</h1>
        <p className="my-3 text-gray-600">Články, videá a mapa na jednom mieste.</p>
        {!state.setup.passwordSet && <p className="mb-3 rounded-xl bg-amber-100 p-3 text-sm">Najprv vo Verceli nastav premennú <b>ADMIN_PASSWORD</b> a <b>GITHUB_TOKEN</b>, potom redeploy.</p>}
        <input className={input} type="password" placeholder="Heslo" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run(async () => { await api({ action: "login", password: pw }); await load(); }, "")} />
        <button className={`${btn} mt-3 w-full`} onClick={() => run(async () => { await api({ action: "login", password: pw }); await load(); }, "Prihlásený ✓")}>Prihlásiť sa</button>
        {msg && <p className="mt-3 text-center font-semibold">{msg}</p>}
        <p className="mt-4 text-sm text-gray-500">iPhone: v Safari ťukni Zdieľať → Pridať na plochu. Admin bude ako appka.</p>
      </div>
    </main>
  );

  const insert = (before: string, after = "", placeholder = "text") => {
    const ta = bodyRef.current; if (!ta || !article) return;
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    setArticle({ ...article, body: next });
    setTimeout(() => { ta.focus(); ta.setSelectionRange(s + before.length, s + before.length + sel.length); }, 0);
  };
  const upload = async (file: File, cb: (url: string) => void) => run(async () => {
    const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(file); });
    const d = await api({ action: "uploadImage", name: file.name, data });
    cb(d.url);
  }, "Obrázok nahraný ✓ (na webe po redeployi, ~1 min)");

  const articles: Any[] = state.articles || [];
  const filtered = articles.filter((a) => (a.title + a.slug).toLowerCase().includes(search.toLowerCase()));

  return (
    <main className="mx-auto max-w-3xl p-4 pb-24">
      <header className="flex items-center justify-between py-3">
        <h1 className="text-2xl font-extrabold">ADHD admin</h1>
        <button className={btn2} onClick={() => run(async () => { await api({ action: "logout" }); await load(); }, "")}>Odhlásiť</button>
      </header>
      {!state.setup.githubSet && <p className="mb-3 rounded-xl bg-amber-100 p-3 text-sm">⚠️ Chýba <b>GITHUB_TOKEN</b> vo Verceli — pozerať sa dá, ukladanie ešte nie.</p>}
      {msg && <p className="mb-3 rounded-xl bg-green-100 p-3 font-semibold">{msg}</p>}

      <nav className="sticky top-2 z-10 mb-4 grid grid-cols-3 gap-2 rounded-2xl bg-gray-100 p-2">
        {[["clanky", "📝 Články"], ["videa", "🎬 Videá"], ["mapa", "📍 Mapa"]].map(([k, label]) => (
          <button key={k} onClick={() => { setTab(k); setArticle(null); }} className={`rounded-xl py-3 font-bold ${tab === k ? "bg-green-700 text-white" : "bg-white"}`}>{label}</button>
        ))}
      </nav>

      {tab === "clanky" && !article && (
        <section>
          <button className={`${btn} mb-3 w-full`} onClick={() => setArticle({ locale: "sk", slug: "", title: "", date: new Date().toLocaleDateString("sk-SK"), category: "science", excerpt: "", readTime: "4 min čítania", coverImage: "", ogImage: "", translationKey: "", body: "" })}>+ Nový článok</button>
          <input className={`${input} mb-3`} placeholder="Hľadať článok…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="grid gap-2">
            {filtered.map((a) => (
              <button key={a.locale + a.slug} className={`${card} text-left`} onClick={() => setArticle({ ...a, oldSlug: a.slug })}>
                <span className="mr-2 rounded bg-green-100 px-2 py-1 text-xs font-bold uppercase">{a.locale}</span>
                <b>{a.title}</b>
                <div className="text-sm text-gray-500">{a.date} · kľúč: {a.translationKey || "—"}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === "clanky" && article && (
        <section className="grid gap-3">
          <button className={btn2} onClick={() => setArticle(null)}>← Všetky články</button>
          <div className="grid grid-cols-2 gap-2">
            {["sk", "en"].map((l) => <button key={l} onClick={() => setArticle({ ...article, locale: l })} className={`rounded-xl py-3 font-bold ${article.locale === l ? "bg-green-700 text-white" : "bg-white border"}`}>{l === "sk" ? "🇸🇰 Slovensky" : "🇬🇧 English"}</button>)}
          </div>
          <label>Názov<input className={input} value={article.title} onChange={(e) => setArticle({ ...article, title: e.target.value, slug: article.oldSlug ? article.slug : slugify(e.target.value), translationKey: article.translationKey || slugify(e.target.value) })} /></label>
          <label>Adresa článku (slug)<input className={input} value={article.slug} onChange={(e) => setArticle({ ...article, slug: slugify(e.target.value) })} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label>Dátum<input className={input} value={article.date} onChange={(e) => setArticle({ ...article, date: e.target.value })} /></label>
            <label>Kategória<select className={input} value={article.category} onChange={(e) => setArticle({ ...article, category: e.target.value })}>
              {[["diagnosis", "Diagnóza"], ["myths", "Mýty"], ["medications", "Lieky"], ["research", "Výskum"], ["personal-story", "Osobný príbeh"], ["science", "Veda"], ["lifestyle", "Životný štýl"], ["interviews", "Rozhovory"], ["sources", "Zdroje"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></label>
          </div>
          <label>Spoločný kľúč SK+EN (translationKey)<input className={input} value={article.translationKey} onChange={(e) => setArticle({ ...article, translationKey: slugify(e.target.value) })} /></label>
          <label>Perex<textarea className={input} rows={3} value={article.excerpt} onChange={(e) => setArticle({ ...article, excerpt: e.target.value })} /></label>
          <label>Titulný obrázok
            <input className={input} value={article.coverImage || ""} placeholder="/images/…" onChange={(e) => setArticle({ ...article, coverImage: e.target.value })} />
          </label>
          <label className={btn2 + " text-center"}>📷 Nahrať titulný obrázok<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => setArticle({ ...article, coverImage: url, ogImage: url }))} /></label>
          {article.coverImage && <img src={article.coverImage} alt="" className="max-h-48 w-full rounded-2xl object-cover" />}

          <div className="sticky top-20 z-10 flex flex-wrap gap-1 rounded-2xl bg-gray-900 p-2 text-white">
            <button className="rounded-lg bg-gray-700 px-3 py-2 font-bold" onClick={() => insert("\n## ", "\n", "Nadpis")}>H2</button>
            <button className="rounded-lg bg-gray-700 px-3 py-2 font-bold" onClick={() => insert("\n### ", "\n", "Podnadpis")}>H3</button>
            <button className="rounded-lg bg-gray-700 px-3 py-2 font-extrabold" onClick={() => insert("**", "**")}>B</button>
            <button className="rounded-lg bg-gray-700 px-3 py-2 italic" onClick={() => insert("*", "*")}>I</button>
            <button className="rounded-lg bg-gray-700 px-3 py-2" onClick={() => insert("\n- ", "", "položka")}>• Zoznam</button>
            <button className="rounded-lg bg-gray-700 px-3 py-2" onClick={() => insert("\n> ", "", "citát")}>Citát</button>
            <button className="rounded-lg bg-gray-700 px-3 py-2" onClick={() => { const u = prompt("Adresa odkazu:"); if (u) insert("[", `](${u})`, "odkaz"); }}>🔗 Odkaz</button>
            <label className="rounded-lg bg-gray-700 px-3 py-2">📷 Obrázok<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => insert(`\n![Obrázok](${url})\n`))} /></label>
          </div>
          <textarea ref={bodyRef} className={`${input} min-h-[45vh] leading-relaxed`} value={article.body} onChange={(e) => setArticle({ ...article, body: e.target.value })} placeholder="Text článku… Označ text a ťukni B alebo H2." />
          <details className={card}><summary className="font-bold">👀 Náhľad</summary><div dangerouslySetInnerHTML={{ __html: preview(article.body || "") }} /></details>
          <button className={`${btn} w-full py-4 text-lg`} onClick={() => run(async () => { await api({ action: "saveArticle", article }); }, "Článok uložený ✓ Na webe po redeployi (~1 min).")}>💾 Uložiť článok</button>
          {article.oldSlug && <button className="rounded-xl bg-red-600 px-4 py-3 font-bold text-white" onClick={() => confirm("Naozaj zmazať tento článok?") && run(async () => { await api({ action: "deleteArticle", locale: article.locale, slug: article.oldSlug }); setArticle(null); await load(); }, "Článok zmazaný ✓")}>🗑 Zmazať článok</button>}
        </section>
      )}

      {tab === "videa" && (
        <section className="grid gap-3">
          <button className={btn} onClick={() => setVideos([{ id: "", channel: "", language: "sk", title: { sk: "", en: "" }, topic: { sk: "", en: "" } }, ...videos])}>+ Pridať video</button>
          {videos.map((v, i) => (
            <div key={i} className={`${card} grid gap-2`}>
              <b>{v.title?.sk || "Nové video"}</b>
              <input className={input} placeholder="YouTube ID alebo odkaz" value={v.id} onChange={(e) => { const m = e.target.value.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/); const n = [...videos]; n[i] = { ...v, id: m ? m[1] : e.target.value }; setVideos(n); }} />
              <input className={input} placeholder="Kanál" value={v.channel} onChange={(e) => { const n = [...videos]; n[i] = { ...v, channel: e.target.value }; setVideos(n); }} />
              <input className={input} placeholder="Názov slovensky" value={v.title?.sk || ""} onChange={(e) => { const n = [...videos]; n[i] = { ...v, title: { ...v.title, sk: e.target.value } }; setVideos(n); }} />
              <input className={input} placeholder="Názov anglicky" value={v.title?.en || ""} onChange={(e) => { const n = [...videos]; n[i] = { ...v, title: { ...v.title, en: e.target.value } }; setVideos(n); }} />
              <div className="grid grid-cols-2 gap-2">
                <select className={input} value={v.language} onChange={(e) => { const n = [...videos]; n[i] = { ...v, language: e.target.value }; setVideos(n); }}><option value="sk">Slovensky</option><option value="cs">Česky</option><option value="en">Anglicky</option></select>
                <button className="rounded-xl bg-red-100 font-bold text-red-700" onClick={() => setVideos(videos.filter((_, j) => j !== i))}>Zmazať</button>
              </div>
            </div>
          ))}
          <button className={`${btn} sticky bottom-4 py-4 text-lg`} onClick={() => run(async () => { await api({ action: "saveVideos", videos: videos.filter((v) => v.id) }); }, "Videá uložené ✓ Na webe po redeployi (~1 min).")}>💾 Uložiť videá</button>
        </section>
      )}

      {tab === "mapa" && (
        <section className="grid gap-3">
          <h2 className="text-lg font-extrabold">Pracoviská na mape ({centres.length})</h2>
          <button className={btn} onClick={() => setCentres([{ id: `nove-${Date.now()}`, title: "", city: "", regionId: null, address: "", audience: "both", serviceMode: "inPerson", insuranceType: "unknown", price: { sk: "", en: "" }, insurance: { sk: "", en: "" }, details: { sk: "", en: "" }, href: "", phone: "", email: "", sourceLabel: { sk: "Web pracoviska", en: "Provider website" }, coordinates: null }, ...centres])}>+ Pridať pracovisko</button>
          {centres.map((c, i) => {
            const set = (patch: Any) => { const n = [...centres]; n[i] = { ...c, ...patch }; setCentres(n); };
            return (
              <details key={c.id} className={card}>
                <summary className="font-bold">{c.title || "Nové pracovisko"} <span className="font-normal text-gray-500">{c.city}</span></summary>
                <div className="mt-3 grid gap-2">
                  <input className={input} placeholder="Názov" value={c.title} onChange={(e) => set({ title: e.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
                    <input className={input} placeholder="Mesto" value={c.city || ""} onChange={(e) => set({ city: e.target.value })} />
                    <select className={input} value={c.audience} onChange={(e) => set({ audience: e.target.value })}><option value="both">Deti aj dospelí</option><option value="adults">Dospelí</option><option value="youngPeople">Deti a mladí</option></select>
                  </div>
                  <input className={input} placeholder="Adresa" value={c.address} onChange={(e) => set({ address: e.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
                    <input className={input} placeholder="Telefón" value={c.phone || ""} onChange={(e) => set({ phone: e.target.value })} />
                    <input className={input} placeholder="E-mail" value={c.email || ""} onChange={(e) => set({ email: e.target.value })} />
                  </div>
                  <input className={input} placeholder="Web (https://…)" value={c.href} onChange={(e) => set({ href: e.target.value })} />
                  <input className={input} placeholder="Cena" value={c.price?.sk || ""} onChange={(e) => set({ price: { ...c.price, sk: e.target.value, en: c.price?.en || e.target.value } })} />
                  <textarea className={input} rows={3} placeholder="Popis" value={c.details?.sk || ""} onChange={(e) => set({ details: { ...c.details, sk: e.target.value, en: c.details?.en || e.target.value } })} />
                  <button className="rounded-xl bg-red-100 py-3 font-bold text-red-700" onClick={() => confirm("Zmazať pracovisko z mapy?") && setCentres(centres.filter((_, j) => j !== i))}>Zmazať pracovisko</button>
                </div>
              </details>
            );
          })}
          <button className={`${btn} py-4 text-lg`} onClick={() => run(async () => { await api({ action: "saveCentres", centres }); }, "Mapa uložená ✓ Na webe po redeployi (~1 min).")}>💾 Uložiť mapu</button>

          <h2 className="mt-4 text-lg font-extrabold">Tipy od ľudí ({listings.length})</h2>
          {listings.map((l) => (
            <div key={l.id} className={`${card} grid gap-2`}>
              <b>{l.name}</b><span className="text-sm text-gray-500">{l.city} · {l.phone} · {l.email}</span>
              <button className="rounded-xl bg-red-100 py-3 font-bold text-red-700" onClick={() => confirm("Zmazať tento tip z mapy?") && run(async () => { await api({ action: "deleteListing", id: l.id }); setListings(listings.filter((x) => x.id !== l.id)); }, "Tip zmazaný ✓")}>Zmazať tip</button>
            </div>
          ))}
          {!listings.length && <p className="text-gray-500">Žiadne tipy od ľudí.</p>}
        </section>
      )}
    </main>
  );
}
