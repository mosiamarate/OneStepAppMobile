import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { onAuthStateChanged, type User } from "@firebase/auth";

import { getFirebaseServices } from "@/lib/firebase";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
  refreshUser: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getAuthLoadError(): string {
  return "We couldn’t verify your sign-in state. Check your connection and try again.";
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function syncUser(candidate: User | null) {
      setLoading(true);
      try {
        if (candidate) {
          await candidate.reload();
        }
        if (!active) return;
        setUser(getFirebaseServices().auth.currentUser);
        setError(null);
      } catch {
        if (!active) return;
        setUser(null);
        setError(getAuthLoadError());
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void Promise.resolve()
      .then(() => {
        if (!active) return;
        const { auth } = getFirebaseServices();
        unsubscribe = onAuthStateChanged(auth, (currentUser) => {
          void syncUser(currentUser);
        });
      })
      .catch(() => {
        if (!active) return;
        setError(getAuthLoadError());
        setLoading(false);
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const refreshUser = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    try {
      const { auth } = getFirebaseServices();
      const currentUser = auth.currentUser;
      if (currentUser) {
        await currentUser.reload();
      }
      setUser(auth.currentUser);
      setError(null);
      return true;
    } catch {
      setError(getAuthLoadError());
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, refreshUser }),
    [user, loading, error, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
