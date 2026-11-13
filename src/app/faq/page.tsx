import type { Metadata } from 'next';
import { faqRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import FAQPageClient from '@/components/faq/FAQPageClient';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | Zimedcare Medical Equipment',
  description:
    'Find answers about renting and buying medical equipment, delivery timelines, installation, sterilization, pricing, and support. Zimedcare ships across India.',
  alternates: { canonical: `${SITE_URL}/faq` },
  openGraph: {
    title: 'FAQ — Zimedcare Medical Equipment Help Centre',
    description:
      'Everything you need to know about renting or buying home medical equipment in India.',
    url: `${SITE_URL}/faq`,
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'FAQ | Zimedcare',
    description: 'Answers about rentals, delivery, pricing, and support.',
  },
};

export default async function FAQPage() {
  const all = await faqRepo.getAll();
  const activeFaqs = all
    .filter((f) => f.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const faqPageJsonLd =
    activeFaqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: activeFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }
      : null;

  return (
    <>
      {faqPageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd) }}
        />
      )}
      <FAQPageClient faqs={activeFaqs} />
    </>
  );
}
