'use client';

import PolicyPage from '@/components/legal/PolicyPage';

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      intro="Your privacy matters. This policy explains what information Zimedcare Medical collects, how we use it, and the choices you have."
      lastUpdated="1 September 2026"
      sections={[
        {
          heading: 'Information We Collect',
          bullets: [
            'Account details such as your name, email address, and phone number.',
            'Delivery and billing addresses required to fulfil orders and rentals.',
            'Order, rental, and service history to provide support and warranty coverage.',
            'Technical data such as device type and usage analytics to improve the platform.',
          ],
        },
        {
          heading: 'How We Use Your Information',
          bullets: [
            'To process and deliver your orders, rentals, and repair requests.',
            'To provide customer support and respond to enquiries.',
            'To send order updates, rental reminders, and, with consent, marketing communications.',
            'To detect and prevent fraud and to comply with legal obligations.',
          ],
        },
        {
          heading: 'Payment Data',
          paragraphs: [
            'We do not store your raw card or bank details. All payment information is handled directly by our PCI-DSS compliant payment gateway partner.',
          ],
        },
        {
          heading: 'Data Sharing',
          paragraphs: [
            'We share data only with trusted service providers (logistics, payments, and communications) strictly to operate our services, and where required by law. We never sell your personal information.',
          ],
        },
        {
          heading: 'Data Security',
          paragraphs: [
            'We apply industry-standard technical and organisational measures — including encryption in transit, access controls, and audit logging — to protect your information.',
          ],
        },
        {
          heading: 'Your Rights',
          bullets: [
            'Access, correct, or delete your personal information.',
            'Withdraw consent for marketing communications at any time.',
            'Request a copy of the data we hold about you.',
          ],
        },
        {
          heading: 'Contact',
          paragraphs: [
            'For any privacy-related requests, email our Data Protection team at care@zimedcare.com.',
          ],
        },
      ]}
    />
  );
}
