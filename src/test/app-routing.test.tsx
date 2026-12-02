import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { filterInventoryItems, type InventoryItem } from "@/lib/inventory";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("inventory search", () => {
  const items: InventoryItem[] = [
    {
      id: "first",
      category: "boxes",
      name: "Floral Tray",
      description: "2-inch small gift box",
      quantity: 3,
      unit: "pcs",
      image_path: null,
      image_src: null,
    },
    {
      id: "second",
      category: "boxes",
      name: "Pyramid Box",
      description: "Large packaging",
      quantity: 5,
      unit: "pcs",
      image_path: null,
      image_src: null,
    },
  ];

  it("finds an item by its displayed serial number before filtering", () => {
    expect(filterInventoryItems(items, "2").map(({ item, sr }) => ({ id: item.id, sr }))).toEqual([
      { id: "second", sr: 2 },
    ]);
  });

  it("matches names and descriptions without case or surrounding-space sensitivity", () => {
    expect(filterInventoryItems(items, "  GIFT ").map(({ item }) => item.id)).toEqual(["first"]);
  });
});
