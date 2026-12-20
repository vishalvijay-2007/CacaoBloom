import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { config, isValidMongoUri } from './config.ts';
import {
  AdminModel,
  AdminNotificationModel,
  AuditLogModel,
  ContactMessageModel,
  CustomerModel,
  CustomerNotificationModel,
  EmailDispatchLogModel,
  OrderModel,
  OrderStatusHistoryModel,
  PaymentModel,
  ProductModel,
  SiteSettingsModel,
} from './models.ts';
import type {
  AdminNotificationCategory,
  AdminNotificationCounts,
  AdminNotificationRecord,
  AuditLogRecord,
  ContactMessageRecord,
  ContactReplyRecord,
  CustomerNotificationRecord,
  CustomerRecord,
  EmailDispatchLog,
  OrderRecord,
  OrderStatus,
  Product,
  SiteSettings,
} from '../src/shared/types.ts';

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'strawberry-bliss',
    slug: 'strawberry-bliss',
    name: 'Strawberry Bliss',
    description: 'Fresh strawberries dipped in chocolate.',
    priceInr: 149,
    piecesPerPack: 5,
    category: 'Fruit Dipped',
    imageUrl: '/src/assets/images/prod_strawberry_bliss_1797741529322.jpg',
    visualKey: 'strawberry',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: true,
    archived: false,
    tastingNotes: 'Ripe juicy strawberry sweetness balanced by velvety tempered chocolate snap.',
    allergens: 'Contains milk & soy lecithin (white chocolate). Prepared in a kitchen handling nuts.',
    shelfLife: 'Best enjoyed chilled within 48 hours of delivery.',
    createdAt: new Date('2026-01-10T08:00:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:00:00Z').toISOString(),
  },
  {
    id: 'choco-grapes',
    slug: 'choco-grapes',
    name: 'Choco Grapes',
    description: 'Juicy grapes coated in rich chocolate.',
    priceInr: 79,
    piecesPerPack: 5,
    category: 'Fruit Dipped',
    imageUrl: '/src/assets/images/prod_choco_grapes_1797741530976.jpg',
    visualKey: 'grapes',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: true,
    archived: false,
    tastingNotes: 'Crisp chilled grape burst wrapped in a thin glossy cacao shell.',
    allergens: 'May contain traces of milk, soy, and tree nuts.',
    shelfLife: 'Best enjoyed chilled within 48 hours of delivery.',
    createdAt: new Date('2026-01-10T08:01:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:01:00Z').toISOString(),
  },
  {
    id: 'apple-choco-delight',
    slug: 'apple-choco-delight',
    name: 'Apple Choco Delight',
    description: 'Crisp apple slices dipped in smooth chocolate.',
    priceInr: 99,
    piecesPerPack: 5,
    category: 'Fruit Dipped',
    imageUrl: '',
    visualKey: 'apple',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: false,
    archived: false,
    tastingNotes: 'Orchard-crisp apple wedges enrobed in smooth handcrafted chocolate.',
    allergens: 'May contain traces of milk, soy, and tree nuts.',
    shelfLife: 'Best enjoyed chilled within 36 hours of delivery.',
    createdAt: new Date('2026-01-10T08:02:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:02:00Z').toISOString(),
  },
  {
    id: 'pomegranate-magic',
    slug: 'pomegranate-magic',
    name: 'Pomegranate Magic',
    description: 'Pomegranate jewels tossed in chocolate.',
    priceInr: 99,
    piecesPerPack: 5,
    category: 'Signature',
    imageUrl: '/src/assets/images/prod_pomegranate_magic_1797741529776.jpg',
    visualKey: 'pomegranate',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: true,
    archived: false,
    tastingNotes: 'Sparkling ruby arils set into crisp clusters of rich dark or creamy white chocolate.',
    allergens: 'May contain traces of milk, soy, and tree nuts.',
    shelfLife: 'Best enjoyed chilled within 72 hours of delivery.',
    createdAt: new Date('2026-01-10T08:03:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:03:00Z').toISOString(),
  },
  {
    id: 'nutty-chocolate-crunch',
    slug: 'nutty-chocolate-crunch',
    name: 'Nutty Chocolate Crunch',
    description: 'Roasted nuts coated in rich chocolate.',
    priceInr: 129,
    piecesPerPack: 5,
    category: 'Crunch & Nut',
    imageUrl: '/src/assets/images/prod_nutty_crunch_1797741531471.jpg',
    visualKey: 'nutty',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: true,
    archived: false,
    tastingNotes: 'Golden slow-roasted almonds, cashews, and hazelnuts bound in glossy couverture chocolate.',
    allergens: 'Contains tree nuts (almonds, cashews, hazelnuts). May contain milk and soy.',
    shelfLife: 'Best enjoyed within 7 days in a cool, dry place.',
    createdAt: new Date('2026-01-10T08:04:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:04:00Z').toISOString(),
  },
  {
    id: 'orange-choco-kiss',
    slug: 'orange-choco-kiss',
    name: 'Orange Choco Kiss',
    description: 'Sweet orange segments dipped in chocolate.',
    priceInr: 89,
    piecesPerPack: 5,
    category: 'Signature',
    imageUrl: '/src/assets/images/prod_orange_kiss_1797741532437.jpg',
    visualKey: 'orange',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: true,
    archived: false,
    tastingNotes: 'Bright sun-ripened citrus segments half-dipped in rich silky chocolate.',
    allergens: 'May contain traces of milk, soy, and tree nuts.',
    shelfLife: 'Best enjoyed chilled within 48 hours of delivery.',
    createdAt: new Date('2026-01-10T08:05:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:05:00Z').toISOString(),
  },
  {
    id: 'banana-choco-dream',
    slug: 'banana-choco-dream',
    name: 'Banana Choco Dream',
    description: 'Soft banana bites coated in creamy chocolate.',
    priceInr: 79,
    piecesPerPack: 5,
    category: 'Fruit Dipped',
    imageUrl: '',
    visualKey: 'banana',
    available: true,
    chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
    featured: false,
    archived: false,
    tastingNotes: 'Melt-in-mouth banana rounds generously dipped in silky tempered chocolate.',
    allergens: 'May contain traces of milk, soy, and tree nuts.',
    shelfLife: 'Best enjoyed chilled within 36 hours of delivery.',
    createdAt: new Date('2026-01-10T08:06:00Z').toISOString(),
    updatedAt: new Date('2026-01-10T08:06:00Z').toISOString(),
  },
];

