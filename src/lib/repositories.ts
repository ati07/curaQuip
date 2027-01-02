/**
 * Server-side data-access layer (Prisma). Each repository mirrors the method
 * surface of the old localStorage services in src/services, but reads/writes
 * PostgreSQL. Every record returns the exact domain shape stored in the `data`
 * jsonb column, so API responses match src/types verbatim.
 *
 * Records created here default to `isMockData: false` — only the seed script
 * sets it true. See docs/PROGRESS.md.
 */
import 'server-only';
import { prisma } from '@/lib/prisma';
import type {
  Product,
  Category,
  Order,
  RentalRecord,
  Customer,
  BlogPost,
  FAQItem,
  Banner,
  Enquiry,
  Coupon,
  SiteSettings,
  RepairRequest,
  RepairServicePackage,
  RepairStatus,
  RepairTrackingInfo,
  CartItem,
  Review,
  AdminNotification,
  CallbackRequest,
  MarqueeItem,
  RepairGalleryItem,
  FollowUpRecord,
  FollowUpStatus,
} from '@/types';
import type { Prisma } from '@prisma/client';

// jsonb round-trips lose `undefined`; also satisfies Prisma's InputJsonValue.
const json = (o: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(o));
const today = () => new Date().toISOString().split('T')[0];

// ---------------- PRODUCTS ----------------
export const productRepo = {
  async getAll(): Promise<Product[]> {
    const rows = await prisma.product.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as Product);
  },

  async getBrands(): Promise<string[]> {
    const rows = await prisma.product.findMany({
      where: { status: 'published', brand: { not: undefined } },
      select: { brand: true },
      distinct: ['brand'],
      orderBy: { brand: 'asc' },
    });
    return rows.map((r) => r.brand as string).filter(Boolean);
  },

  async getById(id: string): Promise<Product | null> {
    const row = await prisma.product.findUnique({ where: { id } });
    return row ? (row.data as unknown as Product) : null;
  },

  async create(input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const product: Product = {
      ...(input as Product),
      id: `prod-${Date.now()}`,
      createdAt: today(),
      updatedAt: today(),
    };
    await prisma.product.create({
      data: {
        id: product.id,
        slug: product.slug,
        sku: product.sku,
        categoryId: product.categoryId,
        type: product.type,
        status: product.status,
        brand: product.brand,
        featured: !!product.featured,
        bestSeller: !!product.bestSeller,
        rating: product.rating ?? 0,
        isMockData: false,
        data: json(product),
      },
    });
    return product;
  },

  async update(id: string, updates: Partial<Product>): Promise<Product | null> {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: Product = {
      ...(existing.data as unknown as Product),
      ...updates,
      updatedAt: today(),
    };
    await prisma.product.update({
      where: { id },
      data: {
        slug: merged.slug,
        sku: merged.sku,
        categoryId: merged.categoryId,
        type: merged.type,
        status: merged.status,
        brand: merged.brand,
        featured: !!merged.featured,
        bestSeller: !!merged.bestSeller,
        rating: merged.rating ?? 0,
        data: json(merged),
      },
    });
    return merged;
  },

  /**
   * Append a customer review and recompute the aggregate rating + count.
   * The review's identity (author) is set server-side from the session — the
   * caller only supplies rating + comment — so clients can't spoof authorship.
   */
  async addReview(
    id: string,
    review: { author: string; rating: number; comment: string; verifiedPurchase?: boolean }
  ): Promise<Product | null> {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return null;
    const product = existing.data as unknown as Product;

    const newReview: Review = {
      id: `rev-${Date.now()}`,
      author: review.author,
      userName: review.author,
      rating: review.rating,
      date: today(),
      comment: review.comment,
      verifiedPurchase: review.verifiedPurchase ?? false,
      verifiedBuyer: review.verifiedPurchase ?? false,
    };

    const reviews = [newReview, ...(product.reviews ?? [])];
    const rating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length;
    const merged: Product = {
      ...product,
      reviews,
      reviewsCount: reviews.length,
      rating: Math.round(rating * 10) / 10,
      updatedAt: today(),
    };

    await prisma.product.update({
      where: { id },
      data: { rating: merged.rating, data: json(merged) },
    });
    return merged;
  },

  async getBySlug(slug: string): Promise<Product | null> {
    const row = await prisma.product.findUnique({ where: { slug } });
    return row ? (row.data as unknown as Product) : null;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.product.delete({ where: { id } }).catch(() => null);
    return true;
  },

  async duplicate(id: string): Promise<Product | null> {
    const product = await this.getById(id);
    if (!product) return null;
    const cloned = {
      ...product,
      name: `${product.name} (Copy)`,
      slug: `${product.slug}-copy-${Date.now().toString().slice(-4)}`,
      sku: `${product.sku}-CPY`,
      status: 'draft' as const,
    };
    delete (cloned as Partial<Product>).id;
    delete (cloned as Partial<Product>).createdAt;
    delete (cloned as Partial<Product>).updatedAt;
    return this.create(cloned);
  },
};

