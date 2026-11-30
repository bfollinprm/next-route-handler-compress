import { gzipSync } from "node:zlib";

// The same document, compressed by the handler itself: the usual workaround
// when `compress` leaves a Route Handler's response alone. Since 16.4.5 Next
// drops the handler's `Content-Encoding`, so the gzip bytes go out unlabeled.
export const dynamic = "force-dynamic";

export async function GET() {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  return new Response(gzipSync(html), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Encoding": "gzip" },
  });
}
