import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Package, Heart, User, LogOut, LayoutDashboard, RotateCcw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";
import { api, apiError, imgUrl, inr } from "../lib/api";
import { STATUS_LABELS } from "./OrderConfirmation";
import { ProductCard } from "../components/ProductCard";
import { toast } from "sonner";

export default function Account() {
  const { user, loading, logout } = useAuth();
  const { addToCart } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [profile, setProfile] = useState({ name: "", phone: "" });

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate("/auth"); return; }
    setProfile({ name: user.name || "", phone: user.phone || "" });
    api.get("/my/orders").then((r) => setOrders(r.data)).catch(() => {});
    api.get("/my/wishlist").then((r) => setWishlist(r.data)).catch(() => {});
  }, [user, loading]); // eslint-disable-line

  if (loading || !user) return <div className="py-24 text-center text-sm text-[#5C615E]">Loading…</div>;

  const buyAgain = (order) => {
    order.items.forEach((it) => addToCart({ product_id: it.product_id, variation_id: it.variation_id, name: it.product_name, variation_label: it.variation_label, price: it.price, image: it.image, slug: it.slug, max_qty: 99 }, it.qty, true));
    toast.success("Items added to cart");
    navigate("/cart");
  };

  const saveProfile = async () => {
    try {
      await api.put("/my/profile", profile);
      toast.success("Profile updated");
    } catch (e) { toast.error(apiError(e)); }
  };

  const removeWish = async (pid) => {
    await api.delete(`/my/wishlist/${pid}`);
    setWishlist((w) => w.filter((p) => p.id !== pid));
  };

  const tabs = [["orders", "My Orders", Package], ["wishlist", "Wishlist", Heart], ["profile", "Profile", User]];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" data-testid="account-page">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#113826]">My Account</h1>
          <p className="text-sm text-[#5C615E]">{user.name} · {user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.role === "admin" && (
            <Link to="/admin" data-testid="goto-admin-btn" className="inline-flex items-center gap-2 rounded-full bg-[#4A3728] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#5d4634]">
              <LayoutDashboard className="h-4 w-4" /> Admin Dashboard
            </Link>
          )}
          <button onClick={async () => { await logout(); navigate("/"); }} data-testid="logout-btn"
            className="inline-flex items-center gap-2 rounded-full border border-[#DCD7CB] bg-white px-5 py-2.5 text-sm font-semibold transition-colors hover:border-[#113826]">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto">
        {tabs.map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)} data-testid={`account-tab-${key}`}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${tab === key ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white text-[#0F1A15]"}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-4" data-testid="orders-list">
          {orders.length === 0 && <p className="rounded-xl border border-dashed border-[#DCD7CB] bg-white py-16 text-center text-sm text-[#5C615E]">No orders yet. <Link to="/shop" className="font-bold text-[#113826] underline">Start shopping</Link></p>}
          {orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-[#DCD7CB] bg-white p-5" data-testid={`order-row-${o.order_number}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#113826]">{o.order_number}</p>
                  <p className="text-xs text-[#5C615E]">{new Date(o.created_at).toLocaleString("en-IN")} · {o.items.length} item(s)</p>
                </div>
                <span className="rounded-full bg-[#EBE8DF] px-3 py-1 text-xs font-bold text-[#113826]">{STATUS_LABELS[o.status]}</span>
                <p className="font-bold">{inr(o.total)}</p>
                <div className="flex gap-2">
                  <Link to={`/order/${o.id}`} data-testid={`view-order-${o.order_number}`} className="rounded-full border border-[#113826] px-4 py-1.5 text-xs font-bold text-[#113826] transition-colors hover:bg-[#113826] hover:text-white">View / Invoice</Link>
                  <button onClick={() => buyAgain(o)} data-testid={`buy-again-${o.order_number}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#113826] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1a4d35]">
                    <RotateCcw className="h-3 w-3" /> Buy Again
                  </button>
                </div>
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {o.items.map((it, i) => <img key={i} src={imgUrl(it.image)} alt={it.product_name} title={it.product_name} className="h-12 w-12 rounded-lg object-cover" />)}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "wishlist" && (
        <div data-testid="wishlist-grid">
          {wishlist.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCD7CB] bg-white py-16 text-center text-sm text-[#5C615E]">Your wishlist is empty.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {wishlist.map((p) => (
                <div key={p.id} className="relative">
                  <ProductCard product={p} />
                  <button onClick={() => removeWish(p.id)} data-testid={`wishlist-remove-${p.slug}`}
                    className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#8a2d2d]">Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "profile" && (
        <div className="max-w-md rounded-xl border border-[#DCD7CB] bg-white p-6" data-testid="profile-form">
          <label className="mb-1 block text-xs font-semibold uppercase text-[#5C615E]">Full Name</label>
          <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} data-testid="profile-name-input"
            className="w-full rounded-lg border border-[#DCD7CB] px-3 py-2.5 text-sm outline-none focus:border-[#113826]" />
          <label className="mb-1 mt-4 block text-xs font-semibold uppercase text-[#5C615E]">Phone</label>
          <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} data-testid="profile-phone-input"
            className="w-full rounded-lg border border-[#DCD7CB] px-3 py-2.5 text-sm outline-none focus:border-[#113826]" />
          <button onClick={saveProfile} data-testid="profile-save-btn"
            className="mt-5 rounded-full bg-[#113826] px-8 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Save Changes</button>
        </div>
      )}
    </div>
  );
}
