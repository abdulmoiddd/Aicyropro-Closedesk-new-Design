// src/pages/variant-b.jsx
// Homepage, hero variant B of the split test (handoff doc, section 6). Served only at /
// through src/proxy.js. No redirect on /variant-b (it looped on Netlify, see next.config.js);
// a direct visit shows this page with canonical "/", and robots.txt disallows the path.
// When no test is active in the settings, this renders variant A.
import HomePage from "@/components/Home/HomePage";
import { getHomeStaticProps } from "@/lib/homeProps";

export default function HomeVariantB(props) {
  return <HomePage {...props} />;
}

export async function getStaticProps() {
  return getHomeStaticProps("b");
}
