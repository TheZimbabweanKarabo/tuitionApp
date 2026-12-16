import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { currentStudent, getSubject } from "@tuition/shared";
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
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className={styles.page}>
      <PageHeader
        title="My Grades"
        subtitle={`Fall 2026 Academic Performance • ${currentStudent.name}`}
        actions={
          <Button
            label="Generate Report"
            icon={FileText}
            onClick={() =>
              setNotice(
                `Report generated for ${currentStudent.name} • Fall 2026.`,
              )
            }
          />
        }
      />

      {notice ? <Notice>{notice}</Notice> : null}

      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <span className={styles.statLabel}>Overall Average</span>
          <span className={styles.statValue}>{currentStudent.overallAverage}%</span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statLabel}>Attendance Rate</span>
          <span className={styles.statValue}>{currentStudent.attendanceRate}%</span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statLabel}>Highest Subject</span>
          <span className={styles.statValueSmall}>{currentStudent.highestSubject}</span>
        </Card>
      </div>

      <SectionHeading title="Subject Breakdown" />
      <div className={styles.breakdownGrid}>
        {currentStudent.subjectIds.map((subjectId) => {
          const subject = getSubject(subjectId);
          return (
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
                    {subject.teacher} • {subject.studentAttendance}% attendance
                  </p>
                </div>
                <div className={styles.scoreBlock}>
                  <span className={styles.score}>{subject.studentGrade}%</span>
                  <Badge label={subject.studentLetter ?? "–"} tone="neutral" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
