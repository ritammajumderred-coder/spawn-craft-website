import { Star, MessageCircle } from "lucide-react";
import { waLink } from "../lib/api";
import { useStore } from "../context/StoreContext";
import { toast } from "sonner";

export const Stars = ({ rating = 0, size = 14 }) => (
  <span className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} size={size} className={i <= Math.round(rating) ? "fill-[#b8860b] text-[#b8860b]" : "text-[#DCD7CB]"} />
    ))}
  </span>
);

export const WhatsAppFloat = () => {
  const { settings } = useStore();
  const href = waLink(settings.whatsapp, `Hi ${settings.brand_name || "SpawnCraft"}, I'd like to place an order.`);
  const onClick = (e) => {
    if (!href) {
      e.preventDefault();
      toast.info("WhatsApp number will be available soon. Please use the contact form.");
    }
  };
  return (
    <a
      href={href || "#"}
      onClick={onClick}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="whatsapp-float-btn"
      className="no-print fixed bottom-5 right-5 z-50 flex h-13 w-13 items-center justify-center rounded-full bg-[#1e7d4f] p-3.5 text-white shadow-lg transition-transform hover:scale-110"
      aria-label="Order on WhatsApp"
    >
      <MessageCircle className="h-6 w-6" />
    </a>
  );
};

export const SectionTitle = ({ eyebrow, title, right }) => (
  <div className="mb-8 flex items-end justify-between gap-4">
    <div>
      {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#4A3728]">{eyebrow}</p>}
      <h2 className="font-serif text-2xl font-semibold text-[#113826] sm:text-3xl lg:text-4xl">{title}</h2>
    </div>
    {right}
  </div>
);
