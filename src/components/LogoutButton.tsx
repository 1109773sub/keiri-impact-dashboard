'use client';

import { useAuthenticator } from '@aws-amplify/ui-react';

export default function LogoutButton() {
  const { signOut } = useAuthenticator((context) => [context.signOut]);

  return (
    <button
      onClick={() => signOut()}
      className="rounded px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
    >
      ログアウト
    </button>
  );
}
