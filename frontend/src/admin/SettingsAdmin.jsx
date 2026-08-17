import { useState, useEffect } from "react";
import { api, apiError, imgUrl } from "../lib/api";
import { useStore } from "../context/StoreContext";
import { ImageUploader } from "../components/ImageUploader";
import { toast } from "sonner";

const inputCls = "w-full rounded-lg border border-[#DCD7CB] bg-white px-3 py-2 text-sm outline-none focus:border-[#113826]";
const L = ({ children }) => <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5C615E]">{children}</label>;

export default function SettingsAdmin() {
  const { setSettings } = useStore();
  const [s, setS] = useState(null);

  useEffect(() => { api.get("/settings").then((r) => setS(r.data)); }, []);
  if (!s) return <div className="h-64 animate-pulse rounded-xl bg-[#EBE8DF]" />;

  const set = (k, v) => setS((prev) => ({ ...prev, [k]: v }));

  const save = async () => {
    try {
      const { data } = await api.put("/admin/settings", s);
      setS(data); setSettings(data);
      toast.success("Settings saved");
    } catch (e) { toast.error(apiError(e)); }
  };

  return (
    <div className="max-w-4xl" data-testid="admin-settings-page">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold text-[#113826]">Business Settings</h1>
        <button onClick={save} data-testid="settings-save-btn" className="rounded-full bg-[#113826] px-8 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Save All Settings</button>
      </div>

      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase text-[#113826]">Business Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><L>Brand Name</L><input value={s.brand_name || ""} onChange={(e) => set("brand_name", e.target.value)} data-testid="settings-brand-input" className={inputCls} /></div>
          <div><L>Tagline</L><input value={s.tagline || ""} onChange={(e) => set("tagline", e.target.value)} data-testid="settings-tagline-input" className={inputCls} /></div>
          <div><L>Phone</L><input value={s.phone || ""} onChange={(e) => set("phone", e.target.value)} data-testid="settings-phone-input" className={inputCls} placeholder="+91…" /></div>
          <div><L>WhatsApp Number</L><input value={s.whatsapp || ""} onChange={(e) => set("whatsapp", e.target.value)} data-testid="settings-whatsapp-input" className={inputCls} placeholder="+91… (with country code)" /></div>
          <div><L>Email</L><input value={s.email || ""} onChange={(e) => set("email", e.target.value)} data-testid="settings-email-input" className={inputCls} /></div>
          <div><L>GSTIN</L><input value={s.gstin || ""} onChange={(e) => set("gstin", e.target.value)} data-testid="settings-gstin-input" className={inputCls} /></div>
          <div className="sm:col-span-2"><L>Business Address</L><textarea value={s.address || ""} onChange={(e) => set("address", e.target.value)} rows={2} data-testid="settings-address-input" className={inputCls} /></div>
          <div><L>Business Hours</L><input value={s.business_hours || ""} onChange={(e) => set("business_hours", e.target.value)} className={inputCls} placeholder="Mon–Sat 9am–6pm" /></div>
          <div><L>Announcement Bar (optional)</L><input value={s.announcement || ""} onChange={(e) => set("announcement", e.target.value)} data-testid="settings-announcement-input" className={inputCls} placeholder="e.g. Free shipping above ₹999!" /></div>
          <div className="sm:col-span-2">
            <L>Logo (uploads replace the default logomark)</L>
            <div className="flex items-center gap-3">
              <ImageUploader testId="settings-logo-upload" label="Upload Logo" onUploaded={(url) => set("logo_url", url)} />
              {s.logo_url && <><img src={imgUrl(s.logo_url)} alt="logo" className="h-10" /><button onClick={() => set("logo_url", "")} className="text-xs font-bold text-[#8a2d2d] underline">Remove</button></>}
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {["facebook", "instagram", "youtube", "twitter"].map((k) => (
            <div key={k}><L>{k} URL</L><input value={s.social?.[k] || ""} onChange={(e) => set("social", { ...s.social, [k]: e.target.value })} className={inputCls} /></div>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase text-[#113826]">Homepage Content</h2>
        <div className="grid gap-4">
          <div><L>Hero Title</L><input value={s.hero_title || ""} onChange={(e) => set("hero_title", e.target.value)} data-testid="settings-hero-title-input" className={inputCls} /></div>
          <div><L>Hero Subtitle</L><textarea value={s.hero_subtitle || ""} onChange={(e) => set("hero_subtitle", e.target.value)} rows={2} data-testid="settings-hero-subtitle-input" className={inputCls} /></div>
          <div>
            <L>Hero Image</L>
            <div className="flex items-center gap-3">
              <input value={s.hero_image || ""} onChange={(e) => set("hero_image", e.target.value)} className={inputCls} placeholder="Image URL" />
              <ImageUploader testId="settings-hero-upload" label="Upload" onUploaded={(url) => set("hero_image", url)} />
            </div>
          </div>
          <div>
            <L>Why Choose Us — Trust Points</L>
            {(s.trust_points || []).map((t, i) => (
              <div key={i} className="mb-2 flex gap-2">
                <input value={t.title} onChange={(e) => set("trust_points", s.trust_points.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className={`${inputCls} w-1/3`} />
                <input value={t.text} onChange={(e) => set("trust_points", s.trust_points.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} className={inputCls} />
                <button onClick={() => set("trust_points", s.trust_points.filter((_, j) => j !== i))} className="shrink-0 rounded-lg bg-[#8a2d2d]/10 px-3 text-[#8a2d2d]">×</button>
              </div>
            ))}
            <button onClick={() => set("trust_points", [...(s.trust_points || []), { title: "", text: "" }])} className="rounded-full border border-[#4A3728] px-4 py-1.5 text-xs font-bold text-[#4A3728]">+ Add Trust Point</button>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase text-[#113826]">Shipping & COD</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div><L>Shipping Charge ₹</L><input type="number" value={s.shipping_charge} onChange={(e) => set("shipping_charge", parseFloat(e.target.value) || 0)} data-testid="settings-shipping-input" className={inputCls} /></div>
          <div><L>Free Shipping Above ₹</L><input type="number" value={s.free_shipping_threshold} onChange={(e) => set("free_shipping_threshold", parseFloat(e.target.value) || 0)} data-testid="settings-freeship-input" className={inputCls} /></div>
          <div><L>Dispatch Time</L><input value={s.dispatch_time || ""} onChange={(e) => set("dispatch_time", e.target.value)} className={inputCls} /></div>
          <div>
            <L>Cash on Delivery</L>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s.cod_enabled} onChange={(e) => set("cod_enabled", e.target.checked)} data-testid="settings-cod-checkbox" /> COD enabled</label>
          </div>
          <div><L>COD Min Order ₹</L><input type="number" value={s.cod_min_order} onChange={(e) => set("cod_min_order", parseFloat(e.target.value) || 0)} className={inputCls} /></div>
          <div><L>COD Max Order ₹</L><input type="number" value={s.cod_max_order} onChange={(e) => set("cod_max_order", parseFloat(e.target.value) || 0)} data-testid="settings-codmax-input" className={inputCls} /></div>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-[#DCD7CB] bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase text-[#113826]">Analytics (optional)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><L>Google Analytics ID</L><input value={s.analytics?.ga_id || ""} onChange={(e) => set("analytics", { ...s.analytics, ga_id: e.target.value })} className={inputCls} placeholder="G-XXXXXXX" /></div>
          <div><L>Meta Pixel ID</L><input value={s.analytics?.meta_pixel_id || ""} onChange={(e) => set("analytics", { ...s.analytics, meta_pixel_id: e.target.value })} className={inputCls} /></div>
        </div>
      </div>

      <div className="mt-6 flex justify-end pb-10">
        <button onClick={save} data-testid="settings-save-btn-bottom" className="rounded-full bg-[#113826] px-10 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Save All Settings</button>
      </div>
    </div>
  );
}
