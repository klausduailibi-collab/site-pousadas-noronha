import { RoomsPage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("en", "/acomodacoes/", T.en.roomsTitle + " – Fernando de Noronha", T.en.roomsIntro);
export default function P() { return <RoomsPage lang="en" />; }
