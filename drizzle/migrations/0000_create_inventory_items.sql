CREATE TABLE public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('boxes','food')),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'pcs',
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inventory_items_category_created_idx ON public.inventory_items (category, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO anon, authenticated;
GRANT ALL ON public.inventory_items TO service_role;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Open read" ON public.inventory_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Open insert" ON public.inventory_items FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Open update" ON public.inventory_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Open delete" ON public.inventory_items FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "Inventory images read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'inventory-images');
CREATE POLICY "Inventory images insert" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'inventory-images');
CREATE POLICY "Inventory images update" ON storage.objects FOR UPDATE TO anon, authenticated USING (bucket_id = 'inventory-images');
CREATE POLICY "Inventory images delete" ON storage.objects FOR DELETE TO anon, authenticated USING (bucket_id = 'inventory-images');