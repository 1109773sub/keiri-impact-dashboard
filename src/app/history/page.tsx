'use client';

import { useEffect, useState } from 'react';
import { useAuthenticator } from '@aws-amplify/ui-react';
import type { AccessLogItem } from '@/lib/dynamodb';
import { fetchAuthSessionWithTimeout, isAuthSessionTimeoutError } from '@/lib/auth-session';

const EVENT_LABEL: Record<string, string> = {
  login: 'ログイン',
  progress_update: '進捗更新',
};

export default function HistoryPage() {
  const { authStatus, route, user, signOut } = useAuthenticator((context) => [
    context.authStatus,
    context.route,
    context.user,
    context.signOut,
  ]);
  const isAuthenticated = authStatus === 'authenticated' || route === 'authenticated';
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [logs, setLogs] = useState<AccessLogItem[]>([]);
  const [fetchError, setFetchError] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;

    const checkGroups = async () => {
      try {
        const session = await fetchAuthSessionWithTimeout();
        if (cancelled) return;
        const groups =
          (session.tokens?.accessToken?.payload?.['cognito:groups'] as string[]) || [];
        const authorized = groups.includes('ADMIN');
        setAuthError('');
        setIsAuthorized(authorized);

        if (authorized) {
          fetch('/api/history')
            .then((r) => r.json())
            .then((data: { logs?: AccessLogItem[]; error?: string }) => {
              if (cancelled) return;
              if (data.error) setFetchError(data.error);
              else setLogs(data.logs ?? []);
            })
            .catch(() => { if (!cancelled) setFetchError('履歴の取得に失敗しました'); });
        }
      } catch (error) {
        if (!cancelled) {
          setAuthError(
            isAuthSessionTimeoutError(error)
              ? '認証情報の取得がタイムアウトしました。ページを再読み込みしてください。'
              : '認証情報の取得に失敗しました。再ログインしてください。',
          );
          setIsAuthorized(false);
        }
      }
    };

    checkGroups();
    return () => { cancelled = true; };
  }, [isAuthenticated, user]);

  if (!isAuthenticated || isAuthorized === null) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">認証中...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-red-500">{authError}</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-red-500">アクセス権限がありません</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">アクセス履歴</h1>
        <button
          onClick={() => signOut()}
          className="rounded px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          ログアウト
        </button>
      </div>

      {fetchError && (
        <p className="mb-4 text-red-500">{fetchError}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">日時</th>
              <th className="px-4 py-3 font-medium">ユーザー</th>
              <th className="px-4 py-3 font-medium">イベント</th>
              <th className="px-4 py-3 font-medium">詳細</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-gray-400">
                  履歴がありません
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <tr key={log.sk} className="hover:bg-gray-50">
                <td className="whitespace-nowrap px-4 py-2 text-gray-500">
                  {new Date(log.created_at).toLocaleString('ja-JP')}
                </td>
                <td className="px-4 py-2">{log.user_email ?? '—'}</td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
                      log.event_type === 'login'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {EVENT_LABEL[log.event_type] ?? log.event_type}
                  </span>
                </td>
                <td className="px-4 py-2 text-gray-500">
                  {log.detail ? (
                    <pre className="text-xs">{JSON.stringify(log.detail, null, 2)}</pre>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
