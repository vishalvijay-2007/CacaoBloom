import crypto from 'crypto';
import fs from 'fs';
import { createServer } from 'http';
import path from 'path';
import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import QRCode from 'qrcode';
import { z } from 'zod';
import {
  PUBLIC_UPLOADS_DIR,
  PROOFS_UPLOADS_DIR,
  saveValidatedImage,
} from './server/cloudinary.ts';
import {
  config,
  EXTERNAL_NOTIFICATIONS_DISABLED,
  isCloudinaryConfigured,
} from './server/config.ts';
import { convertInrToWords } from './server/currency.ts';
import { dispatchCustomerOrderNotification } from './server/notifications.ts';
import { attachAdminRealtime, broadcastAdminEvent } from './server/realtime.ts';
import {
  authRateLimiter,
  hashPassword,
  isValidSafeUrl,
  maskEmail,
  maskPhone,
  orderRateLimiter,
  requireAdmin,
  resolveSafeFile,
  sanitizeText,
  signAdminToken,
  timingSafeEqualStr,
  trackRateLimiter,
  verifyPassword,
  type AuthedAdminRequest,
} from './server/security.ts';
import {
  DEFAULT_PAYTM_MERCHANT_NAME,
  DEFAULT_PAYTM_QR_URL,
  DEFAULT_PAYTM_UPI_ID,
  db,
  getDatabaseMode,
  initDatabase,
} from './server/store.ts';
import type {
  AdminNotificationCategory,
  ChocolateType,
  DashboardStats,
  DynamicQrQuote,
  IntegrationStatus,
  OrderRecord,
  OrderStatus,
  PublicOrderSummary,
} from './src/shared/types.ts';

const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'New Order',
  'Payment Pending',
  'Payment Verified',
  'Preparing Chocolate',
  'Order Ready',
  'Delivered',
  'Cancelled',
];

const cartItemSchema = z.object({
  productId: z.string().min(1).max(120),
  chocolateType: z.enum(['Dark Chocolate', 'White Chocolate']),
  quantity: z.coerce.number().int().min(1).max(50),
});

const addressSchema = z.object({
  houseNumber: z.string().trim().min(1, 'House/Flat number is required').max(100),
  streetName: z.string().trim().min(1, 'Street name is required').max(150),
  area: z.string().trim().min(1, 'Area is required').max(120),
  city: z.string().trim().min(1, 'City is required').max(100),
  district: z.string().trim().min(1, 'District is required').max(100),
  state: z.string().trim().min(1, 'State is required').max(100),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code'),
  deliveryInstructions: z.string().trim().max(300).optional().default(''),
});

const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  utrNumber: z
    .string()
    .trim()
    .min(6, 'Enter a valid UTR / UPI transaction reference number')
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/, 'UTR reference may only contain letters and numbers'),
  address: addressSchema,
  items: z.array(cartItemSchema).min(1, 'Cart cannot be empty').max(30),
});

const trackSchema = z.object({
  orderId: z.string().trim().min(4).max(40),
  contact: z.string().trim().min(5).max(160),
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(160),
  mobile: z.string().trim().max(20).optional().default(''),
  subject: z.string().trim().max(160).optional().default('General Inquiry'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});

const productBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(600),
  priceInr: z.coerce.number().int().min(1).max(100000),
  piecesPerPack: z.coerce.number().int().min(1).max(100).default(5),
  category: z.enum(['Fruit Dipped', 'Crunch & Nut', 'Signature']).default('Fruit Dipped'),
  imageUrl: z.string().trim().max(1000).optional().default(''),
  visualKey: z
    .enum(['strawberry', 'grapes', 'apple', 'pomegranate', 'nutty', 'orange', 'banana'])
    .optional(),
  available: z.boolean().default(true),
  chocolateOptions: z
    .array(z.enum(['Dark Chocolate', 'White Chocolate']))
    .min(1)
    .default(['Dark Chocolate', 'White Chocolate']),
  featured: z.boolean().default(false),
  archived: z.boolean().optional().default(false),
  tastingNotes: z.string().trim().max(400).optional().default(''),
  allergens: z.string().trim().max(400).optional().default(''),
  shelfLife: z.string().trim().max(240).optional().default(''),
});

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WebP images are permitted.'));
      return;
    }
    cb(null, true);
  },
});

function buildAllowedOrigins(): string[] {
  const list = [
    config.customerUrl,
    config.adminUrl,
    config.appUrl,
    `http://localhost:${config.port}`,
    `http://127.0.0.1:${config.port}`,
  ].filter(Boolean);
  return Array.from(new Set(list.map((u) => u.replace(/\/$/, ''))));
}

function generateOrderId(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const num = Math.floor(1000 + crypto.randomInt(9000));
  return `CB-${datePart}-${num}${rand}`;
}

function generatePaymentReference(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CBQ-${datePart}-${rand}`;
}

function buildUpiPaymentUri(params: {
  upiId: string;
  merchantName: string;
  amountInr: number;
  paymentReference: string;
}): string {
  const amountFormatted = params.amountInr.toFixed(2);
  // Keep "@" literal inside pa for broad compatibility across Indian UPI apps (Paytm, GPay, PhonePe, BHIM).
  const safeUpiId = params.upiId.trim();
  const safeName = encodeURIComponent(params.merchantName.trim().slice(0, 60));
  const safeRef = encodeURIComponent(params.paymentReference.trim());
  const safeNote = encodeURIComponent(`CacaoBloom Order ${params.paymentReference.trim()}`);
  return `upi://pay?pa=${safeUpiId}&pn=${safeName}&am=${amountFormatted}&cu=INR&tr=${safeRef}&tn=${safeNote}`;
}

async function generateDynamicUpiQr(params: {
  upiId: string;
  merchantName: string;
  amountInr: number;
  paymentReference: string;
}): Promise<{ upiUri: string; qrDataUrl: string; amountFormatted: string }> {
  const amountFormatted = params.amountInr.toFixed(2);
  const upiUri = buildUpiPaymentUri(params);
  const qrDataUrl = await QRCode.toDataURL(upiUri, {
    width: 340,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });
  return { upiUri, qrDataUrl, amountFormatted };
}

function buildProductSummary(order: OrderRecord): string {
  const first = order.items[0];
  if (!first) return 'Handcrafted chocolate order';
  const extra = Math.max(0, order.items.length - 1);
  return `${first.name} · ${first.chocolateType} · Qty ${first.quantity}${
    extra > 0 ? ` (+${extra} more)` : ''
  }`;
}

function buildIntegrationStatus(authMode: IntegrationStatus['authMode']): IntegrationStatus {
  return {
    database: getDatabaseMode(),
    email: 'disabled',
    sms: 'disabled',
    whatsapp: 'disabled',
    storage: isCloudinaryConfigured() ? 'cloudinary_configured' : 'local_disk',
    authMode,
    ownerEmailDisabled: true,
    externalNotificationsDisabled: EXTERNAL_NOTIFICATIONS_DISABLED,
    channels: {
      email: {
        configured: false,
        label: 'Email / Resend',
        detail: 'Disabled (Admin Website Only)',
      },
      sms: {
        configured: false,
        label: 'SMS / Twilio',
        detail: 'Disabled (Admin Website Only)',
      },
      whatsapp: {
        configured: false,
        label: 'WhatsApp Business API',
        detail: 'Disabled (Admin Website Only)',
      },
    },
  };
}

async function emitAdminNotification(
  input: Omit<Parameters<typeof db.createAdminNotification>[0], never>
) {
  const notification = await db.createAdminNotification(input);
  const counts = await db.getNotificationCounts();
  broadcastAdminEvent({
    type: 'notification:created',
    notification,
    counts,
  });
  return { notification, counts };
}

