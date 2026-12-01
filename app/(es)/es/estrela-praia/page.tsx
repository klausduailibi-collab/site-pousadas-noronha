import { PraiaPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("es", "/estrela-praia/", T.es.praiaTitle + " – Fernando de Noronha", T.es.praiaIntro);
export default function P() { return <PraiaPage lang="es" />; }
