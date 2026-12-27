CREATE DATABASE smartfarm;

USE smartfarm;

/* ============================================================
   2. USERS TABLE
   One table for Farmers, Buyers and Admins
   ============================================================ */

CREATE TABLE users (

    user_id INT AUTO_INCREMENT PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,

    email VARCHAR(100) NOT NULL UNIQUE,

    password VARCHAR(255) NOT NULL,

    phone VARCHAR(15),

    address VARCHAR(255),

    village VARCHAR(100),

    role ENUM('farmer', 'buyer', 'admin')
        NOT NULL DEFAULT 'farmer',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_users_role (role),

    INDEX idx_users_email (email)

);


/* ============================================================
   3. CROPS TABLE
   Crops listed by farmers
   ============================================================ */

CREATE TABLE crops (

    crop_id INT AUTO_INCREMENT PRIMARY KEY,

    farmer_id INT NOT NULL,

    crop_name VARCHAR(100) NOT NULL,

    category VARCHAR(50) NOT NULL,

    quantity DECIMAL(10,2) NOT NULL,

    unit ENUM('Kg', 'Quintal', 'Ton')
        NOT NULL DEFAULT 'Kg',

    price DECIMAL(10,2) NOT NULL,

    description TEXT,

    image VARCHAR(500),

    status ENUM('active', 'sold', 'inactive')
        NOT NULL DEFAULT 'active',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_crops_farmer
        FOREIGN KEY (farmer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_crops_farmer (farmer_id),

    INDEX idx_crops_category (category),

    INDEX idx_crops_status (status)

);


/* ============================================================
   4. ORDERS TABLE
   Buyer purchases crops from farmer
   ============================================================ */

CREATE TABLE orders (

    order_id INT AUTO_INCREMENT PRIMARY KEY,

    buyer_id INT NOT NULL,

    farmer_id INT NOT NULL,

    crop_id INT NOT NULL,

    quantity DECIMAL(10,2) NOT NULL,

    price_per_unit DECIMAL(10,2) NOT NULL,

    total_amount DECIMAL(12,2) NOT NULL,

    status ENUM(
        'pending',
        'accepted',
        'rejected',
        'completed',
        'cancelled'
    ) NOT NULL DEFAULT 'pending',

    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,


    CONSTRAINT fk_orders_buyer
        FOREIGN KEY (buyer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    CONSTRAINT fk_orders_farmer
        FOREIGN KEY (farmer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    CONSTRAINT fk_orders_crop
        FOREIGN KEY (crop_id)
        REFERENCES crops(crop_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    INDEX idx_orders_buyer (buyer_id),

    INDEX idx_orders_farmer (farmer_id),

    INDEX idx_orders_crop (crop_id),

    INDEX idx_orders_status (status),

    INDEX idx_orders_date (order_date)

);


/* ============================================================
   5. NOTIFICATIONS TABLE
   ============================================================ */

CREATE TABLE notifications (

    notification_id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL,

    order_id INT NULL,

    type VARCHAR(50) NOT NULL,

    title VARCHAR(150) NOT NULL,

    message TEXT NOT NULL,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,


    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    CONSTRAINT fk_notifications_order
        FOREIGN KEY (order_id)
        REFERENCES orders(order_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,


    INDEX idx_notifications_user (user_id),

    INDEX idx_notifications_order (order_id),

    INDEX idx_notifications_read (is_read),

    INDEX idx_notifications_date (created_at)

);


/* ============================================================
   6. RATINGS TABLE
   Buyer rates farmer after order
   ============================================================ */

CREATE TABLE ratings (

    rating_id INT AUTO_INCREMENT PRIMARY KEY,

    order_id INT NOT NULL,

    farmer_id INT NOT NULL,

    buyer_id INT NOT NULL,

    rating DECIMAL(2,1) NOT NULL,

    review TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,


    CONSTRAINT fk_ratings_order
        FOREIGN KEY (order_id)
        REFERENCES orders(order_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    CONSTRAINT fk_ratings_farmer
        FOREIGN KEY (farmer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    CONSTRAINT fk_ratings_buyer
        FOREIGN KEY (buyer_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,


    CONSTRAINT chk_rating
        CHECK (rating >= 1 AND rating <= 5),


    CONSTRAINT unique_order_rating
        UNIQUE (order_id),


    INDEX idx_ratings_farmer (farmer_id),

    INDEX idx_ratings_buyer (buyer_id)

);


/* ============================================================
   7. GOVERNMENT SCHEMES TABLE
   ============================================================ */

CREATE TABLE government_schemes (

    scheme_id INT AUTO_INCREMENT PRIMARY KEY,

    scheme_name VARCHAR(255) NOT NULL,

    state_name VARCHAR(100) NOT NULL,

    category VARCHAR(100) NOT NULL,

    application_mode VARCHAR(100) NOT NULL,

    description TEXT,

    benefits TEXT,

    eligibility TEXT,

    required_documents TEXT,

    official_link VARCHAR(500),

    status ENUM('Active', 'Inactive')
        NOT NULL DEFAULT 'Active',

    last_updated DATE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,


    INDEX idx_schemes_state (state_name),

    INDEX idx_schemes_category (category),

    INDEX idx_schemes_status (status),

    INDEX idx_schemes_name (scheme_name)

);



ALTER TABLE orders
ADD COLUMN delivery_name VARCHAR(100),
ADD COLUMN delivery_phone VARCHAR(15),
ADD COLUMN delivery_address TEXT,
ADD COLUMN delivery_village VARCHAR(100),
ADD COLUMN delivery_taluka VARCHAR(100),
ADD COLUMN delivery_district VARCHAR(100),
ADD COLUMN delivery_state VARCHAR(100),
ADD COLUMN delivery_pincode VARCHAR(10),
ADD COLUMN delivery_instructions TEXT;


/* ============================================================
   8. VERIFY DATABASE
   ============================================================ */

SHOW TABLES;


/* ============================================================
   9. DESCRIBE TABLES
   ============================================================ */

DESCRIBE users;

DESCRIBE crops;

DESCRIBE orders;

DESCRIBE notifications;

DESCRIBE ratings;

DESCRIBE government_schemes;


/* ============================================================
   10. VERIFY FOREIGN KEYS
   ============================================================ */

SHOW CREATE TABLE crops;

SHOW CREATE TABLE orders;

SHOW CREATE TABLE notifications;

SHOW CREATE TABLE ratings;


/* ============================================================
   11. RECORD COUNTS
   ============================================================ */

SELECT 'users' AS table_name, COUNT(*) AS total_records
FROM users

UNION ALL

SELECT 'crops', COUNT(*)
FROM crops

UNION ALL

SELECT 'orders', COUNT(*)
FROM orders

UNION ALL

SELECT 'notifications', COUNT(*)
FROM notifications

UNION ALL

SELECT 'ratings', COUNT(*)
FROM ratings

UNION ALL

SELECT 'government_schemes', COUNT(*)
FROM government_schemes;

SELECT crop_id, crop_name, farmer_id, quantity, price, unit
FROM crops ORDER BY crop_id;

SELECT order_id, buyer_id, farmer_id, crop_id, delivery_name, delivery_phone, delivery_address, delivery_village, delivery_taluka, delivery_district, delivery_state, delivery_pincode, delivery_instructions
FROM orders WHERE order_id = 8;

DESCRIBE crops;
SHOW TABLES;
DESCRIBE government_schemes;

USE smartfarm;

SELECT
    user_id,
    full_name,
    email,
    role
FROM users
WHERE role = 'admin';

CREATE TABLE IF NOT EXISTS crop_recommendations (
    recommendation_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    state VARCHAR(100),
    district VARCHAR(100),
    season VARCHAR(50),
    land_area DECIMAL(10,2),
    soil_type VARCHAR(50),
    nitrogen DECIMAL(10,3) NOT NULL,
    phosphorus DECIMAL(10,3) NOT NULL,
    potassium DECIMAL(10,3) NOT NULL,
    ph DECIMAL(10,3) NOT NULL,
    soil_moisture DECIMAL(10,3) NOT NULL,
    temperature DECIMAL(10,3) NOT NULL,
    humidity DECIMAL(10,3) NOT NULL,
    rainfall DECIMAL(10,3) NOT NULL,
    recommended_crops JSON NOT NULL,
    model_version VARCHAR(50) DEFAULT 'SF24-RF-v1',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_crop_recommendation_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_crop_recommendation_user (user_id),
    INDEX idx_crop_recommendation_created (created_at)
);

ALTER TABLE users
MODIFY COLUMN email VARCHAR(100) NULL;
ALTER TABLE users
ADD CONSTRAINT unique_users_phone UNIQUE (phone);

CREATE TABLE IF NOT EXISTS password_reset_otps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    verified_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_reset_user (user_id),
    CONSTRAINT fk_reset_otp_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);