export interface StoredAdminAccount {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: string;
}

export interface StoredContactMessage extends ContactMessageRecord {}

interface LocalDbSchema {
  admin: StoredAdminAccount | null;
  products: Product[];
  customers: CustomerRecord[];
  orders: OrderRecord[];
  settings: SiteSettings;
  contactMessages: StoredContactMessage[];
  adminNotifications?: AdminNotificationRecord[];
  customerNotifications?: CustomerNotificationRecord[];
  auditLogs?: AuditLogRecord[];
  emailLogs?: EmailDispatchLog[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'cacaobloom-store.json');

export const DEFAULT_PAYTM_QR_URL = '/assets/aistudio/qr_code_7ffb4b5b.jpeg';
export const DEFAULT_PAYTM_UPI_ID = 'e.vibitha@ptyes';
export const DEFAULT_PAYTM_MERCHANT_NAME = 'Vibitha Sri Yazhine E';
export const DEFAULT_LOGO_URL = '/assets/aistudio/logo_fbf7b000.jpeg';

const DEFAULT_SETTINGS: SiteSettings = {
  brandName: 'CacaoBloom',
  tagline: 'Bites. Big Happiness!',
  supportEmail: config.ownerEmail,
  deliveryChargeInr: config.defaultDeliveryCharge,
  logoUrl: DEFAULT_LOGO_URL,
  upiQrUrl: DEFAULT_PAYTM_QR_URL,
  upiIdDisplay: DEFAULT_PAYTM_UPI_ID,
  merchantNameDisplay: DEFAULT_PAYTM_MERCHANT_NAME,
  announcementText: 'Handcrafted fresh daily · 5 pieces per pack · Flat ₹50 delivery',
  customerNotificationChannel: 'all_configured',
  estimatedDeliveryText: 'Freshly prepared within 24 hours · Delivered in 1–3 business days',
  updatedAt: new Date().toISOString(),
};

let mongoConnected = false;

export function normalizeOrderStatus(raw: unknown): OrderStatus {
  const value = String(raw || '').trim();
  const legacyMap: Record<string, OrderStatus> = {
    'Order Placed': 'New Order',
    'Payment Verification Pending': 'Payment Pending',
    Preparing: 'Preparing Chocolate',
    Packed: 'Order Ready',
    Shipped: 'Dispatched',
  };
  if (legacyMap[value]) return legacyMap[value];
  const valid: OrderStatus[] = [
    'New Order',
    'Payment Pending',
    'Payment Verified',
    'Preparing Chocolate',
    'Order Ready',
    'Dispatched',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
  ];
  return valid.includes(value as OrderStatus) ? (value as OrderStatus) : 'Payment Pending';
}

function readLocalDb(): LocalDbSchema {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const initial: LocalDbSchema = {
      admin: null,
      products: DEFAULT_PRODUCTS,
      customers: [],
      orders: [],
      settings: DEFAULT_SETTINGS,
      contactMessages: [],
      adminNotifications: [],
      customerNotifications: [],
      auditLogs: [],
      emailLogs: [],
    };
    writeLocalDb(initial);
    return initial;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw) as LocalDbSchema;
  let dirty = false;

  if (!parsed.settings.upiQrUrl) {
    parsed.settings.upiQrUrl = DEFAULT_PAYTM_QR_URL;
    dirty = true;
  }
  if (!parsed.settings.upiIdDisplay) {
    parsed.settings.upiIdDisplay = DEFAULT_PAYTM_UPI_ID;
    dirty = true;
  }
  if (!parsed.settings.merchantNameDisplay || parsed.settings.merchantNameDisplay === 'CacaoBloom') {
    parsed.settings.merchantNameDisplay = DEFAULT_PAYTM_MERCHANT_NAME;
    dirty = true;
  }
  if (!parsed.settings.customerNotificationChannel) {
    parsed.settings.customerNotificationChannel = 'all_configured';
    dirty = true;
  }
  if (!parsed.settings.estimatedDeliveryText) {
    parsed.settings.estimatedDeliveryText = DEFAULT_SETTINGS.estimatedDeliveryText;
    dirty = true;
  }
  if (!Array.isArray(parsed.adminNotifications)) {
    parsed.adminNotifications = [];
    dirty = true;
  }
  if (!Array.isArray(parsed.customerNotifications)) {
    parsed.customerNotifications = [];
    dirty = true;
  }
  if (!Array.isArray(parsed.auditLogs)) {
    parsed.auditLogs = [];
    dirty = true;
  }
  if (Array.isArray(parsed.contactMessages)) {
    for (const msg of parsed.contactMessages) {
      if (!msg.subject) {
        msg.subject = 'General Inquiry';
        dirty = true;
      }
      if (typeof msg.isRead !== 'boolean') {
        msg.isRead = false;
        dirty = true;
      }
      if (typeof msg.archived !== 'boolean') {
        msg.archived = false;
        dirty = true;
      }
      if (!Array.isArray(msg.replies)) {
        msg.replies = [];
        dirty = true;
      }
    }
  }
  if (Array.isArray(parsed.orders)) {
    for (const ord of parsed.orders) {
      const normalized = normalizeOrderStatus(ord.orderStatus);
      if (ord.orderStatus !== normalized) {
        ord.orderStatus = normalized;
        dirty = true;
      }
      if (!Array.isArray(ord.customerNotifications)) {
        ord.customerNotifications = [];
        dirty = true;
      }
      if (!Array.isArray(ord.emailLogs)) {
        ord.emailLogs = [];
        dirty = true;
      }
    }
  }
  if (dirty) {
    parsed.settings.updatedAt = new Date().toISOString();
    writeLocalDb(parsed);
  }
  return parsed;
}

