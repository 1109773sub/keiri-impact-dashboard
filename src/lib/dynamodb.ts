import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = process.env.DYNAMODB_ACCESS_LOG_TABLE ?? "keiri-access-log";

const client = new DynamoDBClient({ region: "ap-northeast-1" });
const docClient = DynamoDBDocumentClient.from(client);

export interface AccessLogItem {
  pk: string;
  sk: string;
  event_type: string;
  user_email?: string;
  detail?: Record<string, unknown>;
  created_at: string;
}

export async function writeAccessLog(params: {
  event_type: string;
  user_email?: string | null;
  detail?: Record<string, unknown> | null;
}): Promise<void> {
  const now = new Date().toISOString();
  const sk = `${now}#${Math.random().toString(36).slice(2, 9)}`;

  const item: Record<string, unknown> = {
    pk: "ALL",
    sk,
    event_type: params.event_type,
    created_at: now,
  };
  if (params.user_email) item.user_email = params.user_email;
  if (params.detail) item.detail = params.detail;

  await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
}

export async function listAccessLogs(limit = 100): Promise<AccessLogItem[]> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "pk = :pk",
      ExpressionAttributeValues: { ":pk": "ALL" },
      ScanIndexForward: false,
      Limit: limit,
    }),
  );
  return (result.Items ?? []) as AccessLogItem[];
}
