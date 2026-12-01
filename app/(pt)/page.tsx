import { HomePage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("pt", "/", T.pt.metaTitle, T.pt.metaDesc);
export default function P() { return <HomePage lang="pt" />; }
