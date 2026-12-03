import {
  Boxes,
  History,
  LayoutDashboard,
  MapPinned,
  ScrollText,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react";

export type Tab =
  | "overview"
  | "products"
  | "categories"
  | "inventory"
  | "orders"
  | "users"
  | "riders"
  | "staff"
  | "audit";

export const tabMeta: Record<Tab, { label: string; icon: LucideIcon }> = {
  overview: { label: "Overview", icon: LayoutDashboard },
  products: { label: "Products", icon: Boxes },
  categories: { label: "Categories", icon: Boxes },
  inventory: { label: "Inventory", icon: History },
  orders: { label: "Orders", icon: ShoppingCart },
  users: { label: "Users", icon: Users },
  riders: { label: "Riders", icon: MapPinned },
  staff: { label: "Staff", icon: Users },
  audit: { label: "Audit", icon: ScrollText },
};

export const tabGroups: Tab[][] = [
  ["overview", "products", "categories", "inventory", "orders"],
  ["users", "riders", "staff", "audit"],
];

export function isTab(value: string | null): value is Tab {
  return value !== null && value in tabMeta;
}