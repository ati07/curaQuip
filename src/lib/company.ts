/**
 * Central seller / legal-entity details used on customer-facing documents
 * (invoices, receipts, emails). Kept in one place so there is a single source
 * of truth for the registered business identity.
 */
export const COMPANY = {
  legalName: 'Zimedcare Medical Systems Ltd.',
  brandName: 'Zimedcare',
  addressLine1: 'Zimedcare Healthcare Complex',
  addressLine2: 'Outer Ring Road',
  city: 'Bangalore',
  state: 'Karnataka',
  postalCode: '560103',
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
