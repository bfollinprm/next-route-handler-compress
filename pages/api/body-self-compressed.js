import { gzipSync } from "node:zlib";

// The same document as /body-self-compressed, from a Pages Router API route
// instead of an App Router Route Handler.
//
// Compression: done here, with Node's zlib, and labeled with
// `Content-Encoding: gzip`. The header survives because a Pages Router API
// route writes to the Node response directly and never goes through the
// `sendResponse` that drops it.
export default function handler(req, res) {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Encoding", "gzip");
  res.end(gzipSync(html));
}
