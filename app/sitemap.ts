import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getPosts } from "@/lib/posts";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/acomodacoes/", "/galeria/", "/estrela-praia/"];
  const out: MetadataRoute.Sitemap = [];
  for (const p of pages) {
    out.push({ url: `${SITE_URL}${p}`, alternates: { languages: { "pt-BR": `${SITE_URL}${p}`, en: `${SITE_URL}/en${p}`, es: `${SITE_URL}/es${p}` } } });
    out.push({ url: `${SITE_URL}/en${p}` }, { url: `${SITE_URL}/es${p}` });
  }
  out.push({ url: `${SITE_URL}/blog/` });
  for (const post of getPosts()) out.push({ url: `${SITE_URL}/${post.slug}/`, lastModified: post.modified });
  return out;
}
