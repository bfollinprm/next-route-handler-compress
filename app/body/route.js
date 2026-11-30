// A large HTML document from a Route Handler: here 21.6 MB, which is too big
// to send through a proxy or gateway that caps payloads at 10 MB unless it is
// compressed first. It leaves compression to Next's built-in `compress`.
export const dynamic = "force-dynamic";

export async function GET() {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
