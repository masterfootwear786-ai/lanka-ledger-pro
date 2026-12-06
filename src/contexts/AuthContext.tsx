import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  updatePassword: (newPassword: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SIGN_IN_LOGGED_KEY = 'vortex-sign-in-logged';

/**
 * One sign-in record per browser session: a row in login_history plus a
 * "Signed in" entry in the activity log, so both the login report and the
 * activity timeline agree.
 */
const recordSignIn = async (user: User) => {
  if (sessionStorage.getItem(SIGN_IN_LOGGED_KEY) === user.id) return;
  sessionStorage.setItem(SIGN_IN_LOGGED_KEY, user.id);

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .single();

  await supabase.from('login_history').insert({
    user_id: user.id,
    company_id: profile?.company_id ?? null,
    user_agent: navigator.userAgent,
  });

  if (profile?.company_id) {
    await supabase.from('activity_logs').insert({
      user_id: user.id,
      company_id: profile.company_id,
      action_type: 'login',
      entity_type: 'session',
      entity_name: 'Signed in',
    });
  }
};

/** Marks the sign-out on the login history and the activity timeline. */
const recordSignOut = async (user: User) => {
  sessionStorage.removeItem(SIGN_IN_LOGGED_KEY);

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .single();

  await supabase
    .from('login_history')
    .update({ logout_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .is('logout_at', null);

  if (profile?.company_id) {
    await supabase.from('activity_logs').insert({
      user_id: user.id,
      company_id: profile.company_id,
      action_type: 'logout',
      entity_type: 'session',
      entity_name: 'Signed out',
    });
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        if (event === 'SIGNED_IN' && session?.user) {
          await recordSignIn(session.user);
        }
      }
    );

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      // Ensure profile exists for any authenticated user (handles rejected users logging in again)
      if (session?.user) {
        await ensureUserProfile(session.user);
        await recordSignIn(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const ensureUserProfile = async (user: User) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single();

    if (!profile) {
      await supabase.from('profiles').insert({
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email,
        active: true,
      });
    }
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    // If login successful, ensure profile exists (for rejected users who try again)
    if (!error && data?.user) {
      await ensureUserProfile(data.user);
    }
    
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    if (user) {
      await recordSignOut(user);
    }
    await supabase.auth.signOut();
  };

  const resetPassword = async (email: string) => {
    // Use current origin for redirect - works in preview and production
    // Keep this path simple to match allowed redirect URLs.
    const redirectUrl = `${window.location.origin}/auth`;

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });
    return { error };
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    return { error };
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut, resetPassword, updatePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
