# Inventory Module

A simple, Odoo-style inventory screen that works like a spreadsheet, with two tabs.

## What you'll see
- A clean top bar with the app name and an "Inventory" section.
- Two tabs: **Boxes** and **Food / Edible**.
- Each tab has the same table:

```text
| Sr. No. | Image | Product Name | Description | Quantity | Unit | Actions |
```

- Sr. No. fills in automatically (1, 2, 3...).
- An "Add item" button opens a small form: name, description, quantity, unit (pcs, kg, g, ltr, box) and a photo upload.
- Edit or delete any row. Clicking the image shows it larger.
- A search box on each tab filters by product name or description.
- A count of items at the top of each tab.

## Look
Light, minimal, business-like (Odoo-inspired): white surfaces, thin borders, one accent color, compact rows.

## Technical details
- Enable Lovable Cloud.
- Table `inventory_items`: id, category ('boxes' | 'food'), name, description, quantity numeric, unit text, image_url, created_at. Sr. No. is computed from row order on display. GRANTs + RLS (open read/write for now since there is no sign-in).
- Public storage bucket `inventory-images` for photos.
- Route `/` redirects to `/inventory`; tab kept in URL search (`?tab=boxes|food`).
- Server functions for list/create/update/delete; TanStack Query with invalidation.

## Optional ideas
- Sign-in so only staff can edit.
- Low-stock warning, export to Excel/CSV.
