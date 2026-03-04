import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// 一時デバッグエンドポイント: Amplifyランタイムの環境変数を確認する
export async function GET() {
  return NextResponse.json({
    NODE_ENV: process.env.NODE_ENV ?? null,
    AWS_LAMBDA_FUNCTION_NAME: process.env.AWS_LAMBDA_FUNCTION_NAME ?? null,
    LAMBDA_TASK_ROOT: process.env.LAMBDA_TASK_ROOT ?? null,
    AWS_EXECUTION_ENV: process.env.AWS_EXECUTION_ENV ?? null,
    AWS_REGION: process.env.AWS_REGION ?? null,
    USE_SSM: process.env.USE_SSM ?? null,
    DB_HOST: process.env.DB_HOST ? "set" : null,
    DB_USER: process.env.DB_USER ? "set" : null,
    DB_NAME: process.env.DB_NAME ?? null,
  });
}
