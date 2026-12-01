import data from "@/content/posts.json";

export type Post = {
  slug: string; title: string; seoTitle: string | null; description: string;
  date: string; modified: string; cover: string | null; coverAlt: string; html: string;
};

export function getPosts(): Post[] {
  return (data as Post[]).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function getPost(slug: string) {
  return (data as Post[]).find((p) => p.slug === slug);
}