// ---------------- CATEGORIES ----------------
export const categoryRepo = {
  async getAll(): Promise<Category[]> {
    const [rows, products] = await Promise.all([
      prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.product.findMany({ select: { categoryId: true } }),
    ]);
    return rows.map((r) => {
      const c = r.data as unknown as Category;
      return { ...c, productCount: products.filter((p) => p.categoryId === c.id).length };
    });
  },

  async create(input: Omit<Category, 'id'>): Promise<Category> {
    const category: Category = { ...(input as Category), id: `cat-${Date.now()}` };
    await prisma.category.create({
      data: {
        id: category.id,
        slug: category.slug,
        parentId: category.parentId ?? null,
        sortOrder: category.sortOrder ?? 0,
        isActive: category.isActive ?? true,
        isMockData: false,
        data: json(category),
      },
    });
    return category;
  },

  async update(id: string, updates: Partial<Category>): Promise<Category | null> {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: Category = { ...(existing.data as unknown as Category), ...updates };
    await prisma.category.update({
      where: { id },
      data: {
        slug: merged.slug,
        parentId: merged.parentId ?? null,
        sortOrder: merged.sortOrder ?? 0,
        isActive: merged.isActive ?? true,
        data: json(merged),
      },
    });
    return merged;
  },

  async getBySlug(slug: string): Promise<Category | null> {
    const row = await prisma.category.findUnique({ where: { slug } });
    if (!row) return null;
    const c = row.data as unknown as Category;
    const products = await prisma.product.findMany({ select: { categoryId: true } });
    return { ...c, productCount: products.filter((p) => p.categoryId === c.id).length };
  },

  async delete(id: string): Promise<boolean> {
    await prisma.category.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

// ---------------- ORDERS ----------------
export const orderRepo = {
  async getAll(): Promise<Order[]> {
    const rows = await prisma.order.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as Order);
  },

  /** Orders placed by a given email (case-insensitive) — scopes the account page. */
  async getByEmail(email: string): Promise<Order[]> {
    const target = email.trim().toLowerCase();
    const all = await this.getAll();
    return all.filter((o) => o.customerEmail?.trim().toLowerCase() === target);
  },

  /** Orders by phone — fallback for OTP-only accounts that have no email. */
  async getByPhone(phone: string): Promise<Order[]> {
    const target = phone.replace(/\D/g, '').slice(-10);
    if (!target) return [];
    const all = await this.getAll();
    return all.filter((o) => (o.customerPhone ?? '').replace(/\D/g, '').slice(-10) === target);
  },

  async getById(id: string): Promise<Order | null> {
    const row = await prisma.order.findUnique({ where: { id } });
    return row ? (row.data as unknown as Order) : null;
  },

  async create(
    input: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt' | 'deliveryTimeline'>
  ): Promise<Order> {
    const now = new Date().toISOString();
    const order: Order = {
      ...(input as Order),
      id: `ord-${Date.now()}`,
      orderNumber: `CQ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: now,
      updatedAt: now,
      deliveryTimeline: [
        {
          status: 'Confirmed',
          timestamp: new Date().toLocaleString(),
          description: 'Order placed successfully and payment authorized.',
        },
      ],
    };
    await prisma.order.create({
      data: {
        id: order.id,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        status: order.status,
        paymentStatus: String(order.paymentStatus),
        isMockData: false,
        data: json(order),
      },
    });

    // Auto-create a rental record if the order contains a rental item.
    const rentalItem = order.items.find((i) => i.orderType === 'rent');
    if (rentalItem) {
      const startDate = order.rentalStartDate || today();
      const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      await rentalRepo.create({
        orderId: order.id,
        customerId: order.customerId,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        productId: rentalItem.productId,
        productName: rentalItem.productName,
        productImage: rentalItem.productImage,
        startDate,
        endDate,
        duration: rentalItem.rentalDuration || 'monthly',
        monthlyAmount: rentalItem.unitPrice,
        totalAmount: rentalItem.totalPrice,
        securityDeposit: 0,
        status: 'Upcoming',
        deliveryAddress: `${order.shippingAddress.addressLine1}, ${order.shippingAddress.city}`,
        notes: order.notes,
      });
    }
    return order;
  },

  async updateStatus(id: string, status: Order['status'], note?: string): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    order.deliveryTimeline = [
      ...order.deliveryTimeline,
      { status, timestamp: new Date().toLocaleString(), description: note || `Status updated to ${status}.` },
    ];
    await prisma.order.update({ where: { id }, data: { status, data: json(order) } });
    return order;
  },

  async update(id: string, updates: Partial<Order>): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: Order = {
      ...(existing.data as unknown as Order),
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await prisma.order.update({ where: { id }, data: { status: merged.status, data: json(merged) } });
    return merged;
  },

  /** Attach a created Razorpay order id to our order (before checkout). */
  async attachRazorpayOrder(id: string, razorpayOrderId: string): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    order.razorpayOrderId = razorpayOrderId;
    order.updatedAt = new Date().toISOString();
    await prisma.order.update({ where: { id }, data: { data: json(order) } });
    return order;
  },

  /**
   * Mark an order paid after a verified Razorpay payment. Idempotent: if the
   * order is already marked Paid it is returned unchanged. `expectedRazorpayOrderId`
   * guards against settling an order against a mismatched Razorpay order.
   */
  async markPaid(
    id: string,
    payment: { razorpayPaymentId: string; expectedRazorpayOrderId?: string }
  ): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;

    if (
      payment.expectedRazorpayOrderId &&
      order.razorpayOrderId &&
      order.razorpayOrderId !== payment.expectedRazorpayOrderId
    ) {
      return null;
    }

    if (String(order.paymentStatus).toLowerCase() === 'paid') return order;

    order.paymentStatus = 'Paid';
    order.paymentLinkStatus = 'Paid';
    order.paymentMethod = 'Razorpay' as Order['paymentMethod'];
    order.status = 'Confirmed';
    order.razorpayPaymentId = payment.razorpayPaymentId;
    order.updatedAt = new Date().toISOString();
    order.deliveryTimeline = [
      ...(order.deliveryTimeline || []),
      {
        status: 'Confirmed',
        timestamp: new Date().toLocaleString(),
        description: 'Online payment captured and verified.',
      },
    ];
    await prisma.order.update({
      where: { id },
      data: { status: order.status, paymentStatus: 'Paid', data: json(order) },
    });

    // Fan out order-paid notifications (admin alert + customer receipt). Runs
    // exactly once thanks to the idempotency guard above. Never allowed to throw
    // — a notification failure must not fail an already-settled payment.
    try {
      const { notifyOrderPaid } = await import('@/lib/notifications');
      await notifyOrderPaid(order);
    } catch (err) {
      console.error(`[markPaid] notifyOrderPaid failed for ${order.orderNumber}:`, err);
    }

    return order;
  },

  /** Mark an order's payment failed (e.g. from a webhook). Idempotent. */
  async markPaymentFailed(id: string): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    if (String(order.paymentStatus).toLowerCase() === 'paid') return order; // don't override a capture
    order.paymentStatus = 'failed';
    order.updatedAt = new Date().toISOString();
    await prisma.order.update({
      where: { id },
      data: { paymentStatus: 'failed', data: json(order) },
    });
    return order;
  },

  /** Look up an order by its linked Razorpay order id (used by the webhook). */
  async getByRazorpayOrderId(razorpayOrderId: string): Promise<Order | null> {
    const rows = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
    const match = rows.find((r) => (r.data as unknown as Order).razorpayOrderId === razorpayOrderId);
    return match ? (match.data as unknown as Order) : null;
  },

  /** Look up an order by its admin-generated Razorpay payment link id (used by the webhook). */
  async getByPaymentLinkId(linkId: string): Promise<Order | null> {
    const rows = await prisma.order.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'desc' } });
    const match = rows.find((r) => (r.data as unknown as Order).paymentLinkId === linkId);
    return match ? (match.data as unknown as Order) : null;
  },

  async attachPaymentLink(
    id: string,
    { linkId, url, amount }: { linkId: string; url: string; amount: number }
  ): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    order.paymentLinkId = linkId;
    order.paymentLinkUrl = url;
    order.paymentLinkStatus = 'Link Sent';
    order.updatedAt = new Date().toISOString();
    await prisma.order.update({ where: { id }, data: { data: json(order) } });
    return order;
  },

  async markPaidManual(
    id: string,
    { method, amount, cashCollectedBy }: { method: string; amount: number; cashCollectedBy?: string }
  ): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    if (String(order.paymentStatus).toLowerCase() === 'paid') return order;
    order.paymentStatus = 'Paid';
    order.paymentLinkStatus = 'Paid';
    order.paymentMethod = method as Order['paymentMethod'];
    if (cashCollectedBy) order.cashCollectedBy = cashCollectedBy;
    order.updatedAt = new Date().toISOString();
    await prisma.order.update({ where: { id }, data: { paymentStatus: 'Paid', data: json(order) } });
    return order;
  },

  async markPaymentCancelled(id: string): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    if (String(order.paymentStatus).toLowerCase() === 'paid') return order;
    order.paymentStatus = 'Cancelled';
    order.paymentLinkStatus = 'Cancelled';
    order.updatedAt = new Date().toISOString();
    await prisma.order.update({ where: { id }, data: { paymentStatus: 'Cancelled', data: json(order) } });
    return order;
  },

  async resetPaymentToPending(id: string): Promise<Order | null> {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;
    const order = existing.data as unknown as Order;
    if (String(order.paymentStatus).toLowerCase() === 'paid') return order;
    order.paymentStatus = 'Pending';
    order.paymentLinkStatus = undefined;
    order.updatedAt = new Date().toISOString();
    await prisma.order.update({ where: { id }, data: { paymentStatus: 'Pending', data: json(order) } });
    return order;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.order.update({ where: { id }, data: { isDeleted: true } }).catch(() => null);
    return true;
  },
};

// ---------------- RENTALS ----------------
export const rentalRepo = {
  async getAll(): Promise<RentalRecord[]> {
    const rows = await prisma.rental.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as RentalRecord);
  },

  /** Rentals for a given email (case-insensitive) — scopes the account page. */
  async getByEmail(email: string): Promise<RentalRecord[]> {
    const target = email.trim().toLowerCase();
    const all = await this.getAll();
    return all.filter((r) => r.customerEmail?.trim().toLowerCase() === target);
  },

  /** Rentals by phone — fallback for OTP-only accounts that have no email. */
  async getByPhone(phone: string): Promise<RentalRecord[]> {
    const target = phone.replace(/\D/g, '').slice(-10);
    if (!target) return [];
    const all = await this.getAll();
    return all.filter((r) => (r.customerPhone ?? '').replace(/\D/g, '').slice(-10) === target);
  },

  async getById(id: string): Promise<RentalRecord | null> {
    const row = await prisma.rental.findUnique({ where: { id } });
    return row ? (row.data as unknown as RentalRecord) : null;
  },

  async create(input: Omit<RentalRecord, 'id' | 'rentalId'>): Promise<RentalRecord> {
    const record: RentalRecord = {
      ...(input as RentalRecord),
      id: `rent-${Date.now()}`,
      rentalId: `RNT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    };
    await prisma.rental.create({
      data: {
        id: record.id,
        rentalId: record.rentalId,
        orderId: record.orderId,
        customerId: record.customerId,
        productId: record.productId,
        status: record.status,
        isMockData: false,
        data: json(record),
      },
    });
    return record;
  },

  async updateStatus(id: string, status: RentalRecord['status']): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const record = existing.data as unknown as RentalRecord;
    record.status = status;
    await prisma.rental.update({ where: { id }, data: { status, data: json(record) } });
    return record;
  },

  async extendRental(id: string, monthsToAdd: number): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const r = existing.data as unknown as RentalRecord;
    const currentEnd = new Date(r.endDate);
    currentEnd.setMonth(currentEnd.getMonth() + monthsToAdd);
    const newEndDate = currentEnd.toISOString().split('T')[0];
    const extraAmount = r.monthlyAmount * monthsToAdd;
    r.renewalHistory = r.renewalHistory || [];
    r.renewalHistory.push({
      extendedAt: today(),
      previousEndDate: r.endDate,
      newEndDate,
      additionalAmount: extraAmount,
    });
    r.endDate = newEndDate;
    r.totalAmount += extraAmount;
    r.status = 'Active';
    // Reset payment status so the extension amount shows as pending on the dashboard.
    r.rentalPaymentStatus = 'Pending';
    r.paymentAmount = extraAmount;
    r.paymentMethod = undefined;
    r.paidAt = undefined;
    await prisma.rental.update({ where: { id }, data: { status: r.status, data: json(r) } });
    return r;
  },

  async update(id: string, updates: Partial<RentalRecord>): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: RentalRecord = {
      ...(existing.data as unknown as RentalRecord),
      ...updates,
    };
    await prisma.rental.update({ where: { id }, data: { status: merged.status, data: json(merged) } });
    return merged;
  },

  async attachPaymentLink(
    id: string,
    { linkId, url, amount }: { linkId: string; url: string; amount: number }
  ): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const record = existing.data as unknown as RentalRecord;
    record.razorpayPaymentLinkId = linkId;
    record.paymentLinkUrl = url;
    record.paymentAmount = amount;
    record.rentalPaymentStatus = 'Link Sent';
    await prisma.rental.update({ where: { id }, data: { data: json(record) } });
    return record;
  },

  /** Look up a rental by its Razorpay payment link id (used by the webhook). */
  async getByPaymentLinkId(linkId: string): Promise<RentalRecord | null> {
    const all = await this.getAll();
    return all.find((r) => r.razorpayPaymentLinkId === linkId) ?? null;
  },

  /**
   * Mark a rental paid after a Razorpay payment-link settlement. Idempotent.
   * `expectedLinkId` guards against settling against a mismatched link.
   */
  async markRentalPaid(
    id: string,
    payment: { razorpayPaymentId?: string; expectedLinkId?: string }
  ): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const record = existing.data as unknown as RentalRecord;

    if (
      payment.expectedLinkId &&
      record.razorpayPaymentLinkId &&
      record.razorpayPaymentLinkId !== payment.expectedLinkId
    ) {
      return null;
    }

    if (record.rentalPaymentStatus === 'Paid') return record;

    record.rentalPaymentStatus = 'Paid';
    record.razorpayRentalPaymentId = payment.razorpayPaymentId;
    record.paymentMethod = 'Razorpay';
    record.paidAt = new Date().toISOString();
    await prisma.rental.update({ where: { id }, data: { data: json(record) } });
    return record;
  },

  async markPaidManual(
    id: string,
    { method, amount, cashCollectedBy }: { method: string; amount: number; cashCollectedBy?: string }
  ): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const record = existing.data as unknown as RentalRecord;
    if (record.rentalPaymentStatus === 'Paid') return record;
    record.rentalPaymentStatus = 'Paid';
    record.paymentMethod = method;
    record.paymentAmount = amount;
    record.paidAt = new Date().toISOString();
    if (cashCollectedBy) record.cashCollectedBy = cashCollectedBy;
    await prisma.rental.update({ where: { id }, data: { data: json(record) } });
    return record;
  },

  async markPaymentCancelled(id: string): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const record = existing.data as unknown as RentalRecord;
    if (record.rentalPaymentStatus === 'Paid') return record;
    record.rentalPaymentStatus = 'Cancelled';
    await prisma.rental.update({ where: { id }, data: { data: json(record) } });
    return record;
  },

  async resetPaymentToPending(id: string): Promise<RentalRecord | null> {
    const existing = await prisma.rental.findUnique({ where: { id } });
    if (!existing) return null;
    const record = existing.data as unknown as RentalRecord;
    if (record.rentalPaymentStatus === 'Paid') return record;
    record.rentalPaymentStatus = 'Pending';
    await prisma.rental.update({ where: { id }, data: { data: json(record) } });
    return record;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.rental.update({ where: { id }, data: { isDeleted: true } }).catch(() => null);
    return true;
  },
};

