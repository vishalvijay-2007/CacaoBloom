import mongoose, { Schema } from 'mongoose';

const DeliveryAddressSchema = new Schema(
  {
    houseNumber: { type: String, required: true },
    streetName: { type: String, required: true },
    area: { type: String, required: true },
    city: { type: String, required: true },
    district: { type: String, required: true },
    state: { type: String, required: true },
    pinCode: { type: String, required: true },
    deliveryInstructions: { type: String, default: '' },
  },
  { _id: false }
);

const AdminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: 'owner', enum: ['owner'] },
    name: { type: String, default: 'CacaoBloom Owner' },
  },
  { timestamps: true }
);

const ProductSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    priceInr: { type: Number, required: true, min: 1 },
    piecesPerPack: { type: Number, default: 5 },
    category: {
      type: String,
      enum: ['Fruit Dipped', 'Crunch & Nut', 'Signature'],
      default: 'Fruit Dipped',
    },
    imageUrl: { type: String, default: '' },
    visualKey: { type: String, default: '' },
    available: { type: Boolean, default: true },
    chocolateOptions: {
      type: [String],
      default: ['Dark Chocolate', 'White Chocolate'],
    },
    featured: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    tastingNotes: { type: String, default: '' },
    allergens: { type: String, default: '' },
    shelfLife: { type: String, default: 'Best enjoyed within 48 hours chilled.' },
  },
  { timestamps: true }
);

const CustomerSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: { type: String, required: true },
    addresses: { type: [DeliveryAddressSchema], default: [] },
    totalOrders: { type: Number, default: 0 },
    totalSpentVerifiedInr: { type: Number, default: 0 },
    lastOrderAt: { type: String, default: '' },
  },
  { timestamps: true }
);

const OrderItemSnapshotSchema = new Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    chocolateType: {
      type: String,
      enum: ['Dark Chocolate', 'White Chocolate'],
      required: true,
    },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceInr: { type: Number, required: true },
    lineTotalInr: { type: Number, required: true },
    piecesPerPack: { type: Number, default: 5 },
    imageUrl: { type: String, default: '' },
    visualKey: { type: String, default: '' },
  },
  { _id: false }
);

const HistoryEntrySchema = new Schema(
  {
    status: { type: String, required: true },
    type: {
      type: String,
      enum: ['order', 'payment', 'dispatch', 'cancellation', 'notification'],
      required: true,
    },
    note: { type: String, default: '' },
    changedBy: { type: String, default: 'System' },
    timestamp: { type: String, required: true },
  },
  { _id: false }
);

const EmailLogSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        'customer_confirmation',
        'payment_update',
        'status_update',
        'order_ready',
        'dispatch_update',
        'delivered_update',
        'contact_reply',
      ],
      required: true,
    },
    recipient: { type: String, required: true },
    subject: { type: String, required: true },
    sent: { type: Boolean, required: true },
    providerId: { type: String, default: '' },
    error: { type: String, default: '' },
    referenceId: { type: String, default: '' },
    timestamp: { type: String, required: true },
  },
  { _id: false }
);

const CustomerNotificationEmbeddedSchema = new Schema(
  {
    id: { type: String, required: true },
    orderId: { type: String, default: '' },
    customerName: { type: String, required: true },
    recipient: { type: String, required: true },
    channel: { type: String, enum: ['email', 'sms', 'whatsapp'], required: true },
    event: { type: String, required: true },
    subject: { type: String, default: '' },
    body: { type: String, default: '' },
    sent: { type: Boolean, required: true },
    providerId: { type: String, default: '' },
    error: { type: String, default: '' },
    timestamp: { type: String, required: true },
  },
  { _id: false }
);

const DispatchInfoSchema = new Schema(
  {
    courierName: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    trackingUrl: { type: String, default: '' },
    estimatedDelivery: { type: String, default: '' },
    readyAt: { type: String, default: '' },
    dispatchedAt: { type: String, default: '' },
    deliveredAt: { type: String, default: '' },
  },
  { _id: false }
);

