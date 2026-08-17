import { useState, useEffect } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { api, apiError } from "../lib/api";
import { RichTextEditor } from "../components/RichTextEditor";
import { ImageUploader } from "../components/ImageUploader";
import { toast } from "sonner";

const inputCls = "w-full rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none focus:border-[#113826]";

export default function ContentAdmin() {
  const [tab, setTab] = useState("guides");
  return (
    <div data-testid="admin-content-page">
      <div className="flex gap-2">
        {[["guides", "Guides / Blog"], ["faqs", "FAQs"], ["pages", "Pages & Policies"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} data-testid={`content-tab-${k}`}
            className={`rounded-full px-5 py-2 text-sm font-bold transition-colors ${tab === k ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white"}`}>{l}</button>
        ))}
      </div>
      {tab === "guides" && <Guides />}
      {tab === "faqs" && <Faqs />}
      {tab === "pages" && <Pages />}
    </div>
  );
}

const EMPTY_GUIDE = { title: "", category: "Mushroom Guides", excerpt: "", content: "", image: "", status: "published" };

function Guides() {
  const [guides, setGuides] = useState([]);
  const [form, setForm] = useState(EMPTY_GUIDE);
  const [editId, setEditId] = useState(null);
  const load = () => api.get("/admin/guides").then((r) => setGuides(r.data));
  useEffect(() => { load(); }, []);
  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/admin/guides/${editId}`, form);
      else await api.post("/admin/guides", form);
      toast.success("Guide saved");
      setForm(EMPTY_GUIDE); setEditId(null); load();
    } catch (err) { toast.error(apiError(err)); }
  };
  const remove = async (g) => { if (window.confirm(`Delete "${g.title}"?`)) { await api.delete(`/admin/guides/${g.id}`); load(); } };
  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-2">
      <form onSubmit={save} className="rounded-xl border border-[#DCD7CB] bg-white p-5" data-testid="guide-form">
        <h2 className="mb-3 text-sm font-bold uppercase text-[#113826]">{editId ? "Edit Guide" : "New Guide / Article"}</h2>
        <div className="space-y-3">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title *" required data-testid="guide-title-input" className={inputCls} />
          <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category (e.g. Mushroom Guides)" data-testid="guide-category-input" className={inputCls} />
          <textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Excerpt" rows={2} data-testid="guide-excerpt-input" className={inputCls} />
          <RichTextEditor value={form.content} onChange={(v) => setForm((f) => ({ ...f, content: v }))} placeholder="Write your article…" />
          <div className="flex items-center gap-3">
            <ImageUploader testId="guide-image-upload" label="Cover Image" onUploaded={(url) => setForm((f) => ({ ...f, image: url }))} />
            {form.image && <span className="text-xs text-[#5C615E]">✓ image set</span>}
          </div>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
            <option value="published">Published</option><option value="draft">Draft</option>
          </select>
          <div className="flex gap-2">
            <button type="submit" data-testid="guide-save-btn" className="rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white">{editId ? "Update" : "Publish"}</button>
            {editId && <button type="button" onClick={() => { setForm(EMPTY_GUIDE); setEditId(null); }} className="rounded-full border border-[#DCD7CB] px-5 py-2.5 text-sm">Cancel</button>}
          </div>
        </div>
      </form>
      <div className="space-y-2" data-testid="guides-admin-list">
        {guides.map((g) => (
          <div key={g.id} className="flex items-center justify-between rounded-xl border border-[#DCD7CB] bg-white p-3">
            <div><p className="font-semibold">{g.title}</p><p className="text-xs text-[#5C615E]">{g.category} · {g.status}</p></div>
            <div className="flex gap-1">
              <button onClick={() => { setForm({ ...EMPTY_GUIDE, ...g }); setEditId(g.id); }} className="rounded p-1.5 text-[#113826] hover:bg-[#F5F2EA]"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => remove(g)} className="rounded p-1.5 text-[#8a2d2d] hover:bg-[#F5F2EA]"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Faqs() {
  const [faqs, setFaqs] = useState([]);
  const [form, setForm] = useState({ question: "", answer: "" });
  const [editId, setEditId] = useState(null);
  const load = () => api.get("/faqs").then((r) => setFaqs(r.data));
  useEffect(() => { load(); }, []);
  const save = async (e) => {
    e.preventDefault();
    if (editId) await api.put(`/admin/faqs/${editId}`, form);
    else await api.post("/admin/faqs", form);
    toast.success("FAQ saved");
    setForm({ question: "", answer: "" }); setEditId(null); load();
  };
  const remove = async (f) => { if (window.confirm("Delete FAQ?")) { await api.delete(`/admin/faqs/${f.id}`); load(); } };
  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-2">
      <form onSubmit={save} className="rounded-xl border border-[#DCD7CB] bg-white p-5" data-testid="faq-form">
        <h2 className="mb-3 text-sm font-bold uppercase text-[#113826]">{editId ? "Edit FAQ" : "New FAQ"}</h2>
        <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} placeholder="Question *" required data-testid="faq-question-input" className={inputCls} />
        <textarea value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} placeholder="Answer *" rows={3} required data-testid="faq-answer-input" className={`${inputCls} mt-2`} />
        <div className="mt-3 flex gap-2">
          <button type="submit" data-testid="faq-save-btn" className="rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white">{editId ? "Update" : "Add FAQ"}</button>
          {editId && <button type="button" onClick={() => { setForm({ question: "", answer: "" }); setEditId(null); }} className="rounded-full border border-[#DCD7CB] px-5 py-2.5 text-sm">Cancel</button>}
        </div>
      </form>
      <div className="space-y-2">
        {faqs.map((f) => (
          <div key={f.id} className="flex items-start justify-between gap-2 rounded-xl border border-[#DCD7CB] bg-white p-3">
            <div><p className="text-sm font-semibold">{f.question}</p><p className="text-xs text-[#5C615E] line-clamp-2">{f.answer}</p></div>
            <div className="flex shrink-0 gap-1">
              <button onClick={() => { setForm({ question: f.question, answer: f.answer }); setEditId(f.id); }} className="rounded p-1.5 text-[#113826] hover:bg-[#F5F2EA]"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => remove(f)} className="rounded p-1.5 text-[#8a2d2d] hover:bg-[#F5F2EA]"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pages() {
  const [pages, setPages] = useState([]);
  const [selected, setSelected] = useState(null);
  useEffect(() => { api.get("/admin/pages").then((r) => setPages(r.data)); }, []);
  const save = async () => {
    try {
      await api.put(`/admin/pages/${selected.slug}`, { title: selected.title, content: selected.content });
      toast.success("Page saved");
    } catch (e) { toast.error(apiError(e)); }
  };
  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-3">
      <div className="space-y-2" data-testid="pages-list">
        {pages.map((p) => (
          <button key={p.slug} onClick={() => setSelected(p)} data-testid={`page-item-${p.slug}`}
            className={`block w-full rounded-xl border p-3 text-left text-sm font-semibold transition-colors ${selected?.slug === p.slug ? "border-[#113826] bg-white" : "border-[#DCD7CB] bg-white/60 hover:bg-white"}`}>
            {p.title}
          </button>
        ))}
      </div>
      {selected && (
        <div className="rounded-xl border border-[#DCD7CB] bg-white p-5 lg:col-span-2" data-testid="page-editor">
          <input value={selected.title} onChange={(e) => setSelected({ ...selected, title: e.target.value })} data-testid="page-title-input" className={inputCls} />
          <div className="mt-3">
            <RichTextEditor key={selected.slug} value={selected.content} onChange={(v) => setSelected((s) => ({ ...s, content: v }))} />
          </div>
          <button onClick={save} data-testid="page-save-btn" className="mt-4 rounded-full bg-[#113826] px-8 py-2.5 text-sm font-bold text-white">Save Page</button>
        </div>
      )}
    </div>
  );
}
