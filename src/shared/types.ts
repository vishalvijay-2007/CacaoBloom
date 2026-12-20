export type ChocolateType = 'Dark Chocolate' | 'White Chocolate';

export type PaymentStatus =
  | 'Pending Verification'
  | 'Verified'
  | 'Rejected'
  | 'Refunded';

export type OrderStatus =
  | 'New Order'
  | 'Payment Pending'
  | 'Payment Verified'
  | 'Preparing Chocolate'
  | 'Order Ready'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type NotificationChannel = 'email' | 'sms' | 'whatsapp';

export type NotificationChannelPreference =
  | 'email'
  | 'sms'
  | 'whatsapp'
  | 'all_configured';

export type AdminNotificationCategory =
  | 'order'
  | 'payment'
  | 'resubmission'
  | 'contact'
  | 'cancellation'
  | 'system';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceInr: number;
  piecesPerPack: number;
  category: 'Fruit Dipped' | 'Crunch & Nut' | 'Signature';
  imageUrl: string;
  visualKey?: 'strawberry' | 'grapes' | 'apple' | 'pomegranate' | 'nutty' | 'orange' | 'banana';
  available: boolean;
  chocolateOptions: ChocolateType[];
  featured: boolean;
  archived?: boolean;
  tastingNotes?: string;
  allergens?: string;
  shelfLife?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  chocolateType: ChocolateType;
  quantity: number;
}

export interface DeliveryAddress {
  houseNumber: string;
  streetName: string;
  area: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  deliveryInstructions?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  chocolateType: ChocolateType;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
  piecesPerPack: number;
  imageUrl?: string;
  visualKey?: Product['visualKey'];
}

export interface OrderStatusHistoryEntry {
  status: string;
  type: 'order' | 'payment' | 'dispatch' | 'cancellation' | 'notification';
  note: string;
  changedBy: string;
  timestamp: string;
}

export interface EmailDispatchLog {
  type:
    | 'customer_confirmation'
    | 'payment_update'
    | 'status_update'
    | 'order_ready'
    | 'dispatch_update'
    | 'delivered_update'
    | 'contact_reply';
  recipient: string;
  subject: string;
  sent: boolean;
  providerId?: string;
  error?: string;
  referenceId?: string;
  timestamp: string;
}

export interface CustomerNotificationRecord {
  id: string;
  orderId?: string;
  customerName: string;
  recipient: string;
  channel: NotificationChannel;
  event:
    | 'order_received'
    | 'payment_verified'
    | 'payment_rejected'
    | 'payment_refunded'
    | 'order_ready'
    | 'dispatched'
    | 'out_for_delivery'
    | 'delivered'
    | 'status_update'
    | 'contact_reply'
    | 'cancellation_update';
  subject: string;
  body: string;
  sent: boolean;
  providerId?: string;
  error?: string;
  timestamp: string;
}

export interface AdminNotificationRecord {
  id: string;
  category: AdminNotificationCategory;
  title: string;
  message: string;
  orderId?: string;
  messageId?: string;
  customerName?: string;
  utrNumber?: string;
  amountInr?: number;
  paymentStatus?: PaymentStatus;
  productSummary?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  targetType: 'order' | 'payment' | 'contact' | 'product' | 'settings' | 'auth' | 'notification';
  targetId: string;
  details: string;
  timestamp: string;
}

export interface OrderDispatchInfo {
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
  readyAt?: string;
  dispatchedAt?: string;
  outForDeliveryAt?: string;
  deliveredAt?: string;
}

export interface CancellationRequestInfo {
  reason: string;
  requestedAt: string;
  status: 'Pending' | 'Approved' | 'Declined';
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
}

