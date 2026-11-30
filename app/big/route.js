export const dynamic = "force-dynamic";

export async function GET() {
  const html = "<p>" + "lorem ipsum dolor sit amet ".repeat(800000) + "</p>";
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