// ---------------- CUSTOMERS ----------------
export const customerRepo = {
  async getAll(): Promise<Customer[]> {
    const rows = await prisma.customer.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as Customer);
  },

  async getById(id: string): Promise<Customer | null> {
    const row = await prisma.customer.findUnique({ where: { id } });
    return row ? (row.data as unknown as Customer) : null;
  },

  async getByEmail(email: string): Promise<Customer | null> {
    const rows = await prisma.customer.findMany({ where: { email: email.toLowerCase() }, take: 1 });
    return rows[0] ? (rows[0].data as unknown as Customer) : null;
  },

  async getByPhone(phone: string): Promise<Customer | null> {
    const rows = await prisma.customer.findMany({ where: { phone }, take: 1 });
    return rows[0] ? (rows[0].data as unknown as Customer) : null;
  },

  async create(input: Customer): Promise<Customer> {
    const emailNorm = input.email?.trim() ? input.email.trim().toLowerCase() : null;
    const phone = input.phone?.trim() || null;
    await prisma.customer.create({
      data: {
        id: input.id,
        email: emailNorm,
        phone,
        status: input.status,
        isMockData: false,
        data: json({ ...input, email: emailNorm ?? input.email }),
        createdAt: new Date(input.createdAt),
      },
    });
    return input;
  },

  async update(id: string, updates: Partial<Customer>): Promise<Customer | null> {
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: Customer = { ...(existing.data as unknown as Customer), ...updates };
    const emailNorm = merged.email?.trim() ? merged.email.trim().toLowerCase() : null;
    const phone = merged.phone?.trim() || null;
    await prisma.customer.update({
      where: { id },
      data: { email: emailNorm, phone, status: merged.status, data: json(merged) },
    });
    return merged;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.customer.update({ where: { id }, data: { isDeleted: true } }).catch(() => null);
    return true;
  },
};

