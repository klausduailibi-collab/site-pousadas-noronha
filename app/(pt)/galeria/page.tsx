import { GalleryPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("pt", "/galeria/", T.pt.galleryTitle + " – Estrela Cordel", T.pt.galleryIntro);
export default function P() { return <GalleryPage lang="pt" />; }
