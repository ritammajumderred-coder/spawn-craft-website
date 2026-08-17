import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Search, Phone, Mail, MapPin, MessageCircle } from "lucide-react";
import { api, apiError, waLink } from "../lib/api";
import { useStore } from "../context/StoreContext";
import { toast } from "sonner";

const inputCls = "w-full rounded-lg border border-[#DCD7CB] bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#113826]";

export function StaticPage() {
  const { slug = "about-us" } = useParams();
  const [page, setPage] = useState(null);
  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    setPage(null); setNotFound(false);
    api.get(`/pages/${slug}`).then((r) => { setPage(r.data); document.title = `${r.data.title} | SpawnCraft`; }).catch(() => setNotFound(true));
  }, [slug]);
  if (notFound) return <div className="py-24 text-center"><h1 className="font-serif text-3xl text-[#113826]">Page not found</h1></div>;
  if (!page) return <div className="mx-auto max-w-3xl animate-pulse px-4 py-12"><div className="h-64 rounded-xl bg-[#EBE8DF]" /></div>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6" data-testid={`static-page-${slug}`}>
      <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">{page.title}</h1>
      <div className="rich-content mt-6 text-[#0F1A15]" dangerouslySetInnerHTML={{ __html: page.content }} />
    </div>
  );
}

export function FAQPage() {
  const [faqs, setFaqs] = useState([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  useEffect(() => {
    document.title = "FAQ | SpawnCraft";
    api.get("/faqs").then((r) => setFaqs(r.data)).catch(() => {});
  }, []);
  const filtered = faqs.filter((f) => (f.question + f.answer).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6" data-testid="faq-page">
      <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Frequently Asked Questions</h1>
      <div className="relative mt-6">
        <Search className="absolute left-4 top-3.5 h-4 w-4 text-[#5C615E]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search FAQs…" data-testid="faq-search-input"
          className="w-full rounded-full border border-[#DCD7CB] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#113826]" />
      </div>
      <div className="mt-6 space-y-3">
        {filtered.map((f) => (
          <div key={f.id} className="overflow-hidden rounded-xl border border-[#DCD7CB] bg-white">
            <button onClick={() => setOpen(open === f.id ? null : f.id)} data-testid={`faq-question-${f.id}`}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[#0F1A15]">
              {f.question}<span className="text-[#113826]">{open === f.id ? "−" : "+"}</span>
            </button>
            {open === f.id && <p className="border-t border-[#EBE8DF] px-5 py-4 text-sm leading-relaxed text-[#5C615E]">{f.answer}</p>}
          </div>
        ))}
        {filtered.length === 0 && <p className="py-10 text-center text-sm text-[#5C615E]">No FAQs match your search.</p>}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: "", phone: "", email: "", subject: "", message: "" });
  const wa = waLink(settings.whatsapp, `Hi ${settings.brand_name || "SpawnCraft"}!`);
  useEffect(() => { document.title = "Contact | SpawnCraft"; }, []);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/contact", form);
      toast.success("Message sent! We'll get back to you soon.");
      setForm({ name: "", phone: "", email: "", subject: "", message: "" });
    } catch (err) { toast.error(apiError(err)); }
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" data-testid="contact-page">
      <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Contact Us</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          {[[Phone, "Phone", settings.phone || "Coming soon — set in Admin Settings"],
            [MessageCircle, "WhatsApp", settings.whatsapp || "Coming soon"],
            [Mail, "Email", settings.email || "Coming soon"],
            [MapPin, "Address", settings.address || "Coming soon"]].map(([Icon, label, val]) => (
            <div key={label} className="flex items-start gap-4 rounded-xl border border-[#DCD7CB] bg-white p-5">
              <Icon className="h-5 w-5 text-[#113826]" />
              <div><p className="text-xs font-bold uppercase tracking-wide text-[#5C615E]">{label}</p><p className="text-sm">{val}</p></div>
            </div>
          ))}
          <div className="flex gap-3">
            {settings.phone && <a href={`tel:${settings.phone}`} data-testid="contact-call-btn" className="rounded-full bg-[#113826] px-6 py-2.5 text-sm font-bold text-white">Call</a>}
            <a href={wa || "#"} onClick={(e) => { if (!wa) { e.preventDefault(); toast.info("WhatsApp number coming soon."); } }} target="_blank" rel="noopener noreferrer" data-testid="contact-whatsapp-btn"
              className="rounded-full bg-[#1e7d4f] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#176340]">WhatsApp</a>
          </div>
        </div>
        <form onSubmit={submit} className="rounded-xl border border-[#DCD7CB] bg-white p-6" data-testid="contact-form">
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" required data-testid="contact-name-input" className={inputCls} />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" data-testid="contact-phone-input" className={inputCls} />
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" placeholder="Email" data-testid="contact-email-input" className={inputCls} />
            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject" data-testid="contact-subject-input" className={inputCls} />
          </div>
          <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Your message…" rows={5} required data-testid="contact-message-input" className={`${inputCls} mt-3`} />
          <button type="submit" data-testid="contact-submit-btn" className="mt-4 rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Send Enquiry</button>
        </form>
      </div>
    </div>
  );
}

