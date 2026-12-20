-- Database schema for Response Build application
-- Compatible with MySQL/MariaDB (XAMPP)

CREATE DATABASE IF NOT EXISTS response_build;
USE response_build;

-- Table for user accounts
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table for tracking Google Forms analyzed by the system
CREATE TABLE IF NOT EXISTS forms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    form_action TEXT NOT NULL,
    form_title VARCHAR(255),
    form_description TEXT,
    fbzx VARCHAR(255),
    page_history TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table for logging form submissions
CREATE TABLE IF NOT EXISTS submissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    form_id INT,
    user_id INT,
    success BOOLEAN,
    error_message TEXT,
    payload JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Initial seed data (optional)
-- INSERT INTO users (username, password, full_name) VALUES ('admin', 'password123', 'Administrator');
