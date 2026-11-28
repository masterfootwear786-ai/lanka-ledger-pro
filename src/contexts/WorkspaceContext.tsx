import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { isWorkspaceId, WorkspaceId } from '@/lib/workspaces';

const WORKSPACE_STORAGE_KEY = 'master-footwear-active-workspace';

type WorkspaceContextValue = {
  activeWorkspace: WorkspaceId | null;
  selectWorkspace: (workspace: WorkspaceId) => void;
  clearWorkspace: () => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export const WorkspaceProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId | null>(() => {
    const stored = sessionStorage.getItem(WORKSPACE_STORAGE_KEY);
    return isWorkspaceId(stored) ? stored : null;
  });

  useEffect(() => {
    if (!user) {
      setActiveWorkspace(null);
      sessionStorage.removeItem(WORKSPACE_STORAGE_KEY);
    }
  }, [user]);

  const selectWorkspace = useCallback((workspace: WorkspaceId) => {
    sessionStorage.setItem(WORKSPACE_STORAGE_KEY, workspace);
    setActiveWorkspace(workspace);
  }, []);

  const clearWorkspace = useCallback(() => {
    sessionStorage.removeItem(WORKSPACE_STORAGE_KEY);
    setActiveWorkspace(null);
  }, []);

  const value = useMemo(
    () => ({ activeWorkspace, selectWorkspace, clearWorkspace }),
    [activeWorkspace, selectWorkspace, clearWorkspace],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used within a WorkspaceProvider');
  return context;
};
