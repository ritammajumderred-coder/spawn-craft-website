import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { api, inr } from "../lib/api";

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get("/admin/dashboard").then((r) => setD(r.data)).catch(() => {}); }, []);
  if (!d) return <div className="animate-pulse space-y-4"><div className="h-24 rounded-xl bg-[#EBE8DF]" /><div className="h-64 rounded-xl bg-[#EBE8DF]" /></div>;

  const stats = [
    ["Total Sales", inr(d.total_sales)], ["Today's Sales", inr(d.today_sales)], ["Monthly Sales", inr(d.month_sales)],
    ["Total Orders", d.total_orders], ["Pending Orders", d.pending_orders], ["Customers", d.customers],
    ["Products", d.products], ["Pending Reviews", d.pending_reviews], ["New Wholesale Enquiries", d.wholesale_enquiries],
  ];

  return (
    <div data-testid="admin-dashboard">
      <h1 className="font-serif text-2xl font-semibold text-[#113826]">Dashboard</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" data-testid="dashboard-stats">
        {stats.map(([label, val]) => (
          <div key={label} className="rounded-xl border border-[#DCD7CB] bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5C615E]">{label}</p>
            <p className="mt-1 text-xl font-bold text-[#113826]">{val}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#DCD7CB] bg-white p-4">
          <p className="mb-3 text-sm font-bold text-[#113826]">Sales — Last 30 Days</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={d.sales_series}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={5} />
              <YAxis tick={{ fontSize: 10 }} width={45} />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#113826" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border border-[#DCD7CB] bg-white p-4">
          <p className="mb-3 text-sm font-bold text-[#113826]">Orders — Last 30 Days</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={d.sales_series}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={5} />
              <YAxis tick={{ fontSize: 10 }} width={30} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="orders" fill="#4A3728" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#DCD7CB] bg-white p-4" data-testid="low-stock-panel">
          <p className="mb-3 text-sm font-bold text-[#113826]">Low Stock Alerts</p>
          {d.low_stock.length === 0 ? <p className="text-sm text-[#5C615E]">All stock levels healthy.</p> : (
            <div className="space-y-2">
              {d.low_stock.map((l, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-[#F5F2EA] px-3 py-2 text-sm">
                  <span>{l.product} <span className="text-[#5C615E]">({l.variation})</span></span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${l.stock === 0 ? "bg-[#8a2d2d] text-white" : "bg-[#b8860b]/20 text-[#8a6508]"}`}>
                    {l.stock === 0 ? "Out of Stock" : `${l.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-xl border border-[#DCD7CB] bg-white p-4">
          <p className="mb-3 text-sm font-bold text-[#113826]">Top Products (by qty sold)</p>
          {d.top_products.length === 0 ? <p className="text-sm text-[#5C615E]">No sales yet.</p> : (
            <div className="space-y-2">
              {d.top_products.map((t, i) => (
                <div key={i} className="flex justify-between rounded-lg bg-[#F5F2EA] px-3 py-2 text-sm">
                  <span>{t.name}</span><span className="font-bold text-[#113826]">{t.qty} sold</span>
                </div>
              ))}
            </div>
          )}
          <Link to="/admin/products/new" data-testid="dashboard-add-product-btn"
            className="mt-4 inline-block rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">+ Add New Product</Link>
        </div>
      </div>
    </div>
  );
}
