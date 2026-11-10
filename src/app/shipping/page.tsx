'use client';

import PolicyPage from '@/components/legal/PolicyPage';

export default function ShippingPage() {
  return (
    <PolicyPage
      title="Shipping & Delivery"
      eyebrow="Logistics"
      intro="How and when your medical equipment reaches you — including installation, sterilization, and delivery timelines."
      lastUpdated="1 September 2026"
      sections={[
        {
          heading: 'Delivery Coverage',
          paragraphs: [
            'We deliver across major metros and Tier-1/Tier-2 cities in India. Serviceability is confirmed at checkout based on your delivery pincode.',
          ],
        },
        {
          heading: 'Delivery Timelines',
          bullets: [
            'In-stock equipment: dispatched within working hours, delivered in 2–4 business days.',
            'Rental equipment: same-day or next-day delivery in serviceable metro zones.',
            'Bulk and institutional orders: scheduled delivery coordinated by our team.',
          ],
        },
        {
          heading: 'Installation & Demonstration',
          paragraphs: [
            'Select devices (such as oxygen concentrators and hospital beds) include free installation and a usage demonstration by a trained technician at the time of delivery.',
          ],
        },
        {
          heading: 'Sterilization Guarantee',
          paragraphs: [
            'Every rental unit is professionally cleaned and sterilized before dispatch and sealed with a tamper-evident sterilization tag for your safety.',
          ],
        },
        {
          heading: 'Delivery Tracking',
          paragraphs: [
            'Once your order is confirmed, you can track its status in real time from your account under Orders. You will also receive updates via SMS and email at each stage.',
          ],
        },
      ]}
    />
  );
}
