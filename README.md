# An App Router Route Handler can't send a compressed response on Next.js 16.4.5

## Why you'd want to

Self-hosted Next apps often sit behind something that caps the size of a
response: AWS API Gateway allows 10 MB, Lambda 6 MB, and many proxies and load
balancers have similar limits. A route that returns a large document, such as
a typeset paper as HTML, a big JSON export or a report, can run to tens of
megabytes. Text like that compresses 10–400×, so the normal answer is to gzip
it on the server and send the much smaller compressed bytes.

There are two ways to do that in Next:

1. **Let Next do it.** Next's built-in `compress` option gzips responses.
2. **Do it in the handler.** Gzip the body with Node's `zlib` and set
   `Content-Encoding: gzip`.

For an App Router Route Handler on 16.4.5, neither works:

- `compress` has never compressed an App Router Route Handler's response, on
  16.4.2 or 16.4.5. That's a bug, explained under "Cause" below. Pages and
  Pages Router API routes are compressed normally.
- Compressing in the handler worked through 16.4.2. 16.4.5 strips
  `Content-Encoding` from every App Router Route Handler response (the fix for
  GHSA-pc58-hwjq-p385). The gzip bytes still go out, but unlabeled, so clients
  can't decode them. Pages Router API routes aren't affected.

## The routes

`next.config.mjs` sets `compress: true` explicitly (it's also the default).

| Route | What it is | Who compresses it |
| --- | --- | --- |
| `/page` | App Router page, for comparison | Next's `compress` |
| `/body` | App Router Route Handler returning 21.6 MB of HTML | Next's `compress` |
| `/body-self-compressed` | App Router Route Handler, same HTML | The handler, with `zlib.gzipSync` and `Content-Encoding: gzip` |
| `/api/body` | Pages Router API route, same HTML | Next's `compress` |
| `/api/body-self-compressed` | Pages Router API route, same HTML | The handler, with `zlib.gzipSync` and `Content-Encoding: gzip` |

## Run it

Next.js 16.4.5, Node.js v26.8.2:

```sh
npm install
npm run build
npm run check
```

`npm run check` starts the built standalone server, asks each route for its
response the way a browser does (`Accept-Encoding: gzip`), and reports what
was sent over the wire.

## What you'll see

| Route | 16.4.5 | 16.4.2 |
| --- | --- | --- |
| `/page` | PASS: gzip, 5.1 KB | PASS: gzip, 5.1 KB |
| `/body` | **FAIL: not compressed, 20.6 MB** | **FAIL: not compressed, 20.6 MB** |
| `/body-self-compressed` | **FAIL: gzip bytes, no `Content-Encoding`, unreadable** | PASS: gzip, 51.2 KB |
| `/api/body` | PASS: gzip, 51.2 KB | PASS: gzip, 51.2 KB |
| `/api/body-self-compressed` | PASS: gzip, 51.2 KB | PASS: gzip, 51.2 KB |

The 16.4.5 output in full:

```
PASS  /page  (App Router page, left to `compress`)
      sent:             5.1 KB
      Content-Encoding: gzip
      client can read:  yes

FAIL  /body  (App Router Route Handler, left to `compress`)
      sent:             20.6 MB  <- over the 10 MB limit
      Content-Encoding: (none)
      client can read:  yes

FAIL  /body-self-compressed  (App Router Route Handler, gzips itself)
      sent:             51.2 KB
      Content-Encoding: (none)
      client can read:  no  <- gzip bytes with no Content-Encoding header

PASS  /api/body  (Pages Router API route, left to `compress`)
      sent:             51.2 KB
      Content-Encoding: gzip
      client can read:  yes

PASS  /api/body-self-compressed  (Pages Router API route, gzips itself)
      sent:             51.2 KB
      Content-Encoding: gzip
      client can read:  yes
```

To compare with 16.4.2:

```sh
npm install --no-save next@16.4.2
npm run build   # prints a security-advisory warning for 16.4.2 and exits non-zero; the build itself succeeds
npm run check
```

Expected on 16.4.5: `/body` comes back gzipped like `/api/body`, about 51 KB.
With the one-line fix below, it does.

## Cause

Both App Router failures are in `sendResponse`
(`packages/next/src/server/send-response.ts`). It copies a Route Handler's
`Response` onto the Node response, which Pages Router API routes write to
directly, so they never go through it.

- **`compress` skips the response.** `sendResponse` copies headers with
  `res.appendHeader`. For a header that isn't set yet, Node stores it as an
  array. The compression middleware then sees `Content-Type` as
  `['text/html; charset=utf-8']`, treats it as not compressible, and skips
  the response. To see that in the server's log, run
  `DEBUG=compression node .next/standalone/server.js` and request `/body`:

  ```
  compression [ 'text/html; charset=utf-8' ] not compressible
  compression no compression: filtered
  ```

  Using `res.setHeader` when the header isn't already set, and `appendHeader`
  only for the multi-value headers, makes `/body` come back gzipped.

- **The handler's own `Content-Encoding` is dropped.** 16.4.5 added a list of
  headers `sendResponse` won't copy: `content-length`, `content-encoding` and
  `transfer-encoding`. That's right for a forwarded `fetch` response, whose
  body `fetch` has already decoded. It also catches a handler that compressed
  its own body.
