import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { getDueCountdown } from "@tuition/shared";
import styles from "./DueCountdown.module.css";

export function DueCountdown({ dueAt }: { dueAt: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(interval);
  }, []);

  const countdown = getDueCountdown(dueAt, now);

  return (
    <div
      className={`${styles.countdown} ${styles[countdown.status]}`}
      aria-label={`Assignment deadline: ${countdown.label}`}
    >
      <Clock3 size={19} strokeWidth={2.2} aria-hidden="true" />
      <div className={styles.copy}>
        <span className={styles.caption}>Live deadline clock</span>
        <strong className={styles.time}>{countdown.label}</strong>
      </div>
    </div>
  );
}
