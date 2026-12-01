import { RoomsPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("es", "/acomodacoes/", T.es.roomsTitle + " – Fernando de Noronha", T.es.roomsIntro);
export default function P() { return <RoomsPage lang="es" />; }
