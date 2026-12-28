CREATE TABLE `inquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reference` varchar(40) NOT NULL,
	`submissionId` varchar(36) NOT NULL,
	`status` enum('new','contacted','quoted','won','cancelled') NOT NULL DEFAULT 'new',
	`name` varchar(100) NOT NULL,
	`country` varchar(80) NOT NULL,
	`email` varchar(320) NOT NULL,
	`whatsapp` varchar(30) NOT NULL,
	`instagram` varchar(30) NOT NULL,
	`facebook` varchar(250) NOT NULL,
	`notes` text NOT NULL,
	`config` json NOT NULL,
	`estimate` json NOT NULL,
	`consent` boolean NOT NULL,
	`consentAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inquiries_id` PRIMARY KEY(`id`),
	CONSTRAINT `inquiries_reference_unique` UNIQUE(`reference`),
	CONSTRAINT `inquiries_submissionId_unique` UNIQUE(`submissionId`)
);
--> statement-breakpoint
CREATE TABLE `inquiryNotes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`inquiryId` int NOT NULL,
	`authorId` int NOT NULL,
	`authorName` text NOT NULL,
	`text` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inquiryNotes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `inquiryNotes` ADD CONSTRAINT `inquiryNotes_inquiryId_inquiries_id_fk` FOREIGN KEY (`inquiryId`) REFERENCES `inquiries`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiryNotes` ADD CONSTRAINT `inquiryNotes_authorId_users_id_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `inquiries_createdAt_idx` ON `inquiries` (`createdAt`,`id`);--> statement-breakpoint
CREATE INDEX `inquiryNotes_inquiry_createdAt_idx` ON `inquiryNotes` (`inquiryId`,`createdAt`,`id`);