import { useLocation, Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { CheckCircle2, Printer } from "lucide-react";
import { api, imgUrl, inr } from "../lib/api";
import { useStore } from "../context/StoreContext";

const STATUS_STEPS = ["placed", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered"];
export const STATUS_LABELS = { placed: "Order Placed", confirmed: "Payment Confirmed", processing: "Processing", packed: "Packed", shipped: "Shipped", out_for_delivery: "Out for Delivery", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded" };

export const OrderTimeline = ({ order }) => {
  const currentIdx = STATUS_STEPS.indexOf(order.status);
  if (order.status === "cancelled" || order.status === "refunded") {
    return <p className="rounded-lg bg-[#8a2d2d]/10 px-4 py-3 text-sm font-bold text-[#8a2d2d]" data-testid="order-cancelled-label">{STATUS_LABELS[order.status]}</p>;
  }
  return (
    <div className="space-y-0" data-testid="order-timeline">
      {STATUS_STEPS.map((s, i) => {
        const done = i <= currentIdx;
        const event = order.timeline?.find((t) => t.status === s);
        return (
          <div key={s} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${done ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white text-[#5C615E]"}`}>{done ? "✓" : i + 1}</div>
              {i < STATUS_STEPS.length - 1 && <div className={`h-6 w-0.5 ${i < currentIdx ? "bg-[#113826]" : "bg-[#DCD7CB]"}`} />}
            </div>
            <div className="pb-2">
              <p className={`text-sm ${done ? "font-bold text-[#113826]" : "text-[#5C615E]"}`}>{STATUS_LABELS[s]}</p>
              {event && <p className="text-xs text-[#5C615E]">{new Date(event.at).toLocaleString("en-IN")}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const Invoice = ({ order, settings }) => (
  <div className="rounded-xl border border-[#DCD7CB] bg-white p-6 sm:p-8" id="invoice" data-testid="invoice">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EBE8DF] pb-4">
      <div className="flex items-start gap-3">
        {settings?.logo_url && <img src={imgUrl(settings.logo_url)} alt="" className="h-14 w-14 rounded-full object-contain" />}
        <div>
          <p className="font-serif text-2xl font-bold text-[#113826]">{settings?.brand_name || "SpawnCraft"}</p>
          <p className="text-xs text-[#5C615E]">{settings?.tagline}</p>
          {settings?.address && <p className="mt-1 text-xs text-[#5C615E]">{settings.address}</p>}
          {settings?.gstin && <p className="text-xs text-[#5C615E]">GSTIN: {settings.gstin}</p>}
        </div>
      </div>
      <div className="text-right text-sm">
        <p className="font-bold">INVOICE</p>
        <p data-testid="invoice-order-number">Order: {order.order_number}</p>
        <p className="text-xs text-[#5C615E]">{new Date(order.created_at).toLocaleDateString("en-IN")}</p>
      </div>
    </div>
    <div className="mt-4 text-sm">
      <p className="font-semibold">Bill To:</p>
      <p>{order.customer.name} · {order.customer.phone}</p>
      <p className="text-[#5C615E]">{order.customer.address}, {order.customer.city}, {order.customer.state} - {order.customer.pincode}</p>
    </div>
    <table className="mt-5 w-full text-sm">
      <thead><tr className="border-b border-[#DCD7CB] text-left text-xs uppercase text-[#5C615E]">
        <th className="py-2">Item</th><th>Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
      <tbody>
        {order.items.map((it, i) => (
          <tr key={i} className="border-b border-[#EBE8DF]">
            <td className="py-2">{it.product_name}{it.variation_label ? ` (${it.variation_label})` : ""}</td>
            <td>{it.qty}</td><td className="text-right">{inr(it.price)}</td><td className="text-right">{inr(it.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <div className="mt-4 ml-auto w-56 space-y-1 text-sm">
      <div className="flex justify-between"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
      {order.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{inr(order.discount)}</span></div>}
      {order.tax > 0 && <div className="flex justify-between"><span>Tax</span><span>{inr(order.tax)}</span></div>}
      <div className="flex justify-between"><span>Shipping</span><span>{order.shipping === 0 ? "FREE" : inr(order.shipping)}</span></div>
      <div className="flex justify-between border-t border-[#DCD7CB] pt-1 font-bold text-[#113826]"><span>Total</span><span>{inr(order.total)}</span></div>
      <p className="pt-1 text-xs text-[#5C615E]">Payment: {order.payment_method.toUpperCase()} ({order.payment_status})</p>
    </div>
  </div>
);

export default function OrderConfirmation() {
  const location = useLocation();
  const { id } = useParams();
  const { settings } = useStore();
  const [order, setOrder] = useState(location.state?.order || null);

  useEffect(() => {
    if (!order && id) api.get(`/my/orders/${id}`).then((r) => setOrder(r.data)).catch(() => {});
  }, [id]); // eslint-disable-line

  if (!order) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-serif text-3xl text-[#113826]">Order not found</h1>
      <Link to="/track" className="mt-4 inline-block text-sm font-bold text-[#113826] underline">Track your order</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6" data-testid="order-confirmation-page">
      <div className="no-print text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-[#113826]" />
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Order Confirmed!</h1>
        <p className="mt-2 text-sm text-[#5C615E]">Thank you for your order. Your Order ID is <span className="font-bold text-[#113826]" data-testid="confirmation-order-number">{order.order_number}</span>.</p>
        <p className="text-xs text-[#5C615E]">Save this ID with your phone number to track your order anytime.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button onClick={() => window.print()} data-testid="print-invoice-btn"
            className="inline-flex items-center gap-2 rounded-full border border-[#113826] px-6 py-2.5 text-sm font-bold text-[#113826] transition-colors hover:bg-[#113826] hover:text-white">
            <Printer className="h-4 w-4" /> Print / Download Invoice
          </button>
          <Link to={`/track?order=${order.order_number}&phone=${order.customer.phone}`} data-testid="track-order-link"
            className="rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Track Order</Link>
          <Link to="/shop" className="rounded-full border border-[#DCD7CB] px-6 py-2.5 text-sm font-semibold text-[#0F1A15]">Continue Shopping</Link>
        </div>
      </div>
      <div className="mt-8"><Invoice order={order} settings={settings} /></div>
    </div>
  );
}
