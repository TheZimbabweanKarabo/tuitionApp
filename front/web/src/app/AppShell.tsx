import { useEffect } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  House,
  LayoutGrid,
  ListChecks,
  LogOut,
  MessageSquare,
  RefreshCw,
  Settings,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DemoRole, WorkspaceSnapshot } from "@tuition/shared";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { getRoleFromPathname, roleHome, roleLabel } from "./role";
import styles from "./AppShell.module.css";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

function getNavItems(role: DemoRole, snapshot: WorkspaceSnapshot | null): NavItem[] {
  if (role === "student") {
    return [
      { to: "/student/home", label: "Student home", icon: House },
      { to: "/student/subjects", label: "All subjects", icon: BookOpen },
      { to: "/student/grades", label: "My grades", icon: Award },
      { to: "/student/agenda", label: "Assignments", icon: ClipboardList },
    ];
  }
  if (role === "teacher") {
    return [
      { to: "/teacher/home", label: "Teacher home", icon: House },
      { to: "/teacher/subjects", label: "My subjects", icon: GraduationCap },
      { to: "/teacher/grading", label: "Grading", icon: ListChecks },
    ];
  }
  const firstInstanceId = snapshot?.subjects[0]?.id;
  return [
    { to: "/admin/instances", label: "Subject instances", icon: LayoutGrid },
    { to: "/admin/people", label: "Faculty & students", icon: Users },
    {
      to: firstInstanceId
        ? `/admin/instances/${firstInstanceId}/assignments`
        : "/admin/instances",
      label: "Assign teachers & students",
      icon: ClipboardCheck,
    },
    { to: "/admin/comments", label: "Comments", icon: MessageSquare },
    { to: "/admin/profiles/new", label: "Create profile", icon: Settings },
  ];
}

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.label === "Subject instances") {
    return (
      pathname.startsWith("/admin/instances") &&
      !pathname.includes("/assignments")
    );
  }
  if (item.label === "Assign teachers & students") {
    return pathname.startsWith("/admin/instances/") && pathname.endsWith("/assignments");
  }
  if (item.to === "/teacher/subjects") {
    return pathname === "/teacher/subjects" || pathname.startsWith("/teacher/subject/");
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeAccount, logout } = useAuth();
  const { snapshot, loading, error, reload } = useWorkspace();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (!activeAccount) {
    return <Navigate to="/login" replace />;
  }

  const role = getRoleFromPathname(location.pathname);
  if (role !== activeAccount.user.role) {
    return <Navigate to={roleHome[activeAccount.user.role]} replace />;
  }

  const navItems = getNavItems(role, snapshot);

  const signOut = async () => {
    await logout(activeAccount.user.id);
    navigate("/login", { replace: true });
  };

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label={`${roleLabel[role]} navigation`}>
        <Link to={roleHome[role]} className={styles.logo} aria-label="Klas home">
          K.
        </Link>
        <nav className={styles.nav} aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item, location.pathname);
            return (
              <Link
                key={item.label}
                to={item.to}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
              >
                <Icon size={21} strokeWidth={2} />
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => void signOut()}
          className={styles.logout}
          title="Sign out"
          aria-label={`Sign out of ${activeAccount.user.fullName}`}
        >
          <LogOut size={19} strokeWidth={2} />
        </button>
      </aside>

      <main className={styles.main}>
        {!snapshot && loading ? (
          <div className={styles.statePanel} role="status">
            <span className={styles.stateSpinner} aria-hidden="true" />
            <h1 className={styles.stateTitle}>Loading your workspace</h1>
            <p className={styles.stateText}>
              Pulling subjects, grades, and rosters from the database.
            </p>
          </div>
        ) : null}

        {!snapshot && !loading && error ? (
          <div className={styles.statePanel} role="alert">
            <h1 className={styles.stateTitle}>We couldn&apos;t load your workspace</h1>
            <p className={styles.stateText}>{error}</p>
            <button
              type="button"
              className={styles.stateButton}
              onClick={() => void reload()}
            >
              <RefreshCw size={16} strokeWidth={2.2} />
              Try again
            </button>
          </div>
        ) : null}

        {snapshot ? <Outlet /> : null}
      </main>
    </div>
  );
}
