import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { imgUrl, inr } from "../lib/api";

export default function CartPage() {
  const { cart, updateQty, removeFromCart, subtotal, settings } = useStore();
  const navigate = useNavigate();
  const freeThreshold = settings.free_shipping_threshold || 0;
  const shipping = subtotal >= freeThreshold ? 0 : settings.shipping_charge || 0;

  if (cart.length === 0) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center" data-testid="empty-cart-state">
      <ShoppingBag className="mx-auto h-14 w-14 text-[#DCD7CB]" />
      <h1 className="mt-4 font-serif text-3xl font-semibold text-[#113826]">Your cart is empty</h1>
      <p className="mt-2 text-sm text-[#5C615E]">Explore our spawn and seeds to get growing.</p>
      <Link to="/shop" data-testid="empty-cart-shop-btn" className="mt-6 inline-block rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Shop Now</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" data-testid="cart-page">
      <h1 className="mb-8 font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Shopping Cart</h1>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2" data-testid="cart-items">
          {cart.map((item, i) => (
            <div key={i} className="flex gap-4 rounded-xl border border-[#DCD7CB] bg-white p-4" data-testid={`cart-item-${i}`}>
              <Link to={`/products/${item.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#EBE8DF]">
                <img src={imgUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/products/${item.slug}`} className="font-semibold text-[#0F1A15] hover:text-[#113826]">{item.name}</Link>
                {item.variation_label && <p className="text-xs text-[#5C615E]">Pack: {item.variation_label}</p>}
                <p className="mt-1 text-sm font-bold text-[#113826]">{inr(item.price)}</p>
              </div>
              <div className="flex flex-col items-end justify-between">
                <button onClick={() => removeFromCart(i)} data-testid={`cart-remove-btn-${i}`} aria-label="Remove"
                  className="text-[#5C615E] transition-colors hover:text-[#8a2d2d]"><Trash2 className="h-4 w-4" /></button>
                <div className="flex items-center rounded-full border border-[#DCD7CB]">
                  <button onClick={() => updateQty(i, item.qty - 1)} className="p-1.5" data-testid={`cart-qty-dec-${i}`}><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-7 text-center text-sm font-bold">{item.qty}</span>
                  <button onClick={() => updateQty(i, item.qty + 1)} className="p-1.5" data-testid={`cart-qty-inc-${i}`}><Plus className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="sticky top-24 rounded-xl border border-[#DCD7CB] bg-white p-6" data-testid="cart-summary">
            <h2 className="font-serif text-xl font-semibold text-[#113826]">Order Summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#5C615E]">Subtotal</span><span data-testid="cart-subtotal">{inr(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#5C615E]">Shipping</span><span>{shipping === 0 ? "FREE" : inr(shipping)}</span></div>
              {shipping > 0 && freeThreshold > 0 && (
                <p className="text-xs text-[#4A3728]">Add {inr(freeThreshold - subtotal)} more for free shipping</p>
              )}
              <div className="flex justify-between border-t border-[#EBE8DF] pt-2 text-base font-bold text-[#113826]">
                <span>Total</span><span data-testid="cart-total">{inr(subtotal + shipping)}</span>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#5C615E]">Coupons can be applied at checkout.</p>
            <button onClick={() => navigate("/checkout")} data-testid="proceed-checkout-btn"
              className="mt-5 w-full rounded-full bg-[#113826] py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">
              Proceed to Checkout
            </button>
            <Link to="/shop" className="mt-3 block text-center text-sm font-semibold text-[#113826] hover:underline">Continue shopping</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
