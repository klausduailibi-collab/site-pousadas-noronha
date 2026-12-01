import { HomePage } from "@/components/pages";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("en", "/", T.en.metaTitle, T.en.metaDesc);
export default function P() { return <HomePage lang="en" />; }
