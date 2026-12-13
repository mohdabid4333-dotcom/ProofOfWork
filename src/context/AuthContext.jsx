import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    let active = true;

    // Check whether a session already exists.
    supabase.auth.getSession().then(({ data, error }) => {

      if (!active) return;

      if (error) {
        console.error(error.message);
      }

      setSession(data.session);
      setLoading(false);

    });

    // Listen for login/logout/session changes.
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {

        setSession(nextSession);
        setLoading(false);

      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };

  }, []);

  // SIGN UP
  const signUp = async ({ fullName, email, password }) => {

    return await supabase.auth.signUp({

      email,
      password,

      options: {
        data: {
          full_name: fullName
        },

        emailRedirectTo: window.location.origin
      }

    });

  };

  // LOGIN
  const signIn = async ({ email, password }) => {

    return await supabase.auth.signInWithPassword({
      email,
      password
    });

  };

  // LOGOUT
  const signOut = async () => {

    return await supabase.auth.signOut();

  };

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    signUp,
    signIn,
    signOut
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );

}

export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;

}
