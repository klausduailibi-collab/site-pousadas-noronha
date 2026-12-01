import { PraiaPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("pt", "/estrela-praia/", T.pt.praiaTitle + " – Fernando de Noronha", T.pt.praiaIntro);
export default function P() { return <PraiaPage lang="pt" />; }
