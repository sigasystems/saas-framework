import { NextResponse } from "next/server";

import { pruneAuditLogs } from "@/lib/audit";
import { getEnv } from "@/lib/env";

export async function GET(request: Request) {
  const env = getEnv();

  if (env.CRON_SECRET) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } else if (env.NODE_ENV === "production") {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }

  const result = await pruneAuditLogs();
  return NextResponse.json({ ok: true, ...result });
}
