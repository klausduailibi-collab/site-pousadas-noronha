import { BlogIndex } from "@/components/blog";
import { pageMeta } from "@/lib/meta";
import { T } from "@/lib/i18n";
export const metadata = pageMeta("pt", "/blog/", T.pt.blogTitle, T.pt.blogIntro, false);
export default function P() { return <BlogIndex />; }
