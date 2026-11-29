import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import ContactPageClient from '@/components/contact/ContactPageClient';

export const metadata: Metadata = {
  title: 'Contact Zimedcare | Rental Enquiry & Equipment Support',
  description:
    'Contact Zimedcare for medical equipment rental enquiries, service & repair bookings, bulk orders, or general support. Offices in Mumbai, Pune & Lucknow. Call +91 7977336546.',
  alternates: { canonical: `${SITE_URL}/contact` },
  openGraph: {
    title: 'Contact Zimedcare — Medical Equipment Support & Rentals',
    description:
      'Reach our care team for equipment rentals, doorstep repair, or bulk procurement. Available Mon–Sat 8am–9pm, emergency line 24x7.',
    url: `${SITE_URL}/contact`,
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Contact Zimedcare',
    description: 'Rental enquiries, repair bookings & support. +91 7977336546.',
  },
};

const contactPageJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'Contact Zimedcare Medical',
  url: `${SITE_URL}/contact`,
  description: 'Contact page for medical equipment rental, repair and purchase enquiries.',
  mainEntity: {
    '@type': 'Organization',
    name: 'Zimedcare Medical (Madina Medical Services)',
    url: SITE_URL,
    telephone: '+917977336546',
    email: 'info@zimedcare.com',
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+917977336546',
        contactType: 'customer service',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
        contactOption: 'TollFree',
        hoursAvailable: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], opens: '09:00', closes: '21:00' },
      },
    ],
  },
};

export default function ContactPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageJsonLd) }} />
      <ContactPageClient />
    </>
  );
}
