import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { api, imgUrl } from "../lib/api";

export function GuidesList() {
  const [guides, setGuides] = useState([]);
  useEffect(() => {
    document.title = "Growing Guides | SpawnCraft";
    api.get("/guides").then((r) => setGuides(r.data)).catch(() => {});
  }, []);
  const cats = [...new Set(guides.map((g) => g.category))];
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" data-testid="guides-page">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A3728]">Knowledge Centre</p>
      <h1 className="font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">Growing Guides</h1>
      <p className="mt-2 max-w-2xl text-sm text-[#5C615E]">Learn mushroom cultivation, seed sowing and everything in between — from beginners to commercial growers.</p>
      {cats.map((cat) => (
        <div key={cat} className="mt-10">
          <h2 className="mb-4 font-serif text-2xl font-semibold text-[#113826]">{cat}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {guides.filter((g) => g.category === cat).map((g) => (
              <Link key={g.id} to={`/guides/${g.slug}`} data-testid={`guide-card-${g.slug}`}
                className="group overflow-hidden rounded-xl border border-[#DCD7CB] bg-white transition-transform hover:-translate-y-1">
                <div className="aspect-video overflow-hidden">
                  <img src={imgUrl(g.image)} alt={g.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-xl font-semibold text-[#113826]">{g.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-[#5C615E]">{g.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function GuideDetail() {
  const { slug } = useParams();
  const [guide, setGuide] = useState(null);
  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    api.get(`/guides/${slug}`).then((r) => {
      setGuide(r.data);
      document.title = r.data.seo_title || r.data.title;
    }).catch(() => setNotFound(true));
  }, [slug]);
  if (notFound) return <div className="py-24 text-center"><h1 className="font-serif text-3xl text-[#113826]">Guide not found</h1></div>;
  if (!guide) return <div className="mx-auto max-w-3xl animate-pulse px-4 py-12"><div className="h-64 rounded-xl bg-[#EBE8DF]" /></div>;
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6" data-testid="guide-detail-page">
      <Link to="/guides" className="text-sm font-semibold text-[#113826] hover:underline">← All Guides</Link>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#4A3728]">{guide.category}</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-[#113826] sm:text-4xl">{guide.title}</h1>
      {guide.image && <img src={imgUrl(guide.image)} alt={guide.title} className="mt-6 w-full rounded-xl object-cover" style={{ maxHeight: 380 }} />}
      <div className="rich-content mt-6 text-[#0F1A15]" dangerouslySetInnerHTML={{ __html: guide.content }} />
      <div className="mt-10 rounded-xl bg-[#113826] p-6 text-center text-[#F5F2EA]">
        <p className="font-serif text-xl font-semibold">Ready to start growing?</p>
        <Link to="/shop" className="mt-3 inline-block rounded-full bg-[#F5F2EA] px-7 py-2.5 text-sm font-bold text-[#113826] transition-colors hover:bg-white">Shop Spawn & Seeds</Link>
      </div>
    </article>
  );
}
