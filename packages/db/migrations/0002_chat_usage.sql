CREATE TABLE "chat_usage" (
	"day" text NOT NULL,
	"key" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "chat_usage_day_key_pk" PRIMARY KEY("day","key")
);
--> statement-breakpoint
-- Only the server (DATABASE_URL) touches this table; the Data API gets nothing.
ALTER TABLE "chat_usage" ENABLE ROW LEVEL SECURITY;
