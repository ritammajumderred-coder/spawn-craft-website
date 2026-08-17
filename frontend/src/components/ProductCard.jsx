import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingCart } from "lucide-react";
import { imgUrl, inr, api, apiError } from "../lib/api";
import { Stars } from "./Shared";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

export const ProductCard = ({ product }) => {
  const { addToCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const v = product.variations?.[0];
  const price = v ? (v.sale_price || v.price) : (product.on_sale ? product.sale_price : product.regular_price);
  const regular = v ? v.price : product.regular_price;
  const onSale = v ? !!v.sale_price && v.sale_price < v.price : product.on_sale;
  const discount = onSale ? Math.round(((regular - price) / regular) * 100) : 0;

  const cartItem = () => ({
    product_id: product.id, variation_id: v?.id || null, name: product.name,
    variation_label: v?.label || "", price, image: product.image, slug: product.slug, max_qty: 99,
  });

  const quickAdd = (e) => {
    e.preventDefault();
    if (!product.in_stock) return;
    addToCart(cartItem());
  };

  const buyNow = (e) => {
    e.preventDefault();
    if (!product.in_stock) return;
    addToCart(cartItem(), 1, true);
    navigate("/checkout");
  };

  const wishlist = async (e) => {
    e.preventDefault();
    if (!user) { navigate("/auth"); return; }
    try {
      await api.post(`/my/wishlist/${product.id}`);
      toast.success("Added to wishlist");
    } catch (err) { toast.error(apiError(err)); }
  };

  return (
    <Link to={`/products/${product.slug}`} data-testid={`product-card-${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#DCD7CB] bg-white transition-transform hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(17,56,38,0.12)]">
      <div className="relative aspect-square overflow-hidden bg-[#EBE8DF]">
        <img src={imgUrl(product.image)} alt={product.name} loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {discount > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-[#4A3728] px-2.5 py-1 text-xs font-bold text-white">-{discount}%</span>
        )}
        {!product.in_stock && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 font-semibold text-white">Out of Stock</span>
        )}
        <button onClick={wishlist} data-testid={`wishlist-btn-${product.slug}`} aria-label="Add to wishlist"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#113826] opacity-0 transition-opacity group-hover:opacity-100">
          <Heart className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        {v && <p className="text-xs font-medium uppercase tracking-wide text-[#4A3728]">{product.variations.map((x) => x.label).join(" · ")}</p>}
        <h3 className="mt-1 line-clamp-2 font-semibold text-[#0F1A15]">{product.name}</h3>
        <div className="mt-1 flex items-center gap-1.5">
          <Stars rating={product.rating_avg} />
          <span className="text-xs text-[#5C615E]">({product.rating_count})</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-[#113826]" data-testid={`product-price-${product.slug}`}>{inr(price)}</span>
          {onSale && <span className="text-sm text-[#5C615E] line-through">{inr(regular)}</span>}
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={quickAdd} disabled={!product.in_stock} data-testid={`add-to-cart-btn-${product.slug}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#113826] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1a4d35] disabled:opacity-40">
            <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
          </button>
          <button onClick={buyNow} disabled={!product.in_stock} data-testid={`buy-now-btn-${product.slug}`}
            className="flex-1 rounded-full border border-[#113826] py-2 text-xs font-semibold text-[#113826] transition-colors hover:bg-[#113826] hover:text-white disabled:opacity-40">
            Buy Now
          </button>
        </div>
      </div>
    </Link>
  );
};
