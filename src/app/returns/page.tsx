import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import PolicyPage from '@/components/legal/PolicyPage';

export const metadata: Metadata = {
  title: 'Returns & Refund Policy | Zimedcare',
  description: 'Zimedcare returns policy — hassle-free returns, exchange and security-deposit refund process for medical equipment purchases and rentals.',
  alternates: { canonical: `${SITE_URL}/returns` },
  robots: { index: true, follow: true },
};

export default function ReturnsPage() {
  return (
    <PolicyPage
      title="Return, Exchange & Deposit Refund"
      eyebrow="After-Sales"
      intro="Our goal is a hassle-free experience. This policy covers your return and refund rights for purchases, the security-deposit process for rentals, and how quickly you get your money back."
      lastUpdated="1 November 2026"
      sections={[
        {
          heading: 'Return Window — Purchased Equipment',
          paragraphs: [
            'You may return purchased equipment within 7 days of delivery for a full refund, provided the conditions below are met. Beyond 7 days, returns are accepted only for equipment that is defective or was damaged on arrival.',
          ],
        },
        {
          heading: 'Return Conditions',
          bullets: [
            'Item is in its original, unused condition and has not been activated or powered on (except for initial inspection).',
            'All original accessories, cables, manuals, warranty cards, and packaging are intact and included.',
            'The sterilization seal (where applicable) is unbroken.',
            'A return request has been raised through your account or via our support team before the 7-day window closes.',
          ],
        },
        {
          heading: 'Non-Returnable Items',
          paragraphs: [
            'Certain items cannot be returned once delivered, for hygiene and safety reasons:',
          ],
          bullets: [
            'Consumables and single-use supplies (masks, tubing, filters, cannulas, electrode pads).',
            'Personal-use hygiene items once opened or unsealed.',
            'Custom-ordered or made-to-measure equipment.',
            'Items where the serial number, warranty sticker, or sterilization seal has been tampered with or removed.',
            'Software licences and digital downloads.',
          ],
        },
        {
          heading: 'Defective or Damaged-on-Arrival Items',
          paragraphs: [
            'If your equipment arrives defective, malfunctions within the first 7 days, or is visibly damaged on delivery, you are entitled to a free replacement or full refund at your choice. Please report the issue within 24 hours of delivery with photographs. Our technician may arrange a home visit to verify the defect before the replacement is dispatched.',
          ],
        },
        {
          heading: 'Exchanges',
          paragraphs: [
            'We offer exchanges only for items that are defective, damaged on arrival, or incorrectly dispatched. We do not exchange items for a different model or specification once the original item has been used. If you need a different model, please return the unused item within the 7-day window and place a new order.',
          ],
        },
        {
          heading: 'How to Request a Return',
          bullets: [
            'Log in to your account and open the relevant order under Orders.',
            'Select "Request Return" and choose the reason.',
            'Our team will review and confirm eligibility within 1–2 business days.',
            'For defective items, we arrange a free doorstep pickup. For change-of-mind returns, the return shipping cost is the customer\'s responsibility.',
            'Once we receive and inspect the item, the refund is processed.',
          ],
        },
        {
          heading: 'Rental Returns',
          bullets: [
            'Schedule a pickup before or on your rental end date through your account or by calling us.',
            'Our technician will collect the equipment, perform an on-site inspection, and issue a collection receipt.',
            'The security deposit is released within 3 business days of a successful inspection.',
            'Damage beyond normal wear (scratches, dents, broken parts, missing accessories) will be assessed; the repair or replacement cost will be deducted from the deposit with a written breakdown provided to you beforehand.',
            'Late returns are charged at the applicable daily rental rate from the day after the agreed end date.',
          ],
        },
        {
          heading: 'Refund Timelines',
          paragraphs: [
            'Once a return is approved and the item is received or the rental equipment is cleared on inspection, refunds are processed as follows:',
          ],
          bullets: [
            'Credit/debit card and net banking: 5–7 business days to the original payment method.',
            'UPI: 2–3 business days.',
            'Razorpay wallet or store credit: 1 business day.',
            'Rental security deposits: within 3 business days of a successful return inspection.',
          ],
        },
        {
          heading: 'Non-Refundable Charges',
          bullets: [
            'Delivery and installation fees are non-refundable once the service has been successfully rendered, except where the item was defective on arrival.',
            'Same-day express delivery surcharges are non-refundable.',
            'Rental days already elapsed are non-refundable.',
            'Any repair or servicing fees are non-refundable once the work has been completed and approved by you.',
          ],
        },
        {
          heading: 'Partial Refunds',
          paragraphs: [
            'A partial refund may be issued where equipment is returned in a condition that is not unused but is not defective — for example, minor cosmetic wear on a device returned within 7 days. The partial deduction reflects reasonable depreciation and will be communicated to you before it is applied.',
          ],
        },
        {
          heading: 'Contact for Return Queries',
          paragraphs: [
            'Reach our returns team at info@zimedcare.com or call +91 7977336546. Please have your order number ready. We aim to resolve all return queries within 2 business days.',
          ],
        },
      ]}
    />
  );
}
