import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronDown, LogOut, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { roleHome, roleLabel } from "./role";
import styles from "./RoleSwitcher.module.css";

export function RoleSwitcher() {
  const navigate = useNavigate();
  const { accounts, activeAccount, switchAccount, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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

  if (!activeAccount) return null;

  const activeRole = activeAccount.user.role;

  const selectAccount = (userId: string) => {
    setOpen(false);
    if (userId === activeAccount.user.id) return;
    const target = accounts.find((account) => account.user.id === userId);
    switchAccount(userId);
    if (target) navigate(roleHome[target.user.role]);
  };

  const signOut = async () => {
    setOpen(false);
    await logout(activeAccount.user.id);
    navigate("/login", { replace: true });
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.pill}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Current account: ${activeAccount.user.fullName}, ${roleLabel[activeRole]}. Switch account`}
      >
        <span className={styles.pillAvatar}>{activeAccount.initials}</span>
        <span className={styles.pillName}>{activeAccount.user.fullName}</span>
        <ChevronDown size={15} strokeWidth={2.2} className={styles.chevron} />
      </button>

      {open ? (
        <div className={styles.menu} role="menu">
          <p className={styles.menuLabel}>Accounts</p>
          {accounts.map((account) => {
            const active = account.user.id === activeAccount.user.id;
            return (
              <button
                key={account.user.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`${styles.menuItem} ${active ? styles.menuItemActive : ""}`}
                onClick={() => selectAccount(account.user.id)}
              >
                <span className={styles.menuAvatar}>{account.initials}</span>
                <span className={styles.menuCopy}>
                  <span className={styles.menuName}>
                    {account.user.fullName}
                  </span>
                  <span className={styles.menuSub}>
                    {roleLabel[account.user.role]} • {account.user.email}
                  </span>
                </span>
                {active ? <Check size={16} strokeWidth={2.4} /> : null}
              </button>
            );
          })}
          <div className={styles.menuDivider} />
          <button
            type="button"
            role="menuitem"
            className={styles.menuAction}
            onClick={() => {
              setOpen(false);
              navigate("/login?add=1");
            }}
          >
            <Plus size={16} strokeWidth={2.2} />
            Add another account
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.menuAction}
            onClick={() => void signOut()}
          >
            <LogOut size={16} strokeWidth={2.2} />
            Sign out of this account
          </button>
        </div>
      ) : null}
    </div>
  );
}
