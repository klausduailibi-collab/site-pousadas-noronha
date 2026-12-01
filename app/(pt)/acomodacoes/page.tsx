import { RoomsPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("pt", "/acomodacoes/", T.pt.roomsTitle + " – Fernando de Noronha", T.pt.roomsIntro);
export default function P() { return <RoomsPage lang="pt" />; }
