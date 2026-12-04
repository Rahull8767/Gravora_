-- ==============================================================================
-- GRAVORA TEST REVIEWS BACKUP & CLEANUP MIGRATION
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/ahwksfanhoobmhmxrvqq/sql
-- ==============================================================================

-- Step 1: Backup current reviews before deletion
CREATE TABLE IF NOT EXISTS public.reviews_backup_20261130 AS 
SELECT * FROM public.reviews;

-- Step 2: Remove test review submissions while preserving any real customer records
DELETE FROM public.reviews 
WHERE 
    LOWER(customer_name) LIKE '%test%'
    OR LOWER(customer_name) LIKE '%tesing%'
    OR LOWER(customer_name) LIKE '%demo%'
    OR LOWER(customer_name) LIKE '%sample%'
    OR LOWER(customer_name) = 't'
    OR LOWER(headline) LIKE '%test%'
    OR LOWER(headline) LIKE '%tesing%'
    OR LOWER(headline) LIKE '%hjntjnhj%'
    OR LOWER(headline) LIKE '%22was good%'
    OR LOWER(comment) LIKE '%test%'
    OR LOWER(comment) LIKE '%tesing%'
    OR LOWER(comment) LIKE '%handsome hai%'
    OR LOWER(comment) LIKE '%ytjntnj%'
    OR LOWER(comment) LIKE '%good producttt%'
    OR LOWER(comment) LIKE '%nicee ll loved it%';

-- Step 3: Verify the remaining review count
SELECT COUNT(*) AS remaining_genuine_reviews FROM public.reviews;