function toPublicOrderSummary(order: OrderRecord): PublicOrderSummary {
  const custLog = order.emailLogs.find((l) => l.type === 'customer_confirmation');
  return {
    orderId: order.orderId,
    customerName: order.customerName,
    emailMasked: maskEmail(order.email),
    mobileMasked: maskPhone(order.mobile),
    address: order.address,
    items: order.items,
    subtotalInr: order.subtotalInr,
    deliveryChargeInr: order.deliveryChargeInr,
    grandTotalInr: order.grandTotalInr,
    amountInWords: order.amountInWords,
    paymentStatus: order.payment.status,
    utrNumber: order.payment.utrNumber,
    paymentReference: order.payment.paymentReference,
    rejectionReason: order.payment.rejectionReason,
    orderStatus: order.orderStatus,
    dispatch: order.dispatch,
    cancellationRequest: order.cancellationRequest
      ? {
          reason: order.cancellationRequest.reason,
          requestedAt: order.cancellationRequest.requestedAt,
          status: order.cancellationRequest.status,
          resolutionNote: order.cancellationRequest.resolutionNote,
        }
      : undefined,
    history: order.history.map((h) => ({
      status: h.status,
      type: h.type,
      note: h.note,
      timestamp: h.timestamp,
    })),
    emailStatus: {
      customerConfirmationSent: Boolean(custLog?.sent),
      ownerNotificationsDisabled: true,
      customerError: custLog && !custLog.sent ? custLog.error : undefined,
      message: custLog?.sent
        ? 'Order confirmation sent to your registered contact.'
        : 'Order saved securely and visible immediately in our private order dashboard.',
    },
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function enrichOrderItemImages(
  orders: OrderRecord[],
  products: Array<{ id: string; imageUrl: string; visualKey?: OrderRecord['items'][number]['visualKey'] }>
): OrderRecord[] {
  const productMap = new Map(products.map((p) => [p.id, p]));
  return orders.map((order) => ({
    ...order,
    items: order.items.map((item) => {
      if (item.imageUrl || item.visualKey) return item;
      const prod = productMap.get(item.productId);
      if (!prod) return item;
      return {
        ...item,
        imageUrl: prod.imageUrl || '',
        visualKey: prod.visualKey,
      };
    }),
  }));
}

async function computeAuthoritativeCart(
  rawItems: Array<{ productId: string; chocolateType: ChocolateType; quantity: number }>
) {
  const settings = await db.getSettings();
  const products = await db.listProducts(false);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const snapshots = [];
  let subtotalInr = 0;

  for (const item of rawItems) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new Error(`One of the selected products (${item.productId}) is no longer available.`);
    }
    if (!product.available || product.archived) {
      throw new Error(`${product.name} is currently out of stock.`);
    }
    if (!product.chocolateOptions.includes(item.chocolateType)) {
      throw new Error(`${item.chocolateType} is not available for ${product.name}.`);
    }
    const lineTotalInr = product.priceInr * item.quantity;
    subtotalInr += lineTotalInr;
    snapshots.push({
      productId: product.id,
      name: product.name,
      chocolateType: item.chocolateType,
      quantity: item.quantity,
      unitPriceInr: product.priceInr,
      lineTotalInr,
      piecesPerPack: product.piecesPerPack,
      imageUrl: product.imageUrl || '',
      visualKey: product.visualKey,
    });
  }

  const deliveryChargeInr = Number.isFinite(settings.deliveryChargeInr)
    ? Math.max(0, Math.round(settings.deliveryChargeInr))
    : config.defaultDeliveryCharge;
  const grandTotalInr = subtotalInr + deliveryChargeInr;
  const amountInWords = convertInrToWords(grandTotalInr);

  return {
    items: snapshots,
    subtotalInr,
    deliveryChargeInr,
    grandTotalInr,
    amountInWords,
  };
}

