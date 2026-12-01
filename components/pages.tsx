import Link from "next/link";
import type { Lang } from "@/lib/site";
import { POUSADAS, SITE_URL, whatsappUrl } from "@/lib/site";
import { ROOMS, GALLERY, PRAIA_ROOMS, PRAIA_GALLERY, T } from "@/lib/i18n";
import { getPosts } from "@/lib/posts";
import { Header, Footer, Pic, CordelBand, RoomCard } from "./ui";
import BookButton from "./BookButton";

function lodgingJsonLd(lang: Lang) {
  const t = T[lang];
  return {
    "@context": "https://schema.org",
    "@graph": (["cordel", "praia"] as const).map((id) => ({
      "@type": "LodgingBusiness",
      name: POUSADAS[id].name,
      url: `${SITE_URL}${id === "cordel" ? "/" : "/estrela-praia/"}`,
      address: { "@type": "PostalAddress", streetAddress: POUSADAS[id].address, addressLocality: "Fernando de Noronha", addressRegion: "PE", addressCountry: "BR" },
      telephone: "+55 81 98353-8832",
      sameAs: [POUSADAS[id].instagram],
      description: id === "cordel" ? t.cordelBlurb : t.praiaBlurb,
    })),
  };
}

export function HomePage({ lang }: { lang: Lang }) {
  const t = T[lang];
  const posts = getPosts().slice(0, 3);
  return (
    <>
      <Header lang={lang} path={lang === "pt" ? "/" : `/${lang}/`} />
      <main>
        <section className="hero">
          <Pic name="hero-web-scaled" alt="Morros Dois Irmãos e o mar turquesa de Fernando de Noronha" priority className="hero-img" />
          <div className="hero-card">
            <h1>{t.heroTitle}</h1>
            <p>{t.heroText}</p>
            <BookButton lang={lang} className="btn">{t.heroCta}</BookButton>
          </div>
        </section>
        <CordelBand />

        <section className="wrap section">
          <h2 className="h2">{t.twoTitle}</h2>
          <div className="two">
            <article className="pousada">
              <Pic name="galeria-4" alt="Casa azul-turquesa da Pousada Estrela Cordel entre a vegetação" sizes="(max-width: 800px) 100vw, 50vw" />
              <h3>{POUSADAS.cordel.name}</h3>
              <p>{t.cordelBlurb}</p>
              <div className="row">
                <Link className="btn btn-ghost" href={t.paths.rooms}>{t.seeRooms}</Link>
                <BookButton lang={lang} pousada="cordel" className="btn">{t.book}</BookButton>
              </div>
            </article>
            <article className="pousada">
              <Pic name="praia-mesa-externa-com-sofa-ambiente-verde" alt="Quintal da Pousada Estrela Praia com sofá, mesa e jardim" sizes="(max-width: 800px) 100vw, 50vw" />
              <h3>{POUSADAS.praia.name}</h3>
              <p>{t.praiaBlurb}</p>
              <div className="row">
                <Link className="btn btn-ghost" href={t.paths.praia}>{t.seePraia}</Link>
                <BookButton lang={lang} pousada="praia" className="btn">{t.book}</BookButton>
              </div>
            </article>
          </div>
        </section>

        <section className="direct">
          <div className="wrap direct-in">
            <h2 className="h2">{t.directTitle}</h2>
            <p>{t.directText}</p>
            <a className="btn btn-wa" href={whatsappUrl(t.waMsg("Estrela Cordel / Estrela Praia"))} target="_blank" rel="noopener">WhatsApp (81) 98353-8832</a>
          </div>
        </section>

        <section className="wrap section">
          <h2 className="h2">{t.roomsTitle}</h2>
          <p className="lead">{t.roomsIntro}</p>
          <div className="rooms">{ROOMS.map((r) => <RoomCard key={r.id} lang={lang} room={r} />)}</div>
        </section>

        <section className="wrap section">
          <h2 className="h2">{t.praiaRoomsTitle}</h2>
          <p className="lead">{t.praiaIntro}</p>
          <div className="rooms">{PRAIA_ROOMS.map((r) => <RoomCard key={r.id} lang={lang} room={r} />)}</div>
          <p><Link href={t.paths.praia} className="link">{t.seePraia}</Link></p>
        </section>

        <section className="wrap section split">
          <Pic name="galeria-7" alt="Salão do café da manhã da Pousada Estrela Cordel" sizes="(max-width: 800px) 100vw, 50vw" />
          <div>
            <h2 className="h2">{t.breakfastTitle}</h2>
            <p className="lead">{t.breakfastText}</p>
          </div>
        </section>

        <section className="wrap section">
          <h2 className="h2">{t.latest}</h2>
          <div className="posts">
            {posts.map((p) => (
              <Link key={p.slug} href={`/${p.slug}/`} className="post-card">
                {p.cover && <Pic name={p.cover.replace("/img/", "")} alt={p.coverAlt || p.title} sizes="(max-width: 800px) 100vw, 33vw" />}
                <h3>{p.title}</h3>
              </Link>
            ))}
          </div>
          <p><Link href="/blog/" className="link">{t.allPosts}</Link></p>
        </section>
      </main>
      <Footer lang={lang} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lodgingJsonLd(lang)) }} />
    </>
  );
}

