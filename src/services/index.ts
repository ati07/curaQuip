/**
 * Client-facing data services. These preserve the exact async method surface
 * the app was built against, but now talk to the REST API (src/app/api/*),
 * which is backed by PostgreSQL via Prisma (src/lib/repositories.ts).
 *
 * All consumers are client components that call these inside effects/handlers,
 * so relative `/api/*` fetches resolve against the current origin. Single-item
 * getters are derived from list fetches, exactly as the old localStorage layer
 * did — no dedicated endpoints needed.
 */
import {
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
  CallbackRequest,
  MarqueeItem,
  RepairGalleryItem,
  FollowUpRecord,
} from '@/types';

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}

async function apiSend<T>(path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} failed: ${res.status}`);
  return res.json();
}

// ---------------- PRODUCTS SERVICE ----------------
export const ProductService = {
  async getAll(): Promise<Product[]> {
    return apiGet<Product[]>('/api/products');
  },

  async getBrands(): Promise<string[]> {
    return apiGet<string[]>('/api/products/brands');
  },

  async getBySlug(slug: string): Promise<Product | null> {
    const products = await this.getAll();
    return products.find((p) => p.slug === slug) || null;
  },

  async getById(id: string): Promise<Product | null> {
    const products = await this.getAll();
    return products.find((p) => p.id === id) || null;
  },

  async getByCategory(categorySlug: string): Promise<Product[]> {
    const [products, categories] = await Promise.all([this.getAll(), CategoryService.getAll()]);
    const targetCat = categories.find((c) => c.slug === categorySlug);
    if (!targetCat) return [];
    return products.filter((p) => p.categoryId === targetCat.id);
  },

  async getFeatured(): Promise<Product[]> {
    const products = await this.getAll();
    return products.filter((p) => p.featured && p.status === 'published');
  },

  async getBestSellers(): Promise<Product[]> {
    const products = await this.getAll();
    return products.filter((p) => p.bestSeller && p.status === 'published');
  },

  async getRentalOnly(): Promise<Product[]> {
    const products = await this.getAll();
    return products.filter((p) => (p.type === 'rental_only' || p.type === 'both') && p.rental.enabled);
  },

  async create(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    return apiSend<Product>('/api/products', 'POST', product);
  },

  async update(id: string, updates: Partial<Product>): Promise<Product | null> {
    return apiSend<Product | null>(`/api/products/${id}`, 'PATCH', updates);
  },

  async delete(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>(`/api/products/${id}`, 'DELETE');
    return res.success;
  },

  async duplicate(id: string): Promise<Product | null> {
    return apiSend<Product | null>(`/api/products/${id}/duplicate`, 'POST');
  },
};

// ---------------- CATEGORIES SERVICE ----------------
export const CategoryService = {
  async getAll(): Promise<Category[]> {
    return apiGet<Category[]>('/api/categories');
  },

  async getBySlug(slug: string): Promise<Category | null> {
    const categories = await this.getAll();
    return categories.find((c) => c.slug === slug) || null;
  },

  async getById(id: string): Promise<Category | null> {
    const categories = await this.getAll();
    return categories.find((c) => c.id === id) || null;
  },

  async create(category: Omit<Category, 'id'>): Promise<Category> {
    return apiSend<Category>('/api/categories', 'POST', category);
  },

  async update(id: string, updates: Partial<Category>): Promise<Category | null> {
    return apiSend<Category | null>(`/api/categories/${id}`, 'PATCH', updates);
  },

  async delete(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>(`/api/categories/${id}`, 'DELETE');
    return res.success;
  },
};

// ---------------- ORDERS SERVICE ----------------
export const OrderService = {
  async getAll(): Promise<Order[]> {
    return apiGet<Order[]>('/api/orders');
  },

  async getById(id: string): Promise<Order | null> {
    const orders = await this.getAll();
    return orders.find((o) => o.id === id) || null;
  },

  async getByCustomerId(customerId: string): Promise<Order[]> {
    const orders = await this.getAll();
    return orders.filter((o) => o.customerId === customerId);
  },

  async create(
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt' | 'deliveryTimeline'>
  ): Promise<Order> {
    return apiSend<Order>('/api/orders', 'POST', orderData);
  },

  async updateStatus(id: string, status: Order['status'], note?: string): Promise<Order | null> {
    return apiSend<Order | null>(`/api/orders/${id}`, 'PATCH', { status, note });
  },

  async update(id: string, updates: Partial<Order>): Promise<Order | null> {
    return apiSend<Order | null>(`/api/orders/${id}`, 'PATCH', { _generalUpdate: true, updates });
  },

  async createPaymentLink(id: string, amountRupees?: number): Promise<{ shortUrl: string; status: string }> {
    return apiSend<{ shortUrl: string; status: string }>(
      `/api/orders/${id}/payment-link`,
      'POST',
      amountRupees !== undefined ? { amountRupees } : undefined
    );
  },

  async markPaid(id: string, method: string, amount: number, cashCollectedBy?: string): Promise<Order | null> {
    return apiSend<Order | null>(`/api/orders/${id}/mark-paid`, 'POST', { method, amount, cashCollectedBy });
  },

  async cancelPayment(id: string): Promise<Order | null> {
    return apiSend<Order | null>(`/api/orders/${id}/cancel-payment`, 'POST');
  },

  async resetPayment(id: string): Promise<Order | null> {
    return apiSend<Order | null>(`/api/orders/${id}/cancel-payment`, 'DELETE');
  },

  async delete(id: string): Promise<boolean> {
    await apiSend<{ deleted: boolean }>(`/api/orders/${id}`, 'DELETE');
    return true;
  },
};

// ---------------- PAYMENTS SERVICE (Razorpay) ----------------
export interface RazorpayOrderResponse {
  razorpayOrderId: string;
  amount: number; // paise
  currency: string;
  keyId: string;
  orderNumber: string;
  prefill: { name: string; email: string; contact: string };
}

export const PaymentService = {
  /** Create a Razorpay order for one of our persisted (Pending) orders. */
  async createRazorpayOrder(orderId: string): Promise<RazorpayOrderResponse> {
    return apiSend<RazorpayOrderResponse>('/api/payments/order', 'POST', { orderId });
  },

  /** Verify the Razorpay Checkout result server-side; settles the order if valid. */
  async verify(payload: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<{ success: boolean; orderId: string; paymentStatus: string; status: string }> {
    return apiSend('/api/payments/verify', 'POST', payload);
  },
};

// ---------------- RENTALS SERVICE ----------------
export const RentalService = {
  async getAll(): Promise<RentalRecord[]> {
    return apiGet<RentalRecord[]>('/api/rentals');
  },

  async getById(id: string): Promise<RentalRecord | null> {
    const rentals = await this.getAll();
    return rentals.find((r) => r.id === id) || null;
  },

  async getByCustomerId(customerId: string): Promise<RentalRecord[]> {
    const rentals = await this.getAll();
    return rentals.filter((r) => r.customerId === customerId);
  },

  async create(record: Omit<RentalRecord, 'id' | 'rentalId'>): Promise<RentalRecord> {
    return apiSend<RentalRecord>('/api/rentals', 'POST', record);
  },

  async updateStatus(id: string, status: RentalRecord['status']): Promise<RentalRecord | null> {
    return apiSend<RentalRecord | null>(`/api/rentals/${id}`, 'PATCH', { status });
  },

  async extendRental(id: string, monthsToAdd: number): Promise<RentalRecord | null> {
    return apiSend<RentalRecord | null>(`/api/rentals/${id}`, 'PATCH', { extendMonths: monthsToAdd });
  },

  async update(id: string, updates: Partial<RentalRecord>): Promise<RentalRecord | null> {
    return apiSend<RentalRecord | null>(`/api/rentals/${id}`, 'PATCH', { _generalUpdate: true, updates });
  },

  async createPaymentLink(id: string, amountRupees: number): Promise<{ shortUrl: string; status: string }> {
    return apiSend<{ shortUrl: string; status: string }>(`/api/rentals/${id}/payment-link`, 'POST', { amountRupees });
  },

  async markPaid(id: string, method: string, amount: number, cashCollectedBy?: string): Promise<RentalRecord | null> {
    return apiSend<RentalRecord | null>(`/api/rentals/${id}/mark-paid`, 'POST', { method, amount, cashCollectedBy });
  },

  async cancelPayment(id: string): Promise<RentalRecord | null> {
    return apiSend<RentalRecord | null>(`/api/rentals/${id}/cancel-payment`, 'POST');
  },

  async resetPayment(id: string): Promise<RentalRecord | null> {
    return apiSend<RentalRecord | null>(`/api/rentals/${id}/cancel-payment`, 'DELETE');
  },

  async delete(id: string): Promise<boolean> {
    await apiSend<{ deleted: boolean }>(`/api/rentals/${id}`, 'DELETE');
    return true;
  },
};

// ---------------- CUSTOMERS SERVICE ----------------
export const CustomerService = {
  async getAll(): Promise<Customer[]> {
    return apiGet<Customer[]>('/api/customers');
  },

  async getById(id: string): Promise<Customer | null> {
    const customers = await this.getAll();
    return customers.find((c) => c.id === id) || null;
  },

  async update(id: string, updates: Partial<Customer>): Promise<Customer | null> {
    return apiSend<Customer | null>(`/api/customers/${id}`, 'PATCH', updates);
  },

  async delete(id: string): Promise<boolean> {
    await apiSend<{ success: boolean }>(`/api/customers/${id}`, 'DELETE');
    return true;
  },
};

// ---------------- BLOG SERVICE ----------------
export const BlogService = {
  async getAll(): Promise<BlogPost[]> {
    return apiGet<BlogPost[]>('/api/blog');
  },

  async getBySlug(slug: string): Promise<BlogPost | null> {
    const posts = await this.getAll();
    return posts.find((p) => p.slug === slug) || null;
  },

  async create(post: Omit<BlogPost, 'id' | 'publishedAt'>): Promise<BlogPost> {
    return apiSend<BlogPost>('/api/blog', 'POST', post);
  },

  async update(id: string, updates: Partial<BlogPost>): Promise<BlogPost | null> {
    return apiSend<BlogPost | null>(`/api/blog/${id}`, 'PATCH', updates);
  },

  async delete(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>(`/api/blog/${id}`, 'DELETE');
    return res.success;
  },
};

// ---------------- CMS / FAQS / BANNERS / ENQUIRIES / COUPONS / SETTINGS ----------------
export const CMSService = {
  async getFAQs(): Promise<FAQItem[]> {
    return apiGet<FAQItem[]>('/api/faqs');
  },

  async saveFAQ(faq: Omit<FAQItem, 'id'>, id?: string): Promise<FAQItem> {
    return apiSend<FAQItem>('/api/faqs', 'POST', { faq, id });
  },

  async deleteFAQ(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>(`/api/faqs/${id}`, 'DELETE');
    return res.success;
  },

  async getBanners(): Promise<Banner[]> {
    return apiGet<Banner[]>('/api/banners');
  },

  async getMarqueeItems(): Promise<MarqueeItem[]> {
    const all = await apiGet<MarqueeItem[]>('/api/marquee');
    return all.filter((m) => m.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async saveBanner(banner: Omit<Banner, 'id'>, id?: string): Promise<Banner> {
    return apiSend<Banner>('/api/banners', 'POST', { banner, id });
  },

  async deleteBanner(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>(`/api/banners/${id}`, 'DELETE');
    return res.success;
  },

  async getEnquiries(): Promise<Enquiry[]> {
    return apiGet<Enquiry[]>('/api/enquiries');
  },

  async createEnquiry(enquiry: Omit<Enquiry, 'id' | 'createdAt' | 'status'>): Promise<Enquiry> {
    return apiSend<Enquiry>('/api/enquiries', 'POST', enquiry);
  },

  async updateEnquiryStatus(id: string, status: Enquiry['status']): Promise<Enquiry | null> {
    return apiSend<Enquiry | null>(`/api/enquiries/${id}`, 'PATCH', { status });
  },

  async getCoupons(): Promise<Coupon[]> {
    return apiGet<Coupon[]>('/api/coupons');
  },

  async saveCoupon(coupon: Omit<Coupon, 'id' | 'usedCount'>, id?: string): Promise<Coupon> {
    return apiSend<Coupon>('/api/coupons', 'POST', { coupon, id });
  },

  async deleteCoupon(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>(`/api/coupons/${id}`, 'DELETE');
    return res.success;
  },

  async getSettings(): Promise<SiteSettings> {
    return apiGet<SiteSettings>('/api/settings');
  },

  async updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    return apiSend<SiteSettings>('/api/settings', 'PATCH', settings);
  },
};

// ---------------- REPAIR & MAINTENANCE SERVICE ----------------
export const RepairService = {
  async getAll(): Promise<RepairRequest[]> {
    return apiGet<RepairRequest[]>('/api/repairs');
  },

  async getById(id: string): Promise<RepairRequest | null> {
    const requests = await this.getAll();
    return requests.find((r) => r.id === id) || null;
  },

  // Public tracker: hits the PII-trimmed single-ticket endpoint so it works for
  // guests and never downloads the whole repairs table. Returns null on 404.
  async getByTicket(ticketNumber: string): Promise<RepairTrackingInfo | null> {
    const res = await fetch(`/api/repairs/track?ticket=${encodeURIComponent(ticketNumber.trim())}`, {
      cache: 'no-store',
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Track ticket failed: ${res.status}`);
    return res.json();
  },

  async getPackages(): Promise<RepairServicePackage[]> {
    return apiGet<RepairServicePackage[]>('/api/repair-packages');
  },

  async create(
    data: Omit<RepairRequest, 'id' | 'ticketNumber' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<RepairRequest> {
    return apiSend<RepairRequest>('/api/repairs', 'POST', data);
  },

  async update(id: string, updates: Partial<RepairRequest>): Promise<RepairRequest | null> {
    return apiSend<RepairRequest | null>(`/api/repairs/${id}`, 'PATCH', updates);
  },

  async updateStatus(id: string, status: RepairStatus, diagnosticNotes?: string): Promise<RepairRequest | null> {
    const updates: Partial<RepairRequest> = { status };
    if (diagnosticNotes) updates.diagnosticNotes = diagnosticNotes;
    return this.update(id, updates);
  },

  async assignTechnician(id: string, technicianName: string): Promise<RepairRequest | null> {
    return this.update(id, { assignedTechnician: technicianName, status: 'Technician Assigned' });
  },

  // Staff-only: generate a Razorpay payment link for this repair's quoted amount.
  // Razorpay also delivers the link to the customer over SMS + email.
  async createPaymentLink(id: string): Promise<{ shortUrl: string; status: string }> {
    return apiSend<{ shortUrl: string; status: string }>(`/api/repairs/${id}/payment-link`, 'POST');
  },

  async markPaid(id: string, method: string, amount: number, cashCollectedBy?: string): Promise<RepairRequest | null> {
    return apiSend<RepairRequest | null>(`/api/repairs/${id}/mark-paid`, 'POST', { method, amount, cashCollectedBy });
  },

  async cancelPayment(id: string): Promise<RepairRequest | null> {
    return apiSend<RepairRequest | null>(`/api/repairs/${id}/cancel-payment`, 'POST');
  },

  async resetPayment(id: string): Promise<RepairRequest | null> {
    return apiSend<RepairRequest | null>(`/api/repairs/${id}/cancel-payment`, 'DELETE');
  },

  async delete(id: string): Promise<boolean> {
    await apiSend<{ deleted: boolean }>(`/api/repairs/${id}`, 'DELETE');
    return true;
  },
};

