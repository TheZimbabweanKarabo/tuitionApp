import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar
} from "drizzle-orm/pg-core";

export const accountRoleEnum = pgEnum("account_role", ["admin", "teacher", "student"]);
export const accountStatusEnum = pgEnum("account_status", ["active", "closed", "archived"]);
export const subjectInstanceStatusEnum = pgEnum("subject_instance_status", ["open", "locked"]);
export const enrollmentStatusEnum = pgEnum("enrollment_status", ["active", "withdrawn", "completed"]);
export const assignmentStatusEnum = pgEnum("assignment_submission_status", ["submitted", "late", "graded"]);
export const assessmentTypeEnum = pgEnum("assessment_type", ["exam", "quiz", "assignment", "other"]);
export const attendanceStatusEnum = pgEnum("attendance_status", ["present", "late", "absent", "excused"]);
export const materialTypeEnum = pgEnum("material_type", ["note", "resource"]);
export const filePurposeEnum = pgEnum("file_purpose", ["material", "assignment_attachment", "submission", "avatar", "other"]);
export const announcementAudienceEnum = pgEnum("announcement_audience", ["all", "students", "teachers"]);
export const weightSetStatusEnum = pgEnum("weight_set_status", ["draft", "published"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
};

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: varchar("full_name", { length: 200 }).notNull(),
  role: accountRoleEnum("role").notNull(),
  status: accountStatusEnum("status").notNull().default("active"),
  avatarUrl: text("avatar_url"),
  ...timestamps
});

export const departments = pgTable("departments", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull().unique(),
  code: varchar("code", { length: 30 }).notNull().unique(),
  description: text("description"),
  ...timestamps
});

export const directoryIds = pgTable("directory_ids", {
  id: varchar("id", { length: 50 }).primaryKey(),
  ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const adminProfiles = pgTable("admin_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  directoryId: varchar("directory_id", { length: 50 }).notNull().unique(),
  title: varchar("title", { length: 120 }),
  ...timestamps
});

export const teacherProfiles = pgTable("teacher_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  directoryId: varchar("directory_id", { length: 50 }).notNull().unique(),
  departmentId: uuid("department_id").references(() => departments.id, { onDelete: "set null" }),
  ...timestamps
});

