// A dynamic page, for comparison: Next's `compress` gzips it.
export const dynamic = "force-dynamic";

export default function Page() {
  return <p>{"lorem ipsum dolor sit amet ".repeat(20000)}</p>;
}
