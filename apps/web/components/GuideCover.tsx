import { categoryBySlug, type CategorySlug } from "@/lib/data";
import { Icon } from "./Icon";

// Generated cover until real screenshots exist: category colours + a striped sun + the category sign.
export function GuideCover({ category, seed, className = "" }: { category: CategorySlug; seed: string; className?: string }) {
  const cat = categoryBySlug(category)!;
  const [a, b] = cat.hue;
  const offset = (seed.length * 37) % 60;
  return (
    <div className={`overflow-hidden ${className.includes("absolute") ? "" : "relative"} ${className}`}
      style={{ background: `linear-gradient(160deg, ${b} 0%, #1c0f35 75%)` }}>
      <div className="absolute rounded-full opacity-90"
        style={{ width: "62%", aspectRatio: "1", right: `${offset - 20}%`, bottom: "-28%",
          background: `repeating-linear-gradient(180deg, ${a} 0 14px, transparent 14px 19px)` }} />
      <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: "linear-gradient(transparent, rgba(20,10,38,.85))" }} />
      <Icon name={category} size={44} className="absolute left-4 top-4 text-sand/90" />
    </div>
  );
}
