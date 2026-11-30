// Starts the built standalone server, asks each route for its response the way
// a browser would (`Accept-Encoding: gzip`), and reports what was actually sent
// over the wire: the bytes, the `Content-Encoding` header, and whether a client
// could read the result.
import { spawn } from "node:child_process";
import http from "node:http";
import { gunzipSync } from "node:zlib";

const PORT = 3123;
const LIMIT = 10 * 1024 * 1024; // a typical proxy/gateway payload cap (AWS API Gateway: 10 MB)

const server = spawn("node", [".next/standalone/server.js"], {
  env: { ...process.env, PORT: String(PORT), HOSTNAME: "127.0.0.1" },
  stdio: "ignore",
});

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port: PORT, path, headers: { "Accept-Encoding": "gzip" } }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ encoding: res.headers["content-encoding"] ?? null, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
  });
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      return await get("/page");
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error("server did not start");
}

const mb = (n) => (n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const isGzip = (b) => b[0] === 0x1f && b[1] === 0x8b;

function readable({ encoding, body }) {
  if (encoding === "gzip") return gunzipSync(body).toString().startsWith("<");
  return body.toString("latin1").startsWith("<"); // no Content-Encoding: client reads the bytes as-is
}

try {
  await waitForServer();
  const cases = [
    ["/page", "App Router page, left to `compress`"],
    ["/body", "App Router Route Handler, left to `compress`"],
    ["/body-self-compressed", "App Router Route Handler, gzips itself"],
    ["/api/body", "Pages Router API route, left to `compress`"],
    ["/api/body-self-compressed", "Pages Router API route, gzips itself"],
  ];
  let failed = false;
  for (const [path, label] of cases) {
    const res = await get(path);
    const fits = res.body.length <= LIMIT;
    const ok = readable(res);
    const pass = fits && ok;
    failed ||= !pass;
    console.log(`\n${pass ? "PASS" : "FAIL"}  ${path}  (${label})`);
    console.log(`      sent:             ${mb(res.body.length)}${fits ? "" : "  <- over the 10 MB limit"}`);
    console.log(`      Content-Encoding: ${res.encoding ?? "(none)"}`);
    console.log(
      `      client can read:  ${ok ? "yes" : isGzip(res.body) ? "no  <- gzip bytes with no Content-Encoding header" : "no"}`,
    );
  }
  console.log(
    failed
      ? "\nAn App Router Route Handler cannot get a large response under the limit: `compress` skips it, and Next strips the header it would set itself."
      : "\nAll routes fit under the limit and are readable.",
  );
} finally {
  server.kill();
}
