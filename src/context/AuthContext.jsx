import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let authEventReceived = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventReceived = true;
      if (!active) return;
      setSession(nextSession);
      setLoading(false);
    });

    const initializeSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active || authEventReceived) return;
        if (error) {
          console.error("Error retrieving session:", error.message);
          setSession(null);
          return;
        }
        setSession(data.session);
      } catch (error) {
        if (!active) return;
        console.error("Unexpected session initialization error:", error);
        setSession(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializeSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async ({ fullName, email, password }) => {
    return await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
        emailRedirectTo: window.location.origin,
      },
    });
  };

  const signIn = async ({ email, password }) => {
    return await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
  };

  const signOut = async () => {
    return await supabase.auth.signOut();
  };

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
