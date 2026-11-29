import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import PolicyPage from '@/components/legal/PolicyPage';

export const metadata: Metadata = {
  title: 'Privacy Policy | Zimedcare',
  description: 'Zimedcare privacy policy — how we collect, protect and use your personal data when you rent, buy or repair medical equipment with us.',
  alternates: { canonical: `${SITE_URL}/privacy` },
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Patient Privacy & Data Security"
      eyebrow="Privacy"
      intro="Your privacy is a responsibility we take seriously. This policy explains what information Zimedcare collects, why we collect it, how we protect it, and the choices you have."
      lastUpdated="1 November 2026"
      sections={[
        {
          heading: 'Information We Collect',
          bullets: [
            'Identity information: your name, email address, and phone number when you create an account or place an order.',
            'Delivery and billing addresses needed to fulfil purchases and rentals.',
            'Order, rental, and repair history to provide ongoing support and warranty coverage.',
            'Health-related context you voluntarily share when booking a repair or requesting a clinical equipment recommendation (used only for that purpose, never shared commercially).',
            'Payment method details — we see only the last four digits; full card or bank credentials are never stored by us.',
            'Device and usage data: browser type, IP address, pages visited, and referral source, used to improve platform performance and security.',
          ],
        },
        {
          heading: 'How We Use Your Information',
          bullets: [
            'To confirm, process, and deliver your orders, rentals, and repair requests.',
            'To communicate order and rental status updates via SMS, email, and in-app notifications.',
            'To issue invoices, receipts, and GST-compliant documents.',
            'To respond to support requests, warranty claims, and return queries.',
            'To detect and prevent fraudulent transactions and platform abuse.',
            'To send product recommendations and service promotions — only where you have given consent, which you can withdraw at any time.',
            'To comply with legal and regulatory obligations under Indian law.',
          ],
        },
        {
          heading: 'Payment Data',
          paragraphs: [
            'All payment transactions are handled by our PCI-DSS compliant payment gateway partner (Razorpay). Zimedcare does not receive, process, or store your complete card, UPI, or bank account details. Any dispute about a payment transaction must be raised with both Zimedcare and the payment gateway.',
          ],
        },
        {
          heading: 'Data Sharing',
          paragraphs: [
            'We share your information only where necessary to deliver our services or as required by law. Categories of third parties we may share with include:',
          ],
          bullets: [
            'Logistics and courier partners, to arrange delivery and pickup.',
            'Payment processors, to authorise and settle transactions.',
            'SMS and email communication providers, to send you order updates.',
            'Cloud infrastructure providers hosting our platform (data stored in India or regions with adequate protection).',
            'Government authorities and courts, where legally compelled.',
          ],
        },
        {
          heading: 'What We Never Do',
          bullets: [
            'We never sell, rent, or trade your personal information to third parties for their own marketing.',
            'We never share health-related information you provide for a clinical recommendation with any party other than the technician or clinical advisor handling your request.',
            'We never use your data to build profiles for sale to advertisers.',
          ],
        },
        {
          heading: 'Cookies & Tracking',
          paragraphs: [
            'We use essential cookies to operate the platform (session management, security tokens). We also use analytics cookies to understand how visitors use our site and improve it. You can disable non-essential cookies through your browser settings at any time, though this may affect some platform features.',
          ],
        },
        {
          heading: 'Data Retention',
          paragraphs: [
            'We retain your personal information for as long as your account is active and for a reasonable period afterward to meet legal, tax, and accounting requirements. Order and invoice records are retained for a minimum of 7 years as required by Indian GST law. When retention is no longer required, data is securely deleted or anonymised.',
          ],
        },
        {
          heading: 'Data Security',
          paragraphs: [
            'We apply industry-standard technical and organisational safeguards including HTTPS encryption in transit, encrypted storage for sensitive fields, role-based access controls so only authorised staff can view personal data, and audit logging of data access events. Despite these measures, no system is completely immune — if you suspect your account has been compromised, contact us immediately.',
          ],
        },
        {
          heading: 'Your Rights',
          bullets: [
            'Access: request a copy of the personal information we hold about you.',
            'Correction: ask us to update inaccurate or incomplete information.',
            'Deletion: request deletion of your data where we have no legal basis to retain it.',
            'Restriction: ask us to pause processing while a dispute is resolved.',
            'Withdrawal of consent: opt out of marketing communications at any time via the unsubscribe link in any email or by contacting support.',
          ],
        },
        {
          heading: 'Minors',
          paragraphs: [
            'Our platform is intended for users aged 18 and above. We do not knowingly collect personal information from persons under 18. If you believe a minor has submitted information to us, please contact us and we will delete it promptly.',
          ],
        },
        {
          heading: 'Changes to This Policy',
          paragraphs: [
            'We may update this policy as our services and legal obligations evolve. The revised policy will be published here with an updated date. Where changes are significant we will notify you by email.',
          ],
        },
        {
          heading: 'Contact Our Data Team',
          paragraphs: [
            'To exercise any of your rights or to raise a privacy concern, email us at info@zimedcare.com or write to: Madina Medical Services, SHNO.B/112, Sheetal Shopping Center, B P Road, Near Saibaba Mandir, Bhayandar East, Mira-Bhayandar, Maharashtra 401105. We aim to respond within 10 business days.',
          ],
        },
      ]}
    />
  );
}
