import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import PolicyPage from '@/components/legal/PolicyPage';

export const metadata: Metadata = {
  title: 'Delivery & Installation Policy | Zimedcare',
  description: 'Zimedcare delivery policy — how medical equipment is dispatched, delivered, installed and tracked. Same-day delivery available in Mumbai, Pune & Lucknow.',
  alternates: { canonical: `${SITE_URL}/shipping` },
  robots: { index: true, follow: true },
};

export default function ShippingPage() {
  return (
    <PolicyPage
      title="Delivery & Installation Protocol"
      eyebrow="Logistics"
      intro="Everything you need to know about how your medical equipment is dispatched, delivered, installed, and tracked — from our workshop to your door."
      lastUpdated="1 November 2026"
      sections={[
        {
          heading: 'Delivery Coverage',
          paragraphs: [
            'We deliver across major metros, Tier-1 cities, and select Tier-2 cities throughout India. For rental equipment we additionally offer same-day and next-day service in Mumbai, Pune, Lucknow, and surrounding areas through our three physical service locations.',
            'Serviceability is verified automatically at checkout based on your pincode. If your area is not currently serviced, our team will contact you within 24 hours to explore alternatives.',
          ],
        },
        {
          heading: 'Delivery Timelines',
          bullets: [
            'In-stock purchase items: dispatched within the same business day (orders placed before 2 PM IST), delivered in 2–5 business days depending on location.',
            'Rental equipment in metro service zones (Mumbai, Pune, Lucknow): same-day delivery for orders confirmed before 12 PM IST; next-day for later orders.',
            'Rental equipment outside metro zones: 2–3 business days subject to availability.',
            'Bulk and institutional orders (hospitals, nursing homes, clinics): scheduled delivery coordinated directly by our operations team; a dedicated account manager will be assigned.',
          ],
        },
        {
          heading: 'Order Cut-off & Business Days',
          paragraphs: [
            'Our logistics cut-off is 2:00 PM IST on working days (Monday to Saturday, excluding public holidays). Orders placed after the cut-off or on holidays are processed the next working day.',
          ],
        },
        {
          heading: 'Installation & Usage Demonstration',
          paragraphs: [
            'Select devices — including oxygen concentrators, BiPAP/CPAP machines, hospital beds, air mattress pumps, and ventilators — are delivered with a free in-home installation and usage demonstration by one of our trained biomedical technicians.',
            'The demonstration covers correct operation, safety precautions, cleaning guidance, and what to do in an emergency. If a family member or caregiver will be operating the device, we recommend they be present during the demonstration.',
          ],
        },
        {
          heading: 'Sterilization & Hygiene Standards',
          paragraphs: [
            'Every rental unit undergoes our 7-stage sterilization protocol before dispatch: virucidal disinfection, UV-C irradiation, component inspection, function test, re-assembly with sealed disposables, QC sign-off, and tamper-evident packaging. The sealing tag must be intact on delivery — if it is broken or missing on arrival, please do not use the device and contact us immediately for a replacement.',
          ],
        },
        {
          heading: 'Delivery Tracking',
          paragraphs: [
            'Once your order is confirmed and dispatched you can track it in real time from your account under Orders. You will also receive SMS and email updates at key stages: order confirmed, dispatched, out for delivery, and delivered.',
            'For rental deliveries, our technician will call or message you approximately 30 minutes before arrival.',
          ],
        },
        {
          heading: 'Missed Deliveries',
          paragraphs: [
            'If a delivery attempt is unsuccessful because no one is available at the address, our team will contact you to reschedule. We will make up to two rescheduling attempts at no extra charge. If delivery cannot be completed after two attempts, the order may be held at a nearby service location for self-collection, or cancelled and refunded if you prefer.',
          ],
        },
        {
          heading: 'Shipping Charges',
          bullets: [
            'Free delivery applies to all rental orders and all purchase orders above ₹2,000 within our standard service zones.',
            'Purchase orders below ₹2,000 attract a flat shipping fee disclosed at checkout.',
            'Expedited same-day delivery outside of rental service zones may carry an additional express logistics fee.',
            'Delivery charges for institutional and bulk orders are quoted separately.',
          ],
        },
        {
          heading: 'Risk & Title',
          paragraphs: [
            'Risk in purchased goods passes to you on delivery. Title (ownership) passes on full receipt of payment. For rental equipment, title remains with Madina Medical Services for the entire rental period.',
          ],
        },
        {
          heading: 'Damaged in Transit',
          paragraphs: [
            'Inspect your delivery at the time of receipt. If equipment arrives visibly damaged, note it on the delivery acknowledgement, take photographs, and contact us within 24 hours. We will arrange a free replacement dispatch as soon as possible. Claims raised after 24 hours may be treated as post-delivery damage under our returns policy.',
          ],
        },
      ]}
    />
  );
}
