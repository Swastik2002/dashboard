CREATE TABLE `audit_trail` (
	`id` varchar(36) NOT NULL,
	`row_id` varchar(36) NOT NULL,
	`field_name` varchar(100) NOT NULL,
	`old_value` text,
	`new_value` text,
	`change_type` varchar(20) NOT NULL,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`user_agent` text,
	CONSTRAINT `audit_trail_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dataset_rows` (
	`id` varchar(36) NOT NULL,
	`dataset_id` varchar(36) NOT NULL,
	`row_index` int NOT NULL,
	`data` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dataset_rows_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `datasets` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`original_filename` varchar(255) NOT NULL,
	`columns` json NOT NULL,
	`column_mappings` json,
	`row_count` int DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `datasets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `saved_views` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`dataset_id` varchar(36),
	`selected_columns` json NOT NULL,
	`sorted_columns` json NOT NULL,
	`filters` json,
	`is_global` boolean DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `saved_views_id` PRIMARY KEY(`id`)
);
