import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Trash2, ArrowUp, ArrowDown, Star } from "lucide-react";
import { api, apiError, imgUrl } from "../lib/api";
import { RichTextEditor } from "../components/RichTextEditor";
import { ImageUploader } from "../components/ImageUploader";
import { toast } from "sonner";

const EMPTY = {
  name: "", slug: "", sku: "", brand: "SpawnCraft", category_id: "", subcategory: "",
  short_description: "", description: "", tags: [], status: "draft", featured: false, bestseller: false,
  images: [], regular_price: "", sale_price: "", cost_price: "", tax_percent: 0, min_qty: 1, max_qty: 99,
  variations: [], specifications: [], seo_title: "", seo_description: "", is_demo: false,
};

const inputCls = "w-full rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-[#113826]";
const L = ({ children }) => <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5C615E]">{children}</label>;

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const [p, setP] = useState(EMPTY);
  const [cats, setCats] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/admin/categories").then((r) => setCats(r.data));
    if (!isNew) api.get(`/admin/products/${id}`).then((r) => setP({ ...EMPTY, ...r.data })).catch((e) => toast.error(apiError(e)));
  }, [id]); // eslint-disable-line

  const set = (k, v) => setP((prev) => ({ ...prev, [k]: v }));

  const save = async (statusOverride) => {
    if (!p.name) { toast.error("Product name is required"); return null; }
    if (!p.category_id) { toast.error("Please select a category"); return null; }
    setSaving(true);
    const body = { ...p, status: statusOverride || p.status,
      regular_price: parseFloat(p.regular_price) || 0, sale_price: p.sale_price ? parseFloat(p.sale_price) : null,
      cost_price: parseFloat(p.cost_price) || 0, tax_percent: parseFloat(p.tax_percent) || 0,
      min_qty: parseInt(p.min_qty) || 1, max_qty: parseInt(p.max_qty) || 99,
      variations: p.variations.map((v) => ({ ...v, price: parseFloat(v.price) || 0, sale_price: v.sale_price ? parseFloat(v.sale_price) : null, stock: parseInt(v.stock) || 0, low_stock_threshold: parseInt(v.low_stock_threshold) || 5 })),
    };
    try {
      const { data } = isNew ? await api.post("/admin/products", body) : await api.put(`/admin/products/${id}`, body);
      toast.success(statusOverride === "published" ? "Product published!" : "Product saved");
      if (isNew) navigate(`/admin/products/${data.id}`, { replace: true });
      else setP({ ...EMPTY, ...data });
      return data;
    } catch (e) { toast.error(apiError(e)); return null; } finally { setSaving(false); }
  };

  const preview = async () => {
    const data = await save();
    if (data) window.open(`/products/${data.slug}`, "_blank");
  };

  const addVariation = () => set("variations", [...p.variations, { label: "", price: "", sale_price: "", sku: "", stock: 0, weight: "", low_stock_threshold: 5, available: true, image: "" }]);
  const setVar = (i, k, v) => set("variations", p.variations.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)));
  const addSpec = () => set("specifications", [...p.specifications, { key: "", value: "" }]);
  const setSpec = (i, k, v) => set("specifications", p.specifications.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)));

  const moveImage = (i, dir) => {
    const imgs = [...p.images];
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    set("images", imgs);
  };

  return (
    <div className="max-w-5xl" data-testid="product-form-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-semibold text-[#113826]">{isNew ? "Add New Product" : `Edit: ${p.name}`}</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => save("draft")} disabled={saving} data-testid="save-draft-btn"
            className="rounded-full border border-[#4A3728] px-5 py-2 text-sm font-bold text-[#4A3728] transition-colors hover:bg-[#EBE8DF] disabled:opacity-50">Save Draft</button>
          <button onClick={preview} disabled={saving} data-testid="preview-product-btn"
            className="rounded-full border border-[#113826] px-5 py-2 text-sm font-bold text-[#113826] transition-colors hover:bg-[#EBE8DF] disabled:opacity-50">Preview</button>
          <button onClick={() => save("published")} disabled={saving} data-testid="publish-product-btn"
            className="rounded-full bg-[#113826] px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35] disabled:opacity-50">
            {saving ? "Saving…" : "Publish"}
          </button>
        </div>
      </div>

      {/* Basic info */}
      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-[#113826]">Basic Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><L>Product Name *</L>
            <input value={p.name} onChange={(e) => set("name", e.target.value)} data-testid="product-name-input" className={inputCls} placeholder="e.g. SpawnCraft Marigold Flower Seeds" /></div>
          <div><L>SKU</L><input value={p.sku || ""} onChange={(e) => set("sku", e.target.value)} data-testid="product-sku-input" className={inputCls} /></div>
          <div><L>Brand</L><input value={p.brand || ""} onChange={(e) => set("brand", e.target.value)} data-testid="product-brand-input" className={inputCls} /></div>
          <div><L>Category *</L>
            <select value={p.category_id || ""} onChange={(e) => set("category_id", e.target.value)} data-testid="product-category-select" className={inputCls}>
              <option value="">Select category…</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><L>Subcategory</L><input value={p.subcategory || ""} onChange={(e) => set("subcategory", e.target.value)} data-testid="product-subcategory-input" className={inputCls} placeholder="e.g. Oyster Mushroom Spawn" /></div>
          <div className="sm:col-span-2"><L>Short Description</L>
            <textarea value={p.short_description || ""} onChange={(e) => set("short_description", e.target.value)} rows={2} data-testid="product-short-desc-input" className={inputCls} /></div>
          <div className="sm:col-span-2"><L>Full Description</L>
            <RichTextEditor value={p.description} onChange={(v) => set("description", v)} /></div>
          <div><L>Tags (press Enter)</L>
            <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} data-testid="product-tags-input" className={inputCls}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (tagInput.trim()) { set("tags", [...(p.tags || []), tagInput.trim()]); setTagInput(""); } } }} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(p.tags || []).map((t, i) => (
                <span key={i} className="rounded-full bg-[#EBE8DF] px-2.5 py-0.5 text-xs font-semibold">
                  {t} <button onClick={() => set("tags", p.tags.filter((_, j) => j !== i))} className="text-[#8a2d2d]">×</button>
                </span>
              ))}
            </div></div>
          <div><L>Status</L>
            <select value={p.status} onChange={(e) => set("status", e.target.value)} data-testid="product-status-select" className={inputCls}>
              {["draft", "published", "hidden", "out_of_stock", "archived"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="mt-2 flex gap-4 text-sm">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.featured} onChange={(e) => set("featured", e.target.checked)} data-testid="product-featured-checkbox" /> Featured</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.bestseller} onChange={(e) => set("bestseller", e.target.checked)} data-testid="product-bestseller-checkbox" /> Best Seller</label>
            </div></div>
        </div>
      </div>

      {/* Images */}
      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-[#113826]">Product Images</h2>
        <ImageUploader testId="product-image-upload" label="Upload Images"
          onUploaded={(url, name) => setP((prev) => ({ ...prev, images: [...prev.images, { url, alt: name || prev.name }] }))} />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="product-images-grid">
          {p.images.map((im, i) => (
            <div key={i} className="rounded-lg border border-[#DCD7CB] p-2">
              <div className="relative aspect-square overflow-hidden rounded-md bg-[#EBE8DF]">
                <img src={imgUrl(im.url)} alt={im.alt || ""} className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1 top-1 flex items-center gap-0.5 rounded bg-[#113826] px-1.5 py-0.5 text-[10px] font-bold text-white"><Star className="h-2.5 w-2.5" /> Featured</span>}
              </div>
              <input value={im.alt || ""} placeholder="Alt text" onChange={(e) => set("images", p.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                className="mt-1.5 w-full rounded border border-[#DCD7CB] px-2 py-1 text-xs outline-none" />
              <div className="mt-1.5 flex justify-between">
                <div className="flex gap-1">
                  <button onClick={() => moveImage(i, -1)} className="rounded bg-[#EBE8DF] p-1"><ArrowUp className="h-3 w-3" /></button>
                  <button onClick={() => moveImage(i, 1)} className="rounded bg-[#EBE8DF] p-1"><ArrowDown className="h-3 w-3" /></button>
                </div>
                <button onClick={() => set("images", p.images.filter((_, j) => j !== i))} data-testid={`delete-image-${i}`}
                  className="rounded bg-[#8a2d2d]/10 p-1 text-[#8a2d2d]"><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing */}
      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-[#113826]">Pricing (base — used if no variations)</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div><L>Regular Price ₹</L><input type="number" value={p.regular_price} onChange={(e) => set("regular_price", e.target.value)} data-testid="product-regular-price-input" className={inputCls} /></div>
          <div><L>Sale Price ₹</L><input type="number" value={p.sale_price || ""} onChange={(e) => set("sale_price", e.target.value)} data-testid="product-sale-price-input" className={inputCls} /></div>
          <div><L>Cost Price ₹ (admin only)</L><input type="number" value={p.cost_price || ""} onChange={(e) => set("cost_price", e.target.value)} data-testid="product-cost-price-input" className={inputCls} /></div>
          <div><L>Tax / GST %</L><input type="number" value={p.tax_percent} onChange={(e) => set("tax_percent", e.target.value)} data-testid="product-tax-input" className={inputCls} /></div>
          <div><L>Min Order Qty</L><input type="number" value={p.min_qty} onChange={(e) => set("min_qty", e.target.value)} data-testid="product-minqty-input" className={inputCls} /></div>
          <div><L>Max Order Qty</L><input type="number" value={p.max_qty} onChange={(e) => set("max_qty", e.target.value)} data-testid="product-maxqty-input" className={inputCls} /></div>
        </div>
      </div>

      {/* Variations */}
      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#113826]">Variations / Pack Sizes</h2>
          <button onClick={addVariation} data-testid="add-variation-btn" className="rounded-full bg-[#4A3728] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#5d4634]">+ Add Variation</button>
        </div>
        {p.variations.length === 0 && <p className="text-sm text-[#5C615E]">No variations. Add pack sizes like 250g, 500g, 1kg — each with its own price, SKU and stock.</p>}
        <div className="space-y-3" data-testid="variations-list">
          {p.variations.map((v, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-lg bg-[#F5F2EA] p-3 sm:grid-cols-7" data-testid={`variation-row-${i}`}>
              <div><L>Label</L><input value={v.label} onChange={(e) => setVar(i, "label", e.target.value)} placeholder="500g" data-testid={`variation-label-${i}`} className={inputCls} /></div>
              <div><L>Price ₹</L><input type="number" value={v.price} onChange={(e) => setVar(i, "price", e.target.value)} data-testid={`variation-price-${i}`} className={inputCls} /></div>
              <div><L>Sale ₹</L><input type="number" value={v.sale_price || ""} onChange={(e) => setVar(i, "sale_price", e.target.value)} data-testid={`variation-sale-${i}`} className={inputCls} /></div>
              <div><L>SKU</L><input value={v.sku || ""} onChange={(e) => setVar(i, "sku", e.target.value)} data-testid={`variation-sku-${i}`} className={inputCls} /></div>
              <div><L>Stock</L><input type="number" value={v.stock} onChange={(e) => setVar(i, "stock", e.target.value)} data-testid={`variation-stock-${i}`} className={inputCls} /></div>
              <div><L>Weight</L><input value={v.weight || ""} onChange={(e) => setVar(i, "weight", e.target.value)} placeholder="500g" className={inputCls} /></div>
              <div className="flex items-end">
                <button onClick={() => set("variations", p.variations.filter((_, j) => j !== i))} data-testid={`delete-variation-${i}`}
                  className="rounded-lg bg-[#8a2d2d]/10 p-2 text-[#8a2d2d]"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Specifications */}
      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#113826]">Specifications</h2>
          <button onClick={addSpec} data-testid="add-spec-btn" className="rounded-full bg-[#4A3728] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#5d4634]">+ Add Specification</button>
        </div>
        <div className="space-y-2">
          {p.specifications.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input value={s.key} onChange={(e) => setSpec(i, "key", e.target.value)} placeholder="e.g. Mushroom Variety" data-testid={`spec-key-${i}`} className={inputCls} />
              <input value={s.value} onChange={(e) => setSpec(i, "value", e.target.value)} placeholder="e.g. Oyster (Pleurotus)" data-testid={`spec-value-${i}`} className={inputCls} />
              <button onClick={() => set("specifications", p.specifications.filter((_, j) => j !== i))} className="shrink-0 rounded-lg bg-[#8a2d2d]/10 px-3 text-[#8a2d2d]"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>

      {/* SEO */}
      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-[#113826]">SEO</h2>
        <div className="grid gap-4">
          <div><L>URL Slug</L><input value={p.slug || ""} onChange={(e) => set("slug", e.target.value)} placeholder="auto-generated from name" data-testid="product-slug-input" className={inputCls} /></div>
          <div><L>SEO Title</L><input value={p.seo_title || ""} onChange={(e) => set("seo_title", e.target.value)} data-testid="product-seo-title-input" className={inputCls} /></div>
          <div><L>Meta Description</L><textarea value={p.seo_description || ""} onChange={(e) => set("seo_description", e.target.value)} rows={2} data-testid="product-seo-desc-input" className={inputCls} /></div>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2 pb-10">
        <button onClick={() => save("draft")} disabled={saving} className="rounded-full border border-[#4A3728] px-6 py-2.5 text-sm font-bold text-[#4A3728]">Save Draft</button>
        <button onClick={() => save("published")} disabled={saving} data-testid="publish-product-btn-bottom"
          className="rounded-full bg-[#113826] px-8 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">{saving ? "Saving…" : "Publish Product"}</button>
      </div>
    </div>
  );
}