function writeLocalDb(data: LocalDbSchema): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function initDatabase(): Promise<'mongodb' | 'local_file'> {
  if (config.mongoUri && isValidMongoUri(config.mongoUri)) {
    try {
      await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 6000,
      });
      mongoConnected = true;
      console.log('[CacaoBloom DB] Connected to MongoDB Atlas.');

      const existingCount = await ProductModel.countDocuments();
      if (existingCount === 0) {
        await ProductModel.insertMany(DEFAULT_PRODUCTS);
      }

      const existingSettings = await SiteSettingsModel.findOne({ key: 'global' }).lean();
      if (!existingSettings) {
        await SiteSettingsModel.create({ key: 'global', ...DEFAULT_SETTINGS });
      }
      return 'mongodb';
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unable to reach database server.';
      console.warn(
        `[CacaoBloom DB] MongoDB connection unavailable (${reason}). Falling back to local store.`
      );
      mongoConnected = false;
    }
  } else if (config.mongoUri) {
    console.warn(
      '[CacaoBloom DB] Ignoring invalid MONGODB_URI (must start with "mongodb://" or "mongodb+srv://"). Falling back to local store.'
    );
  }

  readLocalDb();
  console.log('[CacaoBloom DB] Using persistent local JSON store (set a valid MONGODB_URI for MongoDB Atlas).');
  return 'local_file';
}

export function getDatabaseMode(): 'mongodb' | 'local_file' {
  return mongoConnected ? 'mongodb' : 'local_file';
}

function toPlainProduct(doc: Record<string, unknown>): Product {
  return {
    id: String(doc.id),
    slug: String(doc.slug),
    name: String(doc.name),
    description: String(doc.description),
    priceInr: Number(doc.priceInr),
    piecesPerPack: Number(doc.piecesPerPack ?? 5),
    category: (doc.category as Product['category']) || 'Fruit Dipped',
    imageUrl: String(doc.imageUrl || ''),
    visualKey: (doc.visualKey as Product['visualKey']) || undefined,
    available: Boolean(doc.available),
    chocolateOptions: Array.isArray(doc.chocolateOptions)
      ? (doc.chocolateOptions as Product['chocolateOptions'])
      : ['Dark Chocolate', 'White Chocolate'],
    featured: Boolean(doc.featured),
    archived: Boolean(doc.archived),
    tastingNotes: String(doc.tastingNotes || ''),
    allergens: String(doc.allergens || ''),
    shelfLife: String(doc.shelfLife || ''),
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(String(doc.updatedAt)).toISOString() : new Date().toISOString(),
  };
}

function toPlainOrder(doc: Record<string, unknown>): OrderRecord {
  const payment = (doc.payment || {}) as OrderRecord['payment'];
  return {
    orderId: String(doc.orderId),
    customerId: String(doc.customerId),
    customerName: String(doc.customerName),
    email: String(doc.email),
    mobile: String(doc.mobile),
    address: doc.address as OrderRecord['address'],
    items: (doc.items || []) as OrderRecord['items'],
    subtotalInr: Number(doc.subtotalInr),
    deliveryChargeInr: Number(doc.deliveryChargeInr),
    grandTotalInr: Number(doc.grandTotalInr),
    amountInWords: String(doc.amountInWords),
    payment: {
      method: 'UPI QR',
      status: payment.status || 'Pending Verification',
      utrNumber: String(payment.utrNumber || ''),
      paymentReference: payment.paymentReference ? String(payment.paymentReference) : undefined,
      upiIdUsed: payment.upiIdUsed ? String(payment.upiIdUsed) : undefined,
      expectedAmountInr:
        typeof payment.expectedAmountInr === 'number' ? payment.expectedAmountInr : undefined,
      proofUrl: String(payment.proofUrl || ''),
      proofFilename: String(payment.proofFilename || ''),
      proofMimeType: String(payment.proofMimeType || ''),
      proofStorage: payment.proofStorage === 'cloudinary' ? 'cloudinary' : 'local',
      submittedAt: payment.submittedAt ? String(payment.submittedAt) : undefined,
      verifiedAt: payment.verifiedAt || undefined,
      verifiedBy: payment.verifiedBy || undefined,
      rejectionReason: payment.rejectionReason || undefined,
    },
    orderStatus: normalizeOrderStatus(doc.orderStatus),
    dispatch: (doc.dispatch as OrderRecord['dispatch']) || undefined,
    cancellationRequest:
      (doc.cancellationRequest as OrderRecord['cancellationRequest']) || undefined,
    clientRequestId: doc.clientRequestId ? String(doc.clientRequestId) : undefined,
    history: (doc.history || []) as OrderRecord['history'],
    emailLogs: (doc.emailLogs || []) as OrderRecord['emailLogs'],
    customerNotifications: (doc.customerNotifications || []) as OrderRecord['customerNotifications'],
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(String(doc.updatedAt)).toISOString() : new Date().toISOString(),
  };
}

