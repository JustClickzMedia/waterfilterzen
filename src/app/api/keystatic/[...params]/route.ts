import { makeRouteHandler } from "@keystatic/next/route-handler";
import config from "../../../../../keystatic.config.ts";

const handlers = makeRouteHandler({ config });

function enabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.KEYSTATIC_ENABLED === "true";
}

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(req: Request) {
  return enabled() ? handlers.GET(req) : notFound();
}
export async function POST(req: Request) {
  return enabled() ? handlers.POST(req) : notFound();
}