// ---------------- REPAIR GALLERY SERVICE ----------------
export const RepairGalleryService = {
  async getAll(): Promise<RepairGalleryItem[]> {
    return apiGet<RepairGalleryItem[]>('/api/repair-gallery');
  },

  async getByBrand(brand: string): Promise<RepairGalleryItem[]> {
    return apiGet<RepairGalleryItem[]>(`/api/repair-gallery?brand=${encodeURIComponent(brand)}`);
  },

  async save(item: Omit<RepairGalleryItem, 'id'>, id?: string): Promise<RepairGalleryItem> {
    return apiSend<RepairGalleryItem>('/api/repair-gallery', 'POST', { item, id });
  },

  async delete(id: string): Promise<boolean> {
    const res = await apiSend<{ success: boolean }>('/api/repair-gallery', 'DELETE', { id });
    return res.success;
  },
};

// ---------------- CALLBACK REQUESTS ----------------
export const CallbackRequestService = {
  async getAll(): Promise<CallbackRequest[]> {
    return apiGet<CallbackRequest[]>('/api/callback-requests');
  },
  async create(data: Omit<CallbackRequest, 'id' | 'createdAt' | 'status'>): Promise<CallbackRequest> {
    return apiSend<CallbackRequest>('/api/callback-requests', 'POST', data);
  },
  async updateStatus(id: string, status: CallbackRequest['status']): Promise<CallbackRequest | null> {
    return apiSend<CallbackRequest | null>(`/api/callback-requests/${id}`, 'PATCH', { status });
  },

  async update(id: string, updates: Partial<CallbackRequest>): Promise<CallbackRequest | null> {
    return apiSend<CallbackRequest | null>(`/api/callback-requests/${id}`, 'PATCH', updates);
  },

  async delete(id: string): Promise<boolean> {
    await apiSend<{ success: boolean }>(`/api/callback-requests/${id}`, 'DELETE');
    return true;
  },

  async resendNotification(id: string): Promise<void> {
    await apiSend<{ success: boolean }>(`/api/callback-requests/${id}/notify`, 'POST');
  },
};

