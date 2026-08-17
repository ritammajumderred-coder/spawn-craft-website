import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Leaf, Truck, Users, ShieldCheck, MessageCircle, BookOpen } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { api, imgUrl, waLink } from "../lib/api";
import { ProductCard } from "../components/ProductCard";
import { SectionTitle, Stars } from "../components/Shared";
import { toast } from "sonner";

const ICONS = [Leaf, Users, Truck, ShieldCheck];

export default function Home() {
  const { settings } = useStore();
  const [cats, setCats] = useState([]);
  const [best, setBest] = useState([]);
  const [fresh, setFresh] = useState([]);
  const [offers, setOffers] = useState([]);
  const [guides, setGuides] = useState([]);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    document.title = "SpawnCraft — Quality Spawn & Seeds for Better Growth";
    api.get("/categories").then((r) => setCats(r.data)).catch(() => {});
    api.get("/products?bestseller=true&limit=4").then((r) => setBest(r.data.items)).catch(() => {});
    api.get("/products?sort=newest&limit=4").then((r) => setFresh(r.data.items)).catch(() => {});
    api.get("/products?on_sale=true&limit=4").then((r) => setOffers(r.data.items)).catch(() => {});
    api.get("/guides").then((r) => setGuides(r.data.slice(0, 3))).catch(() => {});
  }, []);

  const wa = waLink(settings.whatsapp, `Hi ${settings.brand_name || "SpawnCraft"}, I'd like to place an order.`);
  const waClick = (e) => { if (!wa) { e.preventDefault(); toast.info("WhatsApp number coming soon — use the contact form meanwhile."); } };

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative min-h-[520px] overflow-hidden bg-[#0d2a1d]">
        <img src={settings.hero_image} alt="Agriculture" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d2a1d]/90 via-[#0d2a1d]/60 to-transparent" />
        <div className="relative mx-auto flex min-h-[520px] max-w-7xl flex-col justify-center px-4 py-20 sm:px-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#d8c7a8]">Mushroom Spawn · Seeds · Cultivation</p>
          <h1 className="max-w-2xl font-serif text-4xl font-semibold leading-tight text-[#F5F2EA] sm:text-5xl lg:text-6xl" data-testid="hero-title">
            {settings.hero_title || "Quality Spawn & Seeds for Better Growth"}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#d9d4c6]">{settings.hero_subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" data-testid="hero-shop-now-btn"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5F2EA] px-7 py-3 text-sm font-bold text-[#113826] transition-colors hover:bg-white">
              Shop Now <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={wa || "#"} onClick={waClick} target="_blank" rel="noopener noreferrer" data-testid="hero-whatsapp-btn"
              className="inline-flex items-center gap-2 rounded-full border border-[#F5F2EA]/50 px-7 py-3 text-sm font-bold text-[#F5F2EA] transition-colors hover:bg-[#F5F2EA]/10">
              <MessageCircle className="h-4 w-4" /> Order on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionTitle eyebrow="Browse" title="Featured Categories" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6" data-testid="featured-categories">
          {cats.map((c) => (
            <Link key={c.id} to={`/shop?category=${c.slug}`} data-testid={`category-card-${c.slug}`}
              className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-[#DCD7CB]">
              <img src={imgUrl(c.image)} alt={c.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-0 p-3">
                <p className="font-serif text-base font-semibold leading-tight text-white">{c.name}</p>
                <p className="text-xs text-white/70">{c.product_count} products</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* BEST SELLERS */}
      {best.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <SectionTitle eyebrow="Most Loved" title="Best Sellers"
            right={<Link to="/shop?sort=popular" className="text-sm font-semibold text-[#113826] hover:underline" data-testid="bestsellers-view-all">View all →</Link>} />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="bestsellers-grid">
            {best.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* OFFERS */}
      {offers.length > 0 && (
        <section className="bg-[#EBE8DF] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionTitle eyebrow="Save More" title="Special Offers" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="offers-grid">
              {offers.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* NEW ARRIVALS */}
      {fresh.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionTitle eyebrow="Just In" title="New Arrivals" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="new-arrivals-grid">
            {fresh.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* WHY CHOOSE */}
      <section className="bg-[#113826] py-16 text-[#F5F2EA]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="mb-10 font-serif text-3xl font-semibold sm:text-4xl">Why Choose {settings.brand_name || "SpawnCraft"}</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4" data-testid="trust-points">
            {(settings.trust_points || []).map((t, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <div key={i}>
                  <Icon className="mb-3 h-7 w-7 text-[#d8c7a8]" />
                  <h3 className="font-serif text-xl font-semibold">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#c9c3b4]">{t.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* GUIDES */}
      {guides.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionTitle eyebrow="Knowledge Centre" title="Growing Guides"
            right={<Link to="/guides" className="text-sm font-semibold text-[#113826] hover:underline" data-testid="guides-view-all">All guides →</Link>} />
          <div className="grid gap-5 md:grid-cols-3" data-testid="home-guides">
            {guides.map((g) => (
              <Link key={g.id} to={`/guides/${g.slug}`} className="group overflow-hidden rounded-xl border border-[#DCD7CB] bg-white transition-transform hover:-translate-y-1">
                <div className="aspect-video overflow-hidden">
                  <img src={imgUrl(g.image)} alt={g.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#4A3728]">{g.category}</p>
                  <h3 className="mt-1 font-serif text-xl font-semibold text-[#113826]">{g.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-[#5C615E]">{g.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* WHOLESALE CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#4A3728] p-8 text-[#F5F2EA] sm:p-12 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#d8c7a8]">For Farms & Businesses</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold">Wholesale & Bulk Orders</h2>
            <p className="mt-2 max-w-lg text-sm text-[#e0d8cc]">Special pricing for mushroom farms, commercial growers, distributors and resellers. Tell us what you need.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/wholesale" data-testid="wholesale-cta-btn"
              className="rounded-full bg-[#F5F2EA] px-7 py-3 text-sm font-bold text-[#4A3728] transition-colors hover:bg-white">Request Wholesale Quote</Link>
            <a href={wa || "#"} onClick={waClick} target="_blank" rel="noopener noreferrer" data-testid="wholesale-whatsapp-btn"
              className="rounded-full border border-[#F5F2EA]/50 px-7 py-3 text-sm font-bold transition-colors hover:bg-white/10">WhatsApp Us</a>
          </div>
        </div>
      </section>
    </div>
  );
}