function toPlainContact(doc: Record<string, unknown>): ContactMessageRecord {
  return {
    id: String(doc.id),
    name: String(doc.name || ''),
    email: String(doc.email || ''),
    mobile: String(doc.mobile || ''),
    subject: String(doc.subject || 'General Inquiry'),
    message: String(doc.message || ''),
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt ? String(doc.readAt) : undefined,
    archived: Boolean(doc.archived),
    archivedAt: doc.archivedAt ? String(doc.archivedAt) : undefined,
    replies: Array.isArray(doc.replies) ? (doc.replies as ContactReplyRecord[]) : [],
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

function toPlainAdminNotification(doc: Record<string, unknown>): AdminNotificationRecord {
  return {
    id: String(doc.id),
    category: (doc.category as AdminNotificationCategory) || 'system',
    title: String(doc.title || ''),
    message: String(doc.message || ''),
    orderId: doc.orderId ? String(doc.orderId) : undefined,
    messageId: doc.messageId ? String(doc.messageId) : undefined,
    customerName: doc.customerName ? String(doc.customerName) : undefined,
    utrNumber: doc.utrNumber ? String(doc.utrNumber) : undefined,
    amountInr: typeof doc.amountInr === 'number' && doc.amountInr > 0 ? doc.amountInr : undefined,
    paymentStatus: (doc.paymentStatus as AdminNotificationRecord['paymentStatus']) || undefined,
    productSummary: doc.productSummary ? String(doc.productSummary) : undefined,
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt ? String(doc.readAt) : undefined,
    createdAt: doc.createdAt ? String(doc.createdAt) : new Date().toISOString(),
  };
}

export const db = {
  async getSettings(): Promise<SiteSettings> {
    if (mongoConnected) {
      const doc = (await SiteSettingsModel.findOne({ key: 'global' }).lean()) as Record<
        string,
        unknown
      > | null;
      if (!doc) return DEFAULT_SETTINGS;
      return {
        brandName: String(doc.brandName || 'CacaoBloom'),
        tagline: String(doc.tagline || 'Bites. Big Happiness!'),
        supportEmail: String(doc.supportEmail || config.ownerEmail),
        deliveryChargeInr: Number(doc.deliveryChargeInr ?? config.defaultDeliveryCharge),
        logoUrl: doc.logoUrl ? String(doc.logoUrl) : null,
        upiQrUrl: doc.upiQrUrl ? String(doc.upiQrUrl) : DEFAULT_PAYTM_QR_URL,
        upiIdDisplay: String(doc.upiIdDisplay || DEFAULT_PAYTM_UPI_ID),
        merchantNameDisplay: String(doc.merchantNameDisplay || DEFAULT_PAYTM_MERCHANT_NAME),
        announcementText: String(doc.announcementText || ''),
        customerNotificationChannel:
          (doc.customerNotificationChannel as SiteSettings['customerNotificationChannel']) ||
          'all_configured',
        estimatedDeliveryText: String(
          doc.estimatedDeliveryText || DEFAULT_SETTINGS.estimatedDeliveryText
        ),
        updatedAt: doc.updatedAt ? new Date(String(doc.updatedAt)).toISOString() : new Date().toISOString(),
      };
    }
    return readLocalDb().settings;
  },

  async updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    const now = new Date().toISOString();
    if (mongoConnected) {
      const updated = (await SiteSettingsModel.findOneAndUpdate(
        { key: 'global' },
        { $set: { ...patch, key: 'global' } },
        { upsert: true, new: true }
      ).lean()) as Record<string, unknown>;
      return {
        brandName: String(updated.brandName || 'CacaoBloom'),
        tagline: String(updated.tagline || 'Bites. Big Happiness!'),
        supportEmail: String(updated.supportEmail || config.ownerEmail),
        deliveryChargeInr: Number(updated.deliveryChargeInr ?? config.defaultDeliveryCharge),
        logoUrl: updated.logoUrl ? String(updated.logoUrl) : null,
        upiQrUrl: updated.upiQrUrl ? String(updated.upiQrUrl) : null,
        upiIdDisplay: String(updated.upiIdDisplay || ''),
        merchantNameDisplay: String(updated.merchantNameDisplay || 'CacaoBloom'),
        announcementText: String(updated.announcementText || ''),
        customerNotificationChannel:
          (updated.customerNotificationChannel as SiteSettings['customerNotificationChannel']) ||
          'all_configured',
        estimatedDeliveryText: String(
          updated.estimatedDeliveryText || DEFAULT_SETTINGS.estimatedDeliveryText
        ),
        updatedAt: now,
      };
    }
    const local = readLocalDb();
    local.settings = { ...local.settings, ...patch, updatedAt: now };
    writeLocalDb(local);
    return local.settings;
  },

  async getClaimedAdmin(): Promise<StoredAdminAccount | null> {
    if (mongoConnected) {
      const doc = (await AdminModel.findOne({ role: 'owner' }).lean()) as Record<
        string,
        unknown
      > | null;
      if (!doc) return null;
      return {
        id: String(doc._id),
        email: String(doc.email),
        passwordHash: String(doc.passwordHash),
        name: String(doc.name || 'CacaoBloom Owner'),
        createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
      };
    }
    return readLocalDb().admin;
  },

  async claimAdminAccount(email: string, passwordHash: string, name: string): Promise<StoredAdminAccount> {
    const normalizedEmail = email.toLowerCase().trim();
    const now = new Date().toISOString();
    if (mongoConnected) {
      const existing = await AdminModel.findOne({ role: 'owner' }).lean();
      if (existing) {
        throw new Error('Owner account is already initialized.');
      }
      const created = await AdminModel.create({
        email: normalizedEmail,
        passwordHash,
        role: 'owner',
        name,
      });
      return {
        id: String(created._id),
        email: normalizedEmail,
        passwordHash,
        name,
        createdAt: now,
      };
    }
    const local = readLocalDb();
    if (local.admin) {
      throw new Error('Owner account is already initialized.');
    }
    const account: StoredAdminAccount = {
      id: `adm-${crypto.randomBytes(6).toString('hex')}`,
      email: normalizedEmail,
      passwordHash,
      name,
      createdAt: now,
    };
    local.admin = account;
    writeLocalDb(local);
    return account;
  },

  async listProducts(includeArchived = false): Promise<Product[]> {
    if (mongoConnected) {
      const filter = includeArchived ? {} : { archived: { $ne: true } };
      const docs = (await ProductModel.find(filter).sort({ createdAt: 1 }).lean()) as Array<
        Record<string, unknown>
      >;
      return docs.map(toPlainProduct);
    }
    const all = readLocalDb().products;
    return includeArchived ? all : all.filter((p) => !p.archived);
  },

  async getProductByIdOrSlug(idOrSlug: string): Promise<Product | null> {
    if (mongoConnected) {
      const doc = (await ProductModel.findOne({
        $or: [{ id: idOrSlug }, { slug: idOrSlug }],
      }).lean()) as Record<string, unknown> | null;
      return doc ? toPlainProduct(doc) : null;
    }
    const found = readLocalDb().products.find(
      (p) => p.id === idOrSlug || p.slug === idOrSlug
    );
    return found || null;
  },

  async createProduct(input: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const slugBase =
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `product-${Date.now()}`;
    const id = `${slugBase}-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const product: Product = {
      ...input,
      id,
      slug: id,
      createdAt: now,
      updatedAt: now,
    };

    if (mongoConnected) {
      const created = await ProductModel.create(product);
      return toPlainProduct(created.toObject() as unknown as Record<string, unknown>);
    }

    const local = readLocalDb();
    local.products.push(product);
    writeLocalDb(local);
    return product;
  },

  async updateProduct(id: string, patch: Partial<Product>): Promise<Product | null> {
    const safePatch = { ...patch };
    delete safePatch.id;
    delete safePatch.createdAt;
    const now = new Date().toISOString();

    if (mongoConnected) {
      const doc = (await ProductModel.findOneAndUpdate(
        { id },
        { $set: safePatch },
        { new: true }
      ).lean()) as Record<string, unknown> | null;
      return doc ? toPlainProduct(doc) : null;
    }

    const local = readLocalDb();
    const idx = local.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    local.products[idx] = { ...local.products[idx], ...safePatch, updatedAt: now };
    writeLocalDb(local);
    return local.products[idx];
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (mongoConnected) {
      const res = await ProductModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const local = readLocalDb();
    const before = local.products.length;
    local.products = local.products.filter((p) => p.id !== id);
    if (local.products.length === before) return false;
    writeLocalDb(local);
    return true;
  },

  async upsertCustomerFromOrder(
    name: string,
    email: string,
    mobile: string,
    address: OrderRecord['address'],
    orderTimestamp: string
  ): Promise<CustomerRecord> {
    const normalizedEmail = email.toLowerCase().trim();
    const addrSig = `${address.houseNumber}|${address.streetName}|${address.pinCode}`.toLowerCase();

    if (mongoConnected) {
      let existing = (await CustomerModel.findOne({ email: normalizedEmail }).lean()) as Record<
        string,
        unknown
      > | null;
      if (!existing) {
        const customer: CustomerRecord = {
          id: `cust-${crypto.randomBytes(5).toString('hex')}`,
          name,
          email: normalizedEmail,
          mobile,
          addresses: [address],
          totalOrders: 1,
          totalSpentVerifiedInr: 0,
          lastOrderAt: orderTimestamp,
          createdAt: orderTimestamp,
        };
        await CustomerModel.create(customer);
        return customer;
      }
      const addresses = ((existing.addresses as OrderRecord['address'][]) || []).slice();
      if (
        !addresses.some(
          (a) => `${a.houseNumber}|${a.streetName}|${a.pinCode}`.toLowerCase() === addrSig
        )
      ) {
        addresses.push(address);
      }
      await CustomerModel.updateOne(
        { email: normalizedEmail },
        {
          $set: { name, mobile, addresses, lastOrderAt: orderTimestamp },
          $inc: { totalOrders: 1 },
        }
      );
      existing = (await CustomerModel.findOne({ email: normalizedEmail }).lean()) as Record<
        string,
        unknown
      >;
      return {
        id: String(existing.id),
        name: String(existing.name),
        email: String(existing.email),
        mobile: String(existing.mobile),
        addresses: existing.addresses as OrderRecord['address'][],
        totalOrders: Number(existing.totalOrders),
        totalSpentVerifiedInr: Number(existing.totalSpentVerifiedInr),
        lastOrderAt: String(existing.lastOrderAt),
        createdAt: existing.createdAt
          ? new Date(String(existing.createdAt)).toISOString()
          : orderTimestamp,
      };
    }

    const local = readLocalDb();
    let cust = local.customers.find((c) => c.email === normalizedEmail);
    if (!cust) {
      cust = {
        id: `cust-${crypto.randomBytes(5).toString('hex')}`,
        name,
        email: normalizedEmail,
        mobile,
        addresses: [address],
        totalOrders: 1,
        totalSpentVerifiedInr: 0,
        lastOrderAt: orderTimestamp,
        createdAt: orderTimestamp,
      };
      local.customers.push(cust);
    } else {
      cust.name = name;
      cust.mobile = mobile;
      cust.totalOrders += 1;
      cust.lastOrderAt = orderTimestamp;
      if (
        !cust.addresses.some(
          (a) => `${a.houseNumber}|${a.streetName}|${a.pinCode}`.toLowerCase() === addrSig
        )
      ) {
        cust.addresses.push(address);
      }
    }
    writeLocalDb(local);
    return cust;
  },

  async createOrder(order: OrderRecord): Promise<OrderRecord> {
    if (mongoConnected) {
      await OrderModel.create(order);
      await PaymentModel.create({
        orderId: order.orderId,
        utrNumber: order.payment.utrNumber,
        paymentReference: order.payment.paymentReference || '',
        upiIdUsed: order.payment.upiIdUsed || '',
        amountInr: order.grandTotalInr,
        status: order.payment.status,
        proofFilename: order.payment.proofFilename,
        proofStorage: order.payment.proofStorage,
      });
      await OrderStatusHistoryModel.insertMany(
        order.history.map((h) => ({ orderId: order.orderId, ...h }))
      );
      return order;
    }

    const local = readLocalDb();
    local.orders.unshift(order);
    writeLocalDb(local);
    return order;
  },

  async getOrderById(orderId: string): Promise<OrderRecord | null> {
    if (mongoConnected) {
      const doc = (await OrderModel.findOne({ orderId }).lean()) as Record<string, unknown> | null;
      return doc ? toPlainOrder(doc) : null;
    }
    const found = readLocalDb().orders.find((o) => o.orderId === orderId);
    return found ? toPlainOrder(found as unknown as Record<string, unknown>) : null;
  },

  async findOrderByClientRequestId(clientRequestId: string): Promise<OrderRecord | null> {
    const clean = clientRequestId.trim();
    if (!clean) return null;
    if (mongoConnected) {
      const doc = (await OrderModel.findOne({ clientRequestId: clean }).lean()) as Record<
        string,
        unknown
      > | null;
      return doc ? toPlainOrder(doc) : null;
    }
    const found = readLocalDb().orders.find((o) => o.clientRequestId === clean);
    return found ? toPlainOrder(found as unknown as Record<string, unknown>) : null;
  },

  async listOrders(): Promise<OrderRecord[]> {
    if (mongoConnected) {
      const docs = (await OrderModel.find({}).sort({ createdAt: -1 }).lean()) as Array<
        Record<string, unknown>
      >;
      return docs.map(toPlainOrder);
    }
    return [...readLocalDb().orders]
      .map((o) => toPlainOrder(o as unknown as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateOrder(
    order: OrderRecord,
    newHistoryEntry?: OrderRecord['history'][number]
  ): Promise<OrderRecord> {
    const now = new Date().toISOString();
    order.updatedAt = now;
    if (mongoConnected) {
      await OrderModel.updateOne(
        { orderId: order.orderId },
        {
          $set: {
            payment: order.payment,
            orderStatus: order.orderStatus,
            dispatch: order.dispatch,
            cancellationRequest: order.cancellationRequest,
            history: order.history,
            emailLogs: order.emailLogs,
            customerNotifications: order.customerNotifications,
          },
        }
      );
      await PaymentModel.updateOne(
        { orderId: order.orderId },
        {
          $set: {
            status: order.payment.status,
            verifiedAt: order.payment.verifiedAt || '',
            verifiedBy: order.payment.verifiedBy || '',
            rejectionReason: order.payment.rejectionReason || '',
          },
        }
      );
      if (newHistoryEntry) {
        await OrderStatusHistoryModel.create({ orderId: order.orderId, ...newHistoryEntry });
      }
      const verifiedAgg = await OrderModel.find({
        email: order.email,
        'payment.status': 'Verified',
      }).lean();
      const verifiedSum = verifiedAgg.reduce(
        (sum, o) => sum + Number((o as Record<string, unknown>).grandTotalInr || 0),
        0
      );
      await CustomerModel.updateOne(
        { email: order.email },
        { $set: { totalSpentVerifiedInr: verifiedSum } }
      );
      return order;
    }

    const local = readLocalDb();
    const idx = local.orders.findIndex((o) => o.orderId === order.orderId);
    if (idx !== -1) {
      local.orders[idx] = order;
    }
    const cust = local.customers.find((c) => c.email === order.email);
    if (cust) {
      cust.totalSpentVerifiedInr = local.orders
        .filter((o) => o.email === order.email && o.payment.status === 'Verified')
        .reduce((sum, o) => sum + o.grandTotalInr, 0);
    }
    writeLocalDb(local);
    return order;
  },

  async findOrderByUtr(
    utrNumber: string,
    excludeOrderId?: string
  ): Promise<OrderRecord | null> {
    const normalized = utrNumber.trim().toUpperCase();
    if (!normalized) return null;
    if (mongoConnected) {
      const docs = (await OrderModel.find({}).lean()) as Array<Record<string, unknown>>;
      const matched = docs.find((d) => {
        const oid = String(d.orderId || '');
        if (excludeOrderId && oid === excludeOrderId) return false;
        const p = (d.payment || {}) as { utrNumber?: string; status?: string };
        if (p.status === 'Rejected') return false;
        return String(p.utrNumber || '').trim().toUpperCase() === normalized;
      });
      return matched ? toPlainOrder(matched) : null;
    }
    const local = readLocalDb();
    const found = local.orders.find((o) => {
      if (excludeOrderId && o.orderId === excludeOrderId) return false;
      if (o.payment.status === 'Rejected') return false;
      return o.payment.utrNumber.trim().toUpperCase() === normalized;
    });
    return found ? toPlainOrder(found as unknown as Record<string, unknown>) : null;
  },

  async updateOrderPaymentProof(
    order: OrderRecord,
    newHistoryEntry: OrderRecord['history'][number]
  ): Promise<OrderRecord> {
    if (mongoConnected) {
      await OrderModel.updateOne(
        { orderId: order.orderId },
        {
          $set: {
            payment: order.payment,
            orderStatus: order.orderStatus,
            history: order.history,
          },
        }
      );
      await PaymentModel.updateOne(
        { orderId: order.orderId },
        {
          $set: {
            utrNumber: order.payment.utrNumber,
            status: order.payment.status,
            proofFilename: order.payment.proofFilename,
            proofStorage: order.payment.proofStorage,
            rejectionReason: '',
          },
        }
      );
      await OrderStatusHistoryModel.create({ orderId: order.orderId, ...newHistoryEntry });
      return order;
    }
    const local = readLocalDb();
    const idx = local.orders.findIndex((o) => o.orderId === order.orderId);
    if (idx !== -1) {
      local.orders[idx] = order;
    }
    writeLocalDb(local);
    return order;
  },

  async listCustomers(): Promise<CustomerRecord[]> {
    if (mongoConnected) {
      const docs = (await CustomerModel.find({}).sort({ lastOrderAt: -1 }).lean()) as Array<
        Record<string, unknown>
      >;
      return docs.map((d) => ({
        id: String(d.id),
        name: String(d.name),
        email: String(d.email),
        mobile: String(d.mobile),
        addresses: (d.addresses || []) as CustomerRecord['addresses'],
        totalOrders: Number(d.totalOrders || 0),
        totalSpentVerifiedInr: Number(d.totalSpentVerifiedInr || 0),
        lastOrderAt: String(d.lastOrderAt || ''),
        createdAt: d.createdAt ? new Date(String(d.createdAt)).toISOString() : new Date().toISOString(),
      }));
    }
    return [...readLocalDb().customers].sort((a, b) => b.lastOrderAt.localeCompare(a.lastOrderAt));
  },

  // --- Contact Messages ---
  async saveContactMessage(
    msg: Omit<StoredContactMessage, 'id' | 'createdAt' | 'isRead'> & { isRead?: boolean }
  ): Promise<StoredContactMessage> {
    const record: StoredContactMessage = {
      id: `msg-${crypto.randomBytes(5).toString('hex')}`,
      ...msg,
      subject: msg.subject?.trim() || 'General Inquiry',
      isRead: Boolean(msg.isRead),
      archived: false,
      replies: [],
      createdAt: new Date().toISOString(),
    };
    if (mongoConnected) {
      await ContactMessageModel.create(record);
      return record;
    }
    const local = readLocalDb();
    local.contactMessages.unshift(record);
    writeLocalDb(local);
    return record;
  },

  async getContactMessageById(id: string): Promise<ContactMessageRecord | null> {
    if (mongoConnected) {
      const doc = (await ContactMessageModel.findOne({ id }).lean()) as Record<
        string,
        unknown
      > | null;
      return doc ? toPlainContact(doc) : null;
    }
    const found = readLocalDb().contactMessages.find((m) => m.id === id);
    return found ? toPlainContact(found as unknown as Record<string, unknown>) : null;
  },

  async listContactMessages(options?: {
    search?: string;
    filter?: 'all' | 'unread' | 'read' | 'archived';
  }): Promise<ContactMessageRecord[]> {
    const search = (options?.search || '').trim().toLowerCase();
    const filter = options?.filter || 'all';

    let list: ContactMessageRecord[];
    if (mongoConnected) {
      const docs = (await ContactMessageModel.find({}).sort({ createdAt: -1 }).lean()) as Array<
        Record<string, unknown>
      >;
      list = docs.map(toPlainContact);
    } else {
      list = [...readLocalDb().contactMessages]
        .map((m) => toPlainContact(m as unknown as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    if (filter === 'archived') {
      list = list.filter((m) => Boolean(m.archived));
    } else if (filter === 'unread') {
      list = list.filter((m) => !m.isRead && !m.archived);
    } else if (filter === 'read') {
      list = list.filter((m) => m.isRead && !m.archived);
    } else {
      // 'all' hides archived messages to keep inbox tidy
      list = list.filter((m) => !m.archived);
    }

    if (search) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(search) ||
          m.email.toLowerCase().includes(search) ||
          m.mobile.toLowerCase().includes(search) ||
          m.subject.toLowerCase().includes(search) ||
          m.message.toLowerCase().includes(search)
      );
    }
    return list;
  },

  async updateContactMessage(
    id: string,
    patch: { isRead?: boolean; archived?: boolean }
  ): Promise<ContactMessageRecord | null> {
    const now = new Date().toISOString();
    const updateFields: Record<string, unknown> = {};
    if (typeof patch.isRead === 'boolean') {
      updateFields.isRead = patch.isRead;
      updateFields.readAt = patch.isRead ? now : '';
    }
    if (typeof patch.archived === 'boolean') {
      updateFields.archived = patch.archived;
      updateFields.archivedAt = patch.archived ? now : '';
    }

    if (mongoConnected) {
      const updated = (await ContactMessageModel.findOneAndUpdate(
        { id },
        { $set: updateFields },
        { new: true }
      ).lean()) as Record<string, unknown> | null;
      return updated ? toPlainContact(updated) : null;
    }

    const local = readLocalDb();
    const target = local.contactMessages.find((m) => m.id === id);
    if (!target) return null;
    if (typeof patch.isRead === 'boolean') {
      target.isRead = patch.isRead;
      target.readAt = patch.isRead ? now : undefined;
    }
    if (typeof patch.archived === 'boolean') {
      target.archived = patch.archived;
      target.archivedAt = patch.archived ? now : undefined;
    }
    writeLocalDb(local);
    return toPlainContact(target as unknown as Record<string, unknown>);
  },

  async addContactMessageReply(
    id: string,
    reply: ContactReplyRecord
  ): Promise<ContactMessageRecord | null> {
    if (mongoConnected) {
      const updated = (await ContactMessageModel.findOneAndUpdate(
        { id },
        { $push: { replies: reply }, $set: { isRead: true, readAt: reply.timestamp } },
        { new: true }
      ).lean()) as Record<string, unknown> | null;
      return updated ? toPlainContact(updated) : null;
    }

    const local = readLocalDb();
    const target = local.contactMessages.find((m) => m.id === id);
    if (!target) return null;
    target.replies = Array.isArray(target.replies) ? [...target.replies, reply] : [reply];
    target.isRead = true;
    target.readAt = reply.timestamp;
    writeLocalDb(local);
    return toPlainContact(target as unknown as Record<string, unknown>);
  },

  async deleteContactMessage(id: string): Promise<boolean> {
    if (mongoConnected) {
      const res = await ContactMessageModel.deleteOne({ id });
      return (res.deletedCount || 0) > 0;
    }
    const local = readLocalDb();
    const before = local.contactMessages.length;
    local.contactMessages = local.contactMessages.filter((m) => m.id !== id);
    if (local.contactMessages.length === before) return false;
    writeLocalDb(local);
    return true;
  },

  // --- Central Admin Notification Center ---
  async createAdminNotification(
    input: Omit<AdminNotificationRecord, 'id' | 'isRead' | 'createdAt'>
  ): Promise<AdminNotificationRecord> {
    const record: AdminNotificationRecord = {
      id: `notif-${crypto.randomBytes(6).toString('hex')}`,
      ...input,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    if (mongoConnected) {
      await AdminNotificationModel.create(record);
      return record;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.adminNotifications) ? local.adminNotifications : [];
    list.unshift(record);
    local.adminNotifications = list.slice(0, 500);
    writeLocalDb(local);
    return record;
  },

  async listAdminNotifications(options?: {
    category?: AdminNotificationCategory | 'all';
    unreadOnly?: boolean;
    limit?: number;
  }): Promise<AdminNotificationRecord[]> {
    const category = options?.category || 'all';
    const unreadOnly = Boolean(options?.unreadOnly);
    const limit = Math.max(1, Math.min(200, Math.floor(options?.limit ?? 100)));

    let list: AdminNotificationRecord[];
    if (mongoConnected) {
      const filter: Record<string, unknown> = {};
      if (category !== 'all') filter.category = category;
      if (unreadOnly) filter.isRead = { $ne: true };
      const docs = (await AdminNotificationModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean()) as Array<Record<string, unknown>>;
      return docs.map(toPlainAdminNotification);
    }

    const local = readLocalDb();
    list = (Array.isArray(local.adminNotifications) ? local.adminNotifications : []).slice();
    if (category !== 'all') list = list.filter((n) => n.category === category);
    if (unreadOnly) list = list.filter((n) => !n.isRead);
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  },

  async markAdminNotificationRead(
    id: string,
    isRead: boolean
  ): Promise<AdminNotificationRecord | null> {
    const readAt = isRead ? new Date().toISOString() : '';
    if (mongoConnected) {
      const updated = (await AdminNotificationModel.findOneAndUpdate(
        { id },
        { $set: { isRead, readAt } },
        { new: true }
      ).lean()) as Record<string, unknown> | null;
      return updated ? toPlainAdminNotification(updated) : null;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.adminNotifications) ? local.adminNotifications : [];
    const target = list.find((n) => n.id === id);
    if (!target) return null;
    target.isRead = isRead;
    target.readAt = readAt || undefined;
    writeLocalDb(local);
    return target;
  },

  async markAllAdminNotificationsRead(): Promise<void> {
    const readAt = new Date().toISOString();
    if (mongoConnected) {
      await AdminNotificationModel.updateMany(
        { isRead: { $ne: true } },
        { $set: { isRead: true, readAt } }
      );
      return;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.adminNotifications) ? local.adminNotifications : [];
    for (const n of list) {
      if (!n.isRead) {
        n.isRead = true;
        n.readAt = readAt;
      }
    }
    local.adminNotifications = list;
    writeLocalDb(local);
  },

  async getNotificationCounts(): Promise<AdminNotificationCounts> {
    if (mongoConnected) {
      const [
        pendingPaymentOrders,
        totalOrders,
        unreadMessages,
        unreadNotifications,
        pendingCancellations,
      ] = await Promise.all([
        OrderModel.countDocuments({ 'payment.status': 'Pending Verification' }),
        OrderModel.countDocuments({}),
        ContactMessageModel.countDocuments({
          isRead: { $ne: true },
          archived: { $ne: true },
        }),
        AdminNotificationModel.countDocuments({ isRead: { $ne: true } }),
        OrderModel.countDocuments({ 'cancellationRequest.status': 'Pending' }),
      ]);
      return {
        pendingPaymentOrders,
        unreadMessages,
        unreadNotifications,
        pendingCancellations,
        totalOrders,
      };
    }
    const local = readLocalDb();
    const pendingPaymentOrders = local.orders.filter(
      (o) => o.payment.status === 'Pending Verification'
    ).length;
    const unreadMessages = local.contactMessages.filter(
      (m) => !m.isRead && !m.archived
    ).length;
    const unreadNotifications = (local.adminNotifications || []).filter((n) => !n.isRead).length;
    const pendingCancellations = local.orders.filter(
      (o) => o.cancellationRequest?.status === 'Pending'
    ).length;
    return {
      pendingPaymentOrders,
      unreadMessages,
      unreadNotifications,
      pendingCancellations,
      totalOrders: local.orders.length,
    };
  },

  // --- Customer Notifications Log ---
  async logCustomerNotification(entry: CustomerNotificationRecord): Promise<void> {
    if (mongoConnected) {
      await CustomerNotificationModel.create(entry);
      return;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.customerNotifications) ? local.customerNotifications : [];
    list.unshift(entry);
    local.customerNotifications = list.slice(0, 500);
    writeLocalDb(local);
  },

  async listCustomerNotifications(limit = 100): Promise<CustomerNotificationRecord[]> {
    const safeLimit = Math.max(1, Math.min(250, Math.floor(limit)));
    if (mongoConnected) {
      const docs = (await CustomerNotificationModel.find({})
        .sort({ timestamp: -1 })
        .limit(safeLimit)
        .lean()) as Array<Record<string, unknown>>;
      return docs.map((d) => ({
        id: String(d.id),
        orderId: d.orderId ? String(d.orderId) : undefined,
        customerName: String(d.customerName || ''),
        recipient: String(d.recipient || ''),
        channel: d.channel as CustomerNotificationRecord['channel'],
        event: d.event as CustomerNotificationRecord['event'],
        subject: String(d.subject || ''),
        body: String(d.body || ''),
        sent: Boolean(d.sent),
        providerId: d.providerId ? String(d.providerId) : undefined,
        error: d.error ? String(d.error) : undefined,
        timestamp: String(d.timestamp || ''),
      }));
    }
    const local = readLocalDb();
    return (Array.isArray(local.customerNotifications) ? local.customerNotifications : []).slice(
      0,
      safeLimit
    );
  },

  // --- Audit Logs ---
  async logAuditEvent(
    input: Omit<AuditLogRecord, 'id' | 'timestamp'>
  ): Promise<AuditLogRecord> {
    const record: AuditLogRecord = {
      id: `audit-${crypto.randomBytes(5).toString('hex')}`,
      ...input,
      timestamp: new Date().toISOString(),
    };
    if (mongoConnected) {
      await AuditLogModel.create(record);
      return record;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.auditLogs) ? local.auditLogs : [];
    list.unshift(record);
    local.auditLogs = list.slice(0, 500);
    writeLocalDb(local);
    return record;
  },

  async listAuditLogs(limit = 100): Promise<AuditLogRecord[]> {
    const safeLimit = Math.max(1, Math.min(300, Math.floor(limit)));
    if (mongoConnected) {
      const docs = (await AuditLogModel.find({})
        .sort({ timestamp: -1 })
        .limit(safeLimit)
        .lean()) as Array<Record<string, unknown>>;
      return docs.map((d) => ({
        id: String(d.id),
        actor: String(d.actor || ''),
        action: String(d.action || ''),
        targetType: d.targetType as AuditLogRecord['targetType'],
        targetId: String(d.targetId || ''),
        details: String(d.details || ''),
        timestamp: String(d.timestamp || ''),
      }));
    }
    const local = readLocalDb();
    return (Array.isArray(local.auditLogs) ? local.auditLogs : []).slice(0, safeLimit);
  },

  // --- Email Dispatch Logs ---
  async logEmailDispatch(entry: EmailDispatchLog): Promise<void> {
    if (mongoConnected) {
      await EmailDispatchLogModel.create(entry);
      return;
    }
    const local = readLocalDb();
    const logs = Array.isArray(local.emailLogs) ? local.emailLogs : [];
    logs.unshift(entry);
    local.emailLogs = logs.slice(0, 250);
    writeLocalDb(local);
  },

  async listEmailLogs(limit = 50): Promise<EmailDispatchLog[]> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    if (mongoConnected) {
      const docs = (await EmailDispatchLogModel.find({})
        .sort({ timestamp: -1 })
        .limit(safeLimit)
        .lean()) as Array<Record<string, unknown>>;
      return docs.map((d) => ({
        type: d.type as EmailDispatchLog['type'],
        recipient: String(d.recipient || ''),
        subject: String(d.subject || ''),
        sent: Boolean(d.sent),
        providerId: d.providerId ? String(d.providerId) : undefined,
        error: d.error ? String(d.error) : undefined,
        referenceId: d.referenceId ? String(d.referenceId) : undefined,
        timestamp: String(d.timestamp || ''),
      }));
    }
    const local = readLocalDb();
    return (Array.isArray(local.emailLogs) ? local.emailLogs : []).slice(0, safeLimit);
  },
};