export function RoomsPage({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <>
      <Header lang={lang} path={lang === "pt" ? "/acomodacoes/" : `/${lang}/acomodacoes/`} />
      <main className="wrap section">
        <h1 className="h1">{t.roomsTitle}</h1>
        <p className="lead">{t.roomsIntro}</p>
        {ROOMS.map((r) => (
          <section key={r.id} className="room-full">
            <RoomCard lang={lang} room={r} />
            <div className="thumbs">
              {r.gallery.map((g) => <Pic key={g} name={g} alt={r.name[lang]} sizes="(max-width: 800px) 50vw, 25vw" />)}
            </div>
          </section>
        ))}
      </main>
      <Footer lang={lang} />
    </>
  );
}

export function GalleryPage({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <>
      <Header lang={lang} path={lang === "pt" ? "/galeria/" : `/${lang}/galeria/`} />
      <main className="wrap section">
        <h1 className="h1">{t.galleryTitle}</h1>
        <p className="lead">{t.galleryIntro}</p>
        <div className="gallery">
          {GALLERY.map((g) => <Pic key={g.img} name={g.img} alt={g.alt} sizes="(max-width: 800px) 100vw, 50vw" />)}
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}

export function PraiaPage({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <>
      <Header lang={lang} path={lang === "pt" ? "/estrela-praia/" : `/${lang}/estrela-praia/`} />
      <main>
        <section className="hero">
          <Pic name="praia-hero" alt="Pôr do sol na praia em Fernando de Noronha, com o morro em silhueta" priority className="hero-img" />
          <div className="hero-card">
            <h1>{t.praiaTitle}</h1>
            <p>{t.praiaIntro}</p>
            <BookButton lang={lang} pousada="praia" className="btn">{t.book}</BookButton>
          </div>
        </section>
        <CordelBand />

        <section className="wrap section split">
          <Pic name="praia-caminho-entrada" alt="Caminho de madeira pelo gramado na entrada da Pousada Estrela Praia" sizes="(max-width: 800px) 100vw, 50vw" />
          <div>
            <h2 className="h2">{t.whereTitle}</h2>
            <p className="lead">{t.praiaWhere}</p>
            <p>{t.praiaYard}</p>
            <p>{POUSADAS.praia.address}</p>
            <h3 className="info-t">{t.praiaInfoTitle}</h3>
            <ul className="info">{t.praiaInfo.map((x) => <li key={x}>{x}</li>)}</ul>
            <a className="btn btn-ghost" href={POUSADAS.praia.mapsUrl} target="_blank" rel="noopener">{t.directions}</a>
          </div>
        </section>

        <section className="wrap section">
          <h2 className="h2">{t.praiaRoomsTitle}</h2>
          {PRAIA_ROOMS.map((r) => (
            <section key={r.id} className="room-full">
              <RoomCard lang={lang} room={r} />
              <div className="thumbs">
                {r.gallery.map((g) => <Pic key={g} name={g} alt={r.name[lang]} sizes="(max-width: 800px) 50vw, 25vw" />)}
              </div>
            </section>
          ))}
        </section>

        <section className="wrap section">
          <h2 className="h2">{t.praiaGalleryTitle}</h2>
          <div className="gallery">
            {PRAIA_GALLERY.map((g) => <Pic key={g.img} name={g.img} alt={g.alt} sizes="(max-width: 800px) 100vw, 50vw" />)}
          </div>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
