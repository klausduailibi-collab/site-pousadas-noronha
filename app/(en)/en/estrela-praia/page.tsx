import { PraiaPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("en", "/estrela-praia/", T.en.praiaTitle + " – Fernando de Noronha", T.en.praiaIntro);
export default function P() { return <PraiaPage lang="en" />; }
