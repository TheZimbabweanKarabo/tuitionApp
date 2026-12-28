import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { roleHome, roleLabel } from "../app/role";
import { Badge, Button, Card, Field, Notice } from "../components/ui";
import styles from "./LoginPage.module.css";

const demoAccounts = [
  {
    role: "Admin",
    email: "jordan.mercer@klas.edu",
    password: "KlasAdmin123!",
  },
  {
    role: "Teacher",
    email: "elena.vance@klas.edu",
    password: "KlasTeacher123!",
  },
  {
    role: "Student",
    email: "alex.rivera@klas.edu",
    password: "KlasStudent123!",
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { accounts, login, switchAccount } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password to sign in.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const account = await login(email, password);
      navigate(roleHome[account.user.role], { replace: true });
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <section className={styles.brandPanel}>
          <div className={styles.logo}>
            <GraduationCap size={24} strokeWidth={2.2} />
          </div>
          <p className={styles.brandName}>Klas</p>
          <h1 className={styles.brandTitle}>Your whole tuition workspace, in one place.</h1>
          <p className={styles.brandCopy}>
            Sign in as an administrator, teacher, or student. Keep several
            accounts signed in and switch between them in a click.
          </p>
          <div className={styles.brandPoints}>
            <span>Subject instances and rosters</span>
            <span>Grades, attendance, and assignments</span>
            <span>Role-aware workspaces</span>
          </div>
        </section>

        <section className={styles.formPanel}>
          {accounts.length ? (
            <Card className={styles.accountsCard}>
              <div className={styles.cardHeading}>
                <div>
                  <h2 className={styles.cardTitle}>Saved accounts</h2>
                  <p className={styles.cardSubtitle}>
                    Jump back into an account already signed in on this device.
                  </p>
                </div>
                <Badge label={`${accounts.length} saved`} tone="neutral" />
              </div>
              <div className={styles.accountList}>
                {accounts.map((account) => (
                  <button
                    key={account.user.id}
                    type="button"
                    className={styles.accountRow}
                    onClick={() => {
                      switchAccount(account.user.id);
                      navigate(roleHome[account.user.role], { replace: true });
                    }}
                  >
                    <span className={styles.accountAvatar}>{account.initials}</span>
                    <span className={styles.accountCopy}>
                      <span className={styles.accountName}>{account.user.fullName}</span>
                      <span className={styles.accountMeta}>
                        {roleLabel[account.user.role]} • {account.user.email}
                      </span>
                    </span>
                    <span className={styles.accountAction}>Open</span>
                  </button>
                ))}
              </div>
            </Card>
          ) : null}

          <Card className={styles.loginCard}>
            <div className={styles.cardHeading}>
              <div>
                <h2 className={styles.cardTitle}>
                  {accounts.length ? "Add another account" : "Sign in"}
                </h2>
                <p className={styles.cardSubtitle}>
                  Use your Klas email and password.
                </p>
              </div>
            </div>

            {error ? <Notice tone="neutral">{error}</Notice> : null}

            <form className={styles.form} onSubmit={submit}>
              <Field
                label="Email address"
                value={email}
                onChange={setEmail}
                placeholder="you@klas.edu"
                type="email"
              />
              <Field
                label="Password"
                value={password}
                onChange={setPassword}
                placeholder="Enter your password"
                type="password"
              />
              <Button
                type="submit"
                label={submitting ? "Signing in…" : "Sign in"}
                icon={LogIn}
                size="lg"
                fullWidth
                disabled={submitting}
              />
            </form>

            <div className={styles.demoSection}>
              <p className={styles.demoLabel}>Demo accounts</p>
              <div className={styles.demoList}>
                {demoAccounts.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    className={styles.demoRow}
                    onClick={() => {
                      setEmail(account.email);
                      setPassword(account.password);
                      setError(null);
                    }}
                  >
                    <span className={styles.demoRole}>{account.role}</span>
                    <span className={styles.demoEmail}>{account.email}</span>
                    <span className={styles.demoUse}>Use</span>
                  </button>
                ))}
              </div>
              <p className={styles.demoHint}>
                Select a demo account to fill the form, then press Sign in.
              </p>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
