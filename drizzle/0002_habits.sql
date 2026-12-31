CREATE TABLE "daily_habits" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"water_l" numeric(4, 2),
	"sleep_h" numeric(4, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "habit_settings" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"water_goal_l" numeric(4, 2) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "daily_habits_date_uq" ON "daily_habits" USING btree ("date");