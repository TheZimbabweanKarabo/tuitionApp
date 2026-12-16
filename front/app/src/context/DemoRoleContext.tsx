import { createContext, type ReactNode, useContext, useState } from "react";

export type MobileDemoRole = "student" | "teacher";

interface DemoRoleValue {
  role: MobileDemoRole;
  setRole: (role: MobileDemoRole) => void;
}

const DemoRoleContext = createContext<DemoRoleValue | null>(null);

export function DemoRoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<MobileDemoRole>("student");
  return (
    <DemoRoleContext.Provider value={{ role, setRole }}>
      {children}
    </DemoRoleContext.Provider>
  );
}

export function useDemoRole(): DemoRoleValue {
  const value = useContext(DemoRoleContext);
  if (!value) {
    throw new Error("useDemoRole must be used inside DemoRoleProvider");
  }
  return value;
}
