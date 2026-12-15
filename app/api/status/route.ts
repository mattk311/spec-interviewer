import { NextResponse } from "next/server";
import { hasApiKey, publicConfig } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const config = publicConfig();
  return NextResponse.json({
    configured: hasApiKey(),
    model: config.model,
    maxUserTurns: config.maxUserTurns,
    rateLimitRequests: config.rateLimitRequests,
    rateLimitWindowMinutes: Math.round(config.rateLimitWindowMs / 60_000),
  });
}
