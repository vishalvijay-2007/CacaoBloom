import type {
  CustomerNotificationRecord,
  EmailDispatchLog,
  OrderRecord,
} from '../src/shared/types.ts';

export type CustomerOrderEvent =
  | 'order_received'
  | 'payment_verified'
  | 'payment_rejected'
  | 'payment_refunded'
  | 'order_ready'
  | 'dispatched'
  | 'out_for_delivery'
  | 'delivered'
  | 'status_update'
  | 'cancellation_update';

export const ADMIN_ONLY_NOTIFICATION_SUMMARY =
  'Admin-only mode: External Email, SMS, and WhatsApp notifications are disabled.';

/**
 * External notification channels (Email/Resend, Twilio SMS, WhatsApp Business API)
 * are permanently disabled. This function performs zero outbound requests and logs
 * no external delivery attempts. All business events are routed strictly to the
 * private Admin Website Notification Center.
 */
export async function dispatchCustomerOrderNotification(_params: {
  order: OrderRecord;
  event: CustomerOrderEvent;
  headline: string;
  note?: string;
}): Promise<{
  records: CustomerNotificationRecord[];
  emailLogs: EmailDispatchLog[];
  anySent: boolean;
  summary: string;
}> {
  return {
    records: [],
    emailLogs: [],
    anySent: false,
    summary: ADMIN_ONLY_NOTIFICATION_SUMMARY,
  };
}
