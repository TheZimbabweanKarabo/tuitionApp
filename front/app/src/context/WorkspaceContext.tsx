import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { WorkspaceSnapshot } from "@tuition/shared";
import { useAuth } from "./AuthContext";

interface WorkspaceState {
  userId: string | null;
  snapshot: WorkspaceSnapshot | null;
  loading: boolean;
  error: string | null;
}

interface WorkspaceContextValue {
  snapshot: WorkspaceSnapshot | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { activeAccount, request } = useAuth();
  const activeId = activeAccount?.user.id ?? null;
  const [state, setState] = useState<WorkspaceState>({
    userId: null,
    snapshot: null,
    loading: false,
    error: null,
  });

  const fetchWorkspace = useCallback(
    async (
      userId: string,
      signal: AbortSignal | undefined,
      preserve: boolean,
    ) => {
      if (preserve) {
        setState((prev) =>
          prev.userId === userId
            ? { ...prev, loading: true, error: null }
            : { userId, snapshot: null, loading: true, error: null },
        );
      } else {
        setState({ userId, snapshot: null, loading: true, error: null });
      }
      try {
        const data = await request<{ snapshot: WorkspaceSnapshot }>(
          userId,
          "/workspace",
          signal ? { signal } : {},
        );
        setState((prev) =>
          prev.userId === userId
            ? { userId, snapshot: data.snapshot, loading: false, error: null }
            : prev,
        );
      } catch (error) {
        if (signal?.aborted) return;
        setState((prev) =>
          prev.userId === userId
            ? {
                userId,
                snapshot: preserve ? prev.snapshot : null,
                loading: false,
                error:
                  error instanceof Error
                    ? error.message
                    : "Could not load the workspace.",
              }
            : prev,
        );
      }
    },
    [request],
  );

  useEffect(() => {
    if (!activeId) {
      setState({
        userId: null,
        snapshot: null,
        loading: false,
        error: null,
      });
      return;
    }
    const controller = new AbortController();
    void fetchWorkspace(activeId, controller.signal, false);
    return () => controller.abort();
  }, [activeId, fetchWorkspace]);

  const reload = useCallback(async () => {
    if (!activeId) return;
    await fetchWorkspace(activeId, undefined, true);
  }, [activeId, fetchWorkspace]);

  const isCurrent = state.userId === activeId;
  const value = useMemo<WorkspaceContextValue>(
    () => ({
      snapshot: isCurrent ? state.snapshot : null,
      loading: activeId ? !isCurrent || state.loading : false,
      error: isCurrent ? state.error : null,
      reload,
    }),
    [activeId, isCurrent, state, reload],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return value;
}

export function useWorkspaceSnapshot(): WorkspaceSnapshot {
  const { snapshot } = useWorkspace();
  if (!snapshot) {
    throw new Error("Workspace snapshot is not loaded yet");
  }
  return snapshot;
}
