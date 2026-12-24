export const PERMISSIONS = [
  "products.create","products.read","products.update","products.delete",
  "categories.manage","brands.manage","orders.read","orders.update","orders.refund",
  "inventory.manage","coupons.manage","customers.read","customers.update","customers.delete",
  "prescriptions.verify","reviews.moderate","banners.manage","pages.manage","blogs.manage",
  "payments.manage","shipping.manage","taxes.manage","suppliers.manage","reports.read","settings.manage","users.manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const not = (...x: Permission[]) => PERMISSIONS.filter((p) => !x.includes(p));
export const ROLE_PERMISSIONS: Record<string, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  ADMIN: not("users.manage"),
  PHARMACY_MANAGER: ["products.read","products.update","prescriptions.verify","orders.read","orders.update","customers.read","reviews.moderate"],
  INVENTORY_MANAGER: ["products.create","products.read","products.update","inventory.manage","suppliers.manage","reports.read"],
  ORDER_MANAGER: ["orders.read","orders.update","orders.refund","payments.manage","shipping.manage","customers.read"],
  CONTENT_MANAGER: ["banners.manage","pages.manage","blogs.manage","reviews.moderate","products.read"],
};
