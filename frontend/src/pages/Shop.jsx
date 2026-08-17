import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { api } from "../lib/api";
import { ProductCard } from "../components/ProductCard";

const SORTS = [["newest", "Newest"], ["popular", "Popular"], ["rating", "Best Rated"], ["price_asc", "Price: Low to High"], ["price_desc", "Price: High to Low"]];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const get = (k, d = "") => params.get(k) || d;

  useEffect(() => { api.get("/categories").then((r) => setCats(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    document.title = "Shop | SpawnCraft";
    setLoading(true);
    const qs = new URLSearchParams();
    ["search", "category", "sort", "min_price", "max_price", "page"].forEach((k) => { if (get(k)) qs.set(k, get(k)); });
    if (get("in_stock")) qs.set("in_stock", "true");
    if (get("on_sale")) qs.set("on_sale", "true");
    api.get(`/products?${qs.toString()}`).then((r) => setData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [params]); // eslint-disable-line

  const update = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    next.delete("page");
    setParams(next);
  };

  const activeCat = cats.find((c) => c.slug === get("category"));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" data-testid="shop-page">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A3728]">Catalogue</p>
        <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">{activeCat ? activeCat.name : get("search") ? `Results for "${get("search")}"` : "All Products"}</h1>
        {activeCat?.description && <p className="mt-2 max-w-2xl text-sm text-[#5C615E]">{activeCat.description}</p>}
      </div>

      <div className="flex gap-8">
        {/* Sidebar filters */}
        <aside className={`${filtersOpen ? "block" : "hidden"} w-full shrink-0 lg:block lg:w-60`} data-testid="shop-filters">
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-5">
            <h3 className="mb-3 font-semibold text-[#113826]">Categories</h3>
            <button onClick={() => update("category", "")} data-testid="filter-cat-all"
              className={`block w-full text-left text-sm py-1 ${!get("category") ? "font-bold text-[#113826]" : "text-[#5C615E]"}`}>All</button>
            {cats.map((c) => (
              <button key={c.id} onClick={() => update("category", c.slug)} data-testid={`filter-cat-${c.slug}`}
                className={`block w-full py-1 text-left text-sm transition-colors ${get("category") === c.slug ? "font-bold text-[#113826]" : "text-[#5C615E] hover:text-[#113826]"}`}>
                {c.name} ({c.product_count})
              </button>
            ))}
            <h3 className="mb-2 mt-6 font-semibold text-[#113826]">Price</h3>
            <div className="flex gap-2">
              <input type="number" placeholder="Min" defaultValue={get("min_price")} data-testid="filter-min-price"
                onBlur={(e) => update("min_price", e.target.value)}
                className="w-full rounded-lg border border-[#DCD7CB] px-2 py-1.5 text-sm outline-none focus:border-[#113826]" />
              <input type="number" placeholder="Max" defaultValue={get("max_price")} data-testid="filter-max-price"
                onBlur={(e) => update("max_price", e.target.value)}
                className="w-full rounded-lg border border-[#DCD7CB] px-2 py-1.5 text-sm outline-none focus:border-[#113826]" />
            </div>
            <h3 className="mb-2 mt-6 font-semibold text-[#113826]">Availability</h3>
            <label className="flex items-center gap-2 text-sm text-[#5C615E]">
              <input type="checkbox" checked={!!get("in_stock")} onChange={(e) => update("in_stock", e.target.checked ? "1" : "")} data-testid="filter-in-stock" />
              In stock only
            </label>
            <label className="mt-1.5 flex items-center gap-2 text-sm text-[#5C615E]">
              <input type="checkbox" checked={!!get("on_sale")} onChange={(e) => update("on_sale", e.target.checked ? "1" : "")} data-testid="filter-on-sale" />
              On sale
            </label>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <button onClick={() => setFiltersOpen(!filtersOpen)} data-testid="toggle-filters-btn"
              className="flex items-center gap-2 rounded-full border border-[#DCD7CB] bg-white px-4 py-2 text-sm font-medium lg:hidden">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
            <p className="hidden text-sm text-[#5C615E] lg:block" data-testid="results-count">{data.total} products</p>
            <select value={get("sort", "newest")} onChange={(e) => update("sort", e.target.value)} data-testid="sort-select"
              className="rounded-full border border-[#DCD7CB] bg-white px-4 py-2 text-sm outline-none">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{[...Array(6)].map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-[#EBE8DF]" />)}</div>
          ) : data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DCD7CB] bg-white py-20 text-center" data-testid="no-products-state">
              <p className="font-serif text-2xl text-[#113826]">No products found</p>
              <p className="mt-2 text-sm text-[#5C615E]">Try changing your search or filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3" data-testid="products-grid">
              {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {data.pages > 1 && (
            <div className="mt-8 flex justify-center gap-2" data-testid="pagination">
              {[...Array(data.pages)].map((_, i) => (
                <button key={i} onClick={() => { const n = new URLSearchParams(params); n.set("page", i + 1); setParams(n); }}
                  className={`h-9 w-9 rounded-full text-sm font-semibold transition-colors ${Number(get("page", "1")) === i + 1 ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white text-[#113826]"}`}>
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
