import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { ImageIcon, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CATEGORIES,
  UNITS,
  deleteItem,
  inventoryQuery,
  saveItem,
  uploadImage,
  type Category,
  type InventoryItem,
} from "@/lib/inventory";

export const Route = createFileRoute("/inventory")({
  validateSearch: (search: Record<string, unknown>): { tab: Category } => ({
    tab: search["tab"] === "food" ? "food" : "boxes",
  }),
  head: () => ({
    meta: [
      { title: "Inventory — Boxes & Food Items" },
      { name: "description", content: "Simple inventory sheet for boxes and food items." },
      { property: "og:title", content: "Inventory — Boxes & Food Items" },
      { property: "og:description", content: "Simple inventory sheet for boxes and food items." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<InventoryItem | "new" | null>(null);
  const label = CATEGORIES.find((c) => c.value === tab)?.label ?? "";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Package className="h-4 w-4" />
          </div>
          <span className="font-semibold text-foreground">Inventory</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center gap-3 border-b">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => navigate({ to: ".", search: { tab: c.value } })}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                tab === c.value
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={`Search ${label}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add item
          </Button>
        </div>

        <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>}>
          <ItemsTable category={tab} search={search} onEdit={setEditing} />
        </Suspense>
      </main>

      {editing && (
        <ItemDialog
          key={editing === "new" ? "new" : editing.id}
          category={tab}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ItemsTable({
  category,
  search,
  onEdit,
}: {
  category: Category;
  search: string;
  onEdit: (i: InventoryItem) => void;
}) {
  const { data } = useSuspenseQuery(inventoryQuery(category));
  const qc = useQueryClient();
  const [preview, setPreview] = useState<InventoryItem | null>(null);
  const del = useMutation({
    mutationFn: deleteItem,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", category] });
      toast.success("Item deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const q = search.trim().toLowerCase();
  const rows = data
    .map((item, i) => ({ item, sr: i + 1 }))
    .filter(({ item }) => !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q));

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="border-b bg-muted px-4 py-2 text-xs text-muted-foreground">
        {data.length} item{data.length === 1 ? "" : "s"}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="w-16 px-4 py-2 font-medium">Sr. No.</th>
              <th className="w-20 px-4 py-2 font-medium">Image</th>
              <th className="px-4 py-2 font-medium">Product Name</th>
              <th className="px-4 py-2 font-medium">Description</th>
              <th className="w-24 px-4 py-2 text-right font-medium">Quantity</th>
              <th className="w-20 px-4 py-2 font-medium">Unit</th>
              <th className="w-24 px-4 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  {data.length === 0 ? "No items yet. Click “Add item” to start." : "No matching items."}
                </td>
              </tr>
            )}
            {rows.map(({ item, sr }) => (
              <tr key={item.id} className="border-b last:border-0 hover:bg-muted/50">
                <td className="px-4 py-2 text-muted-foreground">{sr}</td>
                <td className="px-4 py-2">
                  {item.image_src ? (
                    <button type="button" onClick={() => setPreview(item)} aria-label={`View image of ${item.name}`}>
                      <img src={item.image_src} alt={item.name} loading="lazy" className="h-10 w-10 rounded object-cover border" />
                    </button>
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded border bg-muted">
                      <ImageIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                </td>
                <td className="px-4 py-2 font-medium text-foreground">{item.name}</td>
                <td className="max-w-md px-4 py-2 text-muted-foreground">{item.description}</td>
                <td className="px-4 py-2 text-right tabular-nums">{item.quantity}</td>
                <td className="px-4 py-2 text-muted-foreground">{item.unit}</td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${item.name}`} onClick={() => onEdit(item)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => {
                        if (confirm(`Delete "${item.name}"?`)) del.mutate(item);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview?.image_src && <img src={preview.image_src} alt={preview.name} className="w-full rounded" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ItemDialog({
  category,
  item,
  onClose,
}: {
  category: Category;
  item: InventoryItem | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 0));
  const [unit, setUnit] = useState(item?.unit ?? "pcs");
  const [file, setFile] = useState<File | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      let image_path = item?.image_path ?? null;
      if (file) image_path = await uploadImage(file);
      await saveItem(
        { category, name: name.trim(), description: description.trim(), quantity: Number(quantity) || 0, unit, image_path },
        item?.id,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", category] });
      toast.success(item ? "Item updated" : "Item added");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit item" : "Add item"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) {
              toast.error("Product name is required");
              return;
            }
            save.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="name">Product Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quantity">Quantity</Label>
              <Input id="quantity" type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unit">Unit</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger id="unit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="image">Image</Label>
            <Input id="image" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {item?.image_src && !file && <p className="text-xs text-muted-foreground">Leave empty to keep the current image.</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
