CREATE TABLE IF NOT EXISTS "directory_ids" (
  "id" varchar(50) PRIMARY KEY NOT NULL,
  "owner_user_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

INSERT INTO "directory_ids" ("id", "owner_user_id")
SELECT "directory_id", "user_id" FROM "admin_profiles"
ON CONFLICT ("id") DO NOTHING;
INSERT INTO "directory_ids" ("id", "owner_user_id")
SELECT "directory_id", "user_id" FROM "teacher_profiles"
ON CONFLICT ("id") DO NOTHING;
INSERT INTO "directory_ids" ("id", "owner_user_id")
SELECT "directory_id", "user_id" FROM "student_profiles"
ON CONFLICT ("id") DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'directory_ids_owner_user_id_users_id_fk'
  ) THEN
    ALTER TABLE "directory_ids"
      ADD CONSTRAINT "directory_ids_owner_user_id_users_id_fk"
      FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;
END $$;