// ---------------- ACTIVITY LOGS ----------------
export interface ActivityLogEntry {
  id: string;
  event: string;
  source: string;
  actorName: string | null;
  message: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export const ActivityLogService = {
  async getAll(opts?: { source?: string; event?: string; limit?: number }): Promise<ActivityLogEntry[]> {
    const params = new URLSearchParams();
    if (opts?.source) params.set('source', opts.source);
    if (opts?.event) params.set('event', opts.event);
    if (opts?.limit) params.set('limit', String(opts.limit));
    return apiGet<ActivityLogEntry[]>(`/api/activity-logs?${params.toString()}`);
  },
};

// ---------------- FOLLOW-UP SERVICE ----------------
export const FollowUpService = {
  async getAll(): Promise<FollowUpRecord[]> {
    return apiGet<FollowUpRecord[]>('/api/followups');
  },
  async create(input: Omit<FollowUpRecord, 'id' | 'createdAt'>): Promise<FollowUpRecord> {
    return apiSend<FollowUpRecord>('/api/followups', 'POST', input);
  },
  async upsertByPhone(phone: string, updates: Partial<FollowUpRecord>): Promise<FollowUpRecord> {
    return apiSend<FollowUpRecord>('/api/followups/upsert', 'POST', { phone, ...updates });
  },
  async update(id: string, updates: Partial<FollowUpRecord>): Promise<FollowUpRecord> {
    return apiSend<FollowUpRecord>(`/api/followups/${id}`, 'PATCH', updates);
  },
  async delete(id: string): Promise<void> {
    return apiSend<void>(`/api/followups/${id}`, 'DELETE');
  },
};
