-- SmartFarm Migration: UPI Payment Integration & Farmer UPI ID
-- Preserves all existing tables, records, and foreign keys.

USE smartfarm;

-- 1. Add registered UPI ID column to users table (do not assume phone number is a UPI ID)
ALTER TABLE users
    ADD COLUMN upi_id VARCHAR(100) NULL AFTER phone;

-- 2. Extend orders table for UPI payment verification & audit tracking
ALTER TABLE orders
    MODIFY COLUMN payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN payment_reference VARCHAR(100) NULL AFTER transaction_id,
    ADD COLUMN payment_submitted_at TIMESTAMP NULL AFTER payment_reference,
    ADD COLUMN payment_verified_at TIMESTAMP NULL AFTER payment_submitted_at,
    ADD COLUMN payment_verified_by INT NULL AFTER payment_verified_at,
    ADD INDEX idx_orders_payment_status (payment_status),
    ADD CONSTRAINT fk_orders_payment_verifier
        FOREIGN KEY (payment_verified_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE;

-- 3. Normalize existing payment_status values safely without data loss
UPDATE orders
SET payment_status = CASE
    WHEN LOWER(payment_status) IN ('paid', 'completed') THEN 'PAID'
    WHEN LOWER(payment_status) = 'failed' THEN 'FAILED'
    WHEN LOWER(payment_status) = 'awaiting_verification' THEN 'AWAITING_VERIFICATION'
    ELSE 'PENDING'
END;
