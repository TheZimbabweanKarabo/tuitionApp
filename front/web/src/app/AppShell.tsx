import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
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
  Settings,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DemoRole } from "@tuition/shared";
import { getRoleFromPathname } from "./role";
import styles from "./AppShell.module.css";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const roleHome: Record<DemoRole, string> = {
  student: "/student/home",
  teacher: "/teacher/home",
  admin: "/admin/instances",
};

const navByRole: Record<DemoRole, NavItem[]> = {
  student: [
    { to: "/student/home", label: "Student home", icon: House },
    { to: "/student/subjects", label: "All subjects", icon: BookOpen },
    { to: "/student/grades", label: "My grades", icon: Award },
    { to: "/student/agenda", label: "Assignments", icon: ClipboardList },
  ],
  teacher: [
    { to: "/teacher/home", label: "Teacher home", icon: House },
    { to: "/teacher/subjects", label: "My subjects", icon: GraduationCap },
    { to: "/teacher/grading", label: "Grading", icon: ListChecks },
  ],
  admin: [
    { to: "/admin/instances", label: "Subject instances", icon: LayoutGrid },
    { to: "/admin/people", label: "Faculty & students", icon: Users },
    {
      to: "/admin/instances/math-a/assignments",
      label: "Assign teachers & students",
      icon: ClipboardCheck,
    },
    { to: "/admin/profiles/new", label: "Create profile", icon: Settings },
  ],
};

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.to === "/admin/instances") {
    return (
      pathname.startsWith("/admin/instances") &&
      !pathname.includes("/assignments")
    );
  }
  if (item.to === "/admin/instances/math-a/assignments") {
    return pathname.startsWith("/admin/instances/") && pathname.endsWith("/assignments");
  }
  if (item.to === "/teacher/subjects") {
    return pathname === "/teacher/subjects" || pathname.startsWith("/teacher/subject/");
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function AppShell() {
  const location = useLocation();
  const role = getRoleFromPathname(location.pathname);
  const navItems = navByRole[role];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label={`${role} navigation`}>
        <Link to={roleHome[role]} className={styles.logo} aria-label="Klas home">
          K.
        </Link>
        <nav className={styles.nav} aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item, location.pathname);
            return (
              <Link
                key={item.to}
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
        <Link
          to="/student/home"
          className={styles.logout}
          title="Exit demo (back to student)"
          aria-label="Exit demo and return to student view"
        >
          <LogOut size={19} strokeWidth={2} />
        </Link>
      </aside>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
