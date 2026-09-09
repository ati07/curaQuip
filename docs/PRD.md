# PRD.md

# Modern Medical Equipment E-commerce & Rental Platform

## 1. Product Overview

Build a modern, responsive e-commerce website for selling and renting medical equipment.

Reference website:
https://quali55care.com/

The reference website should be used only for understanding the type of products, information architecture, e-commerce flow, and business requirements. Do NOT copy its branding, logo, colors, exact UI, text, images, or visual design.

The new website must have its own modern visual identity and should feel cleaner, more premium, trustworthy, accessible, and mobile-first.

The business sells and rents medical equipment such as hospital beds, wheelchairs, walkers, oxygen equipment, CPAP/BiPAP machines, patient monitors, ICU equipment, and related products.

The platform has two major areas:

1. Public customer-facing e-commerce website
2. Secure admin dashboard/CMS for managing products, categories, inventory, orders, customers, content, and website settings

---

# 2. Goals

## Primary Goals

- Create a modern medical equipment e-commerce experience.
- Allow customers to browse, search, filter, compare, and view products.
- Support both purchase and rental products.
- Support rental durations such as daily, monthly, 3-month, 6-month, and yearly plans.
- Allow customers to add products to cart and complete checkout.
- Provide customer accounts and order/rental history.
- Allow administrators to manage the entire catalog without developer involvement.
- Allow administrators to upload multiple product images.
- Allow administrators to create and manage product specifications.
- Allow administrators to manage categories and subcategories.
- Provide inventory management.
- Provide order and rental management.
- Make the frontend responsive on desktop, tablet, and mobile.
- Build reusable components and database-driven pages.

---

# 3. Target Users

## Customers

People or organizations looking to:

- Buy medical equipment
- Rent medical equipment
- Find equipment quickly
- Compare equipment
- Understand product specifications
- Check rental pricing
- Place orders
- Track orders
- Manage rentals

## Administrators

Business staff who need to:

- Add products
- Edit products
- Delete/archive products
- Upload product images
- Manage prices
- Manage rental plans
- Manage stock
- Manage categories
- Manage orders
- Manage customers
- Manage blog content
- Manage homepage content
- Manage banners
- Manage enquiries

---

# 4. Reference Website Analysis

Reference:

https://quali55care.com/

The reference site contains:

- Homepage
- Medical equipment categories
- Product listing pages
- Product detail pages
- Search
- Cart
- Customer account/login
- Checkout
- Blog
- About Us
- Contact Us
- Privacy Policy
- Terms & Conditions
- Shipping & Delivery
- Returns & Exchanges

The new application should preserve the useful business concepts but improve:

- Visual hierarchy
- Product discovery
- Navigation
- Mobile UX
- Product cards
- Product detail presentation
- Search/filtering
- Checkout experience
- Admin experience
- Accessibility
- Performance

---

# 5. Public Website Information Architecture

## Main Routes

```text
/
├── /shop
├── /category/[slug]
├── /product/[slug]
├── /search
├── /compare
├── /wishlist
├── /cart
├── /checkout
├── /account
├── /account/orders
├── /account/rentals
├── /account/profile
├── /about
├── /contact
├── /faq
├── /blog
├── /blog/[slug]
├── /terms
├── /privacy
├── /shipping
└── /returns
```

---

# 6. Homepage

The homepage should be modern and conversion-focused.

## Header

Desktop:

- Logo
- Shop / Categories
- Search
- Account
- Wishlist
- Cart
- Contact/Call CTA

Mobile:

- Hamburger menu
- Logo
- Search
- Cart
- Account

Header should remain easy to use and optionally become sticky while scrolling.

## Homepage Sections

### 6.1 Announcement Bar

Example:

"Medical equipment delivered to your doorstep"

Should be configurable from admin.

### 6.2 Hero Section

Large modern hero section with:

- Strong headline
- Supporting text
- Primary CTA: Shop Equipment
- Secondary CTA: Rent Equipment
- Medical equipment imagery
- Trust indicators

Do not copy the reference site's hero design.

### 6.3 Shop by Category

Display categories using attractive cards.

Examples:

- Hospital Beds
- Wheelchairs
- Walkers
- Crutches
- Oxygen Concentrators
- Oxygen Cylinders
- CPAP
- BiPAP
- Ventilators
- Suction Machines
- Patient Monitors
- ICU Equipment

Include "View All Categories".

### 6.4 Featured Products

Grid of product cards.

Each card should support:

- Product image
- Product name
- Category
- Rating
- Purchase price
- Rental price
- Availability
- Wishlist button
- Quick View
- Add to Cart

### 6.5 Rental Highlight

Dedicated section explaining rental service.

Include:

- Flexible rental periods
- Home delivery
- Equipment support
- Easy return
- CTA: Explore Rentals

### 6.6 Best Sellers

Product carousel/grid.

### 6.7 Why Choose Us

Use 4-6 trust cards:

- Genuine equipment
- Sanitized equipment
- Fast delivery
- Flexible rentals
- Expert support
- Secure payments

### 6.8 How It Works

For rental:

```text
1. Select Equipment
2. Choose Rental Duration
3. Enter Address
4. Confirm Order
5. Receive Equipment
```

### 6.9 Testimonials

Customer reviews with:

- Name
- Rating
- Review
- Optional location

### 6.10 FAQ Preview

Show common questions with link to full FAQ page.

### 6.11 Blog Preview

Display latest 3-4 articles.

### 6.12 Newsletter / Contact CTA

Allow users to subscribe or request assistance.

### 6.13 Footer

Include:

- Company information
- Product categories
- Customer service
- Quick links
- Policies
- Contact information
- Social links
- Newsletter
- Copyright

---

# 7. Category Page

Route:

```text
/category/[slug]
```

Example:

```text
/category/hospital-beds
```

Layout:

- Breadcrumb
- Category title
- Category description
- Category image
- Product count
- Filters
- Sort dropdown
- Product grid

Filters:

- Buy / Rent
- Price
- Rental duration
- Availability
- Brand
- Rating
- Product type
- Features/specifications

Desktop:

- Left filter sidebar
- Product grid

Mobile:

- Filter button
- Sort button
- Bottom sheet/drawer filters

Pagination or infinite loading should be supported.

---

# 8. Product Card

Every product card should have:

- High-quality product image
- Product name
- Short subtitle
- Rating
- Review count
- Purchase price
- Rental price
- Rental duration label
- Stock/availability
- Wishlist
- Quick view
- Add to cart

Example:

```text
[ Product Image ]

5 Function Automatic Hospital Bed
★★★★★ 4.8

Buy: ₹42,000
Rent from: ₹9,000/month

[ View Details ] [ Add to Cart ]
```

---

# 9. Product Detail Page

Route:

```text
/product/[slug]
```

## Above the Fold

Left:

- Image gallery
- Main product image
- Thumbnail gallery
- Zoom

Right:

- Product name
- Rating
- SKU
- Availability
- Short description
- Purchase price
- Rental price
- Rental duration selector
- Quantity
- Add to Cart
- Buy Now
- Wishlist
- Enquiry CTA

## Purchase/Rental Selector

If product supports both:

```text
[ Buy ] [ Rent ]
```

Rental:

```text
Daily
Monthly
3 Months
6 Months
1 Year
```

The price must update dynamically based on selected duration.

## Product Details Tabs

- Description
- Specifications
- Features
- Rental Information
- Delivery Information
- Warranty
- Reviews

## Additional Information

Examples:

- Brand
- Country of Origin
- HSN Code
- SKU
- Dimensions
- Weight
- Capacity
- Warranty

## Related Products

Show related products based on category/subcategory.

## Frequently Bought Together

Optional.

---

# 10. Search

Route:

```text
/search?q=hospital+bed
```

Search should support:

- Product name
- SKU
- Category
- Brand
- Product description
- Specifications

Search page should show:

- Search query
- Result count
- Filters
- Sort
- Product grid
- Empty state
- Suggested searches

Header search should provide autocomplete.

---

# 11. Compare Products

Allow customers to compare compatible products.

Comparison fields:

- Product image
- Product name
- Purchase price
- Rental price
- Brand
- Dimensions
- Weight
- Capacity
- Features
- Warranty
- Availability

---

# 12. Wishlist

Customers can:

- Add/remove products
- View wishlist
- Move product to cart

Guest wishlist can use local storage.

Logged-in wishlist should be persisted in the database.

---

# 13. Cart

Cart should support:

- Product image
- Product name
- Buy/rent selection
- Rental duration
- Quantity
- Price
- Remove
- Save for later

Order summary:

- Subtotal
- Rental charges
- Delivery fee
- Discount
- Tax
- Total

CTA:

"Proceed to Checkout"

---

# 14. Checkout

Checkout should be simple and progressive.

Steps:

```text
1. Contact Information
2. Delivery Address
3. Order Type
4. Payment
5. Confirmation
```

For rental orders collect:

- Rental start date
- Rental duration
- Delivery address
- Optional notes

Order summary should always remain visible on desktop.

---

# 15. Customer Account

## Dashboard

Display:

- Recent orders
- Active rentals
- Pending orders
- Wishlist count

## My Orders

Show:

- Order ID
- Date
- Products
- Amount
- Status
- View Details

## My Rentals

Show:

- Product
- Rental start
- Rental end
- Duration
- Status
- Renewal option

## Profile

Allow:

- Name
- Phone
- Email
- Addresses

---

# 16. Authentication

Support:

- Phone/OTP or email authentication
- Login
- Registration
- Logout
- Password reset if password authentication is used

Protect customer account routes.

Protect admin routes separately using role-based access.

Roles:

```text
ADMIN
STAFF
CUSTOMER
```

---

# 17. Admin Dashboard

Route:

```text
/admin
```

Admin UI should have a professional dashboard layout.

## Sidebar

```text
Dashboard

Catalog
  Products
  Categories
  Brands
  Inventory

Sales
  Orders
  Rentals
  Payments

Customers
  Customers
  Enquiries

Content
  Homepage
  Banners
  Blog
  FAQ

Marketing
  Coupons
  Promotions

Settings
  General
  Delivery
  Payment
  Notifications
  Users/Roles
```

---

# 18. Admin Dashboard Overview

Display cards:

- Total Products
- Active Products
- Low Stock
- Total Orders
- Pending Orders
- Active Rentals
- Total Customers
- Revenue

Charts:

- Sales over time
- Rental revenue
- Orders by status
- Top products

Recent orders table.

Low stock products table.

---

# 19. Admin Product Management

Route:

```text
/admin/products
```

Features:

- Search
- Filter
- Sort
- Pagination
- Add Product
- Edit
- Archive
- Delete
- Duplicate
- Bulk actions
- Import products
- Export products

Table:

```text
Image
Product Name
SKU
Category
Type
Price
Rental Price
Stock
Status
Updated
Actions
```

---

# 20. Admin Add/Edit Product

Route:

```text
/admin/products/new
/admin/products/[id]/edit
```

## Basic Information

- Product name
- Slug
- SKU
- Category
- Subcategory
- Brand
- Status

Status:

```text
Draft
Published
Archived
Out of Stock
```

## Images

Support:

- Multiple images
- Drag and drop
- Reordering
- Main image selection
- Image deletion

Recommended:

- WebP/AVIF
- Optimized image delivery
- Alt text

## Description

Use rich text editor.

Fields:

- Short description
- Full description
- Features
- Usage instructions
- Safety information

## Pricing

Purchase:

- MRP
- Sale price

Rental:

- Daily price
- Weekly price
- Monthly price
- 3-month price
- 6-month price
- Yearly price

Admin can enable/disable individual rental durations.

## Inventory

- Stock quantity
- Low-stock threshold
- Availability
- Track inventory toggle

## Specifications

Dynamic specification rows:

```text
Specification | Value
Weight        | 85 kg
Dimensions    | 210 x 100 cm
Capacity      | 150 kg
Material      | Steel
Warranty      | 1 Year
```

Admin can add unlimited specification fields.

## Delivery

- Delivery available
- Delivery fee
- Estimated delivery time
- Serviceable locations

## SEO

- Meta title
- Meta description
- Canonical URL
- Open Graph image

---

# 21. Admin Category Management

Route:

```text
/admin/categories
```

Features:

- Create category
- Edit category
- Delete/archive
- Category image
- Category description
- Parent category
- Sort order
- Active/inactive
- SEO metadata

Category structure must support nested categories.

---

# 22. Admin Inventory

Route:

```text
/admin/inventory
```

Show:

- Product
- SKU
- Current stock
- Reserved stock
- Available stock
- Low-stock threshold
- Status

Allow:

- Stock adjustment
- Stock history
- Manual inventory update

For rental products, support equipment availability separately from consumable stock where appropriate.

---

# 23. Admin Orders

Route:

```text
/admin/orders
```

Statuses:

```text
Pending
Confirmed
Processing
Ready for Delivery
Out for Delivery
Delivered
Completed
Cancelled
Returned
Refunded
```

Order detail:

- Customer
- Products
- Buy/rent type
- Rental duration
- Address
- Payment
- Order timeline
- Delivery status
- Notes

Admin can update order status.

---

# 24. Admin Rentals

Route:

```text
/admin/rentals
```

Show:

- Rental ID
- Customer
- Product
- Start date
- End date
- Duration
- Amount
- Status

Statuses:

```text
Upcoming
Active
Due Soon
Overdue
Returned
Cancelled
```

Actions:

- Extend rental
- Mark returned
- Add notes
- View customer
- View order

---

# 25. Admin Customers

Route:

```text
/admin/customers
```

Show:

- Name
- Phone
- Email
- Orders
- Rentals
- Total spent
- Created date
- Status

Customer detail should show:

- Profile
- Orders
- Rentals
- Addresses
- Enquiries

---

# 26. Admin Blog

Routes:

```text
/admin/blog
/admin/blog/new
/admin/blog/[id]/edit
```

Support:

- Title
- Slug
- Featured image
- Author
- Category
- Content
- Tags
- SEO
- Publish date
- Draft/published

---

# 27. Admin Homepage Management

Allow administrators to modify:

- Hero heading
- Hero description
- Hero image
- CTA text
- Featured categories
- Featured products
- Promotional banners
- Testimonials
- FAQs
- Blog section

Avoid hardcoding homepage content.

---

# 28. Admin Banner Management

Support:

- Desktop image
- Mobile image
- Heading
- Description
- CTA
- CTA URL
- Start date
- End date
- Active/inactive
- Sort order

---

# 29. Admin FAQ Management

Admin can:

- Add FAQ
- Edit FAQ
- Delete FAQ
- Reorder FAQ
- Enable/disable FAQ

---

# 30. Admin Enquiries

Customers can submit:

- Product enquiry
- Callback request
- Bulk order enquiry
- General enquiry

Admin can manage:

- New
- Contacted
- In progress
- Resolved

---

# 31. Payments

Payment architecture should be provider-independent.

Support:

- Online payment
- Cash on delivery if enabled
- Payment status
- Refund status
- Transaction ID

Never store raw card information.

---

# 32. Coupons and Discounts

Admin can create:

- Percentage discount
- Fixed discount
- Product-specific coupon
- Category-specific coupon
- Minimum order amount
- Expiry date
- Usage limit

---

# 33. Notifications

Notifications should support:

- Order confirmation
- Payment confirmation
- Order status changes
- Rental starting
- Rental ending soon
- Rental overdue
- Admin alerts

Channels can include:

- Email
- SMS
- WhatsApp, if configured later

---

# 34. Database Entities

Recommended entities:

```text
User
Product
Category
Brand
ProductImage
ProductSpecification
Inventory
Cart
Wishlist
Order
OrderItem
Rental
Payment
Address
Coupon
Review
BlogPost
BlogCategory
FAQ
Banner
Enquiry
Notification
SiteSetting
AdminUser
AuditLog
```

---

# 35. Product Data Structure

Example:

```js
{
  name: "5 Function Automatic Hospital Bed",
  slug: "5-function-automatic-hospital-bed",
  sku: "BED-5F-001",

  categoryId: "...",
  subCategoryId: "...",
  brandId: "...",

  images: [
    {
      url: "...",
      alt: "5 Function Automatic Hospital Bed",
      isPrimary: true,
      sortOrder: 1
    }
  ],

  shortDescription: "...",
  description: "...",

  purchase: {
    enabled: true,
    mrp: 50000,
    salePrice: 42000
  },

  rental: {
    enabled: true,
    daily: 500,
    weekly: 3000,
    monthly: 9000,
    threeMonths: 24000,
    sixMonths: 42000,
    yearly: 75000
  },

  inventory: {
    quantity: 10,
    lowStockThreshold: 2,
    trackInventory: true
  },

  specifications: [
    {
      name: "Weight",
      value: "85 kg"
    },
    {
      name: "Capacity",
      value: "150 kg"
    }
  ],

  delivery: {
    available: true,
    estimatedDays: "1-2 days"
  },

  seo: {
    title: "...",
    description: "...",
    ogImage: "..."
  },

  status: "published"
}
```

---

# 36. Design Requirements

The design should be:

- Modern
- Premium
- Medical/trustworthy
- Clean
- Spacious
- Responsive
- Accessible
- Fast

Do not make the design look like a generic medical hospital website.

Use a modern e-commerce visual language.

Recommended:

- Strong typography
- Large product photography
- Rounded cards where appropriate
- Subtle shadows
- Clear CTAs
- Good whitespace
- Clean iconography
- Consistent spacing
- Clear hierarchy
- Excellent mobile experience

Do not overuse animations.

Animations should be subtle and purposeful.

---

# 37. Responsive Design

Must support:

- Mobile: 320px+
- Tablet: 768px+
- Desktop: 1024px+
- Large desktop: 1440px+

Mobile is not an afterthought.

All:

- Navigation
- Filters
- Product galleries
- Cart
- Checkout
- Admin tables
- Forms

must work properly on mobile.

---

# 38. Accessibility

Follow WCAG principles.

Requirements:

- Keyboard navigation
- Proper labels
- Alt text
- Focus states
- Semantic HTML
- Sufficient color contrast
- Accessible modals
- Accessible dropdowns
- Error messages
- Screen-reader-friendly buttons

---

# 39. SEO

Public pages must be SEO-friendly.

Support:

- Dynamic page titles
- Meta descriptions
- Canonical URLs
- Open Graph metadata
- Product structured data
- Breadcrumb structured data
- FAQ structured data where appropriate
- Sitemap
- Robots.txt
- SEO-friendly slugs

Product pages should be server-rendered/indexable.

---

# 40. Performance

Requirements:

- Optimized images
- Lazy loading
- Responsive images
- Code splitting
- Minimal client-side JavaScript
- Fast initial page load
- Avoid unnecessary API calls
- Pagination for large datasets
- Debounced search
- Caching where appropriate

---

# 41. Frontend Technology

The frontend will be generated initially using AI Studio.

Preferred stack:

- Next.js
- TypeScript
- React
- Tailwind CSS
- Modern component architecture

Use reusable components.

Suggested structure:

```text
components/
├── layout/
├── header/
├── footer/
├── product/
├── category/
├── cart/
├── checkout/
├── account/
├── admin/
├── forms/
├── modals/
└── ui/
```

---

# 42. Backend Compatibility

The frontend must be designed so it can later connect to a real backend API.

Do not hardcode product data throughout components.

Use:

```text
API/service layer
        ↓
React/Next.js components
        ↓
UI
```

For initial development, mock data can be used.

The mock data should follow the final database structure.

---

# 43. Admin Security

Admin area must be completely separated from customer UI.

Requirements:

- Authentication
- Role-based authorization
- Protected routes
- Session handling
- Audit logs
- Secure file uploads
- Input validation
- CSRF protection where applicable
- Rate limiting on authentication/API endpoints

