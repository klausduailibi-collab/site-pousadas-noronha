import Link from "next/link";
import { getPosts, type Post } from "@/lib/posts";
import { T } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { Header, Footer, Pic } from "./ui";
import BookButton from "./BookButton";

const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

export function BlogIndex() {
  const t = T.pt;
  const posts = getPosts();
  return (
    <>
      <Header lang="pt" path="/blog/" translated={false} />
      <main className="wrap section">
        <h1 className="h1">{t.blogTitle}</h1>
        <p className="lead">{t.blogIntro}</p>
        <div className="posts">
          {posts.map((p) => (
            <Link key={p.slug} href={`/${p.slug}/`} className="post-card">
              {p.cover && <Pic name={p.cover.replace("/img/", "")} alt={p.coverAlt || p.title} sizes="(max-width: 800px) 100vw, 33vw" />}
              <h2>{p.title}</h2>
              <p className="muted">{p.description}</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer lang="pt" />
    </>
  );
}

export function PostView({ post }: { post: Post }) {
  const t = T.pt;
  const ld = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.description,
    datePublished: post.date, dateModified: post.modified, inLanguage: "pt-BR",
    image: post.cover ? `${SITE_URL}${post.cover}-1600.webp` : undefined,
    mainEntityOfPage: `${SITE_URL}/${post.slug}/`,
    publisher: { "@type": "Organization", name: "Pousada Estrela Cordel" },
  };
  return (
    <>
      <Header lang="pt" path={`/${post.slug}/`} translated={false} />
      <main className="wrap article">
        <p><Link href="/blog/" className="link">{t.postBack}</Link></p>
        <h1 className="h1">{post.title}</h1>
        <p className="muted">{fmt(post.date)}</p>
        {post.cover && <Pic name={post.cover.replace("/img/", "")} alt={post.coverAlt || post.title} priority sizes="(max-width: 800px) 100vw, 760px" className="cover" />}
        <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
        <aside className="post-cta">
          <p>{t.postCta}</p>
          <BookButton lang="pt" className="btn">{t.heroCta}</BookButton>
        </aside>
      </main>
      <Footer lang="pt" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
