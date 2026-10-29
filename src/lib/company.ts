/**
 * Central seller / legal-entity details used on customer-facing documents
 * (tax invoices, receipts, emails). Kept in one place so there is a single
 * source of truth for the registered business identity.
 *
 * ⚠️ FILL IN BEFORE GOING LIVE: `gstin`, `cin`, and `defaultHsn` are
 * placeholders. A GST tax invoice is not legally valid without the correct
 * GSTIN. Replace the placeholder values with the registered ones (or set the
 * matching env vars, which take precedence).
 */
export const COMPANY = {
  legalName: 'Zimedcare Medical Systems Ltd.',
  brandName: 'Zimedcare',
  addressLine1: 'Zimedcare Healthcare Complex',
  addressLine2: 'Outer Ring Road',
  city: 'Bangalore',
  state: 'Karnataka',
  // GST state code for Karnataka. Used to decide CGST+SGST (intra-state) vs
  // IGST (inter-state) when the billing state differs.
  stateCode: '29',
  postalCode: '560103',
  country: 'India',
  phone: '+91 7977336546',
  email: 'care@zimedcare.com',
  website: 'zimedcare.com',

  // Legal / tax identifiers — REPLACE with the registered values.
  gstin: process.env.NEXT_PUBLIC_COMPANY_GSTIN || '29XXXXXXXXXXXZ5', // placeholder
  cin: process.env.NEXT_PUBLIC_COMPANY_CIN || '', // optional; hidden if empty
  // Default HSN/SAC shown per line when a product has none. 9018 = medical
  // instruments & appliances. Adjust per your catalogue if needed.
  defaultHsn: '9018',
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
