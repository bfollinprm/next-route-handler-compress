import { gzipSync } from "node:zlib";

// The same document as /body.
//
// Compression: done here, with Node's zlib, and labeled with
// `Content-Encoding: gzip`. This is the usual workaround for `compress`
// skipping Route Handlers. Since 16.4.5 Next drops the handler's
// `Content-Encoding`, so the gzip bytes go out unlabeled.
export const dynamic = "force-dynamic";

export async function GET() {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  return new Response(gzipSync(html), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Encoding": "gzip" },
  });
}
