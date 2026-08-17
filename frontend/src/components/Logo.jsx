import { imgUrl } from "../lib/api";
import { Sprout } from "lucide-react";

export const Logo = ({ settings = {}, className = "", light = false }) => {
  if (settings.logo_url) {
    return <img src={imgUrl(settings.logo_url)} alt={settings.brand_name || "SpawnCraft"} className={`h-10 w-auto ${className}`} data-testid="brand-logo" />;
  }
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} data-testid="brand-logo">
      <span className={`flex h-9 w-9 items-center justify-center rounded-full ${light ? "bg-[#F5F2EA]" : "bg-[#113826]"}`}>
        <Sprout className={`h-5 w-5 ${light ? "text-[#113826]" : "text-[#F5F2EA]"}`} strokeWidth={2.2} />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-serif text-xl font-bold tracking-tight ${light ? "text-[#F5F2EA]" : "text-[#113826]"}`}>
          Spawn<span className={light ? "text-[#d8c7a8]" : "text-[#4A3728]"}>Craft</span>
        </span>
      </span>
    </span>
  );
};
