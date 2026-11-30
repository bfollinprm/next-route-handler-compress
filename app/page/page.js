// A dynamic page, for comparison.
//
// Compression: none here. It relies on Next's `compress: true` in
// next.config.mjs, which gzips it.
export const dynamic = "force-dynamic";

export default function Page() {
  return <p>{"lorem ipsum dolor sit amet ".repeat(20000)}</p>;
}
