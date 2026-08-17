import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { api, apiError, imgUrl, inr } from "../lib/api";
import { toast } from "sonner";

const FIELDS = [
  ["name", "Full Name", true], ["phone", "Mobile Number", true], ["email", "Email", false],
  ["address", "Address", true], ["city", "City", true], ["state", "State", true],
  ["pincode", "PIN Code", true], ["landmark", "Landmark (optional)", false],
];

export default function Checkout() {
  const { cart, subtotal, settings, clearCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "", email: user?.email || "", address: "", city: "", state: "", pincode: "", landmark: "" });
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [placing, setPlacing] = useState(false);

  const discount = coupon?.discount || 0;
  const shipping = subtotal - discount >= (settings.free_shipping_threshold || 999) ? 0 : settings.shipping_charge || 0;
  const total = subtotal - discount + shipping;

  if (cart.length === 0) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-serif text-3xl text-[#113826]">Nothing to checkout</h1>
      <Link to="/shop" className="mt-5 inline-block rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white">Shop Now</Link>
    </div>
  );

  const applyCoupon = async () => {
    try {
      const { data } = await api.post("/coupons/validate", { code: couponCode, subtotal });
      setCoupon(data);
      toast.success(`Coupon applied: ${inr(data.discount)} off`);
    } catch (e) { setCoupon(null); toast.error(apiError(e)); }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setPlacing(true);
    try {
      const { data } = await api.post("/orders", {
        customer: form,
        items: cart.map((c) => ({ product_id: c.product_id, variation_id: c.variation_id, qty: c.qty })),
        coupon_code: coupon?.code || "",
        payment_method: "cod",
      });
      clearCart();
      navigate("/order-confirmation", { state: { order: data } });
    } catch (err) { toast.error(apiError(err)); } finally { setPlacing(false); }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" data-testid="checkout-page">
      <h1 className="mb-8 font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Checkout</h1>
      {!user && (
        <div className="mb-6 rounded-xl border border-[#DCD7CB] bg-[#EBE8DF] px-5 py-3 text-sm" data-testid="guest-checkout-note">
          Checking out as guest. <Link to="/auth" className="font-bold text-[#113826] underline">Login</Link> to track orders easily.
        </div>
      )}
      <form onSubmit={placeOrder} className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-[#DCD7CB] bg-white p-6">
            <h2 className="mb-4 font-serif text-xl font-semibold text-[#113826]">Delivery Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map(([key, label, required]) => (
                <div key={key} className={key === "address" ? "sm:col-span-2" : ""}>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5C615E]">{label}</label>
                  <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required={required}
                    data-testid={`checkout-${key}-input`}
                    className="w-full rounded-lg border border-[#DCD7CB] px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#113826]" />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-6">
            <h2 className="mb-3 font-serif text-xl font-semibold text-[#113826]">Payment Method</h2>
            <label className="flex items-center gap-3 rounded-lg border border-[#113826] bg-[#F5F2EA] px-4 py-3" data-testid="payment-cod-option">
              <input type="radio" checked readOnly />
              <div>
                <p className="text-sm font-bold text-[#113826]">Cash on Delivery (COD)</p>
                <p className="text-xs text-[#5C615E]">Pay when your order arrives. Online payments (UPI/Cards) coming soon.</p>
              </div>
            </label>
          </div>
        </div>

        <div>
          <div className="sticky top-24 rounded-xl border border-[#DCD7CB] bg-white p-6" data-testid="checkout-summary">
            <h2 className="font-serif text-xl font-semibold text-[#113826]">Order Summary</h2>
            <div className="mt-4 max-h-56 space-y-3 overflow-y-auto">
              {cart.map((c, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <img src={imgUrl(c.image)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-medium">{c.name}</p>
                    <p className="text-xs text-[#5C615E]">{c.variation_label} × {c.qty}</p>
                  </div>
                  <span className="font-semibold">{inr(c.price * c.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Coupon code"
                data-testid="coupon-input" className="w-full rounded-lg border border-[#DCD7CB] px-3 py-2 text-sm uppercase outline-none focus:border-[#113826]" />
              <button type="button" onClick={applyCoupon} data-testid="apply-coupon-btn"
                className="rounded-lg bg-[#4A3728] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#5d4634]">Apply</button>
            </div>
            <div className="mt-4 space-y-2 border-t border-[#EBE8DF] pt-3 text-sm">
              <div className="flex justify-between"><span className="text-[#5C615E]">Subtotal</span><span>{inr(subtotal)}</span></div>
              {discount > 0 && <div className="flex justify-between text-[#113826]"><span>Coupon ({coupon.code})</span><span data-testid="checkout-discount">-{inr(discount)}</span></div>}
              <div className="flex justify-between"><span className="text-[#5C615E]">Shipping</span><span>{shipping === 0 ? "FREE" : inr(shipping)}</span></div>
              <div className="flex justify-between border-t border-[#EBE8DF] pt-2 text-lg font-bold text-[#113826]">
                <span>Total</span><span data-testid="checkout-total">{inr(total)}</span>
              </div>
            </div>
            <button type="submit" disabled={placing} data-testid="place-order-btn"
              className="mt-5 w-full rounded-full bg-[#113826] py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35] disabled:opacity-50">
              {placing ? "Placing Order…" : `Place Order (COD) · ${inr(total)}`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
