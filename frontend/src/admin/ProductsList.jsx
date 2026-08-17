import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Copy, Pencil, Trash2, Eye, Download, Upload } from "lucide-react";
import { api, apiError, imgUrl, inr, BACKEND_URL } from "../lib/api";
import { toast } from "sonner";

const STATUSES = ["draft", "published", "hidden", "out_of_stock", "archived"];
const badge = { published: "bg-[#113826] text-white", draft: "bg-[#DCD7CB] text-[#4A3728]", hidden: "bg-[#5C615E] text-white", out_of_stock: "bg-[#b8860b] text-white", archived: "bg-[#8a2d2d] text-white" };

export default function ProductsList() {
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [cats, setCats] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", status: "", stock: "", page: 1 });
  const importRef = useRef(null);

  const load = () => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    api.get(`/admin/products?${qs}`).then((r) => setData(r.data)).catch((e) => toast.error(apiError(e)));
  };
  useEffect(load, [filters]); // eslint-disable-line
  useEffect(() => { api.get("/admin/categories").then((r) => setCats(r.data)); }, []);

  const setStatus = async (p, status) => {
    try { await api.put(`/admin/products/${p.id}`, { status }); toast.success(`${p.name} → ${status}`); load(); }
    catch (e) { toast.error(apiError(e)); }
  };
  const duplicate = async (p) => {
    try { await api.post(`/admin/products/${p.id}/duplicate`); toast.success("Product duplicated as draft"); load(); }
    catch (e) { toast.error(apiError(e)); }
  };
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}" permanently? Consider archiving instead.`)) return;
    try { await api.delete(`/admin/products/${p.id}`); toast.success("Product deleted"); load(); }
    catch (e) { toast.error(apiError(e)); }
  };
  const doImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      const { data: res } = await api.post("/admin/products/import", fd);
      toast.success(`Import done: ${res.updated} updated, ${res.created} created`);
      load();
    } catch (err) { toast.error(apiError(err)); }
    e.target.value = "";
  };

  const inputCls = "rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none focus:border-[#113826]";

  return (
    <div data-testid="admin-products-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-semibold text-[#113826]">Products ({data.total})</h1>
        <div className="flex flex-wrap gap-2">
          <a href={`${BACKEND_URL}/api/admin/products/export`} data-testid="export-csv-btn"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#4A3728] px-4 py-2 text-xs font-bold text-[#4A3728]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
          <input ref={importRef} type="file" accept=".csv" hidden onChange={doImport} data-testid="import-csv-input" />
          <button onClick={() => importRef.current?.click()} data-testid="import-csv-btn"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#4A3728] px-4 py-2 text-xs font-bold text-[#4A3728]">
            <Upload className="h-3.5 w-3.5" /> Import CSV
          </button>
          <Link to="/admin/products/new" data-testid="add-product-btn"
            className="rounded-full bg-[#113826] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">+ Add New Product</Link>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input placeholder="Search name / SKU…" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          data-testid="admin-product-search" className={`${inputCls} w-52`} />
        <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })} data-testid="admin-filter-category" className={inputCls}>
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })} data-testid="admin-filter-status" className={inputCls}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.stock} onChange={(e) => setFilters({ ...filters, stock: e.target.value, page: 1 })} data-testid="admin-filter-stock" className={inputCls}>
          <option value="">All stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCD7CB] bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="border-b border-[#EBE8DF] text-left text-xs uppercase text-[#5C615E]">
            <th className="p-3">Product</th><th>SKU</th><th>Price</th><th>Stock</th><th>Status</th><th className="text-right pr-3">Actions</th></tr></thead>
          <tbody data-testid="admin-products-table">
            {data.items.map((p) => {
              const stock = (p.variations || []).reduce((s, v) => s + (v.stock || 0), 0);
              return (
                <tr key={p.id} className="border-b border-[#EBE8DF]" data-testid={`admin-product-row-${p.slug}`}>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <img src={imgUrl(p.images?.[0]?.url)} alt="" className="h-10 w-10 rounded-lg bg-[#EBE8DF] object-cover" />
                      <div>
                        <p className="font-semibold">{p.name} {p.is_demo && <span className="rounded bg-[#EBE8DF] px-1.5 text-[10px] font-bold text-[#4A3728]">DEMO</span>}</p>
                        <p className="text-xs text-[#5C615E]">{p.variations?.length || 0} variations</p>
                      </div>
                    </div>
                  </td>
                  <td>{p.sku}</td>
                  <td>{inr(p.sale_price || p.regular_price)}</td>
                  <td className={stock === 0 ? "font-bold text-[#8a2d2d]" : ""}>{stock}</td>
                  <td>
                    <select value={p.status} onChange={(e) => setStatus(p, e.target.value)} data-testid={`status-select-${p.slug}`}
                      className={`rounded-full px-2 py-1 text-xs font-bold ${badge[p.status] || ""}`}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="pr-3">
                    <div className="flex justify-end gap-1">
                      <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer" title="Preview" data-testid={`preview-btn-${p.slug}`}
                        className="rounded p-1.5 text-[#5C615E] transition-colors hover:bg-[#F5F2EA]"><Eye className="h-4 w-4" /></a>
                      <Link to={`/admin/products/${p.id}`} title="Edit" data-testid={`edit-btn-${p.slug}`}
                        className="rounded p-1.5 text-[#113826] transition-colors hover:bg-[#F5F2EA]"><Pencil className="h-4 w-4" /></Link>
                      <button onClick={() => duplicate(p)} title="Duplicate" data-testid={`duplicate-btn-${p.slug}`}
                        className="rounded p-1.5 text-[#4A3728] transition-colors hover:bg-[#F5F2EA]"><Copy className="h-4 w-4" /></button>
                      <button onClick={() => remove(p)} title="Delete" data-testid={`delete-btn-${p.slug}`}
                        className="rounded p-1.5 text-[#8a2d2d] transition-colors hover:bg-[#F5F2EA]"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {data.pages > 1 && (
        <div className="mt-4 flex gap-2">
          {[...Array(data.pages)].map((_, i) => (
            <button key={i} onClick={() => setFilters({ ...filters, page: i + 1 })}
              className={`h-8 w-8 rounded-full text-xs font-bold ${filters.page === i + 1 ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white"}`}>{i + 1}</button>
          ))}
        </div>
      )}
    </div>
  );
}
