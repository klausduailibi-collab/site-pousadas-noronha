import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PostView } from "@/components/blog";
import { getPost, getPosts } from "@/lib/posts";
import { pageMeta } from "@/lib/meta";

export const dynamicParams = false;
export function generateStaticParams() { return getPosts().map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) return {};
  const m = pageMeta("pt", `/${p.slug}/`, p.seoTitle || p.title, p.description, false);
  return { ...m, openGraph: { ...m.openGraph, type: "article", images: p.cover ? [{ url: `${p.cover}-1600.webp` }] : m.openGraph?.images } };
}

export default async function P({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) notFound();
  return <PostView post={p} />;
}
