// A large HTML document from a Route Handler: here 21.6 MB, which is too big
// to send through a proxy or gateway that caps payloads at 10 MB unless it is
// compressed first.
//
// Compression: none here. It relies on Next's `compress: true` in
// next.config.mjs to gzip the response, the same as for /page. It doesn't
// happen.
export const dynamic = "force-dynamic";

export async function GET() {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
