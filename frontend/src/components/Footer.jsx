import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { useStore } from "../context/StoreContext";
import { api, apiError } from "../lib/api";
import { toast } from "sonner";

export const Footer = () => {
  const { settings } = useStore();
  const [email, setEmail] = useState("");

  const subscribe = async (e) => {
    e.preventDefault();
    try {
      await api.post("/newsletter", { email });
      toast.success("Subscribed! Welcome to the SpawnCraft community.");
      setEmail("");
    } catch (err) { toast.error(apiError(err)); }
  };

  const cols = [
    { title: "Shop", links: [["All Products", "/shop"], ["Mushroom Spawn", "/shop?category=mushroom-spawn"], ["Vegetable Seeds", "/shop?category=vegetable-seeds"], ["Flower Seeds", "/shop?category=flower-seeds"], ["Fruit Seeds", "/shop?category=fruit-seeds"]] },
    { title: "Learn", links: [["Growing Guides", "/guides"], ["FAQ", "/faq"], ["Wholesale & Bulk", "/wholesale"], ["Track Order", "/track"], ["About Us", "/about"]] },
    { title: "Policies", links: [["Privacy Policy", "/pages/privacy-policy"], ["Terms & Conditions", "/pages/terms-and-conditions"], ["Shipping Policy", "/pages/shipping-policy"], ["Return Policy", "/pages/return-policy"], ["Refund Policy", "/pages/refund-policy"]] },
  ];

  return (
    <footer className="no-print mt-20 bg-[#0d2a1d] text-[#F5F2EA]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo settings={settings} light />
          <p className="mt-4 max-w-xs text-sm text-[#c9c3b4]">{settings.tagline || "Quality Spawn & Seeds for Better Growth"}</p>
          <form onSubmit={subscribe} className="mt-6 flex max-w-sm gap-2">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="Your email"
              data-testid="newsletter-email-input"
              className="w-full rounded-full border border-[#2c4a3a] bg-[#113826] px-4 py-2 text-sm text-white placeholder:text-[#8fa397] outline-none focus:border-[#F5F2EA]" />
            <button type="submit" data-testid="newsletter-subscribe-btn"
              className="rounded-full bg-[#F5F2EA] px-5 py-2 text-sm font-semibold text-[#113826] transition-colors hover:bg-white">
              Subscribe
            </button>
          </form>
        </div>
        {cols.map((col) => (
          <div key={col.title}>
            <h3 className="mb-4 font-serif text-lg font-semibold text-white">{col.title}</h3>
            <ul className="space-y-2.5">
              {col.links.map(([label, to]) => (
                <li key={label}><Link to={to} className="text-sm text-[#c9c3b4] transition-colors hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#1d3d2c] py-5 text-center text-xs text-[#8fa397]">
        © {new Date().getFullYear()} {settings.brand_name || "SpawnCraft"}. {settings.tagline}
      </div>
    </footer>
  );
};
