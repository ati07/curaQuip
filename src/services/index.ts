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
} from '@/types';
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_RENTALS,
  INITIAL_CUSTOMERS,
  INITIAL_BLOG_POSTS,
  INITIAL_FAQS,
  INITIAL_BANNERS,
  INITIAL_ENQUIRIES,
  INITIAL_COUPONS,
  INITIAL_SETTINGS,
  INITIAL_REPAIR_PACKAGES,
  INITIAL_REPAIR_REQUESTS,
} from '@/data/mockData';

const KEYS = {
  PRODUCTS: 'curaquip_products',
  CATEGORIES: 'curaquip_categories',
  ORDERS: 'curaquip_orders',
  RENTALS: 'curaquip_rentals',
  CUSTOMERS: 'curaquip_customers',
  BLOG: 'curaquip_blog',
  FAQS: 'curaquip_faqs',
  BANNERS: 'curaquip_banners',
  ENQUIRIES: 'curaquip_enquiries',
  COUPONS: 'curaquip_coupons',
  SETTINGS: 'curaquip_settings',
  REPAIRS: 'curaquip_repairs',
  REPAIR_PACKAGES: 'curaquip_repair_packages',
};

function getFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = localStorage.getItem(key);
    if (!item) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(item);
  } catch {
    return fallback;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Storage error:', err);
  }
}

