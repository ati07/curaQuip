/**
 * Central seller / legal-entity details used on customer-facing documents
 * (invoices, receipts, emails). Kept in one place so there is a single source
 * of truth for the registered business identity.
 */
export const COMPANY = {
  legalName: 'MADINA MEDICAL SERVICES',
  brandName: 'Zimedcare',
  addressLine1: 'SHNO.B/112, SHEETAL SHOPPING CENTER, B P ROAD',
  addressLine2: 'NEAR SAIBABA MANDIR, Bhayandar East',
  city: 'Mira Bhayandar',
  state: 'Maharashtra',
  postalCode: '401105',
  country: 'India',
  phone: '+91 7977336546',
  email: 'info@zimedcare.com',
  website: 'zimedcare.com',

  // Optional company identifier shown on the invoice when set.
  cin: process.env.NEXT_PUBLIC_COMPANY_CIN || '', // optional; hidden if empty

  gstIn: '27BYSPS6246K1ZG',
} as const;

/** Composed one-line seller address for compact display. */
export const COMPANY_ADDRESS_LINE = [
  COMPANY.addressLine1,
  COMPANY.addressLine2,
  `${COMPANY.city}, ${COMPANY.state} ${COMPANY.postalCode}`,
  COMPANY.country,
]
  .filter(Boolean)
  .join(', ');
