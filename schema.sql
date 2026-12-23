-- UniSync database. Run once in phpMyAdmin (Import) or: mysql -u root -p < schema.sql
CREATE DATABASE IF NOT EXISTS unisync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE unisync;

CREATE TABLE IF NOT EXISTS users (
  email VARCHAR(120) NOT NULL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  salt CHAR(32) NOT NULL,
  hash CHAR(64) NOT NULL,
  created_at BIGINT NOT NULL,
  idno VARCHAR(20) NOT NULL,
  verified TINYINT NOT NULL DEFAULT 0,
  photo MEDIUMTEXT NULL
);

-- One-time codes sent by email at sign-up (kept as a hash, valid for 10 minutes).
CREATE TABLE IF NOT EXISTS otps (
  email VARCHAR(120) NOT NULL PRIMARY KEY,
  code_hash CHAR(64) NOT NULL,
  expires_at BIGINT NOT NULL,
  attempts TINYINT NOT NULL DEFAULT 0,
  last_sent BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS schools (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  admin_email VARCHAR(120) NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  school_id VARCHAR(40) NOT NULL,
  title VARCHAR(100) NOT NULL,
  category VARCHAR(20) NOT NULL,
  event_date CHAR(10) NOT NULL,
  start_time CHAR(5) NOT NULL,
  end_time CHAR(5) NOT NULL,
  venue VARCHAR(120) NOT NULL,
  organizer VARCHAR(80) NOT NULL,
  description VARCHAR(600) NOT NULL,
  updated_at BIGINT NOT NULL,
  deleted TINYINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS announcements (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  school_id VARCHAR(40) NOT NULL,
  title VARCHAR(100) NOT NULL,
  body VARCHAR(800) NOT NULL,
  posted_on CHAR(10) NOT NULL,
  updated_at BIGINT NOT NULL,
  deleted TINYINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS registrations (
  event_id VARCHAR(40) NOT NULL,
  email VARCHAR(120) NOT NULL,
  name VARCHAR(60) NOT NULL,
  registered_at BIGINT NOT NULL,
  attended_at BIGINT NULL,
  rating TINYINT NOT NULL DEFAULT 0,
  comment VARCHAR(300) NOT NULL DEFAULT '',
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (event_id, email)
);
