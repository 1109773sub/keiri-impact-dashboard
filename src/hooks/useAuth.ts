'use client';

import { useState, useEffect, useMemo } from 'react';
import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import { useRouter } from 'next/navigation';

interface AuthResult {
  isAuthorized: boolean | null;
  isLoading: boolean;
  userGroups: string[];
  userEmail: string;
}

export function useAuth(requiredGroups: string[], redirectPath: string = '/'): AuthResult {
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userGroups, setUserGroups] = useState<string[]>([]);
  const [userEmail, setUserEmail] = useState('');
  const router = useRouter();

  const stableRequiredGroups = useMemo(() => requiredGroups, [JSON.stringify(requiredGroups)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const checkUserPermissions = async () => {
      try {
        setIsLoading(true);
        const user = await getCurrentUser();
        const session = await fetchAuthSession();
        const groups = (session.tokens?.accessToken?.payload?.['cognito:groups'] as string[]) || [];
        const email = user.signInDetails?.loginId || '';

        setUserGroups(groups);
        setUserEmail(email);

        const hasPermission = stableRequiredGroups.some((g) => groups.includes(g));
        if (hasPermission) {
          setIsAuthorized(true);
        } else {
          setIsAuthorized(false);
          router.push(redirectPath);
        }
      } catch {
        setIsAuthorized(false);
        router.push(redirectPath);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserPermissions();
  }, [stableRequiredGroups, redirectPath, router]);

  return { isAuthorized, isLoading, userGroups, userEmail };
}
