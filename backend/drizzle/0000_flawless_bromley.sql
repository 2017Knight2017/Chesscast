CREATE TYPE "public"."outcome" AS ENUM('1/2-1/2', '1-0', '0-1');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('processing', 'waiting', 'in_progress', 'finished');--> statement-breakpoint
CREATE TABLE "analysis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pgn" text NOT NULL,
	"times_remaining" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"evaluations" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"notation" text[] DEFAULT '{}'::text[] NOT NULL,
	"outcome" "outcome" DEFAULT '1/2-1/2' NOT NULL,
	"increment" integer DEFAULT 0 NOT NULL,
	"control_move" integer DEFAULT 0 NOT NULL,
	"bonus_time_min" integer DEFAULT 30 NOT NULL,
	"new_increment" integer DEFAULT 0 NOT NULL,
	"new_control_move_every" integer DEFAULT 0 NOT NULL,
	"time_control" integer DEFAULT 600 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "followed_broadcasts" (
	"user_id" integer NOT NULL,
	"match_id" uuid NOT NULL,
	CONSTRAINT "followed_broadcasts_user_id_match_id_pk" PRIMARY KEY("user_id","match_id")
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY NOT NULL,
	"author" text NOT NULL,
	"title" text DEFAULT 'Без названия' NOT NULL,
	"white_player" text NOT NULL,
	"black_player" text NOT NULL,
	"white_player_time" integer DEFAULT 600000 NOT NULL,
	"black_player_time" integer DEFAULT 600000 NOT NULL,
	"move_index" integer DEFAULT 0 NOT NULL,
	"last_control_move" integer DEFAULT 0 NOT NULL,
	"fen" text DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' NOT NULL,
	"status" "status" DEFAULT 'processing' NOT NULL,
	"newest_move_at" timestamp,
	"scheduled_time" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planned_broadcasts" (
	"user_id" integer NOT NULL,
	"match_id" uuid NOT NULL,
	CONSTRAINT "planned_broadcasts_user_id_match_id_pk" PRIMARY KEY("user_id","match_id")
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"archetype" text,
	CONSTRAINT "players_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "user_analysis" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" uuid NOT NULL,
	"user_id" integer NOT NULL,
	"data" jsonb NOT NULL,
	"last_updated" timestamp DEFAULT now(),
	CONSTRAINT "unique_user_match_analysis" UNIQUE("match_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(32) NOT NULL,
	"username" varchar(32) NOT NULL,
	"password" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "followed_broadcasts" ADD CONSTRAINT "followed_broadcasts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followed_broadcasts" ADD CONSTRAINT "followed_broadcasts_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_id_analysis_id_fk" FOREIGN KEY ("id") REFERENCES "public"."analysis"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_author_users_username_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("username") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_white_player_players_name_fk" FOREIGN KEY ("white_player") REFERENCES "public"."players"("name") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_black_player_players_name_fk" FOREIGN KEY ("black_player") REFERENCES "public"."players"("name") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_broadcasts" ADD CONSTRAINT "planned_broadcasts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_broadcasts" ADD CONSTRAINT "planned_broadcasts_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_analysis" ADD CONSTRAINT "user_analysis_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_analysis" ADD CONSTRAINT "user_analysis_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "scheduled_at_idx" ON "matches" USING btree ("scheduled_time");--> statement-breakpoint
CREATE INDEX "status_idx" ON "matches" USING btree ("status");--> statement-breakpoint
CREATE INDEX "name_idx" ON "players" USING btree ("name");