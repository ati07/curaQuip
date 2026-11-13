import { SITE_URL } from '@/app/sitemap';
import { COMPANY } from '@/lib/company';

export const dynamic = 'force-static';

export function GET() {
  const content = `# ${COMPANY.brandName}

> ${COMPANY.brandName} (legal: ${COMPANY.legalName}) is an Indian medical equipment marketplace offering home rental, outright purchase, and doorstep biomedical repair services. Products include oxygen concentrators, ICU hospital beds, CPAP/BiPAP machines, wheelchairs, patient monitors, and ventilators. Operates across India with physical workshops in Mumbai, Pune, and Lucknow.

## Key Pages

- [Home](${SITE_URL}/): Landing page with featured product categories and hero banners.
- [Buy Medical Equipment](${SITE_URL}/buy): Server-rendered catalog of all products available for outright purchase.
- [Rent Medical Equipment](${SITE_URL}/rent): Server-rendered catalog of all products available for rental, with daily/monthly/long-term plans.
- [Equipment Catalog](${SITE_URL}/shop): Full filterable catalog — rent, buy, search by brand, category, and price.
- [Repair & AMC Services](${SITE_URL}/repair): Book doorstep biomedical repair or Annual Maintenance Contract (AMC) for home medical equipment.
- [FAQ](${SITE_URL}/faq): Answers about delivery, sterilization, pricing, returns, and support.
- [About](${SITE_URL}/about): Company mission, team values, and B2B partnership information.
- [Contact](${SITE_URL}/contact): Enquiry form, WhatsApp contact, and workshop location addresses.
- [Blog](${SITE_URL}/blog): Educational articles on home medical care, equipment selection, and clinical guidance.

## Product Categories

- [Oxygen Concentrators](${SITE_URL}/category/oxygen-concentrator)
- [CPAP Machines](${SITE_URL}/category/cpap)
- [BiPAP / VPAP Machines](${SITE_URL}/category/bipap)
- [Hospital Beds / ICU Beds](${SITE_URL}/category/hospital-beds)
- [Wheelchairs & Mobility](${SITE_URL}/category/wheelchair)
- [Patient Monitors](${SITE_URL}/category/patient-monitor)
- [Ventilators](${SITE_URL}/category/ventilator)

## Contact

- Phone: ${COMPANY.phone}
- Email: ${COMPANY.email}
- Head Office: ${COMPANY.addressLine1}, ${COMPANY.addressLine2}, ${COMPANY.city}, ${COMPANY.state} ${COMPANY.postalCode}, ${COMPANY.country}

## Sitemap

${SITE_URL}/sitemap.xml
`;

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
    },
  });
}
