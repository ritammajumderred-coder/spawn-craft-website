import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Search, User, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { api, imgUrl } from "../lib/api";

export const Header = () => {
  const { settings, count } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!q.trim()) { setSuggestions([]); return; }
    const t = setTimeout(() => {
      api.get(`/products/suggest?q=${encodeURIComponent(q)}`).then((r) => setSuggestions(r.data)).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onClick = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setSuggestions([]); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (q.trim()) { navigate(`/shop?search=${encodeURIComponent(q.trim())}`); setSuggestions([]); setSearchOpen(false); }
  };

  const nav = [
    ["Shop", "/shop"], ["Mushroom Spawn", "/shop?category=mushroom-spawn"],
    ["Seeds", "/shop?category=vegetable-seeds"], ["Guides", "/guides"], ["Wholesale", "/wholesale"],
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCD7CB] bg-[#F5F2EA]/85 backdrop-blur-xl">
      {settings.announcement && (
        <div className="bg-[#113826] py-1.5 text-center text-xs text-[#F5F2EA]" data-testid="announcement-bar">{settings.announcement}</div>
      )}
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <button className="lg:hidden" onClick={() => setMobileOpen(!mobileOpen)} data-testid="mobile-menu-btn" aria-label="Menu">
          {mobileOpen ? <X className="h-6 w-6 text-[#113826]" /> : <Menu className="h-6 w-6 text-[#113826]" />}
        </button>
        <Link to="/" data-testid="header-logo-link" className="shrink-0"><Logo settings={settings} /></Link>
        <nav className="ml-6 hidden items-center gap-6 lg:flex">
          {nav.map(([label, to]) => (
            <Link key={label} to={to} className="text-sm font-medium text-[#0F1A15] transition-colors hover:text-[#113826]" data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}>{label}</Link>
          ))}
        </nav>
        <div className="relative ml-auto hidden w-64 md:block" ref={boxRef}>
          <form onSubmit={submitSearch}>
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5C615E]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search spawn, seeds…"
              data-testid="header-search-input"
              className="w-full rounded-full border border-[#DCD7CB] bg-white py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-[#113826]" />
          </form>
          {suggestions.length > 0 && (
            <div className="absolute mt-1 w-full overflow-hidden rounded-lg border border-[#DCD7CB] bg-white shadow-lg" data-testid="search-suggestions">
              {suggestions.map((s) => (
                <Link key={s.slug} to={`/products/${s.slug}`} onClick={() => { setSuggestions([]); setQ(""); }}
                  className="flex items-center gap-3 px-3 py-2 text-sm transition-colors hover:bg-[#F5F2EA]">
                  <img src={imgUrl(s.image)} alt="" className="h-8 w-8 rounded object-cover" />
                  <span className="line-clamp-1">{s.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <button className="md:hidden" onClick={() => setSearchOpen(!searchOpen)} data-testid="mobile-search-btn" aria-label="Search">
          <Search className="h-5 w-5 text-[#113826]" />
        </button>
        <Link to={user ? "/account" : "/auth"} data-testid="header-account-link" aria-label="Account"
          className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[#EBE8DF]">
          <User className="h-5 w-5 text-[#113826]" />
        </Link>
        <Link to="/cart" data-testid="header-cart-link" aria-label="Cart"
          className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[#EBE8DF]">
          <ShoppingCart className="h-5 w-5 text-[#113826]" />
          {count > 0 && (
            <span data-testid="cart-count-badge" className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#4A3728] px-1 text-[10px] font-bold text-white">{count}</span>
          )}
        </Link>
      </div>
      {searchOpen && (
        <form onSubmit={submitSearch} className="border-t border-[#DCD7CB] p-3 md:hidden">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" autoFocus
            data-testid="mobile-search-input"
            className="w-full rounded-full border border-[#DCD7CB] bg-white px-4 py-2 text-sm outline-none" />
        </form>
      )}
      {mobileOpen && (
        <nav className="border-t border-[#DCD7CB] bg-[#F5F2EA] px-4 py-3 lg:hidden" data-testid="mobile-nav">
          {nav.concat([["FAQ", "/faq"], ["Contact", "/contact"], ["About", "/about"]]).map(([label, to]) => (
            <Link key={label} to={to} onClick={() => setMobileOpen(false)}
              className="block border-b border-[#EBE8DF] py-3 text-sm font-medium text-[#0F1A15]">{label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
};
