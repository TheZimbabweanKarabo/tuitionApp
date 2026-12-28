import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Plus, Search } from "lucide-react";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchField,
  SubjectIconTile,
} from "../../components/ui";
import styles from "./AdminInstancesPage.module.css";

export default function AdminInstancesPage() {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const [query, setQuery] = useState("");

  const subjects = snapshot.subjects;
  const filtered = subjects.filter((subject) =>
    `${subject.name} ${subject.batch} ${subject.term} ${subject.teacher} ${subject.adminBatchLabel} ${subject.adminStatusLabel}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const enrolledTotal = subjects.reduce(
    (total, subject) => total + subject.studentsCount,
    0,
  );
  const teacherTotal = new Set(subjects.map((subject) => subject.teacherId)).size;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Subject Instances & Assignments"
        subtitle="Manage active classroom batches, assigned faculty, and student enrollments."
        tools={
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search instances, teachers..."
          />
        }
        actions={
          <Button
            label="New Subject Instance"
            icon={Plus}
            onClick={() => navigate("/admin/instances/new")}
          />
        }
      />

      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <span className={styles.statNumber}>{subjects.length}</span>
          <span className={styles.statLabel}>Active Instances</span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statNumber}>{enrolledTotal}</span>
          <span className={styles.statLabel}>Enrolled Students</span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statNumber}>{teacherTotal}</span>
          <span className={styles.statLabel}>Assigned Teachers</span>
        </Card>
      </div>

      <Card className={styles.tableCard}>
        {filtered.length ? (
          <div className={styles.tableWrap}>
            <div className={`${styles.tableRow} ${styles.tableHead}`}>
              <span>Subject</span>
              <span>Batch / Term</span>
              <span>Assigned Teacher</span>
              <span>Students</span>
              <span>Access Status</span>
              <span className={styles.actionsHead}>Actions</span>
            </div>
            {filtered.map((subject) => (
              <div key={subject.id} className={styles.tableRow}>
                <div className={styles.subjectCell}>
                  <SubjectIconTile
                    icon={subject.icon}
                    color={subject.color}
                    size={36}
                  />
                  <span className={styles.subjectName}>{subject.name}</span>
                </div>
                <span className={styles.cellMuted}>
                  {subject.adminBatchLabel} • {subject.term}
                </span>
                <span className={styles.cellText}>{subject.teacher}</span>
                <span className={styles.cellText}>{subject.studentsCount}</span>
                <span>
                  <Badge
                    label={subject.adminStatusLabel}
                    tone={
                      subject.adminStatusLabel === "Open" ? "success" : "warning"
                    }
                    dot={subject.adminStatusLabel === "Open"}
                    icon={
                      subject.adminStatusLabel === "Open" ? undefined : Lock
                    }
                  />
                </span>
                <div className={styles.actions}>
                  <Button
                    label="Assign Teacher"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      navigate(`/admin/instances/${subject.id}/assignments`)
                    }
                  />
                  <Button
                    label="Assign Students"
                    size="sm"
                    onClick={() =>
                      navigate(`/admin/instances/${subject.id}/assignments`)
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.emptyWrap}>
            <EmptyState
              icon={Search}
              title="No subject instances found"
              message="Try another subject, batch, or teacher name."
            />
          </div>
        )}
      </Card>
    </div>
  );
}
