"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
const RichEditor = dynamic(() => import("./RichEditor"), { ssr: false });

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
  const [words, setWords] = useState(0);
  const [savedAt, setSavedAt] = useState("");
  const [showMeta, setShowMeta] = useState(false);

  const load = async () => {
    const d = await (await fetch("/api/admin")).json();
    setState(d);
    if (d.authed) { setVideos(d.videos || []); setCentres(d.centres || []); setListings(d.listings || []); }
  };
  useEffect(() => {
    document.body.style.overflow = article ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [article]);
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

  const upload = async (file: File, cb: (url: string) => void) => run(async () => {
    const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(file); });
    const d = await api({ action: "uploadImage", name: file.name, data });
    cb(d.url);
  }, "Obrázok nahraný ✓ (na webe po redeployi, ~1 min)");

  const draftKey = article ? `adhd-draft-${article.locale}-${article.oldSlug || "novy"}` : "";
  const openArticle = (a: Any) => {
    try {
      const d = localStorage.getItem(`adhd-draft-${a.locale}-${a.oldSlug || "novy"}`);
      if (d) { const parsed = JSON.parse(d); if (parsed.body && parsed.body !== a.body && confirm("Našiel som neuložený koncept z tohto telefónu. Obnoviť ho?")) { setArticle({ ...a, ...parsed }); return; } }
    } catch {}
    setArticle(a);
  };
  const articles: Any[] = state.articles || [];
  const filtered = articles.filter((a) => (a.title + a.slug).toLowerCase().includes(search.toLowerCase()));


  if (tab === "clanky" && article) return (
    <main className="fixed inset-0 z-50 flex flex-col bg-[#f2f5f1] text-gray-900" style={{ height: "100dvh" }}>
      <header className="flex items-center gap-2 border-b border-gray-200 bg-[#f2f5f1]/95 px-3 pb-2 backdrop-blur" style={{ paddingTop: "max(env(safe-area-inset-top), 0.5rem)" }}>
        <button aria-label="Späť na články" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl font-bold shadow-sm" onClick={() => setArticle(null)}>←</button>
        <div className="flex shrink-0 overflow-hidden rounded-full bg-gray-200 p-1">
          {["sk", "en"].map((l) => <button key={l} onClick={() => setArticle({ ...article, locale: l })} className={`rounded-full px-3 py-1.5 text-sm font-bold uppercase ${article.locale === l ? "bg-green-700 text-white" : "text-gray-600"}`}>{l}</button>)}
        </div>
        <span className="min-w-0 flex-1 truncate text-center text-xs text-gray-500">{savedAt ? `Koncept ${savedAt}` : ""}</span>
        <button aria-label="Nastavenia článku" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-lg shadow-sm" onClick={() => setShowMeta(!showMeta)}>⚙️</button>
        <button className="shrink-0 rounded-full bg-green-700 px-4 py-2.5 font-bold text-white active:scale-[.98]" onClick={() => run(async () => { await api({ action: "saveArticle", article }); try { localStorage.removeItem(draftKey); } catch {} }, "Uložené ✓")}>Uložiť</button>
      </header>
      {msg && <p className="mx-3 mt-2 rounded-xl bg-green-100 p-2.5 text-center text-sm font-semibold">{msg}</p>}
      {showMeta && (
        <section className="max-h-[55dvh] shrink-0 overflow-y-auto border-b border-gray-200 bg-white px-4 py-3">
          <div className="mx-auto grid max-w-2xl gap-3">
            <label className="text-sm font-semibold">Adresa článku (slug)<input className={input} value={article.slug} onChange={(e) => setArticle({ ...article, slug: slugify(e.target.value) })} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm font-semibold">Dátum<input className={input} value={article.date} onChange={(e) => setArticle({ ...article, date: e.target.value })} /></label>
              <label className="text-sm font-semibold">Kategória<select className={input} value={article.category} onChange={(e) => setArticle({ ...article, category: e.target.value })}>
                {[["diagnosis", "Diagnóza"], ["myths", "Mýty"], ["medications", "Lieky"], ["research", "Výskum"], ["personal-story", "Osobný príbeh"], ["science", "Veda"], ["lifestyle", "Životný štýl"], ["interviews", "Rozhovory"], ["sources", "Zdroje"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
            </div>
            <label className="text-sm font-semibold">Spoločný kľúč SK+EN<input className={input} value={article.translationKey} onChange={(e) => setArticle({ ...article, translationKey: slugify(e.target.value) })} /></label>
            <label className="text-sm font-semibold">Perex<textarea className={input} rows={3} value={article.excerpt} onChange={(e) => setArticle({ ...article, excerpt: e.target.value })} /></label>
            <label className="text-sm font-semibold">Titulný obrázok<input className={input} value={article.coverImage || ""} placeholder="/images/…" onChange={(e) => setArticle({ ...article, coverImage: e.target.value })} /></label>
            <label className={btn2 + " text-center"}>📷 Nahrať titulný obrázok<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (url) => setArticle({ ...article, coverImage: url, ogImage: url }))} /></label>
            {article.coverImage && <img src={article.coverImage} alt="" className="max-h-40 w-full rounded-2xl object-cover" />}
            {article.oldSlug && <button className="rounded-xl bg-red-600 px-4 py-3 font-bold text-white" onClick={() => confirm("Naozaj zmazať tento článok?") && run(async () => { await api({ action: "deleteArticle", locale: article.locale, slug: article.oldSlug }); setArticle(null); await load(); }, "Článok zmazaný ✓")}>🗑 Zmazať článok</button>}
          </div>
        </section>
      )}
      <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
        <div className="mx-auto w-full max-w-2xl px-5 pb-6 pt-5">
          <textarea rows={2} className="w-full resize-none border-none bg-transparent text-[32px] font-extrabold leading-[1.15] text-gray-900 outline-none placeholder:text-gray-300" placeholder="Názov článku" value={article.title} onChange={(e) => setArticle({ ...article, title: e.target.value, slug: article.oldSlug ? article.slug : slugify(e.target.value), translationKey: article.translationKey || slugify(e.target.value) })} />
          <RichEditor value={article.body || ""} onUpload={upload} onChange={(md, w) => {
            setWords(w);
            setArticle((prev: Any) => {
              const next = { ...prev, body: md, readTime: `${Math.max(1, Math.round(w / 200))} min čítania` };
              try { localStorage.setItem(draftKey, JSON.stringify(next)); setSavedAt(new Date().toLocaleTimeString("sk-SK", { hour: "2-digit", minute: "2-digit" })); } catch {}
              return next;
            });
          }} />
        </div>
      </section>
      <footer className="shrink-0 border-t border-gray-200 bg-[#f2f5f1]/95 px-4 pt-2 text-center text-xs text-gray-500 backdrop-blur" style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.5rem)" }}>
        {words} slov · {Math.max(1, Math.round(words / 200))} min čítania · označ text pre formátovanie, + pre obrázok
      </footer>
    </main>
  );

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
          <button className={`${btn} mb-3 w-full`} onClick={() => openArticle({ locale: "sk", slug: "", title: "", date: new Date().toLocaleDateString("sk-SK"), category: "science", excerpt: "", readTime: "4 min čítania", coverImage: "", ogImage: "", translationKey: "", body: "" })}>+ Nový článok</button>
          <input className={`${input} mb-3`} placeholder="Hľadať článok…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="grid gap-2">
            {filtered.map((a) => (
              <button key={a.locale + a.slug} className={`${card} text-left`} onClick={() => openArticle({ ...a, oldSlug: a.slug })}>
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
          <input className="w-full border-none bg-transparent px-1 py-2 text-[30px] font-extrabold leading-tight text-gray-900 outline-none placeholder:text-gray-300" placeholder="Názov článku" value={article.title} onChange={(e) => setArticle({ ...article, title: e.target.value, slug: article.oldSlug ? article.slug : slugify(e.target.value), translationKey: article.translationKey || slugify(e.target.value) })} />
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

          <div className="rounded-2xl border border-gray-200 bg-white px-3 py-1 shadow-sm">
            <RichEditor value={article.body || ""} onUpload={upload} onChange={(md, w) => {
              setWords(w);
              setArticle((prev: Any) => {
                const next = { ...prev, body: md, readTime: `${Math.max(1, Math.round(w / 200))} min čítania` };
                try { localStorage.setItem(draftKey, JSON.stringify(next)); setSavedAt(new Date().toLocaleTimeString("sk-SK", { hour: "2-digit", minute: "2-digit" })); } catch {}
                return next;
              });
            }} />
          </div>
          <p className="text-center text-sm text-gray-500">{words} slov · {Math.max(1, Math.round(words / 200))} min čítania{savedAt ? ` · koncept uložený v telefóne ${savedAt}` : ""}</p>
          <p className="text-center text-sm text-gray-400">Označ text prstom a objaví sa ponuka: tučné, nadpis, citát… Ťukni + pre obrázok.</p>
          <button className={`${btn} w-full py-4 text-lg`} onClick={() => run(async () => { await api({ action: "saveArticle", article }); try { localStorage.removeItem(draftKey); } catch {} }, "Článok uložený ✓ Na webe po redeployi (~1 min).")}>💾 Uložiť článok</button>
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
