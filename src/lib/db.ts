import mysql from "mysql2/promise";

const DEFAULT_PORT = 3306;

declare global {
  var keiriDashboardPool: mysql.Pool | undefined;
}

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

function envNumber(name: string, fallback: number): number {
  const value = Number(env(name));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function hasDatabaseConfig(): boolean {
  return ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"].every((key) => env(key) !== "");
}

export function getDatabaseName(): string {
  return env("DB_NAME") || "keiri";
}

export function getSchemaName(): string {
  return env("DB_SCHEMA") || getDatabaseName();
}

export function getImpactTableName(): string {
  return env("DB_IMPACT_TABLE") || "request_impact_accounting";
}

export function getFetchLimit(): number {
  return envNumber("DASHBOARD_FETCH_LIMIT", 300);
}

export function getPool(): mysql.Pool | null {
  if (!hasDatabaseConfig()) {
    return null;
  }

  if (!global.keiriDashboardPool) {
    global.keiriDashboardPool = mysql.createPool({
      host: env("DB_HOST"),
      user: env("DB_USER"),
      password: env("DB_PASSWORD"),
      database: getDatabaseName(),
      port: envNumber("DB_PORT", DEFAULT_PORT),
      waitForConnections: true,
      connectionLimit: envNumber("DB_POOL_SIZE", 10),
      queueLimit: 0,
      decimalNumbers: true,
      timezone: "+09:00",
      charset: "utf8mb4",
    });
  }

  return global.keiriDashboardPool;
}
