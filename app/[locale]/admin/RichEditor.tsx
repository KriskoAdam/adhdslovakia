"use client";
import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { Markdown } from "tiptap-markdown";

export default function RichEditor({ value, onChange, onUpload }: {
  value: string;
  onChange: (md: string, words: number) => void;
  onUpload: (file: File, cb: (url: string) => void) => void;
}) {
  const [plus, setPlus] = useState(false);
  const [kb, setKb] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const last = useRef(value);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } }),
      Image,
      Table.configure({ resizable: false }),
      TableRow, TableHeader, TableCell,
      Placeholder.configure({ placeholder: "Začni písať… Ťukni + pre obrázok alebo nadpis." }),
      Markdown.configure({ html: true, tightLists: true, bulletListMarker: "-" }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "rich-editor min-h-[62dvh] px-0 pt-3 pb-28 text-[17px] leading-[1.75] text-gray-900 outline-none",
        autocapitalize: "sentences",
        autocorrect: "on",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor }) => {
      const md = (editor.storage as any).markdown.getMarkdown();
      last.current = md;
      const words = editor.getText().trim().split(/\s+/).filter(Boolean).length;
      onChange(md, words);
    },
  });

  useEffect(() => {
    if (editor && value !== last.current) {
      last.current = value;
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setKb(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => { vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); };
  }, []);

  if (!editor) return <div className="min-h-[62dvh] py-3 text-gray-400">Načítavam editor…</div>;

  const btn = "rounded-lg px-3 py-2 text-[15px] font-semibold text-white active:bg-gray-600";
  const act = (on: boolean) => `${btn} ${on ? "bg-green-600" : ""}`;
  const run = (fn: () => void) => (e: React.MouseEvent) => { e.preventDefault(); fn(); };

  const insertImage = () => { setPlus(false); fileRef.current?.click(); };
  const slash = (kind: string) => {
    setPlus(false);
    const c = editor.chain().focus();
    if (kind === "h2") c.toggleHeading({ level: 2 }).run();
    if (kind === "h3") c.toggleHeading({ level: 3 }).run();
    if (kind === "quote") c.toggleBlockquote().run();
    if (kind === "list") c.toggleBulletList().run();
    if (kind === "numbered") c.toggleOrderedList().run();
    if (kind === "divider") c.setHorizontalRule().run();
    if (kind === "image") insertImage();
  };

  return (
    <div className="relative">
      <style>{`
        .rich-editor,.rich-editor:focus,.rich-editor:focus-visible,.ProseMirror,.ProseMirror:focus{outline:none!important;border:none!important;box-shadow:none!important}
        .rich-editor p{margin:.65em 0}
        .rich-editor h1{font-size:28px;font-weight:800;line-height:1.25;margin:.8em 0 .4em}
        .rich-editor h2{font-size:23px;font-weight:800;line-height:1.3;margin:1em 0 .4em}
        .rich-editor h3{font-size:19px;font-weight:800;margin:.9em 0 .35em}
        .rich-editor ul{list-style:disc;padding-left:1.4em;margin:.6em 0}
        .rich-editor ol{list-style:decimal;padding-left:1.4em;margin:.6em 0}
        .rich-editor blockquote{border-left:4px solid #16a34a;padding-left:14px;color:#4b5563;font-style:italic;margin:.8em 0}
        .rich-editor a{color:#15803d;text-decoration:underline}
        .rich-editor img{max-width:100%;border-radius:14px;margin:.8em 0}
        .rich-editor hr{border:none;border-top:2px solid #e5e7eb;margin:1.4em 0}
        .rich-editor table{border-collapse:collapse;width:100%;margin:.8em 0;font-size:15px;display:block;overflow-x:auto}
        .rich-editor th,.rich-editor td{border:1px solid #d1d5db;padding:8px;text-align:left}
        .rich-editor th{background:#f0fdf4;font-weight:700}
        .rich-editor p.is-editor-empty:first-child::before{content:attr(data-placeholder);color:#9ca3af;float:left;pointer-events:none;height:0}
      `}</style>

      <EditorContent editor={editor} />

      <div className="fixed left-2 right-2 z-30" style={{ bottom: kb > 0 ? kb + 8 : "max(env(safe-area-inset-bottom), 0.5rem)" }}>
        {plus && (
          <div className="mb-2 flex flex-wrap gap-1.5 rounded-3xl border border-gray-200 bg-white p-2 shadow-xl">
            {[["h2", "H2 Nadpis"], ["h3", "H3 Podnadpis"], ["image", "📷 Obrázok"], ["quote", "❝ Citát"], ["list", "• Zoznam"], ["numbered", "1. Číslovaný"], ["divider", "― Deliaca čiara"]].map(([k, label]) => (
              <button key={k} onMouseDown={(e) => { e.preventDefault(); slash(k); }}
                className="rounded-xl bg-gray-100 px-3 py-2.5 font-semibold text-gray-800 active:bg-green-100">{label}</button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-0.5 overflow-x-auto rounded-full bg-gray-900/95 px-2 py-1.5 shadow-xl backdrop-blur">
          <button aria-label="Vložiť" onMouseDown={(e) => { e.preventDefault(); setPlus(!plus); }} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-700 text-xl font-bold text-white">{plus ? "×" : "+"}</button>
          <button className={act(editor.isActive("bold"))} onMouseDown={run(() => editor.chain().focus().toggleBold().run())}><b>B</b></button>
          <button className={act(editor.isActive("italic"))} onMouseDown={run(() => editor.chain().focus().toggleItalic().run())}><i>I</i></button>
          <button className={act(editor.isActive("heading", { level: 2 }))} onMouseDown={run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())}>H2</button>
          <button className={act(editor.isActive("heading", { level: 3 }))} onMouseDown={run(() => editor.chain().focus().toggleHeading({ level: 3 }).run())}>H3</button>
          <button className={act(editor.isActive("blockquote"))} onMouseDown={run(() => editor.chain().focus().toggleBlockquote().run())}>❝</button>
          <button className={act(editor.isActive("bulletList"))} onMouseDown={run(() => editor.chain().focus().toggleBulletList().run())}>•≡</button>
          <button className={act(editor.isActive("link"))} onMouseDown={run(() => {
            const prev = editor.getAttributes("link").href || "";
            const url = prompt("Adresa odkazu:", prev);
            if (url === null) return;
            if (!url) editor.chain().focus().unsetLink().run();
            else editor.chain().focus().setLink({ href: url }).run();
          })}>🔗</button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUpload(f, (url) => editor.chain().focus().setImage({ src: url, alt: "Obrázok" }).run());
          e.target.value = "";
        }} />
    </div>
  );
}
