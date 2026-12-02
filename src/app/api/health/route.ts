export const dynamic = "force-dynamic";

/** Cheap liveness check for any host: no DB, no versions, no environment details. */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
