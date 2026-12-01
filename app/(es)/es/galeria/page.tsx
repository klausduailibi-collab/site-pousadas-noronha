import { GalleryPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("es", "/galeria/", T.es.galleryTitle + " – Estrela Cordel", T.es.galleryIntro);
export default function P() { return <GalleryPage lang="es" />; }