// ---------------- PRODUCTS SERVICE ----------------
export const ProductService = {
  async getAll(): Promise<Product[]> {
    return getFromStorage<Product[]>(KEYS.PRODUCTS, INITIAL_PRODUCTS);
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
    const products = await this.getAll();
    const categories = await CategoryService.getAll();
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
    const products = await this.getAll();
    const newProduct: Product = {
      ...product,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const updated = [newProduct, ...products];
    setToStorage(KEYS.PRODUCTS, updated);
    return newProduct;
  },

  async update(id: string, updates: Partial<Product>): Promise<Product | null> {
    const products = await this.getAll();
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const updatedProduct = {
      ...products[idx],
      ...updates,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    products[idx] = updatedProduct;
    setToStorage(KEYS.PRODUCTS, products);
    return updatedProduct;
  },

  async delete(id: string): Promise<boolean> {
    const products = await this.getAll();
    const filtered = products.filter((p) => p.id !== id);
    setToStorage(KEYS.PRODUCTS, filtered);
    return true;
  },

  async duplicate(id: string): Promise<Product | null> {
    const product = await this.getById(id);
    if (!product) return null;
    const cloned: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> = {
      ...product,
      name: `${product.name} (Copy)`,
      slug: `${product.slug}-copy-${Date.now().toString().slice(-4)}`,
      sku: `${product.sku}-CPY`,
      status: 'draft',
    };
    return this.create(cloned);
  },
};

// ---------------- CATEGORIES SERVICE ----------------
export const CategoryService = {
  async getAll(): Promise<Category[]> {
    const categories = getFromStorage<Category[]>(KEYS.CATEGORIES, INITIAL_CATEGORIES);
    const products = await ProductService.getAll();
    return categories.map((c) => ({
      ...c,
      productCount: products.filter((p) => p.categoryId === c.id).length,
    }));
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
    const categories = await this.getAll();
    const newCategory: Category = {
      ...category,
      id: `cat-${Date.now()}`,
    };
    const updated = [...categories, newCategory];
    setToStorage(KEYS.CATEGORIES, updated);
    return newCategory;
  },

  async update(id: string, updates: Partial<Category>): Promise<Category | null> {
    const categories = await this.getAll();
    const idx = categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updatedCategory = { ...categories[idx], ...updates };
    categories[idx] = updatedCategory;
    setToStorage(KEYS.CATEGORIES, categories);
    return updatedCategory;
  },

  async delete(id: string): Promise<boolean> {
    const categories = await this.getAll();
    const filtered = categories.filter((c) => c.id !== id);
    setToStorage(KEYS.CATEGORIES, filtered);
    return true;
  },
};

// ---------------- ORDERS SERVICE ----------------
export const OrderService = {
  async getAll(): Promise<Order[]> {
    return getFromStorage<Order[]>(KEYS.ORDERS, INITIAL_ORDERS);
  },

  async getById(id: string): Promise<Order | null> {
    const orders = await this.getAll();
    return orders.find((o) => o.id === id) || null;
  },

  async getByCustomerId(customerId: string): Promise<Order[]> {
    const orders = await this.getAll();
    return orders.filter((o) => o.customerId === customerId);
  },

  async create(orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt' | 'deliveryTimeline'>): Promise<Order> {
    const orders = await this.getAll();
    const orderNumber = `CQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    const newOrder: Order = {
      ...orderData,
      id: `ord-${Date.now()}`,
      orderNumber,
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
    const updated = [newOrder, ...orders];
    setToStorage(KEYS.ORDERS, updated);

    // If there are rental items, also create a rental record
    const rentalItem = orderData.items.find((i) => i.orderType === 'rent');
    if (rentalItem) {
      const duration = rentalItem.rentalDuration || 'monthly';
      const startDate = orderData.rentalStartDate || new Date().toISOString().split('T')[0];
      const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      await RentalService.create({
        orderId: newOrder.id,
        customerId: orderData.customerId,
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        customerEmail: orderData.customerEmail,
        productId: rentalItem.productId,
        productName: rentalItem.productName,
        productImage: rentalItem.productImage,
        startDate,
        endDate,
        duration,
        monthlyAmount: rentalItem.unitPrice,
        totalAmount: rentalItem.totalPrice,
        securityDeposit: Math.round(rentalItem.unitPrice * 0.5),
        status: 'Upcoming',
        deliveryAddress: `${orderData.shippingAddress.addressLine1}, ${orderData.shippingAddress.city}`,
        notes: orderData.notes,
      });
    }

    return newOrder;
  },

  async updateStatus(id: string, status: Order['status'], note?: string): Promise<Order | null> {
    const orders = await this.getAll();
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    const order = orders[idx];
    const newTimeline = [
      ...order.deliveryTimeline,
      {
        status,
        timestamp: new Date().toLocaleString(),
        description: note || `Status updated to ${status}.`,
      },
    ];
    order.status = status;
    order.deliveryTimeline = newTimeline;
    order.updatedAt = new Date().toISOString();
    orders[idx] = order;
    setToStorage(KEYS.ORDERS, orders);
    return order;
  },
};

// ---------------- RENTALS SERVICE ----------------
export const RentalService = {
  async getAll(): Promise<RentalRecord[]> {
    return getFromStorage<RentalRecord[]>(KEYS.RENTALS, INITIAL_RENTALS);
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
    const rentals = await this.getAll();
    const rentalId = `RNT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRecord: RentalRecord = {
      ...record,
      id: `rent-${Date.now()}`,
      rentalId,
    };
    const updated = [newRecord, ...rentals];
    setToStorage(KEYS.RENTALS, updated);
    return newRecord;
  },

  async updateStatus(id: string, status: RentalRecord['status']): Promise<RentalRecord | null> {
    const rentals = await this.getAll();
    const idx = rentals.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    rentals[idx].status = status;
    setToStorage(KEYS.RENTALS, rentals);
    return rentals[idx];
  },

  async extendRental(id: string, monthsToAdd: number): Promise<RentalRecord | null> {
    const rentals = await this.getAll();
    const idx = rentals.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const r = rentals[idx];
    const currentEnd = new Date(r.endDate);
    currentEnd.setMonth(currentEnd.getMonth() + monthsToAdd);
    const newEndDate = currentEnd.toISOString().split('T')[0];
    const extraAmount = r.monthlyAmount * monthsToAdd;
    r.renewalHistory = r.renewalHistory || [];
    r.renewalHistory.push({
      extendedAt: new Date().toISOString().split('T')[0],
      previousEndDate: r.endDate,
      newEndDate,
      additionalAmount: extraAmount,
    });
    r.endDate = newEndDate;
    r.totalAmount += extraAmount;
    r.status = 'Active';
    rentals[idx] = r;
    setToStorage(KEYS.RENTALS, rentals);
    return r;
  },
};

// ---------------- CUSTOMERS SERVICE ----------------
export const CustomerService = {
  async getAll(): Promise<Customer[]> {
    return getFromStorage<Customer[]>(KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
  },

  async getById(id: string): Promise<Customer | null> {
    const customers = await this.getAll();
    return customers.find((c) => c.id === id) || null;
  },

  async update(id: string, updates: Partial<Customer>): Promise<Customer | null> {
    const customers = await this.getAll();
    const idx = customers.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    customers[idx] = { ...customers[idx], ...updates };
    setToStorage(KEYS.CUSTOMERS, customers);
    return customers[idx];
  },
};

// ---------------- BLOG SERVICE ----------------
export const BlogService = {
  async getAll(): Promise<BlogPost[]> {
    return getFromStorage<BlogPost[]>(KEYS.BLOG, INITIAL_BLOG_POSTS);
  },

  async getBySlug(slug: string): Promise<BlogPost | null> {
    const posts = await this.getAll();
    return posts.find((p) => p.slug === slug) || null;
  },

  async create(post: Omit<BlogPost, 'id' | 'publishedAt'>): Promise<BlogPost> {
    const posts = await this.getAll();
    const newPost: BlogPost = {
      ...post,
      id: `blog-${Date.now()}`,
      publishedAt: new Date().toISOString().split('T')[0],
    };
    const updated = [newPost, ...posts];
    setToStorage(KEYS.BLOG, updated);
    return newPost;
  },

  async update(id: string, updates: Partial<BlogPost>): Promise<BlogPost | null> {
    const posts = await this.getAll();
    const idx = posts.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    posts[idx] = { ...posts[idx], ...updates };
    setToStorage(KEYS.BLOG, posts);
    return posts[idx];
  },

  async delete(id: string): Promise<boolean> {
    const posts = await this.getAll();
    const filtered = posts.filter((p) => p.id !== id);
    setToStorage(KEYS.BLOG, filtered);
    return true;
  },
};

// ---------------- CMS / FAQS / BANNERS / ENQUIRIES / COUPONS / SETTINGS ----------------
export const CMSService = {
  async getFAQs(): Promise<FAQItem[]> {
    return getFromStorage<FAQItem[]>(KEYS.FAQS, INITIAL_FAQS);
  },

  async saveFAQ(faq: Omit<FAQItem, 'id'>, id?: string): Promise<FAQItem> {
    const faqs = await this.getFAQs();
    if (id) {
      const idx = faqs.findIndex((f) => f.id === id);
      if (idx !== -1) {
        faqs[idx] = { ...faqs[idx], ...faq };
        setToStorage(KEYS.FAQS, faqs);
        return faqs[idx];
      }
    }
    const newFAQ: FAQItem = { ...faq, id: `faq-${Date.now()}` };
    const updated = [...faqs, newFAQ];
    setToStorage(KEYS.FAQS, updated);
    return newFAQ;
  },

  async deleteFAQ(id: string): Promise<boolean> {
    const faqs = await this.getFAQs();
    setToStorage(KEYS.FAQS, faqs.filter((f) => f.id !== id));
    return true;
  },

  async getBanners(): Promise<Banner[]> {
    return getFromStorage<Banner[]>(KEYS.BANNERS, INITIAL_BANNERS);
  },

  async saveBanner(banner: Omit<Banner, 'id'>, id?: string): Promise<Banner> {
    const banners = await this.getBanners();
    if (id) {
      const idx = banners.findIndex((b) => b.id === id);
      if (idx !== -1) {
        banners[idx] = { ...banners[idx], ...banner };
        setToStorage(KEYS.BANNERS, banners);
        return banners[idx];
      }
    }
    const newBanner: Banner = { ...banner, id: `ban-${Date.now()}` };
    const updated = [...banners, newBanner];
    setToStorage(KEYS.BANNERS, updated);
    return newBanner;
  },

  async deleteBanner(id: string): Promise<boolean> {
    const banners = await this.getBanners();
    setToStorage(KEYS.BANNERS, banners.filter((b) => b.id !== id));
    return true;
  },

  async getEnquiries(): Promise<Enquiry[]> {
    return getFromStorage<Enquiry[]>(KEYS.ENQUIRIES, INITIAL_ENQUIRIES);
  },

  async createEnquiry(enquiry: Omit<Enquiry, 'id' | 'createdAt' | 'status'>): Promise<Enquiry> {
    const enquiries = await this.getEnquiries();
    const newEnquiry: Enquiry = {
      ...enquiry,
      id: `enq-${Date.now()}`,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    const updated = [newEnquiry, ...enquiries];
    setToStorage(KEYS.ENQUIRIES, updated);
    return newEnquiry;
  },

  async updateEnquiryStatus(id: string, status: Enquiry['status']): Promise<Enquiry | null> {
    const enquiries = await this.getEnquiries();
    const idx = enquiries.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    enquiries[idx].status = status;
    setToStorage(KEYS.ENQUIRIES, enquiries);
    return enquiries[idx];
  },

  async getCoupons(): Promise<Coupon[]> {
    return getFromStorage<Coupon[]>(KEYS.COUPONS, INITIAL_COUPONS);
  },

  async saveCoupon(coupon: Omit<Coupon, 'id' | 'usedCount'>, id?: string): Promise<Coupon> {
    const coupons = await this.getCoupons();
    if (id) {
      const idx = coupons.findIndex((c) => c.id === id);
      if (idx !== -1) {
        coupons[idx] = { ...coupons[idx], ...coupon };
        setToStorage(KEYS.COUPONS, coupons);
        return coupons[idx];
      }
    }
    const newCoupon: Coupon = { ...coupon, id: `coup-${Date.now()}`, usedCount: 0 };
    const updated = [...coupons, newCoupon];
    setToStorage(KEYS.COUPONS, updated);
    return newCoupon;
  },

  async deleteCoupon(id: string): Promise<boolean> {
    const coupons = await this.getCoupons();
    setToStorage(KEYS.COUPONS, coupons.filter((c) => c.id !== id));
    return true;
  },

  async getSettings(): Promise<SiteSettings> {
    return getFromStorage<SiteSettings>(KEYS.SETTINGS, INITIAL_SETTINGS);
  },

  async updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...settings };
    setToStorage(KEYS.SETTINGS, updated);
    return updated;
  },
};

// ---------------- REPAIR & MAINTENANCE SERVICE ----------------
export const RepairService = {
  async getAll(): Promise<RepairRequest[]> {
    return getFromStorage<RepairRequest[]>(KEYS.REPAIRS, INITIAL_REPAIR_REQUESTS);
  },

  async getById(id: string): Promise<RepairRequest | null> {
    const requests = await this.getAll();
    return requests.find((r) => r.id === id) || null;
  },

  async getByTicket(ticketNumber: string): Promise<RepairRequest | null> {
    const requests = await this.getAll();
    const formatted = ticketNumber.trim().toUpperCase();
    return requests.find((r) => r.ticketNumber.toUpperCase() === formatted) || null;
  },

  async getPackages(): Promise<RepairServicePackage[]> {
    return getFromStorage<RepairServicePackage[]>(KEYS.REPAIR_PACKAGES, INITIAL_REPAIR_PACKAGES);
  },

  async create(data: Omit<RepairRequest, 'id' | 'ticketNumber' | 'status' | 'createdAt' | 'updatedAt'>): Promise<RepairRequest> {
    const requests = await this.getAll();
    const ticketNumber = `REP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRequest: RepairRequest = {
      ...data,
      id: `rep-${Date.now()}`,
      ticketNumber,
      status: 'Requested',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newRequest, ...requests];
    setToStorage(KEYS.REPAIRS, updated);
    return newRequest;
  },

  async update(id: string, updates: Partial<RepairRequest>): Promise<RepairRequest | null> {
    const requests = await this.getAll();
    const idx = requests.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    requests[idx] = {
      ...requests[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    setToStorage(KEYS.REPAIRS, requests);
    return requests[idx];
  },

  async updateStatus(id: string, status: RepairStatus, diagnosticNotes?: string): Promise<RepairRequest | null> {
    const updates: Partial<RepairRequest> = { status };
    if (diagnosticNotes) {
      updates.diagnosticNotes = diagnosticNotes;
    }
    return this.update(id, updates);
  },

  async assignTechnician(id: string, technicianName: string): Promise<RepairRequest | null> {
    return this.update(id, {
      assignedTechnician: technicianName,
      status: 'Technician Assigned',
    });
  },
};

