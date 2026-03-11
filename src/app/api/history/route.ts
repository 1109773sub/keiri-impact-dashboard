import { NextResponse } from "next/server";
import { listAccessLogs } from "@/lib/dynamodb";

export async function GET() {
  try {
    const logs = await listAccessLogs(100);
    return NextResponse.json({ logs });
  } catch (err) {
    const message = err instanceof Error ? err.message : "履歴取得に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
