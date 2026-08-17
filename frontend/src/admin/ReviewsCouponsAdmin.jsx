import { useState, useEffect } from "react";
import { api, apiError, inr, imgUrl } from "../lib/api";
import { Stars } from "../components/Shared";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

const inputCls = "w-full rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none focus:border-[#113826]";

export default function ReviewsCouponsAdmin() {
  const [tab, setTab] = useState("reviews");
  return (
    <div data-testid="admin-reviews-page">
      <div className="flex gap-2">
        {[["reviews", "Reviews"], ["coupons", "Coupons"], ["customers", "Customers"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} data-testid={`tab-${k}`}
            className={`rounded-full px-5 py-2 text-sm font-bold transition-colors ${tab === k ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white"}`}>{l}</button>
        ))}
      </div>
      {tab === "reviews" && <Reviews />}
      {tab === "coupons" && <Coupons />}
      {tab === "customers" && <Customers />}
    </div>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState("");
  const load = () => { api.get(`/admin/reviews${status ? `?status=${status}` : ""}`).then((r) => setReviews(r.data)); };
  useEffect(load, [status]); // eslint-disable-line
  const act = async (r, body) => {
    try { await api.put(`/admin/reviews/${r.id}`, body); toast.success("Updated"); load(); } catch (e) { toast.error(apiError(e)); }
  };
  const remove = async (r) => {
    if (!window.confirm("Delete this review?")) return;
    await api.delete(`/admin/reviews/${r.id}`); load();
  };
  return (
    <div className="mt-4">
      <select value={status} onChange={(e) => setStatus(e.target.value)} data-testid="review-status-filter" className="rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm">
        <option value="">All</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
      </select>
      <div className="mt-3 space-y-3" data-testid="admin-reviews-list">
        {reviews.length === 0 && <p className="rounded-xl border border-dashed border-[#DCD7CB] bg-white py-12 text-center text-sm text-[#5C615E]">No reviews.</p>}
        {reviews.map((r) => (
          <div key={r.id} className="rounded-xl border border-[#DCD7CB] bg-white p-4" data-testid={`review-row-${r.id}`}>
            <div className="flex flex-wrap items-center gap-2">
              <Stars rating={r.rating} />
              <span className="text-sm font-bold">{r.user_name}</span>
              <span className="text-xs text-[#5C615E]">on {r.product_name}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === "approved" ? "bg-[#113826] text-white" : r.status === "pending" ? "bg-[#b8860b]/20 text-[#8a6508]" : "bg-[#8a2d2d]/10 text-[#8a2d2d]"}`}>{r.status}</span>
              {r.verified_purchase && <span className="text-[10px] font-bold text-[#113826]">✓ Verified</span>}
            </div>
            {r.title && <p className="mt-1 text-sm font-semibold">{r.title}</p>}
            <p className="mt-1 text-sm text-[#5C615E]">{r.comment}</p>
            {r.images?.length > 0 && (
              <div className="mt-2 flex gap-2">
                {r.images.map((u, i) => (
                  <a key={i} href={imgUrl(u)} target="_blank" rel="noopener noreferrer">
                    <img src={imgUrl(u)} alt="Customer upload" className="h-14 w-14 rounded-lg border border-[#DCD7CB] object-cover" />
                  </a>
                ))}
              </div>
            )}
            <div className="mt-2 flex gap-2">
              <button onClick={() => act(r, { status: "approved" })} data-testid={`approve-review-${r.id}`} className="rounded-full bg-[#113826] px-4 py-1.5 text-xs font-bold text-white">Approve</button>
              <button onClick={() => act(r, { status: "rejected" })} data-testid={`reject-review-${r.id}`} className="rounded-full border border-[#8a2d2d] px-4 py-1.5 text-xs font-bold text-[#8a2d2d]">Reject</button>
              <button onClick={() => act(r, { featured: !r.featured })} className="rounded-full border border-[#4A3728] px-4 py-1.5 text-xs font-bold text-[#4A3728]">{r.featured ? "Unfeature" : "Feature"}</button>
              <button onClick={() => remove(r)} data-testid={`delete-review-${r.id}`} className="rounded-full bg-[#8a2d2d]/10 px-3 py-1.5 text-[#8a2d2d]"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: "", type: "percent", value: "", min_order: "", usage_limit: "", expires_at: "" });
  const load = () => api.get("/admin/coupons").then((r) => setCoupons(r.data));
  useEffect(() => { load(); }, []);
  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/coupons", { ...form, value: parseFloat(form.value) || 0, min_order: parseFloat(form.min_order) || 0,
        usage_limit: form.usage_limit ? parseInt(form.usage_limit) : null, expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null });
      toast.success("Coupon created");
      setForm({ code: "", type: "percent", value: "", min_order: "", usage_limit: "", expires_at: "" });
      load();
    } catch (err) { toast.error(apiError(err)); }
  };
  const toggle = async (c) => { await api.put(`/admin/coupons/${c.id}`, { active: !c.active }); load(); };
  const remove = async (c) => { if (window.confirm(`Delete coupon ${c.code}?`)) { await api.delete(`/admin/coupons/${c.id}`); load(); } };
  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-2">
      <form onSubmit={create} className="rounded-xl border border-[#DCD7CB] bg-white p-5" data-testid="coupon-form">
        <h2 className="mb-3 text-sm font-bold uppercase text-[#113826]">Create Coupon</h2>
        <div className="grid grid-cols-2 gap-3">
          <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="CODE *" required data-testid="coupon-code-input" className={inputCls} />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} data-testid="coupon-type-select" className={inputCls}>
            <option value="percent">Percentage %</option><option value="fixed">Fixed ₹</option>
          </select>
          <input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="Value *" required data-testid="coupon-value-input" className={inputCls} />
          <input type="number" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} placeholder="Min order ₹" data-testid="coupon-minorder-input" className={inputCls} />
          <input type="number" value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} placeholder="Usage limit" className={inputCls} />
          <input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} data-testid="coupon-expiry-input" className={inputCls} />
        </div>
        <button type="submit" data-testid="coupon-create-btn" className="mt-4 rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Create Coupon</button>
      </form>
      <div className="space-y-2" data-testid="coupons-list">
        {coupons.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-xl border border-[#DCD7CB] bg-white p-4" data-testid={`coupon-row-${c.code}`}>
            <div>
              <p className="font-mono font-bold text-[#113826]">{c.code}</p>
              <p className="text-xs text-[#5C615E]">{c.type === "percent" ? `${c.value}% off` : `${inr(c.value)} off`} · min {inr(c.min_order)} · used {c.used_count}{c.usage_limit ? `/${c.usage_limit}` : ""}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => toggle(c)} className={`rounded-full px-4 py-1.5 text-xs font-bold ${c.active ? "bg-[#113826] text-white" : "border border-[#DCD7CB]"}`}>{c.active ? "Active" : "Inactive"}</button>
              <button onClick={() => remove(c)} className="rounded-full bg-[#8a2d2d]/10 px-3 py-1.5 text-[#8a2d2d]"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Customers() {
  const [customers, setCustomers] = useState([]);
  useEffect(() => { api.get("/admin/customers").then((r) => setCustomers(r.data)); }, []);
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCD7CB] bg-white" data-testid="admin-customers-table">
      <table className="w-full min-w-[500px] text-sm">
        <thead><tr className="border-b border-[#EBE8DF] text-left text-xs uppercase text-[#5C615E]"><th className="p-3">Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Joined</th></tr></thead>
        <tbody>
          {customers.map((u) => (
            <tr key={u.id} className="border-b border-[#EBE8DF]">
              <td className="p-3 font-semibold">{u.name}</td><td>{u.email}</td><td>{u.phone || "—"}</td>
              <td>{u.order_count}</td><td className="text-xs text-[#5C615E]">{new Date(u.created_at).toLocaleDateString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {customers.length === 0 && <p className="py-12 text-center text-sm text-[#5C615E]">No customers yet.</p>}
    </div>
  );
}
