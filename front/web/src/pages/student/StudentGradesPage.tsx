import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  Notice,
  PageHeader,
  SectionHeading,
  SubjectIconTile,
} from "../../components/ui";
import styles from "./StudentGradesPage.module.css";

export default function StudentGradesPage() {
  const snapshot = useWorkspaceSnapshot();
  const [notice, setNotice] = useState<string | null>(null);
  const student = snapshot.student;
  const studentName = student?.name ?? snapshot.account.fullName;

  return (
    <div className={styles.page}>
      <PageHeader
        title="My Grades"
        subtitle={`Academic Performance • ${studentName}`}
        actions={
          <Button
            label="Generate Report"
            icon={FileText}
            onClick={() =>
              setNotice(`Report generated for ${studentName}.`)
            }
          />
        }
      />

      {notice ? <Notice>{notice}</Notice> : null}

      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <span className={styles.statLabel}>Overall Average</span>
          <span className={styles.statValue}>
            {student?.overallAverage ?? 0}%
          </span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statLabel}>Attendance Rate</span>
          <span className={styles.statValue}>
            {student?.attendanceRate ?? 0}%
          </span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statLabel}>Highest Subject</span>
          <span className={styles.statValueSmall}>
            {student?.highestSubject ?? "No grades yet"}
          </span>
        </Card>
      </div>

      <SectionHeading title="Subject Breakdown" />
      <div className={styles.breakdownGrid}>
        {snapshot.subjects.map((subject) => (
          <Link
            key={subject.id}
            to={`/student/subjects/${subject.id}/grades`}
            className={styles.cardLink}
          >
            <Card className={styles.subjectCard}>
              <SubjectIconTile
                icon={subject.icon}
                color={subject.color}
                size={44}
              />
              <div className={styles.subjectCopy}>
                <h3 className={styles.subjectName}>{subject.displayName}</h3>
                <p className={styles.subjectMeta}>
                  {subject.teacher} • {subject.studentAttendance ?? 0}% attendance
                </p>
                {subject.studentTeacherComment ? (
                  <p className={styles.comment}>
                    <span className={styles.commentLabel}>Teacher comment:</span> {subject.studentTeacherComment}
                  </p>
                ) : null}
              </div>
              <div className={styles.scoreBlock}>
                <span className={styles.score}>
                  {subject.studentGrade ?? "–"}%
                </span>
                <Badge label={subject.studentLetter ?? "–"} tone="neutral" />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
