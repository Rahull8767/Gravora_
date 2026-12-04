-- ==============================================================================
-- GRAVORA — PRESETS, ORDER REQUESTS & CUSTOM DESIGN REQUESTS MIGRATION
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/ahwksfanhoobmhmxrvqq/sql/new
-- ==============================================================================

-- 1. Product Presets (Admin only)
CREATE TABLE IF NOT EXISTS public.product_presets (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('type', 'material', 'size', 'hardware')),
  name TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.product_presets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_presets_admin_all ON public.product_presets;
CREATE POLICY product_presets_admin_all
  ON public.product_presets
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gravora_admins a WHERE a.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.gravora_admins a WHERE a.user_id = auth.uid()));

-- 2. Order Requests (Public insert on WhatsApp checkout, Admin manage, Public ref lookup via RPC)
CREATE TABLE IF NOT EXISTS public.order_requests (
  order_ref TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone_last4 TEXT,
  pin_code TEXT,
  city TEXT,
  state TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimated_subtotal INTEGER NOT NULL DEFAULT 0,
  gift_note TEXT,
  hide_price BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Confirmed', 'Paid', 'In production', 'Shipped', 'Delivered')),
  tracking_link TEXT DEFAULT '',
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.order_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS order_requests_public_insert ON public.order_requests;
CREATE POLICY order_requests_public_insert
  ON public.order_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'Requested');

DROP POLICY IF EXISTS order_requests_admin_all ON public.order_requests;
CREATE POLICY order_requests_admin_all
  ON public.order_requests
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gravora_admins a WHERE a.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.gravora_admins a WHERE a.user_id = auth.uid()));

-- Safe public order status lookup by exact order_ref (does not expose full table)
CREATE OR REPLACE FUNCTION public.get_order_status(ref_code TEXT)
RETURNS TABLE (
  order_ref TEXT,
  status TEXT,
  city TEXT,
  tracking_link TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.order_ref, o.status, o.city, o.tracking_link, o.created_at, o.updated_at
  FROM public.order_requests o
  WHERE UPPER(o.order_ref) = UPPER(TRIM(ref_code))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_status(TEXT) TO anon, authenticated;

-- 3. Custom Design Requests (Public insert, Admin manage)
CREATE TABLE IF NOT EXISTS public.custom_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  occasion TEXT DEFAULT '',
  idea TEXT NOT NULL,
  budget TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.custom_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS custom_requests_public_insert ON public.custom_requests;
CREATE POLICY custom_requests_public_insert
  ON public.custom_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'New');

DROP POLICY IF EXISTS custom_requests_admin_all ON public.custom_requests;
CREATE POLICY custom_requests_admin_all
  ON public.custom_requests
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gravora_admins a WHERE a.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.gravora_admins a WHERE a.user_id = auth.uid()));
