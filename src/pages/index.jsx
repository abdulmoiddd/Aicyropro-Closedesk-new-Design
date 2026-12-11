// src/pages/index.jsx
// Homepage, hero variant A. Visitors in the B half of the hero split test are served
// /variant-b at this same URL by src/proxy.js.
import HomePage from "@/components/Home/HomePage";
import { getHomeStaticProps } from "@/lib/homeProps";

export default function Home(props) {
  return <HomePage {...props} />;
}

export async function getStaticProps() {
  return getHomeStaticProps("a");
}
