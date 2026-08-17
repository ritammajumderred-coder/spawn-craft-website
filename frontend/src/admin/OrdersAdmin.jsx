import { useState, useEffect } from "react";
import { api, apiError, inr } from "../lib/api";
import { STATUS_LABELS, Invoice } from "../pages/OrderConfirmation";
import { useStore } from "../context/StoreContext";
import { toast } from "sonner";

const STATUSES = ["placed", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "refunded"];
const inputCls = "rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none focus:border-[#113826]";

export default function OrdersAdmin() {
  const { settings } = useStore();
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [filters, setFilters] = useState({ status: "", search: "", page: 1 });
  const [selected, setSelected] = useState(null);
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");

  const load = () => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    api.get(`/admin/orders?${qs}`).then((r) => setData(r.data));
  };
  useEffect(load, [filters]); // eslint-disable-line

  const open = (o) => { setSelected(o); setCourier(o.courier || ""); setTracking(o.tracking_number || ""); };

  const update = async (body) => {
    try {
      const { data: updated } = await api.put(`/admin/orders/${selected.id}`, body);
      setSelected(updated);
      toast.success("Order updated");
      load();
    } catch (e) { toast.error(apiError(e)); }
  };

  return (
    <div data-testid="admin-orders-page">
      <h1 className="font-serif text-2xl font-semibold text-[#113826]">Orders ({data.total})</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <input placeholder="Search order # / customer…" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          data-testid="admin-order-search" className={`${inputCls} w-56`} />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })} data-testid="admin-order-status-filter" className={inputCls}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCD7CB] bg-white">
        <table className="w-full min-w-[700px] text-sm">
          <thead><tr className="border-b border-[#EBE8DF] text-left text-xs uppercase text-[#5C615E]">
            <th className="p-3">Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
          <tbody data-testid="admin-orders-table">
            {data.items.map((o) => (
              <tr key={o.id} onClick={() => open(o)} className="cursor-pointer border-b border-[#EBE8DF] transition-colors hover:bg-[#F5F2EA]" data-testid={`admin-order-row-${o.order_number}`}>
                <td className="p-3"><p className="font-bold text-[#113826]">{o.order_number}</p><p className="text-xs text-[#5C615E]">{new Date(o.created_at).toLocaleString("en-IN")}</p></td>
                <td>{o.customer.name}<p className="text-xs text-[#5C615E]">{o.customer.phone}</p></td>
                <td>{o.items.length}</td>
                <td className="font-semibold">{inr(o.total)}</td>
                <td className="text-xs">{o.payment_method.toUpperCase()} · {o.payment_status}</td>
                <td><span className="rounded-full bg-[#EBE8DF] px-2.5 py-1 text-xs font-bold text-[#113826]">{STATUS_LABELS[o.status]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.items.length === 0 && <p className="py-14 text-center text-sm text-[#5C615E]">No orders found.</p>}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="h-full w-full max-w-xl overflow-y-auto bg-[#F5F2EA] p-5" onClick={(e) => e.stopPropagation()} data-testid="order-detail-drawer">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#113826]">Order {selected.order_number}</h2>
              <button onClick={() => setSelected(null)} data-testid="close-order-drawer" className="rounded-full bg-white px-3 py-1 text-sm font-bold">✕</button>
            </div>
            <div className="mt-4 rounded-xl border border-[#DCD7CB] bg-white p-4">
              <p className="text-xs font-bold uppercase text-[#5C615E]">Update Status</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => update({ status: s })} data-testid={`set-status-${s}`}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${selected.status === s ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white hover:border-[#113826]"}`}>
                    {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <input value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="Courier name" data-testid="courier-input" className={inputCls} />
                <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Tracking number" data-testid="tracking-input" className={inputCls} />
              </div>
              <div className="mt-2 flex gap-2">
                <button onClick={() => update({ courier, tracking_number: tracking })} data-testid="save-tracking-btn"
                  className="rounded-full bg-[#4A3728] px-5 py-2 text-xs font-bold text-white">Save Courier / Tracking</button>
                <button onClick={() => window.print()} data-testid="admin-print-invoice-btn"
                  className="rounded-full border border-[#113826] px-5 py-2 text-xs font-bold text-[#113826]">Print Invoice</button>
                {selected.customer.phone && (
                  <a href={`tel:${selected.customer.phone}`} className="rounded-full border border-[#DCD7CB] px-5 py-2 text-xs font-bold">Call Customer</a>
                )}
              </div>
            </div>
            <div className="mt-4"><Invoice order={selected} settings={settings} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
