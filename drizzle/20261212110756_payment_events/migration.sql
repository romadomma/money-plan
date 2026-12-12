CREATE TABLE `payment_events` (
	`created_at` integer DEFAULT (unixepoch('now')) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('now')) NOT NULL,
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`amount` numeric DEFAULT 0 NOT NULL,
	`is_periodic` integer DEFAULT false NOT NULL,
	`move_to_workday` integer DEFAULT false NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`meta` text DEFAULT (json('{}')) NOT NULL
);