async function getAuthMode(): Promise<IntegrationStatus['authMode']> {
  if (config.envAdminEmail && config.envAdminPassword) {
    return 'env';
  }
  const claimed = await db.getClaimedAdmin();
  if (claimed) return 'claimed';
  return 'needs_setup';
}

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  const allowedOrigins = buildAllowedOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const cleaned = origin.replace(/\/$/, '');
        if (allowedOrigins.includes(cleaned)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // --- Health ---
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      status: 'ok',
      service: 'CacaoBloom API',
      database: getDatabaseMode(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      ownerEmailDisabled: true,
      externalNotificationsDisabled: true,
      adminOnlyNotifications: true,
      cloudinaryConfigured: isCloudinaryConfigured(),
      channels: {
        email: false,
        sms: false,
        whatsapp: false,
      },
    });
  });

  // --- Public Uploads (Logo, QR, Products) ---
  app.get('/api/uploads/public/:filename', (req, res) => {
    const filePath = resolveSafeFile(PUBLIC_UPLOADS_DIR, req.params.filename);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.sendFile(filePath);
  });

  // --- Public Store Settings ---
  app.get('/api/settings', async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const settings = await db.getSettings();
      res.json(settings);
    } catch {
      res.status(500).json({ error: 'Failed to load store settings.' });
    }
  });

  // --- Public Products ---
  app.get('/api/products', async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const products = await db.listProducts(false);
      res.json({ products });
    } catch {
      res.status(500).json({ error: 'Failed to load products.' });
    }
  });

  app.get('/api/products/:idOrSlug', async (req, res) => {
    try {
      const idOrSlug = sanitizeText(req.params.idOrSlug, 120);
      const product = await db.getProductByIdOrSlug(idOrSlug);
      if (!product || product.archived) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      res.json({ product });
    } catch {
      res.status(500).json({ error: 'Failed to load product.' });
    }
  });

  // --- Authoritative Cart Quote + Dynamic UPI QR Code ---
  app.post('/api/cart/quote', async (req, res) => {
    const parsed = z.object({ items: z.array(cartItemSchema).min(1).max(30) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid cart items.' });
      return;
    }
    try {
      const [quote, settings] = await Promise.all([
        computeAuthoritativeCart(parsed.data.items),
        db.getSettings(),
      ]);

      const upiId = (settings.upiIdDisplay || DEFAULT_PAYTM_UPI_ID).trim();
      const merchantName = (settings.merchantNameDisplay || DEFAULT_PAYTM_MERCHANT_NAME).trim();
      const paymentReference = generatePaymentReference();

      const { upiUri, qrDataUrl, amountFormatted } = await generateDynamicUpiQr({
        upiId,
        merchantName,
        amountInr: quote.grandTotalInr,
        paymentReference,
      });

      const response: DynamicQrQuote = {
        ...quote,
        amountFormatted,
        paymentReference,
        upiId,
        merchantName,
        upiUri,
        qrDataUrl,
        originalQrUrl: settings.upiQrUrl || DEFAULT_PAYTM_QR_URL,
        generatedAt: new Date().toISOString(),
      };
      res.json(response);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to quote cart.' });
    }
  });

  // --- Submit Order with UPI Payment Proof ---
  app.post(
    '/api/orders',
    orderRateLimiter,
    uploadMiddleware.single('proof'),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ error: 'Please upload a valid UPI payment screenshot or proof image.' });
          return;
        }

        let parsedAddress: unknown;
        let parsedItems: unknown;
        try {
          parsedAddress = JSON.parse(String(req.body.address || '{}'));
          parsedItems = JSON.parse(String(req.body.items || '[]'));
        } catch {
          res.status(400).json({ error: 'Malformed address or items payload.' });
          return;
        }

        const validation = orderCreateSchema.safeParse({
          customerName: req.body.customerName,
          email: req.body.email,
          mobile: req.body.mobile,
          utrNumber: req.body.utrNumber,
          address: parsedAddress,
          items: parsedItems,
        });

        if (!validation.success) {
          res.status(400).json({
            error: validation.error.issues[0]?.message || 'Please check all required order fields.',
          });
          return;
        }

        const data = validation.data;
        const [authoritative, settings] = await Promise.all([
          computeAuthoritativeCart(data.items),
          db.getSettings(),
        ]);

        // Validate that the amount shown on the customer's dynamic QR still matches backend truth
        const expectedAmountRaw = req.body.expectedAmountInr;
        if (expectedAmountRaw !== undefined && expectedAmountRaw !== '') {
          const expectedAmount = Number(expectedAmountRaw);
          if (
            !Number.isFinite(expectedAmount) ||
            Math.round(expectedAmount * 100) !== Math.round(authoritative.grandTotalInr * 100)
          ) {
            res.status(409).json({
              error: `Order total changed on the server to ₹${authoritative.grandTotalInr}. Please refresh the dynamic QR code before submitting.`,
              code: 'AMOUNT_MISMATCH',
            });
            return;
          }
        }

        const clientRequestId = sanitizeText(req.body.clientRequestId, 80);
        if (clientRequestId) {
          const existingByReq = await db.findOrderByClientRequestId(clientRequestId);
          if (existingByReq) {
            res.status(200).json({
              order: toPublicOrderSummary(existingByReq),
              duplicatePrevented: true,
            });
            return;
          }
        }

        const cleanedUtr = sanitizeText(data.utrNumber, 60);
        const duplicateOrder = await db.findOrderByUtr(cleanedUtr);
        if (duplicateOrder) {
          res.status(409).json({
            error:
              'This UTR / UPI transaction reference number has already been submitted for another order. Please check your transaction receipt.',
            code: 'DUPLICATE_UTR',
          });
          return;
        }

        const rawPaymentRef = sanitizeText(req.body.paymentReference, 40);
        const paymentReference = /^CBQ-[A-Z0-9-]+$/.test(rawPaymentRef)
          ? rawPaymentRef
          : generatePaymentReference();
        const upiIdUsed = (settings.upiIdDisplay || DEFAULT_PAYTM_UPI_ID).trim();

        const proofUpload = await saveValidatedImage(req.file.buffer, 'proof');

        const now = new Date().toISOString();
        const orderId = generateOrderId();

        const customer = await db.upsertCustomerFromOrder(
          sanitizeText(data.customerName, 120),
          data.email.toLowerCase(),
          data.mobile,
          data.address,
          now
        );

        const order: OrderRecord = {
          orderId,
          customerId: customer.id,
          customerName: sanitizeText(data.customerName, 120),
          email: data.email.toLowerCase(),
          mobile: data.mobile,
          address: data.address,
          items: authoritative.items,
          subtotalInr: authoritative.subtotalInr,
          deliveryChargeInr: authoritative.deliveryChargeInr,
          grandTotalInr: authoritative.grandTotalInr,
          amountInWords: authoritative.amountInWords,
          payment: {
            method: 'UPI QR',
            status: 'Pending Verification',
            utrNumber: cleanedUtr,
            paymentReference,
            upiIdUsed,
            expectedAmountInr: authoritative.grandTotalInr,
            proofUrl: proofUpload.url,
            proofFilename: proofUpload.filename,
            proofMimeType: proofUpload.mimeType,
            proofStorage: proofUpload.storage,
            submittedAt: now,
          },
          orderStatus: 'Payment Pending',
          dispatch: {
            estimatedDelivery: settings.estimatedDeliveryText || '',
          },
          clientRequestId: clientRequestId || undefined,
          history: [
            {
              status: 'New Order',
              type: 'order',
              note: 'Order and delivery address submitted by customer.',
              changedBy: 'Customer',
              timestamp: now,
            },
            {
              status: 'Pending Verification',
              type: 'payment',
              note: `Dynamic UPI QR payment screenshot & UTR uploaded (Ref: ${paymentReference}, UTR: ${cleanedUtr}, Amount: ₹${authoritative.grandTotalInr}). Awaiting manual owner verification.`,
              changedBy: 'Customer',
              timestamp: now,
            },
          ],
          emailLogs: [],
          customerNotifications: [],
          createdAt: now,
          updatedAt: now,
        };

        // All business notifications are strictly inside the private Admin Website only.
        // External Email, Resend, SMS, Twilio, and WhatsApp notifications are completely disabled.
        await db.createOrder(order);

        const productSummary = buildProductSummary(order);
        await emitAdminNotification({
          category: 'order',
          title: 'New Order Received',
          message: `${order.customerName} placed ${order.orderId} (${productSummary}) · Subtotal ₹${order.subtotalInr} + Delivery ₹${order.deliveryChargeInr} = Total ₹${order.grandTotalInr}.`,
          orderId: order.orderId,
          customerName: order.customerName,
          utrNumber: cleanedUtr,
          amountInr: order.grandTotalInr,
          paymentStatus: 'Pending Verification',
          productSummary,
        });
        await emitAdminNotification({
          category: 'payment',
          title: 'New Payment Proof Submitted',
          message: `${order.customerName} uploaded UPI payment screenshot for ${order.orderId} with UTR ${cleanedUtr} (₹${order.grandTotalInr}).`,
          orderId: order.orderId,
          customerName: order.customerName,
          utrNumber: cleanedUtr,
          amountInr: order.grandTotalInr,
          paymentStatus: 'Pending Verification',
          productSummary,
        });
        await emitAdminNotification({
          category: 'payment',
          title: 'Payment Verification Required',
          message: `Please verify ₹${order.grandTotalInr} UPI payment from ${order.customerName} (Order ${order.orderId}, UTR ${cleanedUtr}) before approving.`,
          orderId: order.orderId,
          customerName: order.customerName,
          utrNumber: cleanedUtr,
          amountInr: order.grandTotalInr,
          paymentStatus: 'Pending Verification',
          productSummary,
        });

        const counts = await db.getNotificationCounts();
        broadcastAdminEvent({
          type: 'order:created',
          orderId: order.orderId,
          order,
          counts,
        });

        res.status(201).json({
          order: toPublicOrderSummary(order),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Order submission failed.';
        res.status(400).json({ error: message });
      }
    }
  );

  // --- Track Order (Order ID + Email or Mobile verification) ---
  app.post('/api/orders/track', trackRateLimiter, async (req, res) => {
    const parsed = trackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter both your Order ID and registered email or mobile number.' });
      return;
    }

    try {
      const orderId = parsed.data.orderId.toUpperCase();
      const contact = parsed.data.contact.toLowerCase();
      const contactDigits = contact.replace(/\D/g, '');

      const order = await db.getOrderById(orderId);
      if (!order) {
        res.status(404).json({ error: 'No matching order was found for those details.' });
        return;
      }

      const emailMatches = order.email.toLowerCase() === contact;
      const phoneMatches =
        contactDigits.length >= 10 &&
        order.mobile.replace(/\D/g, '').endsWith(contactDigits.slice(-10));

      if (!emailMatches && !phoneMatches) {
        res.status(404).json({ error: 'No matching order was found for those details.' });
        return;
      }

      res.json({ order: toPublicOrderSummary(order) });
    } catch {
      res.status(500).json({ error: 'Unable to retrieve order status right now.' });
    }
  });

  // --- Resubmit Corrected Payment Proof (only for Rejected payments) ---
  app.post(
    '/api/orders/resubmit-proof',
    orderRateLimiter,
    uploadMiddleware.single('proof'),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ error: 'Please upload a valid payment screenshot or proof image.' });
          return;
        }

        const schema = z.object({
          orderId: z.string().trim().min(4).max(40),
          contact: z.string().trim().min(5).max(160),
          utrNumber: z
            .string()
            .trim()
            .min(6, 'Enter a valid UTR / UPI transaction reference number')
            .max(60)
            .regex(/^[a-zA-Z0-9._-]+$/, 'UTR reference may only contain letters and numbers'),
        });
        const parsed = schema.safeParse({
          orderId: req.body.orderId,
          contact: req.body.contact,
          utrNumber: req.body.utrNumber,
        });
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Please check your Order ID and UTR number.',
          });
          return;
        }

        const order = await db.getOrderById(parsed.data.orderId.toUpperCase());
        if (!order) {
          res.status(404).json({ error: 'No matching order was found for those details.' });
          return;
        }

        const contact = parsed.data.contact.toLowerCase();
        const contactDigits = contact.replace(/\D/g, '');
        const emailMatches = order.email.toLowerCase() === contact;
        const phoneMatches =
          contactDigits.length >= 10 &&
          order.mobile.replace(/\D/g, '').endsWith(contactDigits.slice(-10));
        if (!emailMatches && !phoneMatches) {
          res.status(404).json({ error: 'No matching order was found for those details.' });
          return;
        }

        if (order.payment.status !== 'Rejected') {
          res.status(409).json({
            error: `Corrected payment proof can only be submitted for rejected payments (current status: ${order.payment.status}).`,
          });
          return;
        }

        const cleanedUtr = sanitizeText(parsed.data.utrNumber, 60);
        const duplicateOrder = await db.findOrderByUtr(cleanedUtr, order.orderId);
        if (duplicateOrder) {
          res.status(409).json({
            error:
              'This UTR / UPI transaction reference number has already been submitted for another order.',
            code: 'DUPLICATE_UTR',
          });
          return;
        }

        const proofUpload = await saveValidatedImage(req.file.buffer, 'proof');
        const now = new Date().toISOString();

        // Always keep the authoritative server-saved grandTotalInr — never accept amount from frontend.
        order.payment.utrNumber = cleanedUtr;
        order.payment.status = 'Pending Verification';
        order.payment.proofUrl = proofUpload.url;
        order.payment.proofFilename = proofUpload.filename;
        order.payment.proofMimeType = proofUpload.mimeType;
        order.payment.proofStorage = proofUpload.storage;
        order.payment.submittedAt = now;
        order.payment.rejectionReason = undefined;
        order.orderStatus = 'Payment Pending';
        order.updatedAt = now;

        const entry = {
          status: 'Pending Verification',
          type: 'payment' as const,
          note: `Corrected payment proof resubmitted (UTR: ${cleanedUtr}, Amount: ₹${order.grandTotalInr}). Awaiting manual verification.`,
          changedBy: 'Customer',
          timestamp: now,
        };
        order.history.push(entry);

        await db.updateOrderPaymentProof(order, entry);

        const [products] = await Promise.all([db.listProducts(true)]);
        const [enrichedOrder] = enrichOrderItemImages([order], products);

        await emitAdminNotification({
          category: 'resubmission',
          title: 'Corrected Payment Proof Resubmitted',
          message: `${order.customerName} resubmitted payment proof for ${order.orderId} with UTR ${cleanedUtr} (₹${order.grandTotalInr}).`,
          orderId: order.orderId,
          customerName: order.customerName,
          utrNumber: cleanedUtr,
          amountInr: order.grandTotalInr,
          paymentStatus: 'Pending Verification',
          productSummary: buildProductSummary(enrichedOrder),
        });

        const counts = await db.getNotificationCounts();
        broadcastAdminEvent({
          type: 'order:updated',
          orderId: order.orderId,
          order: enrichedOrder,
          isResubmission: true,
          counts,
        });

        res.json({
          order: toPublicOrderSummary(order),
          message:
            'Corrected payment proof submitted successfully. Status is now Pending Verification.',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to resubmit payment proof.';
        res.status(400).json({ error: message });
      }
    }
  );

  // --- Customer Order Cancellation Request ---
  app.post('/api/orders/request-cancel', orderRateLimiter, async (req, res) => {
    const schema = z.object({
      orderId: z.string().trim().min(4).max(40),
      contact: z.string().trim().min(5).max(160),
      reason: z.string().trim().min(5, 'Please share a brief reason for cancelling').max(400),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Enter Order ID, contact details, and reason.',
      });
      return;
    }

    try {
      const order = await db.getOrderById(parsed.data.orderId.toUpperCase());
      if (!order) {
        res.status(404).json({ error: 'No matching order was found for those details.' });
        return;
      }

      const contact = parsed.data.contact.toLowerCase();
      const contactDigits = contact.replace(/\D/g, '');
      const emailMatches = order.email.toLowerCase() === contact;
      const phoneMatches =
        contactDigits.length >= 10 &&
        order.mobile.replace(/\D/g, '').endsWith(contactDigits.slice(-10));
      if (!emailMatches && !phoneMatches) {
        res.status(404).json({ error: 'No matching order was found for those details.' });
        return;
      }

      if (['Order Ready', 'Delivered', 'Cancelled'].includes(order.orderStatus)) {
        res.status(409).json({
          error: `Orders with status "${order.orderStatus}" cannot request cancellation online.`,
        });
        return;
      }
      if (order.cancellationRequest?.status === 'Pending') {
        res.status(409).json({
          error: 'A cancellation request is already pending review for this order.',
        });
        return;
      }

      const now = new Date().toISOString();
      const cleanReason = sanitizeText(parsed.data.reason, 400);
      order.cancellationRequest = {
        reason: cleanReason,
        requestedAt: now,
        status: 'Pending',
      };
      const entry = {
        status: 'Cancellation Requested',
        type: 'cancellation' as const,
        note: `Customer requested cancellation: ${cleanReason}`,
        changedBy: 'Customer',
        timestamp: now,
      };
      order.history.push(entry);
      await db.updateOrder(order, entry);

      await emitAdminNotification({
        category: 'cancellation',
        title: `Cancellation Request · ${order.orderId}`,
        message: `${order.customerName} requested to cancel ${order.orderId}. Reason: ${cleanReason}`,
        orderId: order.orderId,
        customerName: order.customerName,
        amountInr: order.grandTotalInr,
      });

      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({
        type: 'order:updated',
        orderId: order.orderId,
        order,
        counts,
      });

      res.json({
        order: toPublicOrderSummary(order),
        message: 'Cancellation request submitted. Our team will review it promptly.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to submit cancellation request.' });
    }
  });

  // --- Contact Inquiry (Stored directly for private Admin Inbox — no owner email sent) ---
  app.post('/api/contact', orderRateLimiter, async (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all required fields.' });
      return;
    }
    try {
      const name = sanitizeText(parsed.data.name, 120);
      const email = parsed.data.email.toLowerCase();
      const mobile = sanitizeText(parsed.data.mobile, 20);
      const subject = sanitizeText(parsed.data.subject || 'General Inquiry', 160) || 'General Inquiry';
      const message = sanitizeText(parsed.data.message, 2000);

      const saved = await db.saveContactMessage({
        name,
        email,
        mobile,
        subject,
        message,
        isRead: false,
      });

      await emitAdminNotification({
        category: 'contact',
        title: 'New Customer Message Received',
        message: `${saved.name} sent "${saved.subject}": ${saved.message.slice(0, 140)}${saved.message.length > 140 ? '…' : ''}`,
        messageId: saved.id,
        customerName: saved.name,
      });

      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({
        type: 'contact:created',
        messageId: saved.id,
        message: saved,
        counts,
      });

      res.status(201).json({
        ok: true,
        message: 'Thank you for reaching out. Your message has been received and our team will review it shortly.',
      });
    } catch {
      res.status(500).json({ error: 'Failed to submit message.' });
    }
  });

  // =========================================================
  // ADMIN AUTH ROUTES (Strictly isolated under /api/admin/*)
  // =========================================================

  app.get('/api/admin/auth/status', async (_req, res) => {
    const authMode = await getAuthMode();
    res.json({
      needsSetup: authMode === 'needs_setup',
      authMode,
    });
  });

  app.post('/api/admin/auth/setup', authRateLimiter, async (req, res) => {
    const authMode = await getAuthMode();
    if (authMode !== 'needs_setup') {
      res.status(403).json({ error: 'Owner account is already configured.' });
      return;
    }

    const schema = z.object({
      name: z.string().trim().min(2).max(80).default('CacaoBloom Owner'),
      email: z.string().trim().toLowerCase().email('Enter a valid owner email'),
      password: z
        .string()
        .min(10, 'Password must be at least 10 characters long')
        .max(128),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields.' });
      return;
    }

    try {
      const passwordHash = await hashPassword(parsed.data.password);
      const admin = await db.claimAdminAccount(
        parsed.data.email,
        passwordHash,
        sanitizeText(parsed.data.name, 80)
      );
      const token = signAdminToken(admin.id, admin.email);
      res.status(201).json({
        token,
        admin: { id: admin.id, email: admin.email, name: admin.name, role: 'owner' },
      });
    } catch (err) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Unable to claim owner account.',
      });
    }
  });

  app.post('/api/admin/auth/login', authRateLimiter, async (req, res) => {
    const schema = z.object({
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(1).max(128),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid email and password.' });
      return;
    }

    try {
      // Environment-configured owner credentials always take precedence.
      if (config.envAdminEmail && config.envAdminPassword) {
        const emailOk = timingSafeEqualStr(parsed.data.email, config.envAdminEmail);
        const passOk = timingSafeEqualStr(parsed.data.password, config.envAdminPassword);
        if (!emailOk || !passOk) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
        const token = signAdminToken('env-owner', config.envAdminEmail);
        res.json({
          token,
          admin: { id: 'env-owner', email: config.envAdminEmail, name: 'CacaoBloom Owner', role: 'owner' },
        });
        return;
      }

      const claimed = await db.getClaimedAdmin();
      if (!claimed) {
        res.status(403).json({
          error: 'Owner account not initialized yet. Please complete first-time owner setup.',
          needsSetup: true,
        });
        return;
      }

      const emailMatches = timingSafeEqualStr(parsed.data.email, claimed.email);
      const passMatches = await verifyPassword(parsed.data.password, claimed.passwordHash);
      if (!emailMatches || !passMatches) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signAdminToken(claimed.id, claimed.email);
      res.json({
        token,
        admin: { id: claimed.id, email: claimed.email, name: claimed.name, role: 'owner' },
      });
    } catch {
      res.status(500).json({ error: 'Authentication service error.' });
    }
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AuthedAdminRequest, res) => {
    res.json({
      admin: {
        id: req.admin!.sub,
        email: req.admin!.email,
        role: 'owner',
      },
    });
  });

  // --- Protected Payment Proof Image Viewer ---
  app.get('/api/admin/proofs/:filename', requireAdmin, (req, res) => {
    const filePath = resolveSafeFile(PROOFS_UPLOADS_DIR, req.params.filename);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Payment proof file not found.' });
      return;
    }
    res.sendFile(filePath);
  });

  // --- Protected Central Notification Center & Badge Counts ---
  app.get('/api/admin/notifications', requireAdmin, async (_req, res) => {
    try {
      const counts = await db.getNotificationCounts();
      res.json(counts);
    } catch {
      res.status(500).json({ error: 'Failed to load notification counts.' });
    }
  });

  app.get('/api/admin/notifications/feed', requireAdmin, async (req, res) => {
    try {
      const rawCat = sanitizeText(req.query.category, 30) || 'all';
      const allowedCats: Array<AdminNotificationCategory | 'all'> = [
        'all',
        'order',
        'payment',
        'resubmission',
        'contact',
        'cancellation',
        'system',
      ];
      const category = allowedCats.includes(rawCat as AdminNotificationCategory | 'all')
        ? (rawCat as AdminNotificationCategory | 'all')
        : 'all';
      const unreadOnly = String(req.query.unreadOnly || '') === 'true';
      const [notifications, counts] = await Promise.all([
        db.listAdminNotifications({ category, unreadOnly, limit: 150 }),
        db.getNotificationCounts(),
      ]);
      res.json({ notifications, counts });
    } catch {
      res.status(500).json({ error: 'Failed to load notifications.' });
    }
  });

  app.patch('/api/admin/notifications/:id', requireAdmin, async (req, res) => {
    const parsed = z.object({ isRead: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Specify isRead as true or false.' });
      return;
    }
    try {
      const updated = await db.markAdminNotificationRead(
        sanitizeText(req.params.id, 80),
        parsed.data.isRead
      );
      if (!updated) {
        res.status(404).json({ error: 'Notification not found.' });
        return;
      }
      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({ type: 'counts:updated', counts });
      res.json({ notification: updated, counts });
    } catch {
      res.status(500).json({ error: 'Failed to update notification.' });
    }
  });

  app.post('/api/admin/notifications/mark-all-read', requireAdmin, async (_req, res) => {
    try {
      await db.markAllAdminNotificationsRead();
      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({ type: 'counts:updated', counts });
      res.json({ ok: true, counts });
    } catch {
      res.status(500).json({ error: 'Failed to mark notifications as read.' });
    }
  });

  // --- Protected Contact Us Inbox ---
  app.get('/api/admin/contacts', requireAdmin, async (req, res) => {
    try {
      const search = sanitizeText(req.query.search, 120);
      const rawFilter = sanitizeText(req.query.filter, 20);
      const filter =
        rawFilter === 'unread' || rawFilter === 'read' || rawFilter === 'archived'
          ? rawFilter
          : 'all';
      const [messages, counts] = await Promise.all([
        db.listContactMessages({ search, filter }),
        db.getNotificationCounts(),
      ]);
      res.json({
        messages,
        unreadCount: counts.unreadMessages,
        emailConfigured: false,
        externalNotificationsDisabled: true,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load Contact Us inbox.' });
    }
  });

  app.patch('/api/admin/contacts/:id', requireAdmin, async (req: AuthedAdminRequest, res) => {
    const parsed = z
      .object({
        isRead: z.boolean().optional(),
        archived: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success || (parsed.data.isRead === undefined && parsed.data.archived === undefined)) {
      res.status(400).json({ error: 'Specify isRead and/or archived.' });
      return;
    }
    try {
      const updated = await db.updateContactMessage(
        sanitizeText(req.params.id, 80),
        parsed.data
      );
      if (!updated) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      if (parsed.data.archived !== undefined) {
        await db.logAuditEvent({
          actor: req.admin!.email,
          action: parsed.data.archived ? 'CONTACT_ARCHIVED' : 'CONTACT_UNARCHIVED',
          targetType: 'contact',
          targetId: updated.id,
          details: `${updated.name} – ${updated.subject}`,
        });
      }
      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({
        type: 'contact:updated',
        messageId: updated.id,
        isRead: updated.isRead,
        archived: updated.archived,
        readAt: updated.readAt,
        counts,
      });
      res.json({ message: updated, counts });
    } catch {
      res.status(500).json({ error: 'Failed to update message status.' });
    }
  });

  app.post('/api/admin/contacts/:id/reply', requireAdmin, async (req: AuthedAdminRequest, res) => {
    const parsed = z
      .object({ body: z.string().trim().min(2, 'Note cannot be empty').max(4000) })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Enter an internal note.' });
      return;
    }
    try {
      const msg = await db.getContactMessageById(sanitizeText(req.params.id, 80));
      if (!msg) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      const noteBody = sanitizeText(parsed.data.body, 4000);
      const timestamp = new Date().toISOString();
      const disabledReason =
        'External email notifications are disabled. Saved as internal admin note only.';
      const replyRecord = {
        body: noteBody,
        sent: false,
        channel: 'email' as const,
        error: disabledReason,
        sentBy: req.admin!.email,
        timestamp,
      };
      const updated = await db.addContactMessageReply(msg.id, replyRecord);
      await db.logAuditEvent({
        actor: req.admin!.email,
        action: 'CONTACT_INTERNAL_NOTE_SAVED',
        targetType: 'contact',
        targetId: msg.id,
        details: `Internal note saved for ${msg.name} (external email disabled).`,
      });
      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({ type: 'counts:updated', counts });
      res.json({
        message: updated,
        reply: replyRecord,
        externalNotificationsDisabled: true,
        counts,
      });
    } catch {
      res.status(500).json({ error: 'Failed to save internal note.' });
    }
  });

  app.delete('/api/admin/contacts/:id', requireAdmin, async (req: AuthedAdminRequest, res) => {
    try {
      const id = sanitizeText(req.params.id, 80);
      const deleted = await db.deleteContactMessage(id);
      if (!deleted) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      await db.logAuditEvent({
        actor: req.admin!.email,
        action: 'CONTACT_DELETED',
        targetType: 'contact',
        targetId: id,
        details: 'Contact inquiry permanently deleted by owner.',
      });
      const counts = await db.getNotificationCounts();
      broadcastAdminEvent({
        type: 'contact:deleted',
        messageId: id,
        counts,
      });
      res.json({ ok: true, counts });
    } catch {
      res.status(500).json({ error: 'Failed to delete message.' });
    }
  });

  // --- Protected Admin Dashboard Stats & Sales Reports ---
  app.get('/api/admin/dashboard', requireAdmin, async (_req, res) => {
    try {
      const [rawOrders, products, customers, messages, authMode, counts] = await Promise.all([
        db.listOrders(),
        db.listProducts(true),
        db.listCustomers(),
        db.listContactMessages(),
        getAuthMode(),
        db.getNotificationCounts(),
      ]);

      const orders = enrichOrderItemImages(rawOrders, products);

      const verifiedOrders = orders.filter((o) => o.payment.status === 'Verified');
      const verifiedRevenueInr = verifiedOrders.reduce((sum, o) => sum + o.grandTotalInr, 0);
      const newOrders = orders.filter((o) => o.orderStatus === 'New Order').length;
      const paymentPendingOrders = orders.filter((o) => o.orderStatus === 'Payment Pending').length;
      const paymentVerifiedOrders = orders.filter((o) => o.orderStatus === 'Payment Verified').length;
      const preparingOrders = orders.filter((o) => o.orderStatus === 'Preparing Chocolate').length;
      const readyOrders = orders.filter((o) => o.orderStatus === 'Order Ready').length;
      const dispatchedOrders = orders.filter((o) => o.orderStatus === 'Dispatched').length;
      const outForDeliveryOrders = orders.filter((o) => o.orderStatus === 'Out for Delivery').length;
      const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
      const cancelledOrders = orders.filter((o) => o.orderStatus === 'Cancelled').length;
      const pendingOrders = orders.filter(
        (o) => !['Delivered', 'Cancelled'].includes(o.orderStatus)
      ).length;
      const pendingPaymentVerification = orders.filter(
        (o) => o.payment.status === 'Pending Verification'
      ).length;
      const rejectedPayments = orders.filter((o) => o.payment.status === 'Rejected').length;
      const unreadMessages = messages.filter((m) => !m.isRead && !m.archived).length;

      let darkChocolateUnits = 0;
      let darkChocolateRevenueInr = 0;
      let whiteChocolateUnits = 0;
      let whiteChocolateRevenueInr = 0;

      const productAgg = new Map<
        string,
        {
          productId: string;
          name: string;
          unitsSold: number;
          revenueInr: number;
          darkUnits: number;
          whiteUnits: number;
        }
      >();
      for (const order of orders) {
        if (order.orderStatus === 'Cancelled' || order.payment.status === 'Rejected') continue;
        for (const item of order.items) {
          if (item.chocolateType === 'Dark Chocolate') {
            darkChocolateUnits += item.quantity;
            darkChocolateRevenueInr += item.lineTotalInr;
          } else {
            whiteChocolateUnits += item.quantity;
            whiteChocolateRevenueInr += item.lineTotalInr;
          }
          const existing = productAgg.get(item.productId) || {
            productId: item.productId,
            name: item.name,
            unitsSold: 0,
            revenueInr: 0,
            darkUnits: 0,
            whiteUnits: 0,
          };
          existing.unitsSold += item.quantity;
          existing.revenueInr += item.lineTotalInr;
          if (item.chocolateType === 'Dark Chocolate') {
            existing.darkUnits += item.quantity;
          } else {
            existing.whiteUnits += item.quantity;
          }
          productAgg.set(item.productId, existing);
        }
      }
      const bestSellingProducts = Array.from(productAgg.values()).sort(
        (a, b) => b.unitsSold - a.unitsSold
      );

      // Daily sales (last 14 days)
      const dailyMap = new Map<string, { date: string; orders: number; revenueInr: number }>();
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        dailyMap.set(key, { date: key, orders: 0, revenueInr: 0 });
      }
      for (const order of orders) {
        const key = order.createdAt.slice(0, 10);
        const bucket = dailyMap.get(key);
        if (bucket) {
          bucket.orders += 1;
          if (order.payment.status === 'Verified') {
            bucket.revenueInr += order.grandTotalInr;
          }
        }
      }

      // Monthly sales (last 6 months)
      const monthlyMap = new Map<string, { month: string; orders: number; revenueInr: number }>();
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        const key = d.toISOString().slice(0, 7);
        monthlyMap.set(key, { month: key, orders: 0, revenueInr: 0 });
      }
      for (const order of orders) {
        const key = order.createdAt.slice(0, 7);
        const bucket = monthlyMap.get(key);
        if (bucket) {
          bucket.orders += 1;
          if (order.payment.status === 'Verified') {
            bucket.revenueInr += order.grandTotalInr;
          }
        }
      }

      const stats: DashboardStats = {
        totalOrders: orders.length,
        totalPaidOrders: verifiedOrders.length,
        newOrders,
        paymentPendingOrders,
        paymentVerifiedOrders,
        preparingOrders,
        readyOrders,
        dispatchedOrders,
        outForDeliveryOrders,
        deliveredOrders,
        cancelledOrders,
        pendingOrders,
        pendingPaymentVerification,
        rejectedPayments,
        pendingCancellations: counts.pendingCancellations,
        unreadNotifications: counts.unreadNotifications,
        verifiedRevenueInr,
        totalCustomers: customers.length,
        unreadMessages,
        totalContactMessages: messages.length,
        darkChocolateUnits,
        darkChocolateRevenueInr,
        whiteChocolateUnits,
        whiteChocolateRevenueInr,
        bestSellingProducts,
        dailySales: Array.from(dailyMap.values()),
        monthlySales: Array.from(monthlyMap.values()),
        recentOrders: orders.slice(0, 10),
        integrations: buildIntegrationStatus(authMode),
      };
      res.json(stats);
    } catch {
      res.status(500).json({ error: 'Failed to load dashboard metrics.' });
    }
  });

  // --- Protected Order Management ---
  app.get('/api/admin/orders', requireAdmin, async (req, res) => {
    try {
      const search = sanitizeText(req.query.search, 120).toLowerCase();
      const status = sanitizeText(req.query.status, 60);
      const paymentStatus = sanitizeText(req.query.paymentStatus, 60);
      const sort = sanitizeText(req.query.sort, 20) || 'newest';

      const [rawOrders, products] = await Promise.all([
        db.listOrders(),
        db.listProducts(true),
      ]);
      let orders = enrichOrderItemImages(rawOrders, products);

      if (search) {
        orders = orders.filter(
          (o) =>
            o.orderId.toLowerCase().includes(search) ||
            o.customerName.toLowerCase().includes(search) ||
            o.email.toLowerCase().includes(search) ||
            o.mobile.toLowerCase().includes(search) ||
            o.payment.utrNumber.toLowerCase().includes(search)
        );
      }
      if (status && status !== 'all') {
        orders = orders.filter((o) => o.orderStatus === status);
      }
      if (paymentStatus && paymentStatus !== 'all') {
        orders = orders.filter((o) => o.payment.status === paymentStatus);
      }

      if (sort === 'oldest') {
        orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      } else if (sort === 'highest') {
        orders.sort((a, b) => b.grandTotalInr - a.grandTotalInr);
      } else if (sort === 'lowest') {
        orders.sort((a, b) => a.grandTotalInr - b.grandTotalInr);
      } else {
        orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }

      res.json({ orders });
    } catch {
      res.status(500).json({ error: 'Failed to fetch orders.' });
    }
  });

  app.get('/api/admin/orders/:orderId', requireAdmin, async (req, res) => {
    try {
      const order = await db.getOrderById(sanitizeText(req.params.orderId, 40));
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      res.json({ order });
    } catch {
      res.status(500).json({ error: 'Failed to fetch order.' });
    }
  });

  app.post(
    '/api/admin/orders/:orderId/verify-payment',
    requireAdmin,
    async (req: AuthedAdminRequest, res) => {
      const schema = z.object({
        action: z.enum(['verify', 'reject', 'refund']),
        reason: z.string().trim().max(400).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid payment verification action.' });
        return;
      }
      if (parsed.data.action === 'reject' && !parsed.data.reason) {
        res.status(400).json({ error: 'Please provide a reason for rejecting this payment.' });
        return;
      }

      try {
        const order = await db.getOrderById(sanitizeText(req.params.orderId, 40));
        if (!order) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }

        const now = new Date().toISOString();
        const actor = req.admin!.email;
        let headline = 'Payment Status Updated';
        let note = '';

        if (parsed.data.action === 'verify') {
          order.payment.status = 'Verified';
          order.payment.verifiedAt = now;
          order.payment.verifiedBy = actor;
          order.payment.rejectionReason = undefined;
          order.orderStatus = 'Payment Verified';
          headline = 'Payment Verified';
          note = 'UPI payment verified by owner. Preparing your chocolates soon.';
        } else if (parsed.data.action === 'reject') {
          order.payment.status = 'Rejected';
          order.payment.rejectionReason = sanitizeText(parsed.data.reason, 400);
          order.orderStatus = 'Cancelled';
          headline = 'Payment Could Not Be Verified';
          note = `Reason: ${order.payment.rejectionReason}`;
        } else {
          order.payment.status = 'Refunded';
          order.orderStatus = 'Cancelled';
          headline = 'Payment Refunded';
          note = parsed.data.reason || 'Payment refunded by owner.';
        }

        const entry = {
          status: order.payment.status,
          type: 'payment' as const,
          note,
          changedBy: actor,
          timestamp: now,
        };
        order.history.push(entry);

        const notifEvent =
          parsed.data.action === 'verify'
            ? 'payment_verified'
            : parsed.data.action === 'reject'
            ? 'payment_rejected'
            : 'payment_refunded';

        const dispatchRes = await dispatchCustomerOrderNotification({
          order,
          event: notifEvent,
          headline,
          note,
        });

        await db.updateOrder(order, entry);

        const [products] = await Promise.all([db.listProducts(true)]);
        const [enrichedOrder] = enrichOrderItemImages([order], products);
        const productSummary = buildProductSummary(enrichedOrder);

        const adminNotifTitle =
          parsed.data.action === 'verify'
            ? 'Payment Approved'
            : parsed.data.action === 'reject'
            ? 'Payment Rejected'
            : 'Payment Refunded';

        await emitAdminNotification({
          category: 'payment',
          title: adminNotifTitle,
          message:
            parsed.data.action === 'verify'
              ? `Payment of ₹${order.grandTotalInr} for ${order.orderId} (${order.customerName}, UTR ${order.payment.utrNumber}) was approved by ${actor}.`
              : parsed.data.action === 'reject'
              ? `Payment for ${order.orderId} (${order.customerName}, UTR ${order.payment.utrNumber}) was rejected by ${actor}. ${note}`
              : `Payment of ₹${order.grandTotalInr} for ${order.orderId} (${order.customerName}) was marked Refunded by ${actor}.`,
          orderId: order.orderId,
          customerName: order.customerName,
          utrNumber: order.payment.utrNumber,
          amountInr: order.grandTotalInr,
          paymentStatus: order.payment.status,
          productSummary,
        });

        await db.logAuditEvent({
          actor,
          action: `PAYMENT_${parsed.data.action.toUpperCase()}`,
          targetType: 'payment',
          targetId: order.orderId,
          details: `${adminNotifTitle}. ${note}`.trim(),
        });

        const counts = await db.getNotificationCounts();
        broadcastAdminEvent({
          type: 'order:updated',
          orderId: order.orderId,
          order: enrichedOrder,
          counts,
        });
        res.json({
          order: enrichedOrder,
          notificationResult: dispatchRes,
          emailLog: {
            sent: false,
            error: dispatchRes.summary,
          },
        });
      } catch {
        res.status(500).json({ error: 'Failed to update payment status.' });
      }
    }
  );

  app.patch(
    '/api/admin/orders/:orderId/status',
    requireAdmin,
    async (req: AuthedAdminRequest, res) => {
      const schema = z.object({
        orderStatus: z.enum(ALLOWED_ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]),
        note: z.string().trim().max(400).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }

      try {
        const order = await db.getOrderById(sanitizeText(req.params.orderId, 40));
        if (!order) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }

        const now = new Date().toISOString();
        const actor = req.admin!.email;
        order.orderStatus = parsed.data.orderStatus;
        if (parsed.data.orderStatus === 'Order Ready') {
          order.dispatch = { ...(order.dispatch || {}), readyAt: now };
        } else if (parsed.data.orderStatus === 'Delivered') {
          order.dispatch = { ...(order.dispatch || {}), deliveredAt: now };
        }

        const entry = {
          status: parsed.data.orderStatus,
          type: 'order' as const,
          note:
            sanitizeText(parsed.data.note, 400) ||
            `Status updated to ${parsed.data.orderStatus}.`,
          changedBy: actor,
          timestamp: now,
        };
        order.history.push(entry);

        const eventMap: Partial<Record<OrderStatus, Parameters<typeof dispatchCustomerOrderNotification>[0]['event']>> = {
          'Order Ready': 'order_ready',
          Delivered: 'delivered',
        };
        const dispatchRes = await dispatchCustomerOrderNotification({
          order,
          event: eventMap[parsed.data.orderStatus] || 'status_update',
          headline: `Order ${parsed.data.orderStatus}`,
          note: entry.note,
        });

        await db.updateOrder(order, entry);
        await db.logAuditEvent({
          actor,
          action: 'ORDER_STATUS_UPDATED',
          targetType: 'order',
          targetId: order.orderId,
          details: `Status -> ${parsed.data.orderStatus}. ${dispatchRes.summary}`,
        });

        const [products, counts] = await Promise.all([
          db.listProducts(true),
          db.getNotificationCounts(),
        ]);
        const [enrichedOrder] = enrichOrderItemImages([order], products);
        broadcastAdminEvent({
          type: 'order:updated',
          orderId: order.orderId,
          order: enrichedOrder,
          counts,
        });
        res.json({
          order: enrichedOrder,
          notificationResult: dispatchRes,
          emailLog: {
            sent: dispatchRes.anySent,
            error: dispatchRes.anySent ? undefined : dispatchRes.summary,
          },
        });
      } catch {
        res.status(500).json({ error: 'Failed to update order status.' });
      }
    }
  );

  // Order dispatch and courier management endpoints have been removed by owner request.

  // --- Workflow Action: Resolve Cancellation Request ---
  app.post(
    '/api/admin/orders/:orderId/resolve-cancel',
    requireAdmin,
    async (req: AuthedAdminRequest, res) => {
      const schema = z.object({
        decision: z.enum(['approve', 'decline']),
        note: z.string().trim().max(400).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Specify approve or decline.' });
        return;
      }
      try {
        const order = await db.getOrderById(sanitizeText(req.params.orderId, 40));
        if (!order || !order.cancellationRequest) {
          res.status(404).json({ error: 'No cancellation request found for this order.' });
          return;
        }
        const now = new Date().toISOString();
        const actor = req.admin!.email;
        const note = sanitizeText(parsed.data.note, 400);

        order.cancellationRequest = {
          ...order.cancellationRequest,
          status: parsed.data.decision === 'approve' ? 'Approved' : 'Declined',
          resolvedAt: now,
          resolvedBy: actor,
          resolutionNote: note,
        };
        if (parsed.data.decision === 'approve') {
          order.orderStatus = 'Cancelled';
        }
        const entry = {
          status:
            parsed.data.decision === 'approve'
              ? 'Cancellation Approved'
              : 'Cancellation Declined',
          type: 'cancellation' as const,
          note: note || `Cancellation request ${parsed.data.decision}d by owner.`,
          changedBy: actor,
          timestamp: now,
        };
        order.history.push(entry);

        const dispatchRes = await dispatchCustomerOrderNotification({
          order,
          event: 'cancellation_update',
          headline: entry.status,
          note: entry.note,
        });

        await db.updateOrder(order, entry);
        await db.logAuditEvent({
          actor,
          action:
            parsed.data.decision === 'approve'
              ? 'CANCELLATION_APPROVED'
              : 'CANCELLATION_DECLINED',
          targetType: 'order',
          targetId: order.orderId,
          details: `${entry.note} ${dispatchRes.summary}`,
        });

        const [products, counts] = await Promise.all([
          db.listProducts(true),
          db.getNotificationCounts(),
        ]);
        const [enrichedOrder] = enrichOrderItemImages([order], products);
        broadcastAdminEvent({
          type: 'order:updated',
          orderId: order.orderId,
          order: enrichedOrder,
          counts,
        });
        res.json({ order: enrichedOrder, notificationResult: dispatchRes });
      } catch {
        res.status(500).json({ error: 'Failed to resolve cancellation request.' });
      }
    }
  );

  // --- Protected Product Management ---
  app.get('/api/admin/products', requireAdmin, async (_req, res) => {
    try {
      const products = await db.listProducts(true);
      res.json({ products });
    } catch {
      res.status(500).json({ error: 'Failed to load products.' });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const parsed = productBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product details.' });
      return;
    }
    if (parsed.data.imageUrl && !isValidSafeUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }
    try {
      const product = await db.createProduct(parsed.data);
      res.status(201).json({ product });
    } catch {
      res.status(500).json({ error: 'Failed to create product.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const parsed = productBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product details.' });
      return;
    }
    if (parsed.data.imageUrl && !isValidSafeUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }
    try {
      const updated = await db.updateProduct(sanitizeText(req.params.id, 120), parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      res.json({ product: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update product.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const ok = await db.deleteProduct(sanitizeText(req.params.id, 120));
      if (!ok) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete product.' });
    }
  });

  // --- Protected Image Uploads (Product, Original Logo, Original Paytm UPI QR) ---
  app.post(
    '/api/admin/upload/:scope',
    requireAdmin,
    uploadMiddleware.single('image'),
    async (req, res) => {
      const scope = req.params.scope;
      if (scope !== 'product' && scope !== 'logo' && scope !== 'qr') {
        res.status(400).json({ error: 'Invalid upload scope.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please select a JPG, PNG, or WebP image file.' });
        return;
      }
      try {
        const result = await saveValidatedImage(req.file.buffer, scope);
        if (scope === 'logo') {
          await db.updateSettings({ logoUrl: result.url });
        } else if (scope === 'qr') {
          await db.updateSettings({ upiQrUrl: result.url });
        }
        res.status(201).json(result);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
      }
    }
  );

  // --- Protected Customer Directory ---
  app.get('/api/admin/customers', requireAdmin, async (_req, res) => {
    try {
      const [customers, orders] = await Promise.all([db.listCustomers(), db.listOrders()]);
      const enriched = customers.map((c) => ({
        ...c,
        orders: orders
          .filter((o) => o.email === c.email)
          .map((o) => ({
            orderId: o.orderId,
            grandTotalInr: o.grandTotalInr,
            paymentStatus: o.payment.status,
            orderStatus: o.orderStatus,
            createdAt: o.createdAt,
          })),
      }));
      res.json({ customers: enriched });
    } catch {
      res.status(500).json({ error: 'Failed to load customers.' });
    }
  });

  // --- Protected Settings Management ---
  app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
    try {
      const [settings, authMode] = await Promise.all([db.getSettings(), getAuthMode()]);
      res.json({
        settings,
        integrations: buildIntegrationStatus(authMode),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load settings.' });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req: AuthedAdminRequest, res) => {
    const schema = z.object({
      brandName: z.string().trim().min(2).max(80).optional(),
      tagline: z.string().trim().min(2).max(120).optional(),
      supportEmail: z.string().trim().email().max(160).optional(),
      deliveryChargeInr: z.coerce.number().int().min(0).max(1000).optional(),
      upiIdDisplay: z.string().trim().max(120).optional(),
      merchantNameDisplay: z.string().trim().max(120).optional(),
      announcementText: z.string().trim().max(200).optional(),
      customerNotificationChannel: z
        .enum(['email', 'sms', 'whatsapp', 'all_configured'])
        .optional(),
      estimatedDeliveryText: z.string().trim().max(160).optional(),
      logoUrl: z.string().nullable().optional(),
      upiQrUrl: z.string().nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
      return;
    }
    if (parsed.data.logoUrl && !isValidSafeUrl(parsed.data.logoUrl)) {
      res.status(400).json({ error: 'Invalid logo URL.' });
      return;
    }
    if (parsed.data.upiQrUrl && !isValidSafeUrl(parsed.data.upiQrUrl)) {
      res.status(400).json({ error: 'Invalid QR URL.' });
      return;
    }
    try {
      const updated = await db.updateSettings(parsed.data);
      await db.logAuditEvent({
        actor: req.admin!.email,
        action: 'SETTINGS_UPDATED',
        targetType: 'settings',
        targetId: 'global',
        details: 'Store or customer notification settings updated.',
      });
      res.json({ settings: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update settings.' });
    }
  });

  // --- Protected Audit Logs ---
  app.get('/api/admin/audit-logs', requireAdmin, async (req, res) => {
    try {
      const limitParam = Number(req.query.limit || 80);
      const safeLimit = Number.isFinite(limitParam) ? Math.min(200, Math.max(1, limitParam)) : 80;
      const logs = await db.listAuditLogs(safeLimit);
      res.json({ logs });
    } catch {
      res.status(500).json({ error: 'Failed to load audit logs.' });
    }
  });

  // --- Protected Customer Notification Logs ---
  app.get('/api/admin/customer-notifications', requireAdmin, async (req, res) => {
    try {
      const limitParam = Number(req.query.limit || 100);
      const safeLimit = Number.isFinite(limitParam) ? Math.min(200, Math.max(1, limitParam)) : 100;
      const logs = await db.listCustomerNotifications(safeLimit);
      res.json({ logs });
    } catch {
      res.status(500).json({ error: 'Failed to load customer notification logs.' });
    }
  });

  // --- Protected Email Delivery Logs ---
  app.get('/api/admin/email-logs', requireAdmin, async (req, res) => {
    try {
      const limitParam = Number(req.query.limit || 100);
      const safeLimit = Number.isFinite(limitParam) ? Math.min(200, Math.max(1, limitParam)) : 100;
      const logs = await db.listEmailLogs(safeLimit);
      res.json({
        logs,
        configured: false,
        ownerEmail: config.ownerEmail,
        ownerEmailDisabled: true,
        externalNotificationsDisabled: true,
        fromEmail: null,
        fromName: 'CacaoBloom',
      });
    } catch {
      res.status(500).json({ error: 'Failed to load email delivery logs.' });
    }
  });

  // Error handler for multer and unexpected API errors
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'Image must be 5 MB or smaller.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(400).json({ error: message });
  });

  // Catch unknown /api routes cleanly
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // --- Separate Customer & Admin Frontend Serving ---
  if (!config.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const cleanPath = req.originalUrl.split('?')[0];
        const isAdminRoute = cleanPath === '/admin' || cleanPath.startsWith('/admin/');
        const templatePath = path.resolve(
          process.cwd(),
          isAdminRoute ? 'admin.html' : 'index.html'
        );
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('/admin*', (_req, res) => {
      res.sendFile(path.join(distDir, 'admin.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = createServer(app);
  attachAdminRealtime(httpServer);

  httpServer.listen(config.port, '0.0.0.0', () => {
    console.log(`[CacaoBloom] Server listening on http://localhost:${config.port}`);
    console.log(`[CacaoBloom] Customer website: http://localhost:${config.port}/`);
    console.log(`[CacaoBloom] Admin portal:     http://localhost:${config.port}/admin`);
    console.log(`[CacaoBloom] Admin WebSocket:  ws://localhost:${config.port}/ws/admin`);
  });
}

startServer().catch((err) => {
  console.error('[CacaoBloom] Fatal boot error:', err);
  process.exit(1);
});
