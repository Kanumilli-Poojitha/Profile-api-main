-- MySQL initialization script
-- This runs when the MySQL container first starts

CREATE DATABASE IF NOT EXISTS `userprofiledb` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `userprofiledb_test` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON `userprofiledb`.* TO 'user'@'%';
GRANT ALL PRIVILEGES ON `userprofiledb_test`.* TO 'user'@'%';
FLUSH PRIVILEGES;
