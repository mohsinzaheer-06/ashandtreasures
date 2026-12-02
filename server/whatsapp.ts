import crypto from 'crypto';
import type { Order, PaymentMethod, WhatsAppLog } from '../src/types.ts';
import { getDb, saveDb } from './store.ts';

function formatPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'cod':
      return 'Cash on Delivery';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'jazzcash':
      return 'JazzCash';
    case 'easypaisa':
      return 'Easypaisa';
    case 'online_gateway':
      return 'Online Payment Gateway';
    default:
      return method;
  }
}

function formatPaymentStatusLabel(status: Order['paymentStatus']): string {
  switch (status) {
    case 'paid':
      return 'Paid (Verified)';
    case 'awaiting_verification':
      return 'Awaiting Verification';
    case 'failed':
      return 'Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return 'Pending';
  }
}

export function formatWhatsAppOrderMessage(order: Order): string {
  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. Product: ${item.name} (${item.selectedSize}, ${item.selectedColor})\n   Quantity: ${item.quantity}\n   Price: Rs. ${item.lineTotal.toLocaleString('en-PK')}`
    )
    .join('\n');

  const shippingLabel =
    order.shippingFee === 0 ? 'Free' : `Rs. ${order.shippingFee.toLocaleString('en-PK')}`;

  const orderDate = new Date(order.createdAt).toLocaleString('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Karachi',
  });

  const discountLine =
    order.discountAmount > 0
      ? `Discount (${order.discountCode || 'Code'}): -Rs. ${order.discountAmount.toLocaleString('en-PK')}\n`
      : '';

  return [
    'ASH & TREASURES – NEW ORDER',
    '',
    `Order ID: #${order.orderNumber}`,
    '',
    'Customer Details:',
    `Name: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `WhatsApp: ${order.customer.whatsapp}`,
    `Address: ${order.customer.address}`,
    `City: ${order.customer.city}, ${order.customer.province}`,
    order.customer.orderNotes ? `Notes: ${order.customer.orderNotes}` : null,
    '',
    'Order Details:',
    itemLines,
    '',
    `Subtotal: Rs. ${order.subtotal.toLocaleString('en-PK')}`,
    discountLine ? discountLine.trimEnd() : null,
    `Shipping: ${shippingLabel}`,
    `Total: Rs. ${order.total.toLocaleString('en-PK')}`,
    '',
    `Payment Method: ${formatPaymentMethodLabel(order.paymentMethod)}`,
    `Payment Status: ${formatPaymentStatusLabel(order.paymentStatus)}`,
    '',
    `Order Date: ${orderDate}`,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

function normalizeWhatsAppPhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export async function dispatchWhatsAppNotification(
  order: Order,
  existingLogId?: string
): Promise<WhatsAppLog> {
  const db = getDb();
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const graphVersion = process.env.WHATSAPP_GRAPH_VERSION?.trim() || 'v21.0';
  const businessRecipient = normalizeWhatsAppPhone(
    process.env.WHATSAPP_BUSINESS_NUMBER?.trim() || db.settings.whatsappBusinessNumber
  );

  const messageBody = formatWhatsAppOrderMessage(order);
  const now = new Date().toISOString();

  let logEntry: WhatsAppLog | undefined = existingLogId
    ? db.whatsappLogs.find((l) => l.id === existingLogId)
    : undefined;

  if (!logEntry) {
    logEntry = {
      id: `walog-${crypto.randomUUID().slice(0, 8)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      recipientNumber: businessRecipient,
      messageBody,
      status: 'unconfigured',
      attempts: 0,
      createdAt: now,
      lastAttemptAt: now,
    };
    db.whatsappLogs.unshift(logEntry);
  }

  logEntry.attempts += 1;
  logEntry.lastAttemptAt = now;
  logEntry.recipientNumber = businessRecipient;
  logEntry.messageBody = messageBody;

  if (!token || !phoneNumberId || !businessRecipient) {
    logEntry.status = 'unconfigured';
    logEntry.errorMessage =
      'WhatsApp Cloud API credentials (WHATSAPP_CLOUD_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not set in server environment variables. Message logged for retry once configured.';
    const targetOrder = db.orders.find((o) => o.id === order.id);
    if (targetOrder) {
      targetOrder.whatsappNotificationStatus = 'unconfigured';
      targetOrder.updatedAt = now;
    }
    saveDb(db);
    return logEntry;
  }

  try {
    const endpoint = `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: businessRecipient,
        type: 'text',
        text: {
          preview_url: false,
          body: messageBody,
        },
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    logEntry.httpStatus = response.status;

    if (response.ok && data.messages?.[0]?.id) {
      logEntry.status = 'sent';
      logEntry.providerMessageId = data.messages[0].id;
      logEntry.errorMessage = undefined;
      const targetOrder = db.orders.find((o) => o.id === order.id);
      if (targetOrder) {
        targetOrder.whatsappNotificationStatus = 'sent';
        targetOrder.updatedAt = now;
      }
    } else {
      logEntry.status = 'failed';
      logEntry.errorMessage =
        data.error?.message || `Meta Graph API returned HTTP ${response.status}`;
      const targetOrder = db.orders.find((o) => o.id === order.id);
      if (targetOrder) {
        targetOrder.whatsappNotificationStatus = 'failed';
        targetOrder.updatedAt = now;
      }
    }
  } catch (err) {
    logEntry.status = 'failed';
    logEntry.errorMessage =
      err instanceof Error ? err.message : 'Network error calling WhatsApp Cloud API';
    const targetOrder = db.orders.find((o) => o.id === order.id);
    if (targetOrder) {
      targetOrder.whatsappNotificationStatus = 'failed';
      targetOrder.updatedAt = now;
    }
  }

  saveDb(db);
  return logEntry;
}
