
-- =========================================
-- 1. USERS
-- Customers and employees
-- =========================================

CREATE TABLE public.users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('customer', 'employee')),
    branch_id INTEGER REFERENCES public.branches(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        (role = 'employee' AND branch_id IS NOT NULL)
        OR
        (role = 'customer' AND branch_id IS NULL)
    )
);


-- =========================================
-- 2. FAVOURITES
-- Products saved by customers
-- =========================================

CREATE TABLE public.favorites (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL
        REFERENCES public.users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL
        REFERENCES public.products(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (user_id, product_id)
);


-- =========================================
-- 3. EXPIRY REPORTS
-- Customer-submitted expiry information
-- =========================================

CREATE TABLE public.expiry_reports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL
        REFERENCES public.users(id),
    listing_id INTEGER NOT NULL
        REFERENCES public.store_listings(id),
    reported_expiry_date DATE NOT NULL,
    photo_url TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by INTEGER
        REFERENCES public.users(id),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- =========================================
-- 4. AUDIT LOGS
-- Records employee inventory changes
-- =========================================

CREATE TABLE public.audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL
        REFERENCES public.users(id),
    inventory_batch_id INTEGER
        REFERENCES public.inventory_batches(id)
        ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    old_quantity INTEGER,
    new_quantity INTEGER,
    old_expiry_date DATE,
    new_expiry_date DATE,
    old_discount_percent NUMERIC(5,2),
    new_discount_percent NUMERIC(5,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- =========================================
-- 5. INDEXES
-- Improve common lookups
-- =========================================

CREATE INDEX idx_favorites_user
ON public.favorites(user_id);

CREATE INDEX idx_expiry_reports_status
ON public.expiry_reports(status);

CREATE INDEX idx_audit_logs_user
ON public.audit_logs(user_id);
