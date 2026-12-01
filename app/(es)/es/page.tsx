import { HomePage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("es", "/", T.es.metaTitle, T.es.metaDesc);
export default function P() { return <HomePage lang="es" />; }
