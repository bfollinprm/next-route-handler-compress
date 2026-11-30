export default {
  output: "standalone",
  // Next's built-in gzip for responses (on by default; set here so it's explicit).
  // It compresses /page but never /body.
  compress: true,
};
