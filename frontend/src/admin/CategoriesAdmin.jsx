import { useState, useEffect } from "react";
import { Pencil, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { api, apiError, imgUrl } from "../lib/api";
import { ImageUploader } from "../components/ImageUploader";
import { toast } from "sonner";

const EMPTY = { name: "", slug: "", description: "", image: "", parent_id: null, active: true, seo_title: "", seo_description: "" };
const inputCls = "w-full rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none focus:border-[#113826]";

export default function CategoriesAdmin() {
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  const load = () => api.get("/admin/categories").then((r) => setCats(r.data));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/admin/categories/${editId}`, form);
      else await api.post("/admin/categories", form);
      toast.success(editId ? "Category updated" : "Category created");
      setForm(EMPTY); setEditId(null); load();
    } catch (err) { toast.error(apiError(err)); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try { await api.delete(`/admin/categories/${c.id}`); toast.success("Deleted"); load(); }
    catch (err) { toast.error(apiError(err)); }
  };

  const move = async (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= cats.length) return;
    await api.put(`/admin/categories/${cats[i].id}`, { order: j });
    await api.put(`/admin/categories/${cats[j].id}`, { order: i });
    load();
  };

  return (
    <div data-testid="admin-categories-page">
      <h1 className="font-serif text-2xl font-semibold text-[#113826]">Categories</h1>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <form onSubmit={save} className="rounded-xl border border-[#DCD7CB] bg-white p-5" data-testid="category-form">
          <h2 className="mb-3 text-sm font-bold uppercase text-[#113826]">{editId ? "Edit Category" : "Create Category"}</h2>
          <div className="space-y-3">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category name *" required data-testid="category-name-input" className={inputCls} />
            <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Slug (auto)" data-testid="category-slug-input" className={inputCls} />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={2} data-testid="category-desc-input" className={inputCls} />
            <div className="flex items-center gap-3">
              <ImageUploader testId="category-image-upload" label="Upload Image" onUploaded={(url) => setForm((f) => ({ ...f, image: url }))} />
              {form.image && <img src={imgUrl(form.image)} alt="" className="h-12 w-12 rounded-lg object-cover" />}
            </div>
            <input value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} placeholder="SEO title" className={inputCls} />
            <input value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} placeholder="SEO description" className={inputCls} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} data-testid="category-active-checkbox" /> Visible on store</label>
            <div className="flex gap-2">
              <button type="submit" data-testid="category-save-btn" className="rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">{editId ? "Update" : "Create"}</button>
              {editId && <button type="button" onClick={() => { setForm(EMPTY); setEditId(null); }} className="rounded-full border border-[#DCD7CB] px-5 py-2.5 text-sm">Cancel</button>}
            </div>
          </div>
        </form>
        <div className="space-y-2" data-testid="categories-list">
          {cats.map((c, i) => (
            <div key={c.id} className="flex items-center gap-3 rounded-xl border border-[#DCD7CB] bg-white p-3" data-testid={`category-row-${c.slug}`}>
              <img src={imgUrl(c.image)} alt="" className="h-11 w-11 rounded-lg bg-[#EBE8DF] object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{c.name} {!c.active && <span className="text-xs text-[#8a2d2d]">(hidden)</span>}</p>
                <p className="text-xs text-[#5C615E]">/{c.slug}</p>
              </div>
              <button onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-[#F5F2EA]"><ArrowUp className="h-4 w-4" /></button>
              <button onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-[#F5F2EA]"><ArrowDown className="h-4 w-4" /></button>
              <button onClick={() => { setForm({ ...EMPTY, ...c }); setEditId(c.id); }} data-testid={`category-edit-${c.slug}`} className="rounded p-1.5 text-[#113826] hover:bg-[#F5F2EA]"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => remove(c)} data-testid={`category-delete-${c.slug}`} className="rounded p-1.5 text-[#8a2d2d] hover:bg-[#F5F2EA]"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
