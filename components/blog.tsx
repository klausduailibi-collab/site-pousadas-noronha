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
    author: post.reviewedBy ? { "@type": "Person", name: post.reviewedBy } : { "@type": "Organization", name: "Pousadas Estrela Cordel e Estrela Praia" },
    publisher: { "@type": "Organization", name: "Pousadas Estrela Cordel e Estrela Praia", url: SITE_URL },
  };
  const faqLd = post.faq?.length ? {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: post.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  } : null;
  const crumbs = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog/` },
      { "@type": "ListItem", position: 3, name: post.title, item: `${SITE_URL}/${post.slug}/` },
    ],
  };
  return (
    <>
      <Header lang="pt" path={`/${post.slug}/`} translated={false} />
      <main className="wrap article">
        <p><Link href="/blog/" className="link">{t.postBack}</Link></p>
        <h1 className="h1">{post.title}</h1>
        <p className="muted">
          {fmt(post.date)}
          {post.modified && post.modified.slice(0, 10) !== post.date.slice(0, 10) && <> · atualizado em {fmt(post.modified.slice(0, 10))}</>}
          {post.reviewedBy && <> · revisado por {post.reviewedBy}</>}
        </p>
        {post.cover && <Pic name={post.cover.replace("/img/", "")} alt={post.coverAlt || post.title} priority sizes="(max-width: 800px) 100vw, 760px" className="cover" />}
        <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
        {post.faq?.length ? (
          <section className="faq">
            <h2 className="h2">Perguntas frequentes</h2>
            {post.faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </section>
        ) : null}
        {post.sources?.length ? (
          <section className="sources">
            <h2>Fontes</h2>
            <ul>{post.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.title}</a></li>)}</ul>
          </section>
        ) : null}
        <aside className="post-cta">
          <p>{t.postCta}</p>
          <BookButton lang="pt" className="btn">{t.heroCta}</BookButton>
        </aside>
      </main>
      <Footer lang="pt" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}
    </>
  );
}