export function WholesalePage() {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: "", business_name: "", phone: "", email: "", location: "", product: "", quantity: "", message: "" });
  const wa = waLink(settings.whatsapp, `Hi ${settings.brand_name || "SpawnCraft"}, I'm interested in wholesale/bulk pricing.`);
  useEffect(() => { document.title = "Wholesale & Bulk Orders | SpawnCraft"; }, []);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/wholesale", form);
      toast.success("Enquiry received! We'll contact you with wholesale pricing.");
      setForm({ name: "", business_name: "", phone: "", email: "", location: "", product: "", quantity: "", message: "" });
    } catch (err) { toast.error(apiError(err)); }
  };
  const fields = [["name", "Name*"], ["business_name", "Business Name"], ["phone", "Phone*"], ["email", "Email"], ["location", "Location"], ["product", "Product Interested In"], ["quantity", "Quantity Required"]];
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" data-testid="wholesale-page">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A3728]">For Farms & Businesses</p>
      <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Wholesale & Bulk Orders</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C615E]">
        SpawnCraft supplies mushroom farms, commercial growers, agricultural businesses, distributors and resellers with bulk mushroom spawn and seeds at wholesale pricing. Tell us your requirement and we'll respond with a quote.
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="rounded-xl border border-[#DCD7CB] bg-white p-6" data-testid="wholesale-form">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(([key, label]) => (
              <input key={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={label}
                required={label.includes("*")} data-testid={`wholesale-${key}-input`} className={inputCls} />
            ))}
          </div>
          <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Message / requirement details" rows={4}
            data-testid="wholesale-message-input" className={`${inputCls} mt-3`} />
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" data-testid="wholesale-submit-btn" className="rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Request Wholesale Quote</button>
            <a href={wa || "#"} onClick={(e) => { if (!wa) { e.preventDefault(); toast.info("WhatsApp number coming soon."); } }} target="_blank" rel="noopener noreferrer"
              data-testid="wholesale-page-whatsapp-btn" className="rounded-full bg-[#1e7d4f] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#176340]">WhatsApp Us</a>
          </div>
        </form>
        <div className="rounded-xl bg-[#4A3728] p-8 text-[#F5F2EA]">
          <h2 className="font-serif text-2xl font-semibold">Who we serve</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-[#e0d8cc]">
            {["Mushroom farmers & farms", "Commercial growers", "Agricultural businesses", "Distributors & resellers", "Large buyers & institutions"].map((x) => (
              <li key={x} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#d8c7a8]" />{x}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-[#d8c7a8]">Bulk pricing depends on quantity, product and location. Enquiries are typically answered within 1-2 business days.</p>
        </div>
      </div>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-28 text-center" data-testid="not-found-page">
      <p className="font-serif text-7xl font-bold text-[#DCD7CB]">404</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#113826]">Page not found</h1>
      <p className="mt-2 text-sm text-[#5C615E]">The page you're looking for doesn't exist or was moved.</p>
      <Link to="/" className="mt-6 inline-block rounded-full bg-[#113826] px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1a4d35]">Back to Home</Link>
    </div>
  );
}