export interface OrderRecord {
  orderId: string;
  customerId: string;
  customerName: string;
  email: string;
  mobile: string;
  address: DeliveryAddress;
  items: OrderItemSnapshot[];
  subtotalInr: number;
  deliveryChargeInr: number;
  grandTotalInr: number;
  amountInWords: string;
  payment: {
    method: 'UPI QR';
    status: PaymentStatus;
    utrNumber: string;
    paymentReference?: string;
    upiIdUsed?: string;
    expectedAmountInr?: number;
    proofUrl: string;
    proofFilename: string;
    proofMimeType: string;
    proofStorage: 'cloudinary' | 'local';
    submittedAt?: string;
    verifiedAt?: string;
    verifiedBy?: string;
    rejectionReason?: string;
  };
  orderStatus: OrderStatus;
  dispatch?: OrderDispatchInfo;
  cancellationRequest?: CancellationRequestInfo;
  clientRequestId?: string;
  history: OrderStatusHistoryEntry[];
  emailLogs: EmailDispatchLog[];
  customerNotifications: CustomerNotificationRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface DynamicQrQuote {
  items: OrderItemSnapshot[];
  subtotalInr: number;
  deliveryChargeInr: number;
  grandTotalInr: number;
  amountFormatted: string;
  amountInWords: string;
  paymentReference: string;
  upiId: string;
  merchantName: string;
  upiUri: string;
  qrDataUrl: string;
  originalQrUrl: string | null;
  generatedAt: string;
}

export interface PublicOrderSummary {
  orderId: string;
  customerName: string;
  emailMasked: string;
  mobileMasked: string;
  address: DeliveryAddress;
  items: OrderItemSnapshot[];
  subtotalInr: number;
  deliveryChargeInr: number;
  grandTotalInr: number;
  amountInWords: string;
  paymentStatus: PaymentStatus;
  utrNumber: string;
  paymentReference?: string;
  rejectionReason?: string;
  orderStatus: OrderStatus;
  dispatch?: OrderDispatchInfo;
  cancellationRequest?: {
    reason: string;
    requestedAt: string;
    status: 'Pending' | 'Approved' | 'Declined';
    resolutionNote?: string;
  };
  history: Array<{
    status: string;
    type: OrderStatusHistoryEntry['type'];
    note: string;
    timestamp: string;
  }>;
  emailStatus?: {
    customerConfirmationSent: boolean;
    ownerNotificationSent?: boolean;
    ownerNotificationsDisabled?: boolean;
    customerError?: string;
    message?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ContactReplyRecord {
  body: string;
  sent: boolean;
  channel: 'email';
  error?: string;
  providerId?: string;
  sentBy: string;
  timestamp: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  mobile: string;
  subject: string;
  message: string;
  isRead: boolean;
  readAt?: string;
  archived?: boolean;
  archivedAt?: string;
  replies?: ContactReplyRecord[];
  createdAt: string;
}

export interface AdminNotificationCounts {
  pendingPaymentOrders: number;
  unreadMessages: number;
  unreadNotifications: number;
  pendingCancellations: number;
  totalOrders: number;
}

export type AdminRealtimeEvent =
  | {
      type: 'auth:ok';
      counts: AdminNotificationCounts;
    }
  | {
      type: 'notification:created';
      notification: AdminNotificationRecord;
      counts: AdminNotificationCounts;
    }
  | {
      type: 'order:created';
      orderId: string;
      order: OrderRecord;
      counts: AdminNotificationCounts;
    }
  | {
      type: 'order:updated';
      orderId: string;
      order: OrderRecord;
      isResubmission?: boolean;
      counts: AdminNotificationCounts;
    }
  | {
      type: 'contact:created';
      messageId: string;
      message: ContactMessageRecord;
      counts: AdminNotificationCounts;
    }
  | {
      type: 'contact:updated';
      messageId: string;
      isRead: boolean;
      archived?: boolean;
      readAt?: string;
      counts: AdminNotificationCounts;
    }
  | {
      type: 'contact:deleted';
      messageId: string;
      counts: AdminNotificationCounts;
    }
  | {
      type: 'counts:updated';
      counts: AdminNotificationCounts;
    };

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  mobile: string;
  addresses: DeliveryAddress[];
  totalOrders: number;
  totalSpentVerifiedInr: number;
  lastOrderAt: string;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  deliveryChargeInr: number;
  logoUrl: string | null;
  upiQrUrl: string | null;
  upiIdDisplay: string;
  merchantNameDisplay: string;
  announcementText: string;
  customerNotificationChannel: NotificationChannelPreference;
  estimatedDeliveryText: string;
  updatedAt: string;
}

export interface ChannelStatusInfo {
  configured: boolean;
  label: string;
  detail: string;
}

export interface IntegrationStatus {
  database: 'mongodb' | 'local_file';
  email: 'resend_configured' | 'not_configured' | 'disabled';
  sms: 'twilio_configured' | 'not_configured' | 'disabled';
  whatsapp: 'whatsapp_configured' | 'not_configured' | 'disabled';
  storage: 'cloudinary_configured' | 'local_disk';
  authMode: 'env' | 'claimed' | 'needs_setup';
  ownerEmailDisabled: true;
  externalNotificationsDisabled: true;
  channels: {
    email: ChannelStatusInfo;
    sms: ChannelStatusInfo;
    whatsapp: ChannelStatusInfo;
  };
}

export interface DashboardStats {
  totalOrders: number;
  totalPaidOrders: number;
  newOrders: number;
  paymentPendingOrders: number;
  paymentVerifiedOrders: number;
  preparingOrders: number;
  readyOrders: number;
  dispatchedOrders: number;
  outForDeliveryOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  pendingPaymentVerification: number;
  rejectedPayments: number;
  pendingCancellations: number;
  unreadNotifications: number;
  verifiedRevenueInr: number;
  totalCustomers: number;
  unreadMessages: number;
  totalContactMessages: number;
  darkChocolateUnits: number;
  darkChocolateRevenueInr: number;
  whiteChocolateUnits: number;
  whiteChocolateRevenueInr: number;
  bestSellingProducts: Array<{
    productId: string;
    name: string;
    unitsSold: number;
    revenueInr: number;
    darkUnits: number;
    whiteUnits: number;
  }>;
  dailySales: Array<{
    date: string;
    orders: number;
    revenueInr: number;
  }>;
  monthlySales: Array<{
    month: string;
    orders: number;
    revenueInr: number;
  }>;
  recentOrders: OrderRecord[];
  integrations: IntegrationStatus;
}
