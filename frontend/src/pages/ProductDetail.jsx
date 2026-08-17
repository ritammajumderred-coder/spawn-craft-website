import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Minus, Plus, ShoppingCart, ChevronRight } from "lucide-react";
import { api, imgUrl, inr, waLink, apiError } from "../lib/api";
import { Stars, SectionTitle } from "../components/Shared";
import { ProductCard } from "../components/ProductCard";
import { ImageUploader } from "../components/ImageUploader";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings, addToCart } = useStore();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const [varIdx, setVarIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState({ reviews: [], breakdown: {}, count: 0 });
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", comment: "", images: [] });

  useEffect(() => {
    setNotFound(false); setImgIdx(0); setVarIdx(0); setQty(1);
    api.get(`/products/${slug}`).then((r) => {
      setData(r.data);
      document.title = r.data.product.seo_title || `${r.data.product.name} | SpawnCraft`;
    }).catch(() => setNotFound(true));
    api.get(`/products/${slug}/reviews`).then((r) => setReviews(r.data)).catch(() => {});
    window.scrollTo(0, 0);
  }, [slug]);

  if (notFound) return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center" data-testid="product-not-found">
      <h1 className="font-serif text-3xl text-[#113826]">Product not found</h1>
      <Link to="/shop" className="mt-4 inline-block rounded-full bg-[#113826] px-6 py-2.5 text-sm font-semibold text-white">Back to Shop</Link>
    </div>
  );
  if (!data) return <div className="mx-auto max-w-7xl animate-pulse px-4 py-10"><div className="h-96 rounded-xl bg-[#EBE8DF]" /></div>;

  const p = data.product;
  const v = p.variations?.[varIdx];
  const price = v ? (v.sale_price || v.price) : (p.sale_price || p.regular_price);
  const regular = v ? v.price : p.regular_price;
  const onSale = price < regular;
  const stock = v ? v.stock : 99;
  const inStock = p.status !== "out_of_stock" && (v ? v.stock > 0 : true);
  const images = p.images?.length ? p.images : [{ url: "", alt: p.name }];

  const cartItem = { product_id: p.id, variation_id: v?.id || null, name: p.name, variation_label: v?.label || "", price, image: images[0].url, slug: p.slug, max_qty: Math.min(p.max_qty || 99, stock) };

  const waMsg = `Hi ${settings.brand_name || "SpawnCraft"}, I want to order:\n${p.name}${v ? ` (${v.label})` : ""}\nQuantity: ${qty}\nPrice: ${inr(price)} each`;
  const wa = waLink(settings.whatsapp, waMsg);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) { navigate("/auth"); return; }
    try {
      await api.post("/reviews", { product_id: p.id, ...reviewForm });
      toast.success("Review submitted! It will appear after approval.");
      setReviewForm({ rating: 5, title: "", comment: "", images: [] });
    } catch (err) { toast.error(apiError(err)); }
  };

  const addWishlist = async () => {
    if (!user) { navigate("/auth"); return; }
    try { await api.post(`/my/wishlist/${p.id}`); toast.success("Added to wishlist"); } catch (err) { toast.error(apiError(err)); }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" data-testid="product-detail-page">
      {/* breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-xs text-[#5C615E]" data-testid="breadcrumbs">
        <Link to="/" className="hover:text-[#113826]">Home</Link><ChevronRight className="h-3 w-3" />
        <Link to="/shop" className="hover:text-[#113826]">Shop</Link><ChevronRight className="h-3 w-3" />
        {data.category && <><Link to={`/shop?category=${data.category.slug}`} className="hover:text-[#113826]">{data.category.name}</Link><ChevronRight className="h-3 w-3" /></>}
        <span className="text-[#113826]">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-[#DCD7CB] bg-white">
            <img src={imgUrl(images[imgIdx]?.url)} alt={images[imgIdx]?.alt || p.name} data-testid="product-main-image"
              className="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 hover:scale-125" />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto" data-testid="product-thumbnails">
              {images.map((im, i) => (
                <button key={i} onClick={() => setImgIdx(i)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${i === imgIdx ? "border-[#113826]" : "border-[#DCD7CB]"}`}>
                  <img src={imgUrl(im.url)} alt={im.alt || ""} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A3728]">{p.brand || "SpawnCraft"}{p.subcategory ? ` · ${p.subcategory}` : ""}</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#113826] sm:text-4xl" data-testid="product-title">{p.name}</h1>
          <div className="mt-2 flex items-center gap-2">
            <Stars rating={p.rating_avg} size={16} />
            <span className="text-sm text-[#5C615E]">{p.rating_avg || "No ratings"} ({p.rating_count} reviews)</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#5C615E]">{p.short_description}</p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-[#113826]" data-testid="product-detail-price">{inr(price)}</span>
            {onSale && <><span className="text-lg text-[#5C615E] line-through">{inr(regular)}</span>
              <span className="rounded-full bg-[#4A3728] px-2.5 py-0.5 text-xs font-bold text-white">{Math.round(((regular - price) / regular) * 100)}% OFF</span></>}
          </div>

          {p.variations?.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold text-[#0F1A15]">Pack Size</p>
              <div className="flex flex-wrap gap-2" data-testid="variation-selector">
                {p.variations.map((vr, i) => (
                  <button key={vr.id} onClick={() => { setVarIdx(i); setQty(1); }} disabled={vr.stock <= 0} data-testid={`variation-btn-${vr.label}`}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${i === varIdx ? "border-[#113826] bg-[#113826] text-white" : "border-[#DCD7CB] bg-white text-[#0F1A15] hover:border-[#113826]"} ${vr.stock <= 0 ? "opacity-40 line-through" : ""}`}>
                    {vr.label}
                  </button>
                ))}
              </div>
              {v && v.stock <= (v.low_stock_threshold || 5) && v.stock > 0 && (
                <p className="mt-2 text-xs font-semibold text-[#8a4b2d]" data-testid="low-stock-warning">Only {v.stock} left in stock</p>
              )}
            </div>
          )}

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center rounded-full border border-[#DCD7CB] bg-white">
              <button onClick={() => setQty(Math.max(p.min_qty || 1, qty - 1))} className="p-2.5" data-testid="qty-decrease-btn" aria-label="Decrease"><Minus className="h-4 w-4" /></button>
              <span className="w-8 text-center text-sm font-bold" data-testid="qty-value">{qty}</span>
              <button onClick={() => setQty(Math.min(Math.min(p.max_qty || 99, stock), qty + 1))} className="p-2.5" data-testid="qty-increase-btn" aria-label="Increase"><Plus className="h-4 w-4" /></button>
            </div>
            {!inStock && <span className="font-semibold text-[#8a2d2d]" data-testid="out-of-stock-label">Out of Stock</span>}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => addToCart(cartItem, qty)} disabled={!inStock} data-testid="detail-add-to-cart-btn"
              className="inline-flex items-center gap-2 rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35] disabled:opacity-40">
              <ShoppingCart className="h-4 w-4" /> Add to Cart
            </button>
            <button onClick={() => { if (inStock) { addToCart(cartItem, qty, true); navigate("/checkout"); } }} disabled={!inStock} data-testid="detail-buy-now-btn"
              className="rounded-full border-2 border-[#113826] px-8 py-3 text-sm font-bold text-[#113826] transition-colors hover:bg-[#113826] hover:text-white disabled:opacity-40">
              Buy Now
            </button>
            <button onClick={addWishlist} data-testid="detail-wishlist-btn" aria-label="Wishlist"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD7CB] bg-white text-[#113826] transition-colors hover:border-[#113826]">
              <Heart className="h-5 w-5" />
            </button>
          </div>

          <a href={wa || "#"} onClick={(e) => { if (!wa) { e.preventDefault(); toast.info("WhatsApp number coming soon."); } }}
            target="_blank" rel="noopener noreferrer" data-testid="detail-whatsapp-btn"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#1e7d4f] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#176340]">
            <MessageCircle className="h-4 w-4" /> Order on WhatsApp
          </a>

          {p.specifications?.length > 0 && (
            <div className="mt-8 overflow-hidden rounded-xl border border-[#DCD7CB]" data-testid="product-specifications">
              <p className="bg-[#EBE8DF] px-4 py-2.5 text-sm font-bold text-[#113826]">Specifications</p>
              <table className="w-full text-sm">
                <tbody>
                  {p.specifications.map((s, i) => (
                    <tr key={i} className="border-t border-[#EBE8DF] bg-white">
                      <td className="w-1/3 px-4 py-2.5 font-medium text-[#5C615E]">{s.key}</td>
                      <td className="px-4 py-2.5 text-[#0F1A15]">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      {p.description && (
        <div className="mt-14 max-w-3xl">
          <h2 className="mb-4 font-serif text-2xl font-semibold text-[#113826]">Product Details</h2>
          <div className="rich-content text-[#0F1A15]" data-testid="product-description" dangerouslySetInnerHTML={{ __html: p.description }} />
        </div>
      )}

      {/* Reviews */}
      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 font-serif text-2xl font-semibold text-[#113826]">Customer Reviews ({reviews.count})</h2>
          {reviews.reviews.length === 0 ? (
            <p className="text-sm text-[#5C615E]" data-testid="no-reviews-msg">No reviews yet. Be the first to review this product.</p>
          ) : (
            <div className="space-y-4" data-testid="reviews-list">
              {reviews.reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#DCD7CB] bg-white p-4">
                  <div className="flex items-center gap-2">
                    <Stars rating={r.rating} />
                    <span className="text-sm font-semibold">{r.user_name}</span>
                    {r.verified_purchase && <span className="rounded-full bg-[#113826]/10 px-2 py-0.5 text-[10px] font-bold text-[#113826]">Verified Purchase</span>}
                  </div>
                  {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
                  <p className="mt-1 text-sm text-[#5C615E]">{r.comment}</p>
                  {r.images?.length > 0 && (
                    <div className="mt-2 flex gap-2" data-testid={`review-photos-${r.id}`}>
                      {r.images.map((u, i) => (
                        <a key={i} href={imgUrl(u)} target="_blank" rel="noopener noreferrer">
                          <img src={imgUrl(u)} alt="Customer photo" className="h-16 w-16 rounded-lg border border-[#DCD7CB] object-cover transition-transform hover:scale-105" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <h3 className="mb-4 font-serif text-xl font-semibold text-[#113826]">Write a Review</h3>
          <form onSubmit={submitReview} className="rounded-xl border border-[#DCD7CB] bg-white p-5" data-testid="review-form">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button type="button" key={i} onClick={() => setReviewForm({ ...reviewForm, rating: i })} data-testid={`review-star-${i}`}
                  className={`text-2xl transition-transform hover:scale-110 ${i <= reviewForm.rating ? "text-[#b8860b]" : "text-[#DCD7CB]"}`}>★</button>
              ))}
            </div>
            <input value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} placeholder="Review title"
              data-testid="review-title-input" className="mt-3 w-full rounded-lg border border-[#DCD7CB] px-3 py-2 text-sm outline-none focus:border-[#113826]" />
            <textarea value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Share your experience…" rows={3} required
              data-testid="review-comment-input" className="mt-2 w-full rounded-lg border border-[#DCD7CB] px-3 py-2 text-sm outline-none focus:border-[#113826]" />
            {user && (
              <div className="mt-2">
                <ImageUploader endpoint="/upload/review" testId="review-photo-upload" label="Add Photos (optional)"
                  onUploaded={(url) => setReviewForm((f) => ({ ...f, images: [...f.images, url].slice(0, 3) }))} />
                {reviewForm.images.length > 0 && (
                  <div className="mt-2 flex gap-2">
                    {reviewForm.images.map((u, i) => (
                      <div key={i} className="relative">
                        <img src={imgUrl(u)} alt="" className="h-14 w-14 rounded-lg border border-[#DCD7CB] object-cover" />
                        <button type="button" onClick={() => setReviewForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }))}
                          data-testid={`remove-review-photo-${i}`}
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#8a2d2d] text-[10px] font-bold text-white">×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <button type="submit" data-testid="review-submit-btn"
              className="mt-3 rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">
              {user ? "Submit Review" : "Login to Review"}
            </button>
          </form>
        </div>
      </div>

      {data.related?.length > 0 && (
        <div className="mt-16">
          <SectionTitle eyebrow="You may also like" title="Related Products" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="related-products">
            {data.related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </div>
      )}
    </div>
  );
}
