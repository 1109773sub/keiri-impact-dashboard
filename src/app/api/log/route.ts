import { NextRequest, NextResponse } from "next/server";
import { writeAccessLog } from "@/lib/dynamodb";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "リクエストボディが不正です" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "リクエストボディが不正です" }, { status: 400 });
  }

  const bodyObj = body as Record<string, unknown>;
  const eventType = bodyObj.event_type;
  if (typeof eventType !== "string" || !eventType) {
    return NextResponse.json({ error: "event_type が不正です" }, { status: 400 });
  }

  try {
    await writeAccessLog({
      event_type: eventType,
      user_email: typeof bodyObj.user_email === "string" ? bodyObj.user_email : null,
      detail: bodyObj.detail && typeof bodyObj.detail === "object"
        ? (bodyObj.detail as Record<string, unknown>)
        : null,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ログ書き込みに失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
