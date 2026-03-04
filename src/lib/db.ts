import mysql from "mysql2/promise";

const DEFAULT_PORT = 3306;
const DEFAULT_REGION = "ap-northeast-1";
const DEFAULT_SSM_PARAM_NAME = "/amplify/mysql_haap";

type DbConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  schema?: string;
};

type DbConfigSource = "env" | "ssm" | "mysql_haap_env" | "none";

declare global {
  var keiriDashboardPoolPromise: Promise<mysql.Pool | null> | undefined;
  var keiriDashboardDbConfigPromise: Promise<DbConfig | null> | undefined;
  var keiriDashboardResolvedDbConfig: DbConfig | null | undefined;
  var keiriDashboardDbConfigSource: DbConfigSource | undefined;
}

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

function envNumber(name: string, fallback: number): number {
  const value = Number(env(name));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function normalizeConfig(raw: {
  host?: unknown;
  port?: unknown;
  user?: unknown;
  password?: unknown;
  database?: unknown;
  schema?: unknown;
}): DbConfig | null {
  const host = String(raw.host ?? "").trim();
  const user = String(raw.user ?? "").trim();
  const password = String(raw.password ?? "").trim();
  const database = String(raw.database ?? "").trim();
  const schemaRaw = String(raw.schema ?? "").trim();
  const parsedPort = Number(raw.port ?? DEFAULT_PORT);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_PORT;

  if (!host || !user || !password || !database) {
    return null;
  }

  return {
    host,
    port,
    user,
    password,
    database,
    schema: schemaRaw || undefined,
  };
}

function readEnvConfig(): DbConfig | null {
  return normalizeConfig({
    host: env("DB_HOST") || env("MYSQL_HOST"),
    port: env("DB_PORT") || env("MYSQL_PORT") || DEFAULT_PORT,
    user: env("DB_USER") || env("MYSQL_USER"),
    password: env("DB_PASSWORD") || env("MYSQL_PASSWORD"),
    database: env("DB_NAME") || env("MYSQL_DATABASE"),
    schema: env("DB_SCHEMA") || env("MYSQL_SCHEMA") || undefined,
  });
}

function parseMysqlHaap(raw?: string): DbConfig | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const cfg = normalizeConfig({
        host: (parsed as Record<string, unknown>).host,
        port: (parsed as Record<string, unknown>).port,
        user: (parsed as Record<string, unknown>).user,
        password: (parsed as Record<string, unknown>).password,
        database: (parsed as Record<string, unknown>).database,
        schema: (parsed as Record<string, unknown>).schema,
      });
      if (cfg) {
        return cfg;
      }
    }
  } catch {
    // JSONでない場合はDSN解釈へフォールバック
  }

  try {
    let dsn = raw;
    if (!dsn.includes("://")) {
      dsn = `mysql://${dsn}`;
    }
    const url = new URL(dsn);
    return normalizeConfig({
      host: url.hostname,
      port: url.port ? Number(url.port) : DEFAULT_PORT,
      user: decodeURIComponent(url.username || ""),
      password: decodeURIComponent(url.password || ""),
      database: (url.pathname || "").replace(/^\//, ""),
      schema: url.searchParams.get("schema") || undefined,
    });
  } catch {
    return null;
  }
}