const CancellationRequestSchema = new Schema(
  {
    reason: { type: String, default: '' },
    requestedAt: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Approved', 'Declined'], default: 'Pending' },
    resolvedAt: { type: String, default: '' },
    resolvedBy: { type: String, default: '' },
    resolutionNote: { type: String, default: '' },
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderId: { type: String, required: true, unique: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, required: true },
    address: { type: DeliveryAddressSchema, required: true },
    items: { type: [OrderItemSnapshotSchema], required: true },
    subtotalInr: { type: Number, required: true },
    deliveryChargeInr: { type: Number, required: true },
    grandTotalInr: { type: Number, required: true },
    amountInWords: { type: String, required: true },
    payment: {
      method: { type: String, default: 'UPI QR' },
      status: {
        type: String,
        enum: ['Pending Verification', 'Verified', 'Rejected', 'Refunded'],
        default: 'Pending Verification',
      },
      utrNumber: { type: String, required: true },
      paymentReference: { type: String, default: '' },
      upiIdUsed: { type: String, default: '' },
      expectedAmountInr: { type: Number, default: 0 },
      proofUrl: { type: String, required: true },
      proofFilename: { type: String, required: true },
      proofMimeType: { type: String, required: true },
      proofStorage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
      submittedAt: { type: String, default: '' },
      verifiedAt: { type: String, default: '' },
      verifiedBy: { type: String, default: '' },
      rejectionReason: { type: String, default: '' },
    },
    orderStatus: {
      type: String,
      enum: [
        'New Order',
        'Payment Pending',
        'Payment Verified',
        'Preparing Chocolate',
        'Order Ready',
        'Dispatched',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
      ],
      default: 'Payment Pending',
    },
    dispatch: { type: DispatchInfoSchema, default: undefined },
    cancellationRequest: { type: CancellationRequestSchema, default: undefined },
    clientRequestId: { type: String, default: '', index: true },
    history: { type: [HistoryEntrySchema], default: [] },
    emailLogs: { type: [EmailLogSchema], default: [] },
    customerNotifications: { type: [CustomerNotificationEmbeddedSchema], default: [] },
  },
  { timestamps: true }
);

const PaymentLedgerSchema = new Schema(
  {
    orderId: { type: String, required: true, unique: true },
    utrNumber: { type: String, required: true },
    paymentReference: { type: String, default: '' },
    upiIdUsed: { type: String, default: '' },
    amountInr: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Rejected', 'Refunded'],
      default: 'Pending Verification',
    },
    proofFilename: { type: String, required: true },
    proofStorage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    verifiedAt: { type: String, default: '' },
    verifiedBy: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
  },
  { timestamps: true }
);

const OrderStatusHistorySchema = new Schema(
  {
    orderId: { type: String, required: true, index: true },
    status: { type: String, required: true },
    type: {
      type: String,
      enum: ['order', 'payment', 'dispatch', 'cancellation', 'notification'],
      required: true,
    },
    note: { type: String, default: '' },
    changedBy: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  { timestamps: true }
);

const AdminNotificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ['order', 'payment', 'resubmission', 'contact', 'cancellation', 'system'],
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    orderId: { type: String, default: '' },
    messageId: { type: String, default: '' },
    customerName: { type: String, default: '' },
    utrNumber: { type: String, default: '' },
    amountInr: { type: Number, default: 0 },
    paymentStatus: { type: String, default: '' },
    productSummary: { type: String, default: '' },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: String, default: '' },
    createdAt: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

const CustomerNotificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    orderId: { type: String, default: '', index: true },
    customerName: { type: String, required: true },
    recipient: { type: String, required: true },
    channel: { type: String, enum: ['email', 'sms', 'whatsapp'], required: true },
    event: { type: String, required: true },
    subject: { type: String, default: '' },
    body: { type: String, default: '' },
    sent: { type: Boolean, required: true },
    providerId: { type: String, default: '' },
    error: { type: String, default: '' },
    timestamp: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

const AuditLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    actor: { type: String, required: true },
    action: { type: String, required: true },
    targetType: {
      type: String,
      enum: ['order', 'payment', 'contact', 'product', 'settings', 'auth', 'notification'],
      required: true,
    },
    targetId: { type: String, required: true },
    details: { type: String, default: '' },
    timestamp: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

const SiteSettingsSchema = new Schema(
  {
    key: { type: String, default: 'global', unique: true },
    brandName: { type: String, default: 'CacaoBloom' },
    tagline: { type: String, default: 'Bites. Big Happiness!' },
    supportEmail: { type: String, default: 'cacaobloom2026@gmail.com' },
    deliveryChargeInr: { type: Number, default: 50 },
    logoUrl: { type: String, default: null },
    upiQrUrl: { type: String, default: '/assets/aistudio/qr_code_7ffb4b5b.jpeg' },
    upiIdDisplay: { type: String, default: 'e.vibitha@ptyes' },
    merchantNameDisplay: { type: String, default: 'Vibitha Sri Yazhine E' },
    announcementText: {
      type: String,
      default: 'Handcrafted fresh daily · 5 pieces per pack · Flat ₹50 delivery',
    },
    customerNotificationChannel: {
      type: String,
      enum: ['email', 'sms', 'whatsapp', 'all_configured'],
      default: 'all_configured',
    },
    estimatedDeliveryText: {
      type: String,
      default: 'Freshly prepared within 24 hours · Delivered in 1–3 business days',
    },
  },
  { timestamps: true }
);

const ContactReplySchema = new Schema(
  {
    body: { type: String, required: true },
    sent: { type: Boolean, required: true },
    channel: { type: String, enum: ['email'], default: 'email' },
    error: { type: String, default: '' },
    providerId: { type: String, default: '' },
    sentBy: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  { _id: false }
);

const ContactMessageSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    mobile: { type: String, default: '' },
    subject: { type: String, default: 'General Inquiry' },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: String, default: '' },
    archived: { type: Boolean, default: false, index: true },
    archivedAt: { type: String, default: '' },
    replies: { type: [ContactReplySchema], default: [] },
  },
  { timestamps: true }
);

const EmailDispatchLogSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        'customer_confirmation',
        'payment_update',
        'status_update',
        'order_ready',
        'dispatch_update',
        'delivered_update',
        'contact_reply',
      ],
      required: true,
    },
    recipient: { type: String, required: true },
    subject: { type: String, required: true },
    sent: { type: Boolean, required: true },
    providerId: { type: String, default: '' },
    error: { type: String, default: '' },
    referenceId: { type: String, default: '' },
    timestamp: { type: String, required: true },
  },
  { timestamps: true }
);

export const AdminModel = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
export const ProductModel = mongoose.models.Product || mongoose.model('Product', ProductSchema);
export const CustomerModel = mongoose.models.Customer || mongoose.model('Customer', CustomerSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', OrderSchema);
export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', PaymentLedgerSchema);
export const OrderStatusHistoryModel =
  mongoose.models.OrderStatusHistory ||
  mongoose.model('OrderStatusHistory', OrderStatusHistorySchema);
export const AdminNotificationModel =
  mongoose.models.AdminNotification ||
  mongoose.model('AdminNotification', AdminNotificationSchema);
export const CustomerNotificationModel =
  mongoose.models.CustomerNotification ||
  mongoose.model('CustomerNotification', CustomerNotificationSchema);
export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);
export const SiteSettingsModel =
  mongoose.models.SiteSettings || mongoose.model('SiteSettings', SiteSettingsSchema);
export const ContactMessageModel =
  mongoose.models.ContactMessage || mongoose.model('ContactMessage', ContactMessageSchema);
export const EmailDispatchLogModel =
  mongoose.models.EmailDispatchLog || mongoose.model('EmailDispatchLog', EmailDispatchLogSchema);
