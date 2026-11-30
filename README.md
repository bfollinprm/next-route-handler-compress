# A Route Handler can't send a compressed response on Next.js 16.4.5

## Why you'd want to

Self-hosted Next apps often sit behind something that caps the size of a
response: AWS API Gateway allows 10 MB, Lambda 6 MB, and many proxies and load
balancers have similar limits. A Route Handler that returns a large document,
such as a typeset paper as HTML, a big JSON export or a report, can run to
tens of megabytes. Text like that compresses 10–400×, so the normal answer is
to gzip it on the server and send the much smaller compressed bytes.

There are two ways to do that in Next, and on 16.4.5 neither works for a
Route Handler:

1. **Let Next do it.** Next's built-in `compress` option (on by default)
   gzips responses. It does that for pages, but it never compresses a Route
   Handler's response. That's a bug, explained under "Cause" below.
2. **Do it in the handler.** Gzip the body yourself and set
   `Content-Encoding: gzip`. This worked until 16.4.5, which strips
   `Content-Encoding` from every Route Handler response (the fix for
   GHSA-pc58-hwjq-p385). The gzip bytes still go out, but unlabeled, so
   clients can't decode them.

## The routes

`next.config.mjs` sets `compress: true` explicitly (it's also the default).

| Route | What it is | Who compresses it |
| --- | --- | --- |
| `/page` | A dynamic page, for comparison | Next's `compress` |
| `/body` | A Route Handler returning 21.6 MB of HTML | Next's `compress` |
| `/body-self-compressed` | The same HTML | The handler, with `zlib.gzipSync` and `Content-Encoding: gzip` |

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

```
PASS  /page  (page, left to `compress`)
      sent:             5.1 KB
      Content-Encoding: gzip
      client can read:  yes

FAIL  /body  (Route Handler, left to `compress`)
      sent:             20.6 MB  <- over the 10 MB limit
      Content-Encoding: (none)
      client can read:  yes

FAIL  /body-self-compressed  (Route Handler, gzips itself)
      sent:             51.2 KB
      Content-Encoding: (none)
      client can read:  no  <- gzip bytes with no Content-Encoding header
```

Expected: `/body` comes back gzipped like `/page`, about 51 KB. With the
one-line fix below, it does.

## Cause

`sendResponse` (`packages/next/src/server/send-response.ts`) copies the
handler's headers onto the Node response with `res.appendHeader`. For a
header that isn't set yet, Node stores it as an array. The compression
middleware then sees `Content-Type` as `['text/html; charset=utf-8']`, treats
it as not compressible, and skips the response. To see that in the server's
log, run `DEBUG=compression node .next/standalone/server.js` and request
`/body`:

```
compression [ 'text/html; charset=utf-8' ] not compressible
compression no compression: filtered
```

Using `res.setHeader` when the header isn't already set, and `appendHeader`
only for the multi-value headers, makes `/body` come back gzipped.
