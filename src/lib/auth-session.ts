import { fetchAuthSession } from "aws-amplify/auth";

const AUTH_SESSION_TIMEOUT_ERROR = "AUTH_SESSION_TIMEOUT";

export async function fetchAuthSessionWithTimeout(timeoutMs = 10000) {
  let timer: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      fetchAuthSession(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(AUTH_SESSION_TIMEOUT_ERROR));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

export function isAuthSessionTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.message === AUTH_SESSION_TIMEOUT_ERROR;
}