// ---------------- BLOG ----------------
export const blogRepo = {
  async getAll(): Promise<BlogPost[]> {
    const rows = await prisma.blogPost.findMany({ orderBy: { publishedAt: 'desc' } });
    return rows.map((r) => ({ ...(r.data as unknown as BlogPost), id: r.id }));
  },

  async create(input: Omit<BlogPost, 'id' | 'publishedAt'>): Promise<BlogPost> {
    const post: BlogPost = { ...(input as BlogPost), id: `blog-${Date.now()}`, publishedAt: today() };
    await prisma.blogPost.create({
      data: {
        id: post.id,
        slug: post.slug,
        status: post.status,
        isMockData: false,
        data: json(post),
        publishedAt: new Date(post.publishedAt),
      },
    });
    return post;
  },

  async update(id: string, updates: Partial<BlogPost>): Promise<BlogPost | null> {
    const existing = await prisma.blogPost.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: BlogPost = { ...(existing.data as unknown as BlogPost), ...updates, updatedAt: today() };
    await prisma.blogPost.update({
      where: { id },
      data: { slug: merged.slug, status: merged.status, data: json(merged) },
    });
    return merged;
  },

  async getBySlug(slug: string): Promise<BlogPost | null> {
    const row = await prisma.blogPost.findUnique({ where: { slug } });
    return row ? { ...(row.data as unknown as BlogPost), id: row.id } : null;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.blogPost.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

// ---------------- CMS: FAQ / BANNER / ENQUIRY / COUPON / SETTINGS ----------------
export const faqRepo = {
  async getAll(): Promise<FAQItem[]> {
    const rows = await prisma.faq.findMany({ orderBy: { sortOrder: 'asc' } });
    return rows.map((r) => r.data as unknown as FAQItem);
  },
  async save(input: Omit<FAQItem, 'id'>, id?: string): Promise<FAQItem> {
    if (id) {
      const existing = await prisma.faq.findUnique({ where: { id } });
      if (existing) {
        const merged: FAQItem = { ...(existing.data as unknown as FAQItem), ...input, id };
        await prisma.faq.update({
          where: { id },
          data: { category: merged.category, sortOrder: merged.sortOrder ?? 0, isActive: merged.isActive ?? true, data: json(merged) },
        });
        return merged;
      }
    }
    const faq: FAQItem = { ...(input as FAQItem), id: `faq-${Date.now()}` };
    await prisma.faq.create({
      data: { id: faq.id, category: faq.category, sortOrder: faq.sortOrder ?? 0, isActive: faq.isActive ?? true, isMockData: false, data: json(faq) },
    });
    return faq;
  },
  async delete(id: string): Promise<boolean> {
    await prisma.faq.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

export const bannerRepo = {
  async getAll(): Promise<Banner[]> {
    const rows = await prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } });
    return rows.map((r) => r.data as unknown as Banner);
  },
  async save(input: Omit<Banner, 'id'>, id?: string): Promise<Banner> {
    if (id) {
      const existing = await prisma.banner.findUnique({ where: { id } });
      if (existing) {
        const merged: Banner = { ...(existing.data as unknown as Banner), ...input, id };
        await prisma.banner.update({
          where: { id },
          data: { isActive: merged.isActive ?? true, sortOrder: merged.sortOrder ?? 0, data: json(merged) },
        });
        return merged;
      }
    }
    const banner: Banner = { ...(input as Banner), id: `ban-${Date.now()}` };
    await prisma.banner.create({
      data: { id: banner.id, isActive: banner.isActive ?? true, sortOrder: banner.sortOrder ?? 0, isMockData: false, data: json(banner) },
    });
    return banner;
  },
  async delete(id: string): Promise<boolean> {
    await prisma.banner.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

export const marqueeRepo = {
  async getAll(): Promise<MarqueeItem[]> {
    const rows = await prisma.marqueeItem.findMany({ orderBy: { sortOrder: 'asc' } });
    return rows.map((r) => ({ ...(r.data as unknown as MarqueeItem), id: r.id, isActive: r.isActive, sortOrder: r.sortOrder }));
  },
  async getActive(): Promise<MarqueeItem[]> {
    const rows = await prisma.marqueeItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
    return rows.map((r) => ({ ...(r.data as unknown as MarqueeItem), id: r.id, isActive: r.isActive, sortOrder: r.sortOrder }));
  },
  async save(input: Omit<MarqueeItem, 'id'>, id?: string): Promise<MarqueeItem> {
    if (id) {
      const existing = await prisma.marqueeItem.findUnique({ where: { id } });
      if (existing) {
        const merged: MarqueeItem = { ...(existing.data as unknown as MarqueeItem), ...input, id };
        await prisma.marqueeItem.update({
          where: { id },
          data: { isActive: merged.isActive ?? true, sortOrder: merged.sortOrder ?? 0, data: json(merged) },
        });
        return merged;
      }
    }
    const item: MarqueeItem = { ...(input as MarqueeItem), id: `mq-${Date.now()}` };
    await prisma.marqueeItem.create({
      data: { id: item.id, isActive: item.isActive ?? true, sortOrder: item.sortOrder ?? 0, data: json(item) },
    });
    return item;
  },
  async delete(id: string): Promise<boolean> {
    await prisma.marqueeItem.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

export const enquiryRepo = {
  async getAll(): Promise<Enquiry[]> {
    const rows = await prisma.enquiry.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as Enquiry);
  },
  async create(input: Omit<Enquiry, 'id' | 'createdAt' | 'status'>): Promise<Enquiry> {
    const enquiry: Enquiry = { ...(input as Enquiry), id: `enq-${Date.now()}`, status: 'New', createdAt: new Date().toISOString() };
    await prisma.enquiry.create({
      data: { id: enquiry.id, status: enquiry.status, isMockData: false, data: json(enquiry) },
    });
    return enquiry;
  },
  async updateStatus(id: string, status: Enquiry['status']): Promise<Enquiry | null> {
    const existing = await prisma.enquiry.findUnique({ where: { id } });
    if (!existing) return null;
    const enquiry = existing.data as unknown as Enquiry;
    enquiry.status = status;
    await prisma.enquiry.update({ where: { id }, data: { status, data: json(enquiry) } });
    return enquiry;
  },
};

export const couponRepo = {
  async getAll(): Promise<Coupon[]> {
    const rows = await prisma.coupon.findMany();
    return rows.map((r) => r.data as unknown as Coupon);
  },
  async save(input: Omit<Coupon, 'id' | 'usedCount'>, id?: string): Promise<Coupon> {
    if (id) {
      const existing = await prisma.coupon.findUnique({ where: { id } });
      if (existing) {
        const prev = existing.data as unknown as Coupon;
        const merged: Coupon = { ...prev, ...input, id, usedCount: prev.usedCount };
        await prisma.coupon.update({
          where: { id },
          data: { code: merged.code, isActive: merged.isActive ?? true, expiryDate: new Date(merged.expiryDate), data: json(merged) },
        });
        return merged;
      }
    }
    const coupon: Coupon = { ...(input as Coupon), id: `coup-${Date.now()}`, usedCount: 0 };
    await prisma.coupon.create({
      data: { id: coupon.id, code: coupon.code, isActive: coupon.isActive ?? true, expiryDate: new Date(coupon.expiryDate), isMockData: false, data: json(coupon) },
    });
    return coupon;
  },
  async delete(id: string): Promise<boolean> {
    await prisma.coupon.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

export const settingsRepo = {
  async get(): Promise<SiteSettings> {
    const row = await prisma.settings.findUnique({ where: { id: 'site' } });
    return row!.data as unknown as SiteSettings;
  },
  async update(updates: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.get();
    const merged = { ...current, ...updates };
    await prisma.settings.upsert({
      where: { id: 'site' },
      create: { id: 'site', data: json(merged) },
      update: { data: json(merged) },
    });
    return merged;
  },
};

// ---------------- NOTIFICATIONS (admin in-app feed) ----------------
const toNotification = (r: {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  data: unknown;
  createdAt: Date;
}): AdminNotification => ({
  id: r.id,
  type: r.type,
  title: r.title,
  body: r.body,
  link: r.link,
  read: r.read,
  data: (r.data as Record<string, unknown> | null) ?? null,
  createdAt: r.createdAt.toISOString(),
});

export const notificationRepo = {
  /** Create a notification for the admin console. */
  async create(input: {
    type: string;
    title: string;
    body: string;
    link?: string | null;
    data?: Record<string, unknown> | null;
  }): Promise<AdminNotification> {
    const row = await prisma.notification.create({
      data: {
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link ?? null,
        data: input.data ? json(input.data) : undefined,
      },
    });
    return toNotification(row);
  },

  /** Most recent notifications, newest first. */
  async list(limit = 30): Promise<AdminNotification[]> {
    const rows = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toNotification);
  },

  /** Count of unread notifications (for the bell badge). */
  async unreadCount(): Promise<number> {
    return prisma.notification.count({ where: { read: false } });
  },

  /** Mark one notification read. Returns false if it doesn't exist. */
  async markRead(id: string): Promise<boolean> {
    const res = await prisma.notification.updateMany({ where: { id }, data: { read: true } });
    return res.count > 0;
  },

  /** Mark every unread notification read. Returns how many were updated. */
  async markAllRead(): Promise<number> {
    const res = await prisma.notification.updateMany({ where: { read: false }, data: { read: true } });
    return res.count;
  },
};

// ---------------- REPAIRS ----------------
export const repairRepo = {
  async getAll(): Promise<RepairRequest[]> {
    const rows = await prisma.repairRequest.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as RepairRequest);
  },

  /** Repair requests booked by a given email (case-insensitive) — used to scope
   * the account page to the signed-in customer's own tickets. */
  async getByEmail(email: string): Promise<RepairRequest[]> {
    const target = email.trim().toLowerCase();
    const all = await this.getAll();
    return all.filter((r) => r.customerEmail?.trim().toLowerCase() === target);
  },

  /** Repair requests by phone — fallback for OTP-only accounts that have no email. */
  async getByPhone(phone: string): Promise<RepairRequest[]> {
    const target = phone.replace(/\D/g, '').slice(-10);
    if (!target) return [];
    const all = await this.getAll();
    return all.filter((r) => (r.customerPhone ?? '').replace(/\D/g, '').slice(-10) === target);
  },

  /** Public, PII-trimmed lookup for the storefront ticket tracker. */
  async getTrackingByTicket(ticketNumber: string): Promise<RepairTrackingInfo | null> {
    const target = ticketNumber.trim().toUpperCase();
    const rows = await prisma.repairRequest.findMany();
    const match = rows
      .map((r) => r.data as unknown as RepairRequest)
      .find((r) => r.ticketNumber?.toUpperCase() === target);
    if (!match) return null;
    return {
      ticketNumber: match.ticketNumber,
      status: match.status,
      priority: match.priority,
      equipmentType: match.equipmentType,
      brand: match.brand,
      modelOrSerial: match.modelOrSerial,
      issueDescription: match.issueDescription,
      serviceType: match.serviceType,
      assignedTechnician: match.assignedTechnician,
      diagnosticNotes: match.diagnosticNotes,
      estimatedCost: match.estimatedCost,
      finalCost: match.finalCost,
      city: match.city,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt,
    };
  },
  async getById(id: string): Promise<RepairRequest | null> {
    const row = await prisma.repairRequest.findUnique({ where: { id } });
    return row ? (row.data as unknown as RepairRequest) : null;
  },
  async getPackages(): Promise<RepairServicePackage[]> {
    const rows = await prisma.repairPackage.findMany();
    return rows.map((r) => r.data as unknown as RepairServicePackage);
  },
  async create(
    input: Omit<RepairRequest, 'id' | 'ticketNumber' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<RepairRequest> {
    const now = new Date().toISOString();
    const request: RepairRequest = {
      ...(input as RepairRequest),
      id: `rep-${Date.now()}`,
      ticketNumber: `REP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Requested',
      createdAt: now,
      updatedAt: now,
    };
    await prisma.repairRequest.create({
      data: { id: request.id, ticketNumber: request.ticketNumber, status: request.status, isMockData: false, data: json(request) },
    });

    // Fan out repair-booking notifications (in-app bell + admin/customer email).
    // Dynamic import to avoid a circular dependency with the notifications module,
    // and never allowed to throw — a notification failure must not fail a booking.
    try {
      const { notifyRepairBooked } = await import('@/lib/notifications');
      await notifyRepairBooked(request);
    } catch (err) {
      console.error(`[repairRepo.create] notifyRepairBooked failed for ${request.ticketNumber}:`, err);
    }

    return request;
  },
  async update(id: string, updates: Partial<RepairRequest>): Promise<RepairRequest | null> {
    const existing = await prisma.repairRequest.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: RepairRequest = {
      ...(existing.data as unknown as RepairRequest),
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await prisma.repairRequest.update({
      where: { id },
      data: { status: merged.status, data: json(merged) },
    });
    return merged;
  },
  async updateStatus(id: string, status: RepairStatus, diagnosticNotes?: string): Promise<RepairRequest | null> {
    return this.update(id, diagnosticNotes ? { status, diagnosticNotes } : { status });
  },
  async assignTechnician(id: string, technicianName: string): Promise<RepairRequest | null> {
    return this.update(id, { assignedTechnician: technicianName, status: 'Technician Assigned' });
  },

  // ---- Razorpay Payment Link settlement (mirrors orderRepo) ----

  /** Attach a freshly-created payment link to a repair and mark it "Link Sent". */
  async attachPaymentLink(
    id: string,
    link: { linkId: string; url: string; amount: number }
  ): Promise<RepairRequest | null> {
    return this.update(id, {
      razorpayPaymentLinkId: link.linkId,
      paymentLinkUrl: link.url,
      paymentAmount: link.amount,
      repairPaymentStatus: 'Link Sent',
    });
  },

  /** Look up a repair by its linked Razorpay payment-link id (used by the webhook). */
  async getByPaymentLinkId(linkId: string): Promise<RepairRequest | null> {
    const all = await this.getAll();
    return all.find((r) => r.razorpayPaymentLinkId === linkId) ?? null;
  },

  /**
   * Mark a repair paid after a Razorpay payment-link settlement. Idempotent: a
   * repair already marked Paid is returned unchanged. `expectedLinkId` guards
   * against settling against a mismatched payment link.
   */
  async markRepairPaid(
    id: string,
    payment: { razorpayPaymentId?: string; expectedLinkId?: string }
  ): Promise<RepairRequest | null> {
    const existing = await prisma.repairRequest.findUnique({ where: { id } });
    if (!existing) return null;
    const repair = existing.data as unknown as RepairRequest;

    if (
      payment.expectedLinkId &&
      repair.razorpayPaymentLinkId &&
      repair.razorpayPaymentLinkId !== payment.expectedLinkId
    ) {
      return null;
    }

    if (repair.repairPaymentStatus === 'Paid') return repair;

    repair.repairPaymentStatus = 'Paid';
    repair.razorpayRepairPaymentId = payment.razorpayPaymentId;
    repair.paymentMethod = 'Razorpay';
    repair.paidAt = new Date().toISOString();
    repair.updatedAt = repair.paidAt;
    await prisma.repairRequest.update({
      where: { id },
      data: { status: repair.status, data: json(repair) },
    });

    // Fan out repair-paid notifications exactly once (past the idempotency guard).
    // Never allowed to throw — a notification failure must not fail a settled payment.
    try {
      const { notifyRepairPaid } = await import('@/lib/notifications');
      await notifyRepairPaid(repair);
    } catch (err) {
      console.error(`[markRepairPaid] notifyRepairPaid failed for ${repair.ticketNumber}:`, err);
    }

    return repair;
  },

  /** Mark a repair's payment failed (e.g. from a webhook). Idempotent — never overrides a capture. */
  async markRepairPaymentFailed(id: string): Promise<RepairRequest | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    if (existing.repairPaymentStatus === 'Paid') return existing;
    return this.update(id, { repairPaymentStatus: 'Failed' });
  },

  async markPaidManual(
    id: string,
    { method, amount, cashCollectedBy }: { method: string; amount: number; cashCollectedBy?: string }
  ): Promise<RepairRequest | null> {
    const existing = await prisma.repairRequest.findUnique({ where: { id } });
    if (!existing) return null;
    const repair = existing.data as unknown as RepairRequest;
    if (repair.repairPaymentStatus === 'Paid') return repair;
    repair.repairPaymentStatus = 'Paid';
    repair.paymentMethod = method;
    repair.paymentAmount = amount;
    repair.paidAt = new Date().toISOString();
    repair.updatedAt = repair.paidAt;
    if (cashCollectedBy) repair.cashCollectedBy = cashCollectedBy;
    await prisma.repairRequest.update({ where: { id }, data: { data: json(repair) } });
    return repair;
  },

  async markPaymentCancelled(id: string): Promise<RepairRequest | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    if (existing.repairPaymentStatus === 'Paid') return existing;
    return this.update(id, { repairPaymentStatus: 'Cancelled' });
  },

  async resetPaymentToPending(id: string): Promise<RepairRequest | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    if (existing.repairPaymentStatus === 'Paid') return existing;
    return this.update(id, { repairPaymentStatus: 'Pending' });
  },

  async delete(id: string): Promise<boolean> {
    await prisma.repairRequest.update({ where: { id }, data: { isDeleted: true } }).catch(() => null);
    return true;
  },
};

// ---------------- CALLBACK REQUESTS ----------------
export const callbackRequestRepo = {
  async getAll(): Promise<CallbackRequest[]> {
    const rows = await prisma.callbackRequest.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => r.data as unknown as CallbackRequest);
  },
  async create(input: Omit<CallbackRequest, 'id' | 'createdAt' | 'status'>): Promise<CallbackRequest> {
    const cbr: CallbackRequest = {
      ...(input as CallbackRequest),
      id: `cbr-${Date.now()}`,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    await prisma.callbackRequest.create({
      data: { id: cbr.id, status: cbr.status, data: json(cbr) },
    });
    return cbr;
  },
  async updateStatus(id: string, status: CallbackRequest['status']): Promise<CallbackRequest | null> {
    const existing = await prisma.callbackRequest.findUnique({ where: { id } });
    if (!existing) return null;
    const cbr = existing.data as unknown as CallbackRequest;
    cbr.status = status;
    await prisma.callbackRequest.update({ where: { id }, data: { status, data: json(cbr) } });
    return cbr;
  },

  async update(id: string, updates: Partial<CallbackRequest>): Promise<CallbackRequest | null> {
    const existing = await prisma.callbackRequest.findUnique({ where: { id } });
    if (!existing) return null;
    const merged: CallbackRequest = { ...(existing.data as unknown as CallbackRequest), ...updates };
    await prisma.callbackRequest.update({ where: { id }, data: { status: merged.status, data: json(merged) } });
    return merged;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.callbackRequest.update({ where: { id }, data: { isDeleted: true } }).catch(() => null);
    return true;
  },
};

// ---------------- USERS (auth) ----------------
// Unlike other models, User stores real columns (no jsonb blob) since it holds
// credentials. Never expose passwordHash beyond this layer.

/** A user record safe to return over the API (no passwordHash). */
export interface SafeUser {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  role: 'ADMIN' | 'STAFF' | 'CUSTOMER';
  department: string | null;
  location: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}

// Fields selected whenever a user is returned to callers — never passwordHash.
const SAFE_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
  department: true,
  location: true,
  isActive: true,
  emailVerified: true,
  createdAt: true,
} as const;

type SafeUserRow = {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  role: string;
  department: string | null;
  location: string | null;
  isActive: boolean;
  emailVerified: Date | null;
  createdAt: Date;
};

const toSafeUser = (u: SafeUserRow): SafeUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  phone: u.phone,
  role: u.role as SafeUser['role'],
  department: u.department,
  location: u.location,
  isActive: u.isActive,
  emailVerified: !!u.emailVerified,
  createdAt: u.createdAt.toISOString(),
});

export const userRepo = {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  },

  findByPhone(phone: string) {
    return prisma.user.findUnique({ where: { phone } });
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  create(input: {
    email?: string;
    phone?: string;
    name: string;
    passwordHash?: string;
    role?: 'ADMIN' | 'STAFF' | 'CUSTOMER';
    department?: string | null;
  }) {
    return prisma.user.create({
      data: {
        email: input.email ? input.email.toLowerCase() : null,
        phone: input.phone ?? null,
        name: input.name,
        passwordHash: input.passwordHash ?? null,
        role: input.role ?? 'CUSTOMER',
        department: input.department ?? null,
        isMockData: false,
      },
    });
  },

  markEmailVerified(id: string) {
    return prisma.user.update({ where: { id }, data: { emailVerified: new Date() } });
  },

  updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({ where: { id }, data: { passwordHash } });
  },

  // ---- Staff & role administration (ADMIN-only, see /api/users) ----

  /** All console users (ADMIN or STAFF). Customers are managed via customerRepo. */
  async listStaff(): Promise<SafeUser[]> {
    const rows = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'STAFF'] }, isDeleted: false },
      orderBy: { createdAt: 'asc' },
      select: SAFE_USER_SELECT,
    });
    return rows.map(toSafeUser);
  },

  async getSafeById(id: string): Promise<SafeUser | null> {
    const row = await prisma.user.findUnique({ where: { id }, select: SAFE_USER_SELECT });
    return row ? toSafeUser(row) : null;
  },

  /**
   * Creates a staff/admin account provisioned by an admin. The account is
   * pre-verified (the admin vouches for the address) and its passwordHash is a
   * throwaway — the invitee sets a real password via the emailed invite link.
   */
  async createStaff(input: {
    email: string;
    name: string;
    passwordHash: string;
    role: 'ADMIN' | 'STAFF';
    department?: string | null;
    location?: string | null;
    phone?: string | null;
    isActive?: boolean;
  }): Promise<SafeUser> {
    const row = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        name: input.name,
        passwordHash: input.passwordHash,
        role: input.role,
        department: input.department ?? null,
        location: input.location ?? null,
        phone: input.phone ?? null,
        isActive: input.isActive ?? true,
        emailVerified: new Date(),
        isMockData: false,
      },
      select: SAFE_USER_SELECT,
    });
    return toSafeUser(row);
  },

  async updateStaff(
    id: string,
    updates: { name?: string; department?: string | null; location?: string | null; phone?: string | null; role?: 'ADMIN' | 'STAFF'; isActive?: boolean }
  ): Promise<SafeUser> {
    const row = await prisma.user.update({
      where: { id },
      data: {
        ...(updates.name !== undefined ? { name: updates.name } : {}),
        ...(updates.department !== undefined ? { department: updates.department } : {}),
        ...(updates.location !== undefined ? { location: updates.location } : {}),
        ...(updates.phone !== undefined ? { phone: updates.phone || null } : {}),
        ...(updates.role !== undefined ? { role: updates.role } : {}),
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
      },
      select: SAFE_USER_SELECT,
    });
    return toSafeUser(row);
  },

  async delete(id: string): Promise<void> {
    await prisma.user.update({ where: { id }, data: { isDeleted: true } });
  },

  /** Count of admins who can currently sign in — used to prevent lockout. */
  countActiveAdmins(): Promise<number> {
    return prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
  },
};

// ---------------- CART / WISHLIST (per user) ----------------
// One JSON-blob row per user, keyed on userId. Mirrors the client contexts:
// the cart stores the full CartItem[] and the wishlist a product-id string[].

export const cartRepo = {
  async get(userId: string): Promise<CartItem[]> {
    const row = await prisma.cart.findUnique({ where: { userId } });
    return row ? (row.data as unknown as CartItem[]) : [];
  },
  async set(userId: string, items: CartItem[]): Promise<CartItem[]> {
    await prisma.cart.upsert({
      where: { userId },
      create: { userId, data: json(items) },
      update: { data: json(items) },
    });
    return items;
  },
};

export const wishlistRepo = {
  async get(userId: string): Promise<string[]> {
    const row = await prisma.wishlist.findUnique({ where: { userId } });
    return row ? (row.data as unknown as string[]) : [];
  },
  async set(userId: string, productIds: string[]): Promise<string[]> {
    await prisma.wishlist.upsert({
      where: { userId },
      create: { userId, data: json(productIds) },
      update: { data: json(productIds) },
    });
    return productIds;
  },
};

// ---------------- ONE-TIME TOKENS (email verify / password reset) ----------------
// Stores only the SHA-256 hash of each token. See src/lib/tokens.ts.
export const tokenRepo = {
  create(input: { userId: string; tokenHash: string; type: string; expiresAt: Date }) {
    return prisma.verificationToken.create({ data: input });
  },

  /** Removes any outstanding tokens of a type for a user (single active link). */
  deleteForUser(userId: string, type: string) {
    return prisma.verificationToken.deleteMany({ where: { userId, type } });
  },

  /**
   * Looks up an unexpired token by hash+type and deletes it (single use).
   * Returns the userId if valid, otherwise null.
   */
  async consume(tokenHash: string, type: string): Promise<string | null> {
    const record = await prisma.verificationToken.findUnique({ where: { tokenHash } });
    if (!record || record.type !== type) return null;
    // Always delete the row once looked up so it can't be replayed.
    await prisma.verificationToken.delete({ where: { id: record.id } }).catch(() => {});
    if (record.expiresAt.getTime() < Date.now()) return null;
    return record.userId;
  },
};

// ---------------- REPAIR GALLERY ----------------
export const repairGalleryRepo = {
  async getAll(): Promise<RepairGalleryItem[]> {
    const rows = await prisma.repairGallery.findMany({ orderBy: [{ brand: 'asc' }, { sortOrder: 'asc' }] });
    return rows.map((r) => ({ ...(r.data as unknown as RepairGalleryItem), id: r.id, brand: r.brand, sortOrder: r.sortOrder, isActive: r.isActive }));
  },

  async getByBrand(brand: string): Promise<RepairGalleryItem[]> {
    const rows = await prisma.repairGallery.findMany({
      where: { brand, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((r) => ({ ...(r.data as unknown as RepairGalleryItem), id: r.id, brand: r.brand, sortOrder: r.sortOrder, isActive: r.isActive }));
  },

  async save(input: Omit<RepairGalleryItem, 'id'>, id?: string): Promise<RepairGalleryItem> {
    if (id) {
      const existing = await prisma.repairGallery.findUnique({ where: { id } });
      if (existing) {
        const merged: RepairGalleryItem = { ...(existing.data as unknown as RepairGalleryItem), ...input, id };
        await prisma.repairGallery.update({
          where: { id },
          data: { brand: merged.brand, isActive: merged.isActive ?? true, sortOrder: merged.sortOrder ?? 0, data: json(merged) },
        });
        return merged;
      }
    }
    const item: RepairGalleryItem = { ...(input as RepairGalleryItem), id: `rg-${Date.now()}` };
    await prisma.repairGallery.create({
      data: { id: item.id, brand: item.brand, isActive: item.isActive ?? true, sortOrder: item.sortOrder ?? 0, isMockData: false, data: json(item) },
    });
    return item;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.repairGallery.delete({ where: { id } }).catch(() => null);
    return true;
  },
};

// ---------------- FOLLOW-UPS ----------------
export const followUpRepo = {
  async getAll(): Promise<FollowUpRecord[]> {
    const rows = await prisma.followUp.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => r.data as unknown as FollowUpRecord);
  },

  async upsertByPhone(phone: string, updates: Partial<FollowUpRecord>): Promise<FollowUpRecord> {
    const existing = await prisma.followUp.findUnique({ where: { phone } });
    const now = new Date().toISOString();
    if (existing) {
      const record: FollowUpRecord = {
        ...(existing.data as unknown as FollowUpRecord),
        ...updates,
        updatedAt: now,
      };
      await prisma.followUp.update({
        where: { phone },
        data: { status: record.status, data: json(record) },
      });
      return record;
    }
    const record: FollowUpRecord = {
      id: `fu-${Date.now()}`,
      phone,
      name: updates.name ?? phone,
      status: 'Pending',
      isManual: false,
      createdAt: now,
      ...updates,
    };
    await prisma.followUp.create({
      data: { id: record.id, phone, status: record.status, isDeleted: false, data: json(record) },
    });
    return record;
  },

  async create(input: Omit<FollowUpRecord, 'id' | 'createdAt'>): Promise<FollowUpRecord> {
    const record: FollowUpRecord = {
      ...input,
      id: `fu-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    await prisma.followUp.create({
      data: { id: record.id, phone: record.phone, status: record.status, isDeleted: false, data: json(record) },
    });
    return record;
  },

  async update(id: string, updates: Partial<FollowUpRecord>): Promise<FollowUpRecord | null> {
    const existing = await prisma.followUp.findUnique({ where: { id } });
    if (!existing) return null;
    const record: FollowUpRecord = {
      ...(existing.data as unknown as FollowUpRecord),
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await prisma.followUp.update({
      where: { id },
      data: { status: record.status, data: json(record) },
    });
    return record;
  },

  async delete(id: string): Promise<boolean> {
    await prisma.followUp.update({ where: { id }, data: { isDeleted: true } }).catch(() => null);
    return true;
  },
};
