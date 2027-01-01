CREATE TABLE `ducks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`color` enum('Red','Green','Yellow','Black') NOT NULL,
	`size` enum('XLarge','Large','Medium','Small','XSmall') NOT NULL,
	`price` decimal(10,2) NOT NULL,
	`quantity` int NOT NULL,
	`deleted` boolean NOT NULL DEFAULT false,
	`active_key` tinyint GENERATED ALWAYS AS ((if(deleted, null, 1))) STORED,
	CONSTRAINT `ducks_id` PRIMARY KEY(`id`),
	CONSTRAINT `ducks_active_unique` UNIQUE(`color`,`size`,`price`,`active_key`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`duck_id` int NOT NULL,
	`color` enum('Red','Green','Yellow','Black') NOT NULL,
	`size` enum('XLarge','Large','Medium','Small','XSmall') NOT NULL,
	`unit_price` decimal(10,2) NOT NULL,
	`quantity` int NOT NULL,
	`country` varchar(100) NOT NULL,
	`shipping_mode` enum('Land','Air','Sea') NOT NULL,
	`package_type` enum('wood','cardboard','plastic') NOT NULL,
	`protections` json NOT NULL,
	`subtotal` decimal(15,2) NOT NULL,
	`adjustments` json NOT NULL,
	`total` decimal(15,2) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_duck_id_ducks_id_fk` FOREIGN KEY (`duck_id`) REFERENCES `ducks`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `orders_duck_id_idx` ON `orders` (`duck_id`);