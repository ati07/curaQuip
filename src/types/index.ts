export type ProductType = 'purchase_only' | 'rental_only' | 'both';

export type ProductStatus = 'published' | 'draft' | 'archived' | 'out_of_stock';

export type RentalDuration = 'daily' | 'weekly' | 'monthly' | 'threeMonths' | 'sixMonths' | 'yearly';

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder?: number;
}

/** A product media item: a still image, a video, or an interactive 3D model. */
export type ProductMediaType = 'image' | 'video' | 'model';

export interface ProductMedia {
  id: string;
  url: string;
  /** What kind of asset this is — drives how it renders on the storefront. */
  type: ProductMediaType;
  /** Original filename, shown in the admin and used as a fallback label. */
  name: string;
  /** Accessible alt text (images) / label (video, 3D). */
  alt: string;
  isPrimary: boolean;
  sortOrder?: number;
}

/** A downloadable document attached to a product (PDF, spec sheet, manual, …). */
export interface ProductDocument {
  id: string;
  url: string;
  /** Display name shown to customers (original filename by default). */
  name: string;
  /** MIME type, used to pick an icon and label. */
  contentType?: string;
  /** File size in bytes, shown to customers before they download. */
  size?: number;
  sortOrder?: number;
}

export interface ProductSpecification {
  id: string;
  name: string;
  value: string;
}

export interface RentalPricing {
  enabled: boolean;
  daily?: number;
  weekly?: number;
  monthly?: number;
  threeMonths?: number;
  sixMonths?: number;
  yearly?: number;
  securityDeposit?: number;
  minimumPeriodDays?: number;
}

export interface PurchasePricing {
  enabled: boolean;
  mrp: number;
  salePrice: number;
}

export interface InventoryData {
  quantity: number;
  reserved: number;
  lowStockThreshold: number;
  trackInventory?: boolean;
}

export interface DeliveryConfig {
  available: boolean;
  fee: number;
  estimatedDays: string;
  serviceableLocations?: string[];
}

export interface SEOMetadata {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  ogImage?: string;
}

export interface ProductFAQ {
  id: string;
  question: string;
  answer: string;
}

export interface Review {
  id: string;
  userName?: string;
  author?: string;
  userLocation?: string;
  rating: number;
  date: string;
  comment: string;
  verifiedPurchase?: boolean;
  verifiedBuyer?: boolean;
}

export type ProductReview = Review;

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  subCategory?: string;
  brand: string;
  type: ProductType;
  status: ProductStatus;
  images: ProductImage[];
  /**
   * Typed media list (images, video, 3D). Source of truth for the gallery.
   * `images` is kept in sync (image-type entries only) for the many
   * components — cards, cart, wishlist — that still read `images`.
   */
  media?: ProductMedia[];
  /** Downloadable documents (PDFs, manuals, spec sheets) shown on the product page. */
  documents?: ProductDocument[];
  shortDescription: string;
  description: string;
  features: string[];
  usageInstructions?: string;
  safetyInformation?: string;
  purchase: PurchasePricing;
  rental: RentalPricing;
  inventory: InventoryData;
  specifications: ProductSpecification[];
  delivery: DeliveryConfig;
  warranty: string;
  rating: number;
  reviewsCount: number;
  reviews: Review[];
  featured?: boolean;
  bestSeller?: boolean;
  noIndex?: boolean;
  faqs?: ProductFAQ[];
  seo: SEOMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  iconName?: string;
  parentId?: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
  subCategories?: string[];
  longDescription?: string;
  faqs?: ProductFAQ[];
  seo?: SEOMetadata;
}

export interface CartItem {
  id: string; // unique item id in cart (productId + orderType + rentalDuration)
  productId: string;
  product: Product;
  orderType: 'buy' | 'rent';
  rentalDuration?: RentalDuration;
  quantity: number;
  unitPrice: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Delivery'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled'
  | 'Returned'
  | 'Refunded';

export type PaymentMethod =
  | 'credit_card'
  | 'upi'
  | 'net_banking'
  | 'cod'
  | 'hospital_invoice'
  | 'UPI'
  | 'Card'
  | 'COD'
  | 'NetBanking';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'Paid' | 'Pending' | 'Cancelled';

export interface ShippingAddress {
  id?: string;
  fullName: string;
  phone: string;
  email?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  landmark?: string;
  hasElevator?: boolean;
  floorNumber?: string;
  isHospitalDelivery?: boolean;
  hospitalRoomNumber?: string;
  isDefault?: boolean;
}

export interface OrderItemSummary {
  productId: string;
  productName: string;
  productImage: string;
  orderType: 'buy' | 'rent';
  rentalDuration?: RentalDuration;
  quantity: number;
  mrp?: number;
  unitPrice: number;
  totalPrice: number;
}

export type OrderItem = OrderItemSummary;

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItemSummary[];
  orderType: 'purchase' | 'rental' | 'mixed';
  status: OrderStatus;
  shippingAddress: ShippingAddress;
  billingAddress?: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
  totalAmount?: number;
  // Razorpay payment linkage (online payments). Stored in the order's jsonb
  // blob — no schema migration needed. Card data itself is never stored.
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentLinkId?: string;
  paymentLinkUrl?: string;
  paymentLinkStatus?: 'Unpaid' | 'Pending' | 'Link Sent' | 'Paid' | 'Failed' | 'Cancelled';
  cashCollectedBy?: string;
  rentalStartDate?: string;
  rentalDuration?: RentalDuration;
  notes?: string;
  customerGstIn?: string;
  createdAt: string;
  updatedAt: string;
  deliveryTimeline: {
    status: OrderStatus;
    timestamp: string;
    description: string;
  }[];
}

export type RentalStatus =
  | 'Upcoming'
  | 'Booked'
  | 'Dispatched'
  | 'Active'
  | 'Due Soon'
  | 'Expiring Soon'
  | 'Return Requested'
  | 'Overdue'
  | 'Returned'
  | 'Completed'
  | 'Cancelled';

export interface RentalRecord {
  id: string;
  rentalId: string;
  orderId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  patientPhone?: string;
  productId: string;
  productName: string;
  productImage: string;
  startDate: string;
  endDate: string;
  duration: RentalDuration;
  monthlyAmount: number;
  totalAmount: number;
  securityDeposit: number;
  depositRefundStatus?: 'Held in Escrow' | 'Processing Refund' | 'Refunded';
  status: RentalStatus;
  deliveryAddress: string;
  deliveryCharge?: number;
  notes?: string;
  rentalPaymentStatus?: 'Unpaid' | 'Pending' | 'Link Sent' | 'Paid' | 'Failed' | 'Cancelled';
  paymentAmount?: number;
  refundAmount?: number;
  paymentMethod?: string;
  razorpayPaymentLinkId?: string;
  paymentLinkUrl?: string;
  razorpayRentalPaymentId?: string;
  paidAt?: string;
  cashCollectedBy?: string;
  createdAt?: string;
  renewalHistory?: {
    extendedAt: string;
    previousEndDate: string;
    newEndDate: string;
    additionalAmount: number;
  }[];
}

export type FollowUpStatus =
  | 'Pending'
  | 'Follow Up'
  | 'Contacted'
  | 'Active'
  | 'Converted'
  | 'Not Interested';

export interface FollowUpRecord {
  id: string;
  phone: string;
  name: string;
  email?: string;
  status: FollowUpStatus;
  notes?: string;
  followUpDate?: string;
  isManual: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  organization?: string;
  avatar?: string;
  totalOrders: number;
  activeRentals: number;
  totalSpent: number;
  addresses: ShippingAddress[];
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  author: {
    name: string;
    role: string;
    bio?: string;
    avatar?: string;
  };
  category: string;
  tags: string[];
  readingTime: string;
  publishedAt: string;
  updatedAt?: string;
  status: 'published' | 'draft';
  seo: SEOMetadata;
  faqs?: Array<{ question: string; answer: string }>;
  howTo?: {
    name: string;
    description?: string;
    step: Array<{ name: string; text: string }>;
  };
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'Rentals' | 'Purchase & Delivery' | 'Maintenance & Sterilization' | 'Pricing & Security Deposit' | 'Support';
  sortOrder: number;
  isActive: boolean;
}

/** A single call-to-action button on a homepage banner. */
export interface BannerCta {
  text: string;
  url: string;
}

export interface MarqueeItem {
  id: string;
  text: string;
  emoji?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Banner {
  id: string;
  heading: string;
  description: string;
  /** @deprecated Legacy single CTA. Superseded by `ctas`; kept for old banners. */
  ctaText: string;
  /** @deprecated Legacy single CTA. Superseded by `ctas`; kept for old banners. */
  ctaUrl: string;
  /** Up to 3 CTA buttons rendered in the hero (styled by position). */
  ctas?: BannerCta[];
  badge?: string;
  desktopImage: string;
  mobileImage?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: 'product' | 'callback' | 'bulk' | 'general';
  productName?: string;
  message: string;
  // Contact-form service intent (tabs) + equipment details.
  serviceType?: 'service_repair' | 'rental';
  city?: string;
  equipmentCategory?: string;
  brandModel?: string;
  status: 'New' | 'Contacted' | 'In Progress' | 'Resolved';
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
}

export interface SiteSettings {
  storeName: string;
  tagline: string;
  supportPhone: string;
  emergencyPhone: string;
  whatsappNumber: string; // WhatsApp business line for contact-form enquiries
  supportEmail: string;
  address: string;
  currency: string;
  deliveryFeeStandard: number;
  freeDeliveryThreshold: number;
  taxRate: number; // e.g. 0.12 (12%)
  announcementText: string;
  announcementActive: boolean;
  showStockBadge: boolean;
}

/** In-app admin console notification (e.g. a new paid order). Named to avoid
 * clashing with the DOM `Notification` global on the client. */
export type AdminNotificationType = 'ORDER_PAID' | 'CALLBACK_REQUEST';

export interface AdminNotification {
  id: string;
  type: AdminNotificationType | string;
  title: string;
  body: string;
  link?: string | null;
  read: boolean;
  data?: Record<string, unknown> | null;
  createdAt: string;
}

export type RepairStatus =
  | 'Requested'
  | 'Technician Assigned'
  | 'In Diagnostic'
  | 'Awaiting Approval'
  | 'In Repair'
  | 'Calibrated & Tested'
  | 'Completed'
  | 'Cancelled';

export type RepairPriority = 'Standard (24-48 hrs)' | 'Urgent (Same-Day)' | 'Critical ICU (2 Hours)';

export interface RepairRequest {
  id: string;
  ticketNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  city: string;
  equipmentType: string;
  brand: string;
  modelOrSerial?: string;
  issueDescription: string;
  priority: RepairPriority;
  serviceType: 'Doorstep Inspection' | 'Depot Overhaul' | 'Annual Maintenance (AMC)' | 'Repair';
  contactDate?: string;
  assignedTechnician?: string;
  assignedTechnicianPhone?: string;
  diagnosticNotes?: string;
  estimatedCost?: number;
  finalCost?: number;
  deliveryCharge?: number;
  status: RepairStatus;
  // Razorpay Payment Link settlement (stored in the jsonb blob — no migration).
  // Repairs are quoted manually, then collected via a payment link on the quote.
  repairPaymentStatus?: 'Unpaid' | 'Pending' | 'Link Sent' | 'Paid' | 'Failed' | 'Cancelled';
  paymentAmount?: number;
  paymentMethod?: string;
  cashCollectedBy?: string;
  razorpayPaymentLinkId?: string;
  paymentLinkUrl?: string;
  razorpayRepairPaymentId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Public, non-sensitive view of a repair request returned by the ticket
 * tracker. Excludes contact PII (name, phone, email) and the street address
 * so a guessed ticket number can't leak a customer's identity — only the
 * coarse service city is exposed.
 */
export interface RepairTrackingInfo {
  ticketNumber: string;
  status: RepairStatus;
  priority: RepairPriority;
  equipmentType: string;
  brand: string;
  modelOrSerial?: string;
  issueDescription: string;
  serviceType: RepairRequest['serviceType'];
  assignedTechnician?: string;
  diagnosticNotes?: string;
  estimatedCost?: number;
  finalCost?: number;
  deliveryCharge?: number;
  city: string;
  createdAt: string;
  updatedAt: string;
}

export interface CallbackRequest {
  id: string;
  name: string;
  mobile: string;
  productInterest?: string;
  status: 'New' | 'Contacted' | 'Resolved';
  createdAt: string;
}

export interface RepairServicePackage {
  id: string;
  title: string;
  category: string;
  description: string;
  turnaroundTime: string;
  basePrice: number;
  iconName: string;
  features: string[];
  isPopular?: boolean;
}

export interface RepairGalleryItem {
  id: string;
  brand: string;
  title: string;
  description?: string;
  imageUrl: string;
  altText?: string;
  sortOrder: number;
  isActive: boolean;
}
