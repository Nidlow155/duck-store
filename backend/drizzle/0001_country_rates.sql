CREATE TABLE `country_rates` (
	`country_code` char(2) NOT NULL,
	`name` varchar(100) NOT NULL,
	`rate` decimal(5,4) NOT NULL,
	CONSTRAINT `country_rates_country_code` PRIMARY KEY(`country_code`),
	CONSTRAINT `country_rates_name_unique` UNIQUE(`name`)
);