Only authorized administrators can create/edit/delete products.

---

# 44. Product Image Upload

Admin must be able to:

1. Select multiple images
2. Upload images
3. Preview images
4. Reorder images
5. Select primary image
6. Remove images
7. Add alt text

The final application should be compatible with a cloud image storage provider such as Cloudinary or S3.

---

# 45. Important Business Rules

## Product

A product can be:

```text
Purchase only
Rental only
Purchase + Rental
```

## Rental

Rental durations are configurable per product.

Example:

```text
Daily
Weekly
Monthly
3 Months
6 Months
Yearly
```

## Inventory

The system must distinguish between:

- Total inventory
- Reserved inventory
- Available inventory

For rental products, availability must consider active rental periods.

---

# 46. Empty/Error/Loading States

Every dynamic section should have:

- Loading state
- Empty state
- Error state

Examples:

```text
No products found.

Try changing your filters or search terms.
```

Do not leave blank white areas.

---

# 47. Admin UX

Admin should prioritize productivity.

Use:

- Data tables
- Search
- Filters
- Bulk actions
- Confirmation dialogs
- Toast notifications
- Form validation
- Autosave where useful
- Draft/published states
- Pagination

Long forms should be divided into logical sections or tabs.

---

# 48. Analytics

Prepare the application for analytics.

Track:

- Product views
- Searches
- Add to cart
- Wishlist
- Checkout started
- Orders
- Rental selections
- Coupon usage

---

# 49. Acceptance Criteria

## Public Website

- User can browse categories.
- User can search products.
- User can filter products.
- User can open product details.
- User can choose buy/rent.
- User can select rental duration.
- User can add products to cart.
- User can manage cart.
- User can checkout.
- User can create/login to account.
- User can view orders.
- User can view rentals.
- User can manage wishlist.
- User can read blog posts.

## Admin

- Admin can login.
- Admin can view dashboard.
- Admin can create categories.
- Admin can create products.
- Admin can upload multiple images.
- Admin can edit products.
- Admin can archive/delete products.
- Admin can configure purchase pricing.
- Admin can configure rental pricing.
- Admin can configure rental durations.
- Admin can manage inventory.
- Admin can manage orders.
- Admin can manage rentals.
- Admin can manage customers.
- Admin can manage blogs.
- Admin can manage homepage banners/content.
- Admin can manage FAQs.
- Admin can manage enquiries.

---

# 50. AI Studio Frontend Generation Rules

When generating the frontend:

1. Build the complete website, not only a landing page.
2. Build every major public route.
3. Build the complete admin dashboard.
4. Use realistic medical equipment product data.
5. Use reusable components.
6. Use responsive layouts.
7. Use realistic empty/loading/error states.
8. Make all navigation links functional.
9. Use mock data where backend APIs are not available.
10. Keep mock data centralized.
11. Do not duplicate product components for each category.
12. Use dynamic category/product routes.
13. Build a polished admin product creation form.
14. Include multi-image upload UI.
15. Include product specifications management.
16. Include purchase/rental pricing.
17. Include inventory management.
18. Include order and rental management.
19. Use accessible forms.
20. Do not copy the reference site's exact visual design.
21. Use the reference site only to understand the business/product domain.
22. Create a new brand identity.
23. Prioritize mobile UX.
24. Do not leave unfinished placeholder sections.
25. Make the UI look production-ready.

---

# 51. Definition of Done

The frontend is considered complete when:

- Public e-commerce website is fully designed.
- Admin dashboard is fully designed.
- All primary routes exist.
- Product/category pages are dynamic.
- Product creation/editing UI is complete.
- Product image management UI is complete.
- Rental functionality is represented in the UI.
- Cart and checkout are complete.
- Customer account pages are complete.
- Order/rental admin pages are complete.
- Responsive behavior is implemented.
- Loading/empty/error states exist.
- Accessibility basics are implemented.
- SEO metadata structure is prepared.
- Mock data is centralized and realistic.
- No major page contains placeholder content.
- The application can be connected to a real backend without rewriting the UI architecture.
