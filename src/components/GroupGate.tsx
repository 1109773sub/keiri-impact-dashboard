'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { fetchAuthSessionWithTimeout, isAuthSessionTimeoutError } from '@/lib/auth-session';

interface GroupGateProps {
  requiredGroups: string[];
  children: React.ReactNode;
}

export default function GroupGate({ requiredGroups, children }: GroupGateProps) {
  const { authStatus, route, user, signOut } = useAuthenticator((context) => [
    context.authStatus,
    context.route,
    context.user,
    context.signOut,
  ]);
  const isAuthenticated = authStatus === 'authenticated' || route === 'authenticated';
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [authError, setAuthError] = useState('');
  const loggedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;

    const checkGroups = async () => {
      try {
        const session = await fetchAuthSessionWithTimeout();
        if (cancelled) return;
        const groups =
          (session.tokens?.accessToken?.payload?.['cognito:groups'] as string[]) || [];
        const email = user?.signInDetails?.loginId || '';
        setAuthError('');
        setUserEmail(email);
        setIsAuthorized(requiredGroups.some((g) => groups.includes(g)));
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
  }, [isAuthenticated, requiredGroups, user]);

  useEffect(() => {
    if (isAuthorized && userEmail && !loggedRef.current) {
      loggedRef.current = true;
      fetch('/api/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_type: 'login', user_email: userEmail }),
      }).catch(() => {});
    }
  }, [isAuthorized, userEmail]);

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
        <div className="text-center space-y-4">
          <p className="text-red-500">{authError}</p>
          <button
            onClick={() => signOut()}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm text-gray-700"
          >
            ログアウト
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-red-500">アクセス権限がありません</p>
          <button
            onClick={() => signOut()}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm text-gray-700"
          >
            ログアウト
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
