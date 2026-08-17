import { useState, useEffect } from "react";
import { api } from "../lib/api";

export default function EnquiriesAdmin() {
  const [tab, setTab] = useState("wholesale");
  const [wholesale, setWholesale] = useState([]);
  const [contact, setContact] = useState([]);
  const [newsletter, setNewsletter] = useState([]);

  const load = () => {
    api.get("/admin/wholesale").then((r) => setWholesale(r.data));
    api.get("/admin/contact").then((r) => setContact(r.data));
    api.get("/admin/newsletter").then((r) => setNewsletter(r.data));
  };
  useEffect(load, []);

  const setStatus = async (id, status) => { await api.put(`/admin/wholesale/${id}`, { status }); load(); };

  return (
    <div data-testid="admin-enquiries-page">
      <div className="flex gap-2">
        {[["wholesale", `Wholesale (${wholesale.length})`], ["contact", `Contact (${contact.length})`], ["newsletter", `Newsletter (${newsletter.length})`]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} data-testid={`enquiries-tab-${k}`}
            className={`rounded-full px-5 py-2 text-sm font-bold transition-colors ${tab === k ? "bg-[#113826] text-white" : "border border-[#DCD7CB] bg-white"}`}>{l}</button>
        ))}
      </div>

      {tab === "wholesale" && (
        <div className="mt-4 space-y-3" data-testid="wholesale-enquiries-list">
          {wholesale.length === 0 && <p className="rounded-xl border border-dashed border-[#DCD7CB] bg-white py-12 text-center text-sm text-[#5C615E]">No wholesale enquiries yet.</p>}
          {wholesale.map((w) => (
            <div key={w.id} className="rounded-xl border border-[#DCD7CB] bg-white p-4" data-testid={`wholesale-row-${w.id}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-[#113826]">{w.name} {w.business_name && `· ${w.business_name}`}</p>
                <select value={w.status} onChange={(e) => setStatus(w.id, e.target.value)} className="rounded-full border border-[#DCD7CB] px-3 py-1 text-xs font-bold">
                  <option value="new">New</option><option value="contacted">Contacted</option><option value="quoted">Quoted</option><option value="closed">Closed</option>
                </select>
              </div>
              <p className="mt-1 text-sm text-[#5C615E]">{w.phone} {w.email && `· ${w.email}`} {w.location && `· ${w.location}`}</p>
              <p className="mt-1 text-sm">{w.product && <span className="font-semibold">{w.product}</span>} {w.quantity && `— Qty: ${w.quantity}`}</p>
              {w.message && <p className="mt-1 text-sm text-[#5C615E]">"{w.message}"</p>}
              <p className="mt-1 text-xs text-[#5C615E]">{new Date(w.created_at).toLocaleString("en-IN")}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "contact" && (
        <div className="mt-4 space-y-3" data-testid="contact-messages-list">
          {contact.length === 0 && <p className="rounded-xl border border-dashed border-[#DCD7CB] bg-white py-12 text-center text-sm text-[#5C615E]">No contact messages yet.</p>}
          {contact.map((c) => (
            <div key={c.id} className="rounded-xl border border-[#DCD7CB] bg-white p-4">
              <p className="font-bold text-[#113826]">{c.name} <span className="text-xs font-normal text-[#5C615E]">{c.phone} {c.email && `· ${c.email}`}</span></p>
              {c.subject && <p className="text-sm font-semibold">{c.subject}</p>}
              <p className="mt-1 text-sm text-[#5C615E]">{c.message}</p>
              <p className="mt-1 text-xs text-[#5C615E]">{new Date(c.created_at).toLocaleString("en-IN")}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "newsletter" && (
        <div className="mt-4 rounded-xl border border-[#DCD7CB] bg-white" data-testid="newsletter-list">
          <div className="flex items-center justify-between border-b border-[#EBE8DF] p-3">
            <p className="text-sm font-bold text-[#113826]">{newsletter.length} subscribers</p>
            <button onClick={() => {
              const csv = "email,subscribed_at\n" + newsletter.map((n) => `${n.email},${n.created_at}`).join("\n");
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
              a.download = "newsletter-subscribers.csv"; a.click();
            }} data-testid="export-subscribers-btn" className="rounded-full border border-[#4A3728] px-4 py-1.5 text-xs font-bold text-[#4A3728]">Export CSV</button>
          </div>
          {newsletter.map((n) => (
            <div key={n.id} className="flex justify-between border-b border-[#EBE8DF] px-4 py-2 text-sm">
              <span>{n.email}</span><span className="text-xs text-[#5C615E]">{new Date(n.created_at).toLocaleDateString("en-IN")}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
