import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { Store, User } from "../lib/types";

type AuthValue = {
  user: User | null;
  store: Store | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (input: { name: string; email: string; password: string; phone?: string }) => Promise<User>;
  signOut: () => Promise<void>;
  storeSignIn: (email: string, password: string) => Promise<Store>;
  storeSignUp: (input: {
    name: string;
    ownerName: string;
    email: string;
    password: string;
    phone: string;
    cuisine: string;
    address: string;
  }) => Promise<Store>;
  storeSignOut: () => Promise<void>;
  setUser: (user: User | null) => void;
  setStore: (store: Store | null) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [me, storeMe] = await Promise.all([
      api<{ user: User | null }>("/auth/me").catch(() => ({ user: null })),
      api<{ store: Store | null }>("/store/auth/me").catch(() => ({ store: null })),
    ]);
    setUser(me.user);
    setStore(storeMe.store);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signIn = async (email: string, password: string) => {
    const data = await api<{ user: User }>("/auth/login", { method: "POST", json: { email, password } });
    setUser(data.user);
    return data.user;
  };

  const signUp = async (input: { name: string; email: string; password: string; phone?: string }) => {
    const data = await api<{ user: User }>("/auth/register", { method: "POST", json: input });
    setUser(data.user);
    return data.user;
  };

  const signOut = async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  };

  const storeSignIn = async (email: string, password: string) => {
    const data = await api<{ store: Store }>("/store/auth/login", { method: "POST", json: { email, password } });
    setStore(data.store);
    return data.store;
  };

  const storeSignUp = async (input: {
    name: string;
    ownerName: string;
    email: string;
    password: string;
    phone: string;
    cuisine: string;
    address: string;
  }) => {
    const data = await api<{ store: Store }>("/store/auth/register", { method: "POST", json: input });
    setStore(data.store);
    return data.store;
  };

  const storeSignOut = async () => {
    await api("/store/auth/logout", { method: "POST" });
    setStore(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        store,
        loading,
        refresh,
        signIn,
        signUp,
        signOut,
        storeSignIn,
        storeSignUp,
        storeSignOut,
        setUser,
        setStore,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
