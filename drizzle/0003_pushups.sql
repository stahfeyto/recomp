ALTER TABLE "daily_habits" ADD COLUMN "pushups" integer;--> statement-breakpoint
ALTER TABLE "habit_settings" ADD COLUMN "pushups_goal" integer DEFAULT 50 NOT NULL;