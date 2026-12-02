import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Category = "boxes" | "food";
export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "boxes", label: "Boxes" },
  { value: "food", label: "Food / Edible" },
];
export const UNITS = ["pcs", "kg", "g", "ltr", "box"] as const;

export type InventoryItem = {
  id: string;
  category: Category;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  image_path: string | null;
  image_src: string | null;
};

export type ItemInput = {
  category: Category;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  image_path: string | null;
};

export function filterInventoryItems(items: InventoryItem[], search: string) {
  const query = search.trim().toLowerCase();
  const serialNumber = /^\d+$/.test(query) ? Number(query) : null;

  return items
    .map((item, index) => ({ item, sr: index + 1 }))
    .filter(({ item, sr }) => {
      if (!query) return true;
      if (serialNumber !== null) return sr === serialNumber;

      return item.name.toLowerCase().includes(query) || item.description.toLowerCase().includes(query);
    });
}

const BUCKET = "inventory-images";

export const inventoryQuery = (category: Category) =>
  queryOptions({
    queryKey: ["inventory", category],
    queryFn: async (): Promise<InventoryItem[]> => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .eq("category", category)
        .order("created_at", { ascending: true });
      if (error) throw new Error(error.message);
      const paths = data.map((r) => r.image_url).filter((p): p is string => !!p);
      const urls = new Map<string, string>();
      if (paths.length) {
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 24);
        signed?.forEach((s) => {
          if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
        });
      }
      return data.map((r) => ({
        id: r.id,
        category: r.category as Category,
        name: r.name,
        description: r.description,
        quantity: Number(r.quantity),
        unit: r.unit,
        image_path: r.image_url,
        image_src: r.image_url ? (urls.get(r.image_url) ?? null) : null,
      }));
    },
  });

export async function uploadImage(file: File): Promise<string> {
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return path;
}

export async function saveItem(input: ItemInput, id?: string) {
  const row = {
    category: input.category,
    name: input.name,
    description: input.description,
    quantity: input.quantity,
    unit: input.unit,
    image_url: input.image_path,
  };
  const { error } = id
    ? await supabase.from("inventory_items").update(row).eq("id", id)
    : await supabase.from("inventory_items").insert(row);
  if (error) throw new Error(error.message);
}

export async function deleteItem(item: InventoryItem) {
  const { error } = await supabase.from("inventory_items").delete().eq("id", item.id);
  if (error) throw new Error(error.message);
  if (item.image_path) await supabase.storage.from(BUCKET).remove([item.image_path]);
}
