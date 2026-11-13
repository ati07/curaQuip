import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHero from '@/components/layout/PageHero';
import { COMPANY, WORKSHOP_LOCATIONS } from '@/lib/company';
import { SITE_URL } from '@/app/sitemap';
import {
  HeartPulse,
  ShieldCheck,
  Truck,
  Wrench,
  Users,
  Sparkles,
  Building2,
  ArrowRight,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Zimedcare | Medical Equipment Rental & Sales in India',
  description:
    'Zimedcare delivers certified medical equipment across India — oxygen concentrators, ICU beds, CPAP/BiPAP, wheelchairs & more. Buy, rent, or repair with doorstep support.',
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: 'About Zimedcare — Medical Equipment for Home & Hospital Care',
    description:
      'Trusted by 25,000+ patients across 180+ cities. Zimedcare offers flexible rentals, transparent pricing, and ISO-certified biomedical servicing.',
    url: `${SITE_URL}/about`,
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'About Zimedcare',
    description: 'Certified medical equipment delivered to your door. Buy, rent or repair.',
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: COMPANY.brandName,
  legalName: COMPANY.legalName,
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  telephone: COMPANY.phone,
  email: COMPANY.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: `${COMPANY.addressLine1}, ${COMPANY.addressLine2}`,
    addressLocality: COMPANY.city,
    addressRegion: COMPANY.state,
    postalCode: COMPANY.postalCode,
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: COMPANY.phone,
    contactType: 'customer support',
    availableLanguage: ['English', 'Hindi'],
    areaServed: 'IN',
  },
};

const STATS = [
  { label: 'Devices delivered', value: '25,000+' },
  { label: 'Cities served', value: '180+' },
  { label: 'Uptime on rentals', value: '99.2%' },
  { label: 'Certified technicians', value: '120+' },
];

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Safety First',
    body: 'Every device is inspected, sterilized, and certified before it reaches a patient. Zero compromises on hygiene.',
  },
  {
    icon: HeartPulse,
    title: 'Patient-Centred',
    body: 'We design our rentals, purchases, and support around real recovery journeys — not just transactions.',
  },
  {
    icon: Truck,
    title: 'Reliable Logistics',
    body: 'Same-day and next-day delivery in serviceable zones, with installation and demonstration included.',
  },
  {
    icon: Wrench,
    title: 'Always Serviceable',
    body: 'An in-house repair and maintenance network keeps critical equipment running when it matters most.',
  },
];

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <div className="min-h-screen flex flex-col bg-white">
        <Header />
        <main className="flex-1">
          <PageHero
            eyebrow="About Zimedcare"
            title="Medical equipment, made accessible."
            subtitle="Zimedcare Medical helps patients, caregivers, and healthcare providers buy, rent, and service trusted medical equipment — delivered safely, sterilized, and supported end to end."
            crumbs={[{ label: 'Home', href: '/' }, { label: 'About Us' }]}
          />

          {/* Stats */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {STATS.map((s) => (
                <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-center">
                  <div className="text-2xl sm:text-3xl font-black text-teal-600">{s.value}</div>
                  <div className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Mission */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-600 uppercase tracking-wider mb-3">
                <Sparkles className="w-4 h-4" /> Our Mission
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                Making quality care equipment available to everyone, everywhere.
              </h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Recovery shouldn&apos;t be delayed by the cost or complexity of getting the right equipment. We built Zimedcare
                to remove that friction — offering flexible rentals, transparent pricing, and dependable servicing so that
                hospitals, clinics, and families can focus on what matters: getting better.
              </p>
              <p className="mt-4 text-slate-600 leading-relaxed">
                From oxygen concentrators and hospital beds to mobility aids and monitoring devices, every product on our
                platform is vetted for quality and backed by responsive human support.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 transition-colors"
                >
                  Browse Equipment <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors"
                >
                  Talk to Us
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {VALUES.map((v) => {
                const Icon = v.icon;
                return (
                  <div key={v.title} className="rounded-2xl bg-slate-50 border border-slate-100 p-6">
                    <div className="w-11 h-11 rounded-xl bg-teal-600/10 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-teal-600" />
                    </div>
                    <h3 className="font-bold text-slate-900">{v.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{v.body}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* For providers */}
          <section className="bg-slate-50 border-y border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid md:grid-cols-3 gap-6">
              <div className="md:col-span-1">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-600 uppercase tracking-wider mb-3">
                  <Building2 className="w-4 h-4" /> For Providers
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Partnering with hospitals & clinics
                </h2>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  Bulk procurement, managed rental fleets, and priority servicing SLAs for institutions of every size.
                </p>
              </div>
              <div className="md:col-span-2 grid sm:grid-cols-2 gap-4">
                {[
                  { icon: Users, title: 'Dedicated Account Manager', body: 'A single point of contact for procurement, billing, and support.' },
                  { icon: Truck, title: 'Managed Fleet Rentals', body: 'Scale equipment up or down with predictable monthly billing.' },
                  { icon: Wrench, title: 'Priority Servicing', body: 'Guaranteed response times and preventive maintenance schedules.' },
                  { icon: ShieldCheck, title: 'Compliance & Audit', body: 'Sterilization logs and service records for every unit.' },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="rounded-2xl bg-white border border-slate-100 p-5">
                      <Icon className="w-5 h-5 text-teal-600 mb-3" />
                      <h3 className="font-bold text-slate-900 text-sm">{f.title}</h3>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">{f.body}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="rounded-3xl bg-gradient-to-r from-teal-600 to-teal-700 text-white p-10 sm:p-14 text-center">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Need help choosing the right equipment?</h2>
              <p className="mt-3 text-teal-50 max-w-xl mx-auto">
                Our care specialists can recommend the right device for your needs and budget — whether to buy or rent.
              </p>
              <Link
                href="/contact"
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-teal-700 text-sm font-bold hover:bg-teal-50 transition-colors"
              >
                Contact Our Team <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
