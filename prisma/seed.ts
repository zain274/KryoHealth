import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PERMISSIONS, ROLE_PERMISSIONS } from "../lib/permissions";
import { PAGES, PLACEHOLDER_MARK } from "./page-content";

const prisma = new PrismaClient();
const D = (n: number) => new Prisma.Decimal(n);

async function main() {
  // Permissions + roles
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key, label: key.replace(".", " ") } });
  }
  const perms = await prisma.permission.findMany();
  const pid = Object.fromEntries(perms.map((p) => [p.key, p.id]));
  const roleNames: Record<string, string> = {
    SUPER_ADMIN: "Super Admin", ADMIN: "Admin", PHARMACY_MANAGER: "Pharmacy Manager",
    INVENTORY_MANAGER: "Inventory Manager", ORDER_MANAGER: "Order Manager", CONTENT_MANAGER: "Content Manager",
  };
  const roleId: Record<string, string> = {};
  for (const [key, list] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.upsert({ where: { key }, update: {}, create: { key, name: roleNames[key], isSystem: true } });
    roleId[key] = role.id;
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({ data: list.map((k) => ({ roleId: role.id, permissionId: pid[k] })) });
  }

  // Super Admin from env — never hardcoded
  const email = process.env.SEED_ADMIN_EMAIL, password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed the Super Admin.");
  if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
  await prisma.user.upsert({
    where: { email }, update: { roleId: roleId.SUPER_ADMIN },
    create: { email, name: "Super Admin", passwordHash: await bcrypt.hash(password, 12), roleId: roleId.SUPER_ADMIN },
  });

  // Tax, shipping
  const tax = (await prisma.taxRate.findFirst()) ?? (await prisma.taxRate.create({ data: { name: "Standard", rate: D(0), region: "PK" } }));
  if (!(await prisma.shippingZone.count())) {
    await prisma.shippingZone.create({ data: { name: "Pakistan", methods: { create: [
      { name: "Standard Delivery", charge: D(200), freeThreshold: D(3000), estimatedDaysMin: 2, estimatedDaysMax: 5 },
    ] } } });
  }

  // Categories
  const cats = [
    ["Medicines", "pill"], ["Vitamins & Supplements", "flask-conical"], ["Skin Care", "droplets"],
    ["Baby Care", "baby"], ["Medical Devices", "activity"], ["Personal Care", "heart-pulse"], ["Healthcare Accessories", "stethoscope"],
  ];
  const cid: Record<string, string> = {};
  for (const [i, [name, icon]] of cats.entries()) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const c = await prisma.category.upsert({ where: { slug }, update: {}, create: { name, slug, icon, sortOrder: i } });
    cid[name] = c.id;
  }

  // Brands
  const bid: Record<string, string> = {};
  for (const name of ["Cetaphil", "Nivea", "Omron", "Generic"]) {
    const slug = name.toLowerCase();
    bid[name] = (await prisma.brand.upsert({ where: { slug }, update: {}, create: { name, slug } })).id;
  }

  // DEV-ONLY sample products: prices are placeholders; no medical claims or dosage text.
  const products = [
    { name: "Cetaphil Gentle Skin Cleanser", sku: "CET-GSC-250", cat: "Skin Care", brand: "Cetaphil", price: 3000, sale: 2840, qty: 40, featured: true },
    { name: "Vitamin D3", sku: "VIT-D3-60", cat: "Vitamins & Supplements", brand: "Generic", price: 1900, sale: 1750, qty: 80, featured: true, best: true },
    { name: "Nivea Body Lotion", sku: "NIV-BL-400", cat: "Personal Care", brand: "Nivea", price: 1400, sale: 1250, qty: 60, newItem: true },
    { name: "Omron Blood Pressure Monitor", sku: "OMR-BPM-01", cat: "Medical Devices", brand: "Omron", price: 17500, sale: 16500, qty: 15, featured: true },
    { name: "Paracetamol 500mg", sku: "PAR-500-20", cat: "Medicines", brand: "Generic", price: 350, sale: 320, qty: 200, best: true, rx: false },
  ];
  for (const p of products) {
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const prod = await prisma.product.upsert({
      where: { slug }, update: {},
      create: {
        name: p.name, slug, sku: p.sku, categoryId: cid[p.cat], brandId: bid[p.brand], taxRateId: tax.id,
        regularPrice: D(p.price), salePrice: D(p.sale), status: "ACTIVE",
        isFeatured: !!p.featured, isBestSeller: !!p.best, isNewArrival: !!p.newItem,
        prescriptionRequired: !!p.rx, 
        inventory: { create: { quantity: p.qty, minStockAlert: 10 } },
      },
    });
    // Generic illustrations from `node scripts/make-product-images.mjs`. Replace with real photos in Admin > Products.
    if (!(await prisma.productImage.count({ where: { productId: prod.id } }))) await prisma.productImage.create({ data: { productId: prod.id, url: `/products/${slug}.png`, alt: p.name, isPrimary: true, sortOrder: 0 } });
    const exists = await prisma.stockMovement.findFirst({ where: { productId: prod.id } });
    if (!exists) await prisma.stockMovement.create({ data: { productId: prod.id, type: "STOCK_IN", quantity: p.qty, balanceAfter: p.qty, note: "Initial seed" } });
  }

  // Site settings + core pages
  const settings: [string, string][] = [
    ["site.name", "KryoHealth Medical Store"], ["site.tagline", "Your Health, Our Priority"],
    ["site.currency", "PKR"], ["site.timezone", "Asia/Karachi"],
    ["shipping.freeThreshold", "3000"],
  ];
  for (const [key, value] of settings) await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  // Remove placeholder text from earlier seeds so customers never see it.
  await prisma.product.updateMany({ where: { shortDescription: "Sample catalog item for development." }, data: { shortDescription: null } });
  for (const [slug, p] of Object.entries(PAGES)) {
    const ex = await prisma.page.findUnique({ where: { slug } });
    // Create missing pages; replace only untouched starter/placeholder content, never an admin's edits.
    if (!ex) await prisma.page.create({ data: { slug, title: p.title, content: p.content, status: "PUBLISHED" } });
    else if (ex.content.includes("placeholder text") || ex.content.includes(PLACEHOLDER_MARK)) await prisma.page.update({ where: { slug }, data: { content: p.content, title: p.title, status: "PUBLISHED" } });
  }
  console.log("Seed complete.");
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