async function readSsmConfig(): Promise<DbConfig | null> {
  const useSSM = env("USE_SSM").toLowerCase();
  // Amplify SSRのLambdaランタイムでは環境変数が渡らないため、Lambda環境を検出して自動的にSSMを使う
  const isLambdaRuntime = Boolean(env("AWS_LAMBDA_FUNCTION_NAME") || env("LAMBDA_TASK_ROOT"));
  if (useSSM !== "true" && !isLambdaRuntime) {
    return null;
  }

  const region = env("AWS_REGION") || env("AWS_DEFAULT_REGION") || DEFAULT_REGION;
  const parameterName = env("SSM_PARAM_NAME") || DEFAULT_SSM_PARAM_NAME;

  try {
    const dynamicImport = new Function("m", "return import(m)") as (m: string) => Promise<unknown>;
    const ssmMod = (await dynamicImport("@aws-sdk/client-ssm")) as {
      SSMClient: new (input: { region: string }) => {
        send: (command: unknown) => Promise<{ Parameter?: { Value?: string } }>;
      };
      GetParameterCommand: new (input: { Name: string; WithDecryption: boolean }) => unknown;
    };

    const client = new ssmMod.SSMClient({ region });
    const command = new ssmMod.GetParameterCommand({ Name: parameterName, WithDecryption: true });
    const response = await client.send(command);
    const value = response.Parameter?.Value;

    if (!value) {
      throw new Error(`SSM parameter is empty: ${parameterName}`);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new Error(`SSM parameter is not valid JSON: ${parameterName}`);
    }

    const cfg = normalizeConfig({
      host: (parsed as Record<string, unknown>).host,
      port: (parsed as Record<string, unknown>).port,
      user: (parsed as Record<string, unknown>).user,
      password: (parsed as Record<string, unknown>).password,
      database: (parsed as Record<string, unknown>).database,
      schema:
        (parsed as Record<string, unknown>).schema ||
        env("DB_SCHEMA") ||
        env("MYSQL_SCHEMA") ||
        undefined,
    });

    if (!cfg) {
      throw new Error(`SSM parameter missing required fields: ${parameterName}`);
    }

    return cfg;
  } catch (error) {
    console.error("Failed to load DB config from SSM", error);
    return null;
  }
}

async function resolveDbConfig(): Promise<DbConfig | null> {
  const envCfg = readEnvConfig();
  if (envCfg) {
    global.keiriDashboardDbConfigSource = "env";
    return envCfg;
  }

  const ssmCfg = await readSsmConfig();
  if (ssmCfg) {
    global.keiriDashboardDbConfigSource = "ssm";
    return ssmCfg;
  }

  const mysqlHaapCfg = parseMysqlHaap(env("MYSQL_HAAP"));
  if (mysqlHaapCfg) {
    global.keiriDashboardDbConfigSource = "mysql_haap_env";
    return mysqlHaapCfg;
  }

  global.keiriDashboardDbConfigSource = "none";
  return null;
}

async function getDbConfig(): Promise<DbConfig | null> {
  if (!global.keiriDashboardDbConfigPromise) {
    global.keiriDashboardDbConfigPromise = resolveDbConfig().catch((error) => {
      global.keiriDashboardDbConfigPromise = undefined;
      throw error;
    });
  }
  return global.keiriDashboardDbConfigPromise;
}

export function hasDatabaseConfig(): boolean {
  return readEnvConfig() !== null || env("USE_SSM").toLowerCase() === "true" || env("MYSQL_HAAP") !== "";
}

export function getDatabaseName(): string {
  return env("DB_NAME") || env("MYSQL_DATABASE") || global.keiriDashboardResolvedDbConfig?.database || "keiri";
}

export function getSchemaName(): string {
  return env("DB_SCHEMA") || env("MYSQL_SCHEMA") || global.keiriDashboardResolvedDbConfig?.schema || getDatabaseName();
}

export function getImpactTableName(): string {
  return env("DB_IMPACT_TABLE") || "request_impact_accounting";
}

export function getFetchLimit(): number {
  return envNumber("DASHBOARD_FETCH_LIMIT", 300);
}

export function getDbConfigSource(): DbConfigSource | "unknown" {
  return global.keiriDashboardDbConfigSource ?? "unknown";
}

export async function getPool(): Promise<mysql.Pool | null> {
  if (!global.keiriDashboardPoolPromise) {
    global.keiriDashboardPoolPromise = (async () => {
      const cfg = await getDbConfig();
      global.keiriDashboardResolvedDbConfig = cfg;
      if (!cfg) {
        return null;
      }

      return mysql.createPool({
        host: cfg.host,
        user: cfg.user,
        password: cfg.password,
        database: cfg.database,
        port: cfg.port || envNumber("DB_PORT", DEFAULT_PORT),
        waitForConnections: true,
        connectionLimit: envNumber("DB_POOL_SIZE", 10),
        queueLimit: 0,
        decimalNumbers: true,
        timezone: "+09:00",
        charset: "utf8mb4",
        connectTimeout: envNumber("MYSQL_CONNECT_TIMEOUT_MS", 5000),
        enableKeepAlive: true,
      });
    })().catch((error) => {
      global.keiriDashboardPoolPromise = undefined;
      throw error;
    });
  }

  return global.keiriDashboardPoolPromise;
}
