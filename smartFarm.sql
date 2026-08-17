CREATE DATABASE smartfarm;
USE smartfarm;
SHOW DATABASES;
SELECT DATABASE();
CREATE TABLE farmers (
    farmer_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    village VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
SHOW TABLES;
DESCRIBE farmers;
INSERT INTO farmers(full_name, email, password, phone, village)VALUES
('Rahul Patil','rahul@gmail.com','123456','9876543210','Kolhapur');
SELECT * FROM farmers;

CREATE TABLE crops (
    crop_id INT AUTO_INCREMENT PRIMARY KEY,
    farmer_id INT NOT NULL,
    crop_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    description TEXT,
    image VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (farmer_id)
    REFERENCES farmers(farmer_id)
    ON DELETE CASCADE
);
SHOW TABLES;
DESCRIBE crops;
INSERT INTO crops(farmer_id, crop_name, category, quantity, price, unit, description)
VALUES(1,'Tomato','Vegetable',500,45,'Kg','Fresh organic tomatoes');
SELECT * FROM crops;
SELECT f.full_name, c.crop_name, c.quantity, c.price FROM farmers f
JOIN crops c ON f.farmer_id = c.farmer_id;




USE smartfarm;
SELECT * FROM farmers;
SELECT * FROM crops;














USE smartfarm;

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,

    email VARCHAR(100) UNIQUE NOT NULL,

    password VARCHAR(255) NOT NULL,

    phone VARCHAR(15),

    address VARCHAR(255),

    village VARCHAR(100),

    role ENUM('farmer', 'buyer', 'admin') NOT NULL DEFAULT 'farmer',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);
SHOW TABLES;
DESCRIBE users;
SELECT * FROM users;
SELECT user_id, full_name, email, role FROM users;
SELECT email, password FROM users WHERE email = 'pranali@gmail.com';

USE smartfarm;
DROP TABLE IF EXISTS crops;

USE smartfarm;

CREATE TABLE crops (

    crop_id INT AUTO_INCREMENT PRIMARY KEY,

    farmer_id INT NOT NULL,

    crop_name VARCHAR(100) NOT NULL,

    category VARCHAR(50) NOT NULL,

    quantity DECIMAL(10,2) NOT NULL,

    unit ENUM('Kg', 'Quintal', 'Ton') DEFAULT 'Kg',

    price DECIMAL(10,2) NOT NULL,

    description TEXT,

    image VARCHAR(500),

    status ENUM('active', 'sold', 'inactive')
        DEFAULT 'active',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_crop_farmer
        FOREIGN KEY (farmer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE

);
DESCRIBE crops;
SHOW CREATE TABLE crops;
select *from crops;
select* from users;
