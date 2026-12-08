import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { isLocalDevFullAccess } from '../lib/localDevAccess';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** Approved via Supabase access_requests (production path). */
  isApproved: boolean;
  /** isApproved OR local dev bypass (npm run dev only). */
  hasFullAccess: boolean;
  localDevFullAccess: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isApproved: false,
  hasFullAccess: false,
  localDevFullAccess: false,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isApproved, setIsApproved] = useState(false);
  const [localDevFullAccess, setLocalDevFullAccess] = useState(() => isLocalDevFullAccess());

  useEffect(() => {
    setLocalDevFullAccess(isLocalDevFullAccess());
  }, []);

  const hasFullAccess = isApproved || localDevFullAccess;

  const checkApproval = async (email: string | undefined) => {
    if (!email) {
      setIsApproved(false);
      return;
    }
    if (isLocalDevFullAccess()) return;

    try {
      const { data, error } = await Promise.race([
        supabase.from('access_requests').select('status').eq('email', email).maybeSingle(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('approval check timeout')), 8000)
        )
      ]);

      if (error) {
        console.error('Error checking approval status:', error);
      }

      setIsApproved(data?.status === 'approved');
    } catch (err) {
      console.warn('Approval check skipped or failed:', err);
      setIsApproved(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const stopLoading = () => {
      if (mounted) setLoading(false);
    };

    const devBypass = isLocalDevFullAccess();
    if (devBypass) {
      stopLoading();
    }

    const sessionTimeout = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), devBypass ? 1500 : 10000);
    });

    Promise.race([supabase.auth.getSession(), sessionTimeout])
      .then((result) => {
        if (result === null) {
          console.warn('Supabase getSession timed out — continuing without session');
          stopLoading();
          return;
        }
        const { data: { session } } = result;
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user?.email && !isLocalDevFullAccess()) {
          checkApproval(session.user.email).finally(stopLoading);
        } else {
          stopLoading();
        }
      })
      .catch((err) => {
        console.error('getSession failed:', err);
        stopLoading();
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user?.email && !isLocalDevFullAccess()) {
        checkApproval(session.user.email);
      } else if (!session) {
        setIsApproved(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isApproved, hasFullAccess, localDevFullAccess, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
