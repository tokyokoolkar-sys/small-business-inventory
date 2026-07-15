export type InventoryItem = {
  item_key: string;
  name: string;
  category: "Pins" | "Shirts" | "Guidebooks";
  variant: string;
  stock: number;
  sort_order: number;
  updated_at: string;
};
