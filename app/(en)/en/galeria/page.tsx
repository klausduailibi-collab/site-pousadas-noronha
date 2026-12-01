import { GalleryPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("en", "/galeria/", T.en.galleryTitle + " – Estrela Cordel", T.en.galleryIntro);
export default function P() { return <GalleryPage lang="en" />; }