export const studentProfiles = pgTable("student_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  directoryId: varchar("directory_id", { length: 50 }).notNull().unique(),
  gradeLevel: varchar("grade_level", { length: 50 }),
  form: varchar("form", { length: 50 }),
  enrollmentDate: date("enrollment_date"),
  ...timestamps
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  refreshTokenHash: text("refresh_token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  userAgent: text("user_agent"),
  ipAddress: varchar("ip_address", { length: 100 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const subjectCatalog = pgTable("subject_catalog", {
  id: uuid("id").defaultRandom().primaryKey(),
  departmentId: uuid("department_id").references(() => departments.id, { onDelete: "set null" }),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description"),
  ...timestamps
});

export const subjectInstances = pgTable("subject_instances", {
  id: uuid("id").defaultRandom().primaryKey(),
  subjectId: uuid("subject_id").notNull().references(() => subjectCatalog.id, { onDelete: "restrict" }),
  academicYear: varchar("academic_year", { length: 20 }).notNull(),
  term: varchar("term", { length: 40 }).notNull(),
  batchLabel: varchar("batch_label", { length: 60 }).notNull(),
  displayName: varchar("display_name", { length: 180 }).notNull(),
  welcomeNote: text("welcome_note"),
  iconKey: varchar("icon_key", { length: 60 }),
  colorKey: varchar("color_key", { length: 40 }),
  scheduleLabel: varchar("schedule_label", { length: 160 }),
  status: subjectInstanceStatusEnum("status").notNull().default("open"),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
  ...timestamps
});

export const subjectInstanceTags = pgTable("subject_instance_tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  tag: varchar("tag", { length: 60 }).notNull()
}, (t) => [
  uniqueIndex("subject_instance_tags_instance_tag_uq").on(t.instanceId, t.tag)
]);

export const instanceTeachers = pgTable("instance_teachers", {
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  teacherId: uuid("teacher_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  isLead: boolean("is_lead").notNull().default(false),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow()
}, (t) => [
  uniqueIndex("instance_teachers_instance_teacher_uq").on(t.instanceId, t.teacherId),
  uniqueIndex("instance_teachers_one_lead_uq").on(t.instanceId).where(sql`"is_lead" = true`)
]);

export const enrollments = pgTable("enrollments", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: enrollmentStatusEnum("status").notNull().default("active"),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  teacherComment: text("teacher_comment"),
  teacherCommentAuthorUserId: uuid("teacher_comment_author_user_id").references(() => users.id, { onDelete: "set null" }),
  teacherCommentUpdatedAt: timestamp("teacher_comment_updated_at", { withTimezone: true }),
  ...timestamps
}, (t) => [
  uniqueIndex("enrollments_instance_student_uq").on(t.instanceId, t.studentId)
]);

export const storedFiles = pgTable("stored_files", {
  id: uuid("id").defaultRandom().primaryKey(),
  bucket: varchar("bucket", { length: 120 }).notNull(),
  objectPath: text("object_path").notNull().unique(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 120 }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  purpose: filePurposeEnum("purpose").notNull(),
  uploadedByUserId: uuid("uploaded_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const courseMaterials = pgTable("course_materials", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  type: materialTypeEnum("type").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body"),
  fileId: uuid("file_id").references(() => storedFiles.id, { onDelete: "set null" }),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
  ...timestamps
});

export const assessments = pgTable("assessments", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  type: assessmentTypeEnum("type").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  maxScore: integer("max_score").notNull().default(100),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
  ...timestamps
});

export const assignmentDetails = pgTable("assignment_details", {
  assessmentId: uuid("assessment_id").primaryKey().references(() => assessments.id, { onDelete: "cascade" }),
  instructions: text("instructions"),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  attachmentFileId: uuid("attachment_file_id").references(() => storedFiles.id, { onDelete: "set null" }),
  allowsResubmission: boolean("allows_resubmission").notNull().default(true)
});

export const assessmentWeightSets = pgTable("assessment_weight_sets", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  status: weightSetStatusEnum("status").notNull().default("draft"),
  submittedByUserId: uuid("submitted_by_user_id").references(() => users.id, { onDelete: "set null" }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const assessmentWeights = pgTable("assessment_weights", {
  id: uuid("id").defaultRandom().primaryKey(),
  weightSetId: uuid("weight_set_id").notNull().references(() => assessmentWeightSets.id, { onDelete: "cascade" }),
  assessmentId: uuid("assessment_id").notNull().references(() => assessments.id, { onDelete: "cascade" }),
  weightBasisPoints: integer("weight_basis_points").notNull()
}, (t) => [
  uniqueIndex("assessment_weights_set_assessment_uq").on(t.weightSetId, t.assessmentId)
]);

export const assignmentSubmissions = pgTable("assignment_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  assessmentId: uuid("assessment_id").notNull().references(() => assessments.id, { onDelete: "cascade" }),
  enrollmentId: uuid("enrollment_id").notNull().references(() => enrollments.id, { onDelete: "cascade" }),
  fileId: uuid("file_id").references(() => storedFiles.id, { onDelete: "set null" }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  status: assignmentStatusEnum("status").notNull().default("submitted"),
  gradedAt: timestamp("graded_at", { withTimezone: true }),
  gradedByUserId: uuid("graded_by_user_id").references(() => users.id, { onDelete: "set null" }),
  ...timestamps
}, (t) => [
  uniqueIndex("assignment_submissions_assessment_enrollment_uq").on(t.assessmentId, t.enrollmentId)
]);

export const assessmentScores = pgTable("assessment_scores", {
  id: uuid("id").defaultRandom().primaryKey(),
  assessmentId: uuid("assessment_id").notNull().references(() => assessments.id, { onDelete: "cascade" }),
  enrollmentId: uuid("enrollment_id").notNull().references(() => enrollments.id, { onDelete: "cascade" }),
  score: integer("score"),
  published: boolean("published").notNull().default(false),
  gradedAt: timestamp("graded_at", { withTimezone: true }),
  gradedByUserId: uuid("graded_by_user_id").references(() => users.id, { onDelete: "set null" }),
  ...timestamps
}, (t) => [
  uniqueIndex("assessment_scores_assessment_enrollment_uq").on(t.assessmentId, t.enrollmentId)
]);

export const classSessions = pgTable("class_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  sessionDate: date("session_date").notNull(),
  topic: varchar("topic", { length: 200 }),
  notes: text("notes"),
  createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (t) => [
  uniqueIndex("class_sessions_instance_date_uq").on(t.instanceId, t.sessionDate)
]);

export const attendanceRecords = pgTable("attendance_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id").notNull().references(() => classSessions.id, { onDelete: "cascade" }),
  enrollmentId: uuid("enrollment_id").notNull().references(() => enrollments.id, { onDelete: "cascade" }),
  status: attendanceStatusEnum("status").notNull(),
  recordedByUserId: uuid("recorded_by_user_id").references(() => users.id, { onDelete: "set null" }),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow()
}, (t) => [
  uniqueIndex("attendance_records_session_enrollment_uq").on(t.sessionId, t.enrollmentId)
]);

export const announcements = pgTable("announcements", {
  id: uuid("id").defaultRandom().primaryKey(),
  instanceId: uuid("instance_id").notNull().references(() => subjectInstances.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body").notNull(),
  audience: announcementAudienceEnum("audience").notNull().default("all"),
  postedByUserId: uuid("posted_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const announcementRecipients = pgTable("announcement_recipients", {
  id: uuid("id").defaultRandom().primaryKey(),
  announcementId: uuid("announcement_id").notNull().references(() => announcements.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  readAt: timestamp("read_at", { withTimezone: true }),
  notifiedAt: timestamp("notified_at", { withTimezone: true })
}, (t) => [
  uniqueIndex("announcement_recipients_announcement_user_uq").on(t.announcementId, t.userId)
]);

export const activityLogs = pgTable("activity_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  instanceId: uuid("instance_id").references(() => subjectInstances.id, { onDelete: "set null" }),
  action: varchar("action", { length: 120 }).notNull(),
  entityType: varchar("entity_type", { length: 80 }).notNull(),
  entityId: uuid("entity_id"),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const usersRelations = relations(users, ({ one, many }) => ({
  adminProfile: one(adminProfiles, { fields: [users.id], references: [adminProfiles.userId] }),
  teacherProfile: one(teacherProfiles, { fields: [users.id], references: [teacherProfiles.userId] }),
  studentProfile: one(studentProfiles, { fields: [users.id], references: [studentProfiles.userId] }),
  sessions: many(sessions)
}));

export const departmentsRelations = relations(departments, ({ many }) => ({
  subjects: many(subjectCatalog),
  teachers: many(teacherProfiles)
}));

export const adminProfilesRelations = relations(adminProfiles, ({ one }) => ({
  user: one(users, { fields: [adminProfiles.userId], references: [users.id] })
}));
export const teacherProfilesRelations = relations(teacherProfiles, ({ one, many }) => ({
  user: one(users, { fields: [teacherProfiles.userId], references: [users.id] }),
  department: one(departments, { fields: [teacherProfiles.departmentId], references: [departments.id] }),
  assignments: many(instanceTeachers)
}));
export const studentProfilesRelations = relations(studentProfiles, ({ one, many }) => ({
  user: one(users, { fields: [studentProfiles.userId], references: [users.id] }),
  enrollments: many(enrollments)
}));
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] })
}));

export const subjectCatalogRelations = relations(subjectCatalog, ({ one, many }) => ({
  department: one(departments, { fields: [subjectCatalog.departmentId], references: [departments.id] }),
  instances: many(subjectInstances)
}));
export const subjectInstancesRelations = relations(subjectInstances, ({ one, many }) => ({
  subject: one(subjectCatalog, { fields: [subjectInstances.subjectId], references: [subjectCatalog.id] }),
  createdBy: one(users, { fields: [subjectInstances.createdByUserId], references: [users.id] }),
  tags: many(subjectInstanceTags),
  teachers: many(instanceTeachers),
  enrollments: many(enrollments),
  materials: many(courseMaterials),
  assessments: many(assessments),
  sessions: many(classSessions),
  announcements: many(announcements),
  weightSets: many(assessmentWeightSets)
}));
export const subjectInstanceTagsRelations = relations(subjectInstanceTags, ({ one }) => ({
  instance: one(subjectInstances, { fields: [subjectInstanceTags.instanceId], references: [subjectInstances.id] })
}));
export const instanceTeachersRelations = relations(instanceTeachers, ({ one }) => ({
  instance: one(subjectInstances, { fields: [instanceTeachers.instanceId], references: [subjectInstances.id] }),
  teacher: one(users, { fields: [instanceTeachers.teacherId], references: [users.id] })
}));
export const enrollmentsRelations = relations(enrollments, ({ one, many }) => ({
  instance: one(subjectInstances, { fields: [enrollments.instanceId], references: [subjectInstances.id] }),
  student: one(users, { fields: [enrollments.studentId], references: [users.id] }),
  submissions: many(assignmentSubmissions),
  scores: many(assessmentScores),
  attendance: many(attendanceRecords)
}));
export const storedFilesRelations = relations(storedFiles, ({ one }) => ({
  uploadedBy: one(users, { fields: [storedFiles.uploadedByUserId], references: [users.id] })
}));
export const courseMaterialsRelations = relations(courseMaterials, ({ one }) => ({
  instance: one(subjectInstances, { fields: [courseMaterials.instanceId], references: [subjectInstances.id] }),
  file: one(storedFiles, { fields: [courseMaterials.fileId], references: [storedFiles.id] }),
  createdBy: one(users, { fields: [courseMaterials.createdByUserId], references: [users.id] })
}));
export const assessmentsRelations = relations(assessments, ({ one, many }) => ({
  instance: one(subjectInstances, { fields: [assessments.instanceId], references: [subjectInstances.id] }),
  assignment: one(assignmentDetails, { fields: [assessments.id], references: [assignmentDetails.assessmentId] }),
  scores: many(assessmentScores),
  submissions: many(assignmentSubmissions),
  weights: many(assessmentWeights)
}));
export const assignmentDetailsRelations = relations(assignmentDetails, ({ one }) => ({
  assessment: one(assessments, { fields: [assignmentDetails.assessmentId], references: [assessments.id] }),
  attachment: one(storedFiles, { fields: [assignmentDetails.attachmentFileId], references: [storedFiles.id] })
}));
export const assessmentWeightSetsRelations = relations(assessmentWeightSets, ({ one, many }) => ({
  instance: one(subjectInstances, { fields: [assessmentWeightSets.instanceId], references: [subjectInstances.id] }),
  submittedBy: one(users, { fields: [assessmentWeightSets.submittedByUserId], references: [users.id] }),
  weights: many(assessmentWeights)
}));
export const assessmentWeightsRelations = relations(assessmentWeights, ({ one }) => ({
  weightSet: one(assessmentWeightSets, { fields: [assessmentWeights.weightSetId], references: [assessmentWeightSets.id] }),
  assessment: one(assessments, { fields: [assessmentWeights.assessmentId], references: [assessments.id] })
}));
export const assignmentSubmissionsRelations = relations(assignmentSubmissions, ({ one }) => ({
  assessment: one(assessments, { fields: [assignmentSubmissions.assessmentId], references: [assessments.id] }),
  enrollment: one(enrollments, { fields: [assignmentSubmissions.enrollmentId], references: [enrollments.id] }),
  file: one(storedFiles, { fields: [assignmentSubmissions.fileId], references: [storedFiles.id] }),
  gradedBy: one(users, { fields: [assignmentSubmissions.gradedByUserId], references: [users.id] })
}));
export const assessmentScoresRelations = relations(assessmentScores, ({ one }) => ({
  assessment: one(assessments, { fields: [assessmentScores.assessmentId], references: [assessments.id] }),
  enrollment: one(enrollments, { fields: [assessmentScores.enrollmentId], references: [enrollments.id] }),
  gradedBy: one(users, { fields: [assessmentScores.gradedByUserId], references: [users.id] })
}));
export const classSessionsRelations = relations(classSessions, ({ one, many }) => ({
  instance: one(subjectInstances, { fields: [classSessions.instanceId], references: [subjectInstances.id] }),
  createdBy: one(users, { fields: [classSessions.createdByUserId], references: [users.id] }),
  records: many(attendanceRecords)
}));
export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  session: one(classSessions, { fields: [attendanceRecords.sessionId], references: [classSessions.id] }),
  enrollment: one(enrollments, { fields: [attendanceRecords.enrollmentId], references: [enrollments.id] }),
  recordedBy: one(users, { fields: [attendanceRecords.recordedByUserId], references: [users.id] })
}));
export const announcementsRelations = relations(announcements, ({ one, many }) => ({
  instance: one(subjectInstances, { fields: [announcements.instanceId], references: [subjectInstances.id] }),
  postedBy: one(users, { fields: [announcements.postedByUserId], references: [users.id] }),
  recipients: many(announcementRecipients)
}));
export const announcementRecipientsRelations = relations(announcementRecipients, ({ one }) => ({
  announcement: one(announcements, { fields: [announcementRecipients.announcementId], references: [announcements.id] }),
  user: one(users, { fields: [announcementRecipients.userId], references: [users.id] })
}));
export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  actor: one(users, { fields: [activityLogs.actorUserId], references: [users.id] }),
  instance: one(subjectInstances, { fields: [activityLogs.instanceId], references: [subjectInstances.id] })
}));
