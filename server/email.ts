import type { EmailDispatchLog, OrderRecord } from '../src/shared/types.ts';

const DISABLED_MESSAGE =
  'External email notifications are disabled. All business notifications appear in the private Admin Website only.';

function buildDisabledLog(
  type: EmailDispatchLog['type'],
  to: string,
  subject: string,
  referenceId?: string
): EmailDispatchLog {
  return {
    type,
    recipient: to.trim().toLowerCase(),
    subject,
    sent: false,
    error: DISABLED_MESSAGE,
    referenceId,
    timestamp: new Date().toISOString(),
  };
}

/**
 * External email sending (Resend / SMTP / any provider) is completely disabled.
 * All helpers immediately return sent: false with zero outbound network calls.
 */
export async function sendCustomerOrderConfirmation(
  order: OrderRecord
): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'customer_confirmation',
    order.email,
    `CacaoBloom – Order ${order.orderId}`,
    order.orderId
  );
}

export async function sendPaymentStatusEmail(
  order: OrderRecord,
  headline: string,
  _note: string
): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'payment_update',
    order.email,
    `CacaoBloom – Payment Update (${order.orderId}): ${headline}`,
    order.orderId
  );
}

export async function sendOrderReadyEmail(order: OrderRecord): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'order_ready',
    order.email,
    `CacaoBloom – Order ${order.orderId} Ready`,
    order.orderId
  );
}

export async function sendOrderDispatchEmail(order: OrderRecord): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'dispatch_update',
    order.email,
    `CacaoBloom – Order ${order.orderId} Dispatched`,
    order.orderId
  );
}

export async function sendOrderDeliveredEmail(order: OrderRecord): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'delivered_update',
    order.email,
    `CacaoBloom – Order ${order.orderId} Delivered`,
    order.orderId
  );
}

export async function sendOrderStatusUpdateEmail(
  order: OrderRecord,
  headline: string,
  _note: string
): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'status_update',
    order.email,
    `CacaoBloom – Update on Order ${order.orderId}: ${headline}`,
    order.orderId
  );
}

export async function sendCustomerContactReplyEmail(params: {
  messageId: string;
  customerName: string;
  customerEmail: string;
  originalSubject: string;
  replyBody: string;
}): Promise<EmailDispatchLog> {
  return buildDisabledLog(
    'contact_reply',
    params.customerEmail,
    `Re: ${params.originalSubject} – CacaoBloom`,
    params.messageId
  );
}
