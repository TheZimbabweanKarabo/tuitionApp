ALTER TABLE "enrollments"
  ADD COLUMN IF NOT EXISTS "teacher_comment" text,
  ADD COLUMN IF NOT EXISTS "teacher_comment_author_user_id" uuid,
  ADD COLUMN IF NOT EXISTS "teacher_comment_updated_at" timestamp with time zone;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enrollments_teacher_comment_author_user_id_users_id_fk'
  ) THEN
    ALTER TABLE "enrollments"
      ADD CONSTRAINT "enrollments_teacher_comment_author_user_id_users_id_fk"
      FOREIGN KEY ("teacher_comment_author_user_id") REFERENCES "public"."users"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;
END $$;
