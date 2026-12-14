-- Phase 10: a banner (landscape image) beside the cover, and a platform that may wait.
-- Written by hand from the file of drizzle-kit (docs/PRD/phase-10-banner-and-fields/PRD.md).
-- SQLite cannot make platform_id nullable: the games table is rebuilt. sqlx applies a migration
-- in a transaction with foreign keys on, where PRAGMA foreign_keys has no effect: dropping games
-- would delete the genres of every game (ON DELETE CASCADE). They are kept aside, then put back.
CREATE TEMP TABLE `__kept_game_genres` AS SELECT `game_id`, `genre_id`, `position` FROM `game_genres`;--> statement-breakpoint
CREATE TABLE `__new_games` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`owned` integer NOT NULL,
	`manual_rank` integer,
	`platform_id` text,
	`source_id` text,
	`game_modes` text NOT NULL,
	`status` text NOT NULL,
	`release_state` text NOT NULL,
	`metascore` integer,
	`hltb_main` integer,
	`hltb_main_extra` integer,
	`hltb_completionist` integer,
	`rating` real,
	`time_played` integer,
	`notes` text NOT NULL,
	`cover_url` text,
	`banner_url` text,
	`release_date` text,
	`rawg_id` integer,
	`igdb_id` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
-- The single image of before goes to the banner when it comes from RAWG (landscape), and stays
-- the cover otherwise: same rule as the conversion of the backups of version 1
INSERT INTO `__new_games`("id", "title", "owned", "manual_rank", "platform_id", "source_id", "game_modes", "status", "release_state", "metascore", "hltb_main", "hltb_main_extra", "hltb_completionist", "rating", "time_played", "notes", "cover_url", "banner_url", "release_date", "rawg_id", "igdb_id", "created_at", "updated_at") SELECT "id", "title", "owned", "manual_rank", "platform_id", "source_id", "game_modes", "status", "release_state", "metascore", "hltb_main", "hltb_main_extra", "hltb_completionist", "rating", "time_played", "notes", CASE WHEN substr("cover_url", 1, 22) = 'https://media.rawg.io/' THEN NULL ELSE "cover_url" END, CASE WHEN substr("cover_url", 1, 22) = 'https://media.rawg.io/' THEN "cover_url" ELSE NULL END, "release_date", "rawg_id", "igdb_id", "created_at", "updated_at" FROM `games`;--> statement-breakpoint
DROP TABLE `games`;--> statement-breakpoint
ALTER TABLE `__new_games` RENAME TO `games`;--> statement-breakpoint
INSERT INTO `game_genres`("game_id", "genre_id", "position") SELECT "game_id", "genre_id", "position" FROM `__kept_game_genres`;--> statement-breakpoint
DROP TABLE `__kept_game_genres`;
