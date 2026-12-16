import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, ChevronDown } from "lucide-react";
import {
  currentAdmin,
  currentStudent,
  currentTeacher,
  type DemoRole,
} from "@tuition/shared";
import { getRoleFromPathname } from "./role";
import styles from "./RoleSwitcher.module.css";

const roleMeta: Record<
  DemoRole,
  { name: string; initials: string; roleLabel: string; home: string }
> = {
  student: {
    name: currentStudent.name,
    initials: currentStudent.initials,
    roleLabel: "Student",
    home: "/student/home",
  },
  teacher: {
    name: currentTeacher.name,
    initials: currentTeacher.initials,
    roleLabel: "Teacher",
    home: "/teacher/home",
  },
  admin: {
    name: currentAdmin.name,
    initials: currentAdmin.initials,
    roleLabel: "Admin",
    home: "/admin/instances",
  },
};

const roleOrder: DemoRole[] = ["student", "teacher", "admin"];

export function RoleSwitcher() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const role = getRoleFromPathname(location.pathname);
  const current = roleMeta[role];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.pill}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Current demo role: ${current.roleLabel}. Switch role`}
      >
        <span className={styles.pillAvatar}>{current.initials}</span>
        <span className={styles.pillName}>{current.name}</span>
        <ChevronDown size={15} strokeWidth={2.2} className={styles.chevron} />
      </button>

      {open ? (
        <div className={styles.menu} role="menu">
          <p className={styles.menuLabel}>Switch demo role</p>
          {roleOrder.map((option) => {
            const meta = roleMeta[option];
            const active = option === role;
            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`${styles.menuItem} ${active ? styles.menuItemActive : ""}`}
                onClick={() => {
                  setOpen(false);
                  navigate(meta.home);
                }}
              >
                <span className={styles.menuAvatar}>{meta.initials}</span>
                <span className={styles.menuCopy}>
                  <span className={styles.menuName}>{meta.roleLabel}</span>
                  <span className={styles.menuSub}>{meta.name}</span>
                </span>
                {active ? <Check size={16} strokeWidth={2.4} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
