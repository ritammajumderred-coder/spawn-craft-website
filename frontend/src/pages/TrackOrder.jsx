import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { api, apiError, inr } from "../lib/api";
import { OrderTimeline, Invoice, STATUS_LABELS } from "./OrderConfirmation";
import { useStore } from "../context/StoreContext";
import { toast } from "sonner";

export default function TrackOrder() {
  const [params] = useSearchParams();
  const { settings } = useStore();
  const [orderNumber, setOrderNumber] = useState(params.get("order") || "");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const track = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/track?order_number=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`);
      setOrder(data);
    } catch (err) { setOrder(null); toast.error(apiError(err)); } finally { setLoading(false); }
  };

  useEffect(() => { if (params.get("order") && params.get("phone")) track(); }, []); // eslint-disable-line

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6" data-testid="track-order-page">
      <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Track Your Order</h1>
      <form onSubmit={track} className="mt-6 flex flex-wrap gap-3">
        <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} placeholder="Order ID (e.g. SC2606011234)" required
          data-testid="track-order-input" className="w-full rounded-full border border-[#DCD7CB] bg-white px-5 py-3 text-sm outline-none focus:border-[#113826] sm:w-64" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" required
          data-testid="track-phone-input" className="w-full rounded-full border border-[#DCD7CB] bg-white px-5 py-3 text-sm outline-none focus:border-[#113826] sm:w-48" />
        <button type="submit" disabled={loading} data-testid="track-submit-btn"
          className="rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35] disabled:opacity-50">
          {loading ? "Searching…" : "Track"}
        </button>
      </form>

      {order && (
        <div className="mt-10 grid gap-8 md:grid-cols-2" data-testid="track-result">
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-6">
            <h2 className="mb-4 font-serif text-xl font-semibold text-[#113826]">Status: {STATUS_LABELS[order.status]}</h2>
            <OrderTimeline order={order} />
            {order.tracking_number && (
              <div className="mt-4 rounded-lg bg-[#EBE8DF] px-4 py-3 text-sm">
                <p><span className="font-semibold">Courier:</span> {order.courier || "—"}</p>
                <p data-testid="tracking-number"><span className="font-semibold">Tracking #:</span> {order.tracking_number}</p>
              </div>
            )}
          </div>
          <div>
            <div className="rounded-xl border border-[#DCD7CB] bg-white p-6 text-sm">
              <p className="font-serif text-xl font-semibold text-[#113826]">Order {order.order_number}</p>
              <p className="mt-1 text-xs text-[#5C615E]">Placed on {new Date(order.created_at).toLocaleString("en-IN")}</p>
              <div className="mt-3 space-y-1.5">
                {order.items.map((it, i) => (
                  <div key={i} className="flex justify-between"><span>{it.product_name} {it.variation_label && `(${it.variation_label})`} × {it.qty}</span><span>{inr(it.total)}</span></div>
                ))}
              </div>
              <div className="mt-3 flex justify-between border-t border-[#EBE8DF] pt-2 font-bold text-[#113826]"><span>Total</span><span>{inr(order.total)}</span></div>
              <p className="mt-1 text-xs text-[#5C615E]">Payment: {order.payment_method.toUpperCase()} · {order.payment_status}</p>
            </div>
          </div>
          <div className="md:col-span-2"><Invoice order={order} settings={settings} /></div>
        </div>
      )}
    </div>
  );
}
