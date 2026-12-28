import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { LoginResponse } from "@tuition/shared";
import {
  ApiError,
  apiRequest,
  loginRequest,
  refreshRequest,
  type RequestOptions,
} from "../lib/api";

const ACCOUNTS_KEY = "klas.accounts.v1";
const ACTIVE_ACCOUNT_KEY = "klas.activeAccount.v1";

export interface AccountSession extends LoginResponse {
  initials: string;
}

interface AuthState {
  accounts: AccountSession[];
  activeId: string | null;
}

interface AuthContextValue {
  accounts: AccountSession[];
  activeAccount: AccountSession | null;
  login: (email: string, password: string) => Promise<AccountSession>;
  switchAccount: (userId: string) => void;
  logout: (userId?: string) => Promise<void>;
  request: <T>(
    userId: string,
    path: string,
    options?: Omit<RequestOptions, "token">,
  ) => Promise<T>;
}

interface KeyValueStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

const memoryValues = new Map<string, string>();
const memoryStorage: KeyValueStorage = {
  getItem: (key) => memoryValues.get(key) ?? null,
  setItem: (key, value) => {
    memoryValues.set(key, value);
  },
  removeItem: (key) => {
    memoryValues.delete(key);
  },
};

function getStorage(): KeyValueStorage {
  try {
    const candidate = (
      globalThis as { localStorage?: KeyValueStorage }
    ).localStorage;
    if (!candidate) return memoryStorage;
    const probe = "__klas_storage_probe__";
    candidate.setItem(probe, "1");
    candidate.removeItem(probe);
    return candidate;
  } catch {
    return memoryStorage;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function initialsForName(name: string): string {
  const tokens = name
    .replace(/^(Dr\.|Prof\.|Ms\.|Mr\.|Mrs\.)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return "K";
  const first = tokens[0][0] ?? "";
  const last = tokens.length > 1 ? (tokens[tokens.length - 1][0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function isAccountSession(value: unknown): value is AccountSession {
  if (!value || typeof value !== "object") return false;
  const account = value as Partial<AccountSession>;
  return (
    typeof account.accessToken === "string" &&
    typeof account.refreshToken === "string" &&
    Boolean(account.user) &&
    typeof account.user?.id === "string" &&
    typeof account.user?.fullName === "string"
  );
}

function loadInitialState(): AuthState {
  try {
    const storage = getStorage();
    const raw = storage.getItem(ACCOUNTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const accounts = (Array.isArray(parsed) ? parsed : [])
      .filter(isAccountSession)
      .map((account) => ({
        ...account,
        initials: account.initials || initialsForName(account.user.fullName),
      }));
    const storedActive = storage.getItem(ACTIVE_ACCOUNT_KEY);
    const activeId = accounts.some((account) => account.user.id === storedActive)
      ? storedActive
      : (accounts[0]?.user.id ?? null);
    return { accounts, activeId };
  } catch {
    return { accounts: [], activeId: null };
  }
}

function persistState(state: AuthState) {
  try {
    const storage = getStorage();
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(state.accounts));
    if (state.activeId) {
      storage.setItem(ACTIVE_ACCOUNT_KEY, state.activeId);
    } else {
      storage.removeItem(ACTIVE_ACCOUNT_KEY);
    }
  } catch {
    // Storage can be unavailable in private browsing or restricted contexts.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(loadInitialState);
  const stateRef = useRef(state);
  const refreshPromisesRef = useRef(new Map<string, Promise<AccountSession>>());

  const commit = useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
    persistState(next);
  }, []);

  const activeAccount = useMemo(
    () =>
      state.accounts.find((account) => account.user.id === state.activeId) ??
      state.accounts[0] ??
      null,
    [state],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginRequest(email.trim(), password);
      const account: AccountSession = {
        ...response,
        initials: initialsForName(response.user.fullName),
      };
      const current = stateRef.current;
      const exists = current.accounts.some(
        (item) => item.user.id === account.user.id,
      );
      const accounts = exists
        ? current.accounts.map((item) =>
            item.user.id === account.user.id ? account : item,
          )
        : [...current.accounts, account];
      commit({ accounts, activeId: account.user.id });
      return account;
    },
    [commit],
  );

  const switchAccount = useCallback(
    (userId: string) => {
      const current = stateRef.current;
      if (!current.accounts.some((account) => account.user.id === userId)) return;
      commit({ ...current, activeId: userId });
    },
    [commit],
  );

  const logout = useCallback(
    async (userId?: string) => {
      const current = stateRef.current;
      const targetId = userId ?? current.activeId;
      const account = current.accounts.find(
        (item) => item.user.id === targetId,
      );
      if (!account) return;
      try {
        await apiRequest("/auth/logout", {
          method: "POST",
          token: account.accessToken,
        });
      } catch {
        // The local session is still removed even if the server session expired.
      }
      const latest = stateRef.current;
      const accounts = latest.accounts.filter(
        (item) => item.user.id !== account.user.id,
      );
      const activeId =
        latest.activeId === account.user.id
          ? (accounts[0]?.user.id ?? null)
          : latest.activeId;
      commit({ accounts, activeId });
    },
    [commit],
  );

  const refreshAccount = useCallback(
    (userId: string): Promise<AccountSession> => {
      const pending = refreshPromisesRef.current.get(userId);
      if (pending) return pending;
      const promise = (async () => {
        const account = stateRef.current.accounts.find(
          (item) => item.user.id === userId,
        );
        if (!account) {
          throw new ApiError("Please sign in again.", 401, "UNAUTHENTICATED");
        }
        const tokens = await refreshRequest(account.refreshToken);
        const updated: AccountSession = {
          ...account,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        };
        const current = stateRef.current;
        commit({
          accounts: current.accounts.map((item) =>
            item.user.id === userId ? updated : item,
          ),
          activeId: current.activeId,
        });
        return updated;
      })().finally(() => {
        refreshPromisesRef.current.delete(userId);
      });
      refreshPromisesRef.current.set(userId, promise);
      return promise;
    },
    [commit],
  );

  const request = useCallback(
    async <T,>(
      userId: string,
      path: string,
      options: Omit<RequestOptions, "token"> = {},
    ): Promise<T> => {
      const account = stateRef.current.accounts.find(
        (item) => item.user.id === userId,
      );
      if (!account) {
        throw new ApiError("Please sign in again.", 401, "UNAUTHENTICATED");
      }
      try {
        return await apiRequest<T>(path, {
          ...options,
          token: account.accessToken,
        });
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        const refreshed = await refreshAccount(userId);
        return apiRequest<T>(path, {
          ...options,
          token: refreshed.accessToken,
        });
      }
    },
    [refreshAccount],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      accounts: state.accounts,
      activeAccount,
      login,
      switchAccount,
      logout,
      request,
    }),
    [state.accounts, activeAccount, login, switchAccount, logout, request],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
