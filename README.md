# Route Handler responses are never compressed by `compress`

Repro for a Next.js bug: with the built-in `compress` option on (the default), a
dynamic page is gzipped but an App Router Route Handler's response never is.

Tested with Next.js 16.4.5 and Node.js v26.8.2.

```sh
npm install
npm run build
npm start   # standalone server on :3000, with the compression middleware's debug log
```

In another terminal:

```sh
curl -s -D - -o out.bin -H "Accept-Encoding: gzip" http://localhost:3000/pg  | grep -i content-encoding; wc -c < out.bin
curl -s -D - -o out.bin -H "Accept-Encoding: gzip" http://localhost:3000/big | grep -i content-encoding; wc -c < out.bin
```

- `/pg` (page): `Content-Encoding: gzip`, about 5 KB.
- `/big` (Route Handler, `text/html`): no `Content-Encoding`, 21.6 MB.

The server log shows why the handler response is skipped:

```
compression [ 'text/html; charset=utf-8' ] not compressible
compression no compression: filtered
```

`sendResponse` copies the handler's headers with `res.appendHeader`, which
stores a header that isn't set yet as an array. The compression middleware then
reads `Content-Type` as an array and treats it as not compressible.
