import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  getIdTokenResult,
} from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";

/**
 * Global Auth Context
 * - Caches Firebase user
 * - Caches custom claims (role, orgId)
 * - Prevents flicker on route changes
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [claims, setClaims] = useState(null);
  const [loading, setLoading] = useState(true);

  // Auth actions
  const signup = (email, password) =>
    createUserWithEmailAndPassword(auth, email, password);

  const login = (email, password) =>
    signInWithEmailAndPassword(auth, email, password);

  const logout = () => signOut(auth);

  // Resolve auth + custom claims ONCE
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // Force token refresh so newly-set custom claims appear
          const tokenResult = await getIdTokenResult(firebaseUser, true);

          setUser(firebaseUser);
          setClaims({
            role: tokenResult.claims.role || "none",
            orgId: tokenResult.claims.orgId || null,
          });
        } else {
          setUser(null);
          setClaims(null);
        }
      } catch (err) {
        console.error("AuthContext error:", err);
        setUser(null);
        setClaims(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Derived helpers
  const isAdmin = claims?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        claims,
        isAdmin,
        loading,
        signup,
        login,
        logout,
      }}
    >
      {/* Prevents UI flicker until auth is fully resolved */}
      {!loading && children}
    </AuthContext.Provider>
  );
}

/**
 * Hook for consuming auth context
 * Usage:
 *   const { user, isAdmin, loading } = useAuth();
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
