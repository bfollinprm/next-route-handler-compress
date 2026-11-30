// The same document as /body, from a Pages Router API route instead of an App
// Router Route Handler.
//
// Compression: none here. It relies on Next's `compress: true` in
// next.config.mjs, which does gzip it.
export default function handler(req, res) {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html);
}
