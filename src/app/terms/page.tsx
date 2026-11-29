import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import PolicyPage from '@/components/legal/PolicyPage';

export const metadata: Metadata = {
  title: 'Terms of Service | Zimedcare',
  description: 'Terms and conditions for using Zimedcare — medical equipment rental agreements, purchase terms, and service policies.',
  alternates: { canonical: `${SITE_URL}/terms` },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms of Service & Rental Agreement"
      eyebrow="Legal"
      intro="Please read these terms carefully before using Zimedcare or placing an order. By accessing our platform you agree to be bound by all provisions below."
      lastUpdated="1 November 2026"
      sections={[
        {
          heading: 'About Our Platform',
          paragraphs: [
            'Zimedcare is an online platform operated by Madina Medical Services for the purchase, rental, and repair of medical equipment in India. These terms govern every interaction you have with our website, mobile site, and customer support channels.',
            'By using the platform you confirm that you have read, understood, and agreed to these terms. If you are placing an order on behalf of an institution or a third party you also confirm that you have the authority to bind that entity.',
          ],
        },
        {
          heading: 'Eligibility',
          paragraphs: [
            'You must be at least 18 years of age and capable of forming a legally binding contract under Indian law. Certain prescription-class devices may require supporting documentation — a prescription, discharge summary, or clinical referral — before we can confirm your order.',
          ],
        },
        {
          heading: 'Accuracy of Information',
          paragraphs: [
            'We make every effort to ensure product descriptions, images, and pricing are accurate. However, errors can occur. If we discover an error in an order you have placed, we will inform you and give you the choice of continuing with the corrected order or cancelling it for a full refund. We reserve the right to cancel any order where we believe information was submitted incorrectly or in bad faith.',
          ],
        },
        {
          heading: 'Pricing & Payments',
          paragraphs: [
            'All prices are displayed in Indian Rupees (INR) and are inclusive of applicable taxes unless stated otherwise. Prices may change without prior notice, but changes will never apply to an order already confirmed by us.',
            'Payments are processed through our PCI-DSS compliant payment partner. Zimedcare never stores raw card, UPI, or bank credentials. By placing an order you authorise us to charge the full amount due, including delivery fees, at checkout.',
          ],
        },
        {
          heading: 'Rental Agreement',
          bullets: [
            'Rental periods are billed on the cycle you select (daily, weekly, or monthly) and begin on the confirmed delivery date.',
            'A refundable security deposit is collected at checkout and held until the equipment is returned, inspected, and cleared.',
            'You are responsible for the reasonable care and safe use of rented equipment throughout the rental period.',
            'Equipment must be returned in the same working condition as delivered, subject to fair wear and tear.',
            'Late returns are charged at the applicable daily rental rate for each additional day until the item is collected.',
            'Zimedcare reserves the right to recall rented equipment if the rental terms are breached or if clinical safety concerns are raised.',
          ],
        },
        {
          heading: 'Security Deposits',
          paragraphs: [
            'Security deposits are collected to cover potential damage, loss, or non-return of rental equipment. Deposits are refunded within 3 business days of a successful return inspection. Any deductions for damage beyond normal wear will be communicated to you in writing with a transparent breakdown before they are applied.',
          ],
        },
        {
          heading: 'Repair Services',
          paragraphs: [
            'Repair bookings are subject to a technician assessment. Estimates are provided before work begins, and no repairs are carried out without your consent. Payment for repair services is due on completion unless prepaid at booking. Zimedcare is not responsible for data loss or configuration changes during the repair process.',
          ],
        },
        {
          heading: 'Order Cancellations',
          paragraphs: [
            'Purchase orders may be cancelled before dispatch for a full refund. Once an item has been dispatched our Returns & Refunds policy applies. Rental cancellations made more than 24 hours before the confirmed delivery date will receive a full refund. Cancellations made within 24 hours of delivery may be subject to a cancellation fee.',
          ],
        },
        {
          heading: 'Prohibited Uses',
          paragraphs: [
            'You agree not to use our platform for any purpose that is unlawful or prohibited by these terms. Prohibited uses include, but are not limited to: submitting false or fraudulent orders; re-selling rented equipment; tampering with or misrepresenting a device\'s technical parameters; using the platform in a manner that could damage, disable, or impair it; and any activity that infringes the rights of others.',
          ],
        },
        {
          heading: 'Intellectual Property',
          paragraphs: [
            'All content on the Zimedcare platform — including text, images, logos, product descriptions, and software — is owned by or licensed to Madina Medical Services and is protected by Indian intellectual property law. You may not copy, distribute, or commercially exploit any content without our prior written consent.',
          ],
        },
        {
          heading: 'Disclaimer of Warranties',
          paragraphs: [
            'Zimedcare provides equipment to support patient care at home and in clinical settings. We do not provide medical advice, diagnoses, or treatment recommendations. All equipment should be used only as directed by a qualified healthcare professional.',
            'The platform and its content are provided "as is". While we take every reasonable step to ensure reliability, we do not warrant uninterrupted or error-free operation.',
          ],
        },
        {
          heading: 'Limitation of Liability',
          paragraphs: [
            'To the maximum extent permitted under Indian law, Madina Medical Services shall not be liable for any indirect, incidental, special, or consequential damages arising out of your use of the platform or any equipment purchased or rented through it. Our total liability to you for any claim arising under these terms shall not exceed the amount you paid for the specific product or service giving rise to the claim.',
          ],
        },
        {
          heading: 'Indemnification',
          paragraphs: [
            'You agree to indemnify, defend, and hold harmless Madina Medical Services and its directors, employees, and agents from any claims, liabilities, damages, or expenses — including reasonable legal fees — arising from your use of the platform or your breach of these terms.',
          ],
        },
        {
          heading: 'Changes to These Terms',
          paragraphs: [
            'We may update these terms from time to time. The most recent version will always be published on this page with an updated date. Continued use of the platform after changes are posted constitutes acceptance of the revised terms. For material changes we will also notify you by email.',
          ],
        },
        {
          heading: 'Governing Law & Jurisdiction',
          paragraphs: [
            'These terms are governed by the laws of India. Any dispute arising out of or in connection with these terms shall be subject to the exclusive jurisdiction of the courts located in Mira-Bhayandar, Maharashtra, the registered place of business of Madina Medical Services.',
          ],
        },
        {
          heading: 'Contact Us',
          paragraphs: [
            'For questions about these terms, write to us at info@zimedcare.com or call +91 7977336546. Our registered address is: Madina Medical Services, SHNO.B/112, Sheetal Shopping Center, B P Road, Near Saibaba Mandir, Bhayandar East, Mira-Bhayandar, Maharashtra 401105.',
          ],
        },
      ]}
    />
  );
}
