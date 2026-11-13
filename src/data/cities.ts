export interface CityFAQ {
  question: string;
  answer: string;
}

export interface CityConfig {
  slug: string;
  name: string;
  state: string;
  area: string;
  address: string;
  streetAddress: string;
  addressLocality: string;
  postalCode: string;
  phone: string;
  badge: string;
  geo: { lat: number; lng: number };
  popularEquipment: string[];
  coverageAreas: string[];
  faqs: CityFAQ[];
}

export const CITIES: CityConfig[] = [
  {
    slug: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    area: 'Mira Road East',
    address: 'SHNO.B/112, Sheetal Shopping Center, B P Road, Near Saibaba Mandir, Bhayandar East, Mira-Bhayandar, Maharashtra 401105',
    streetAddress: 'SHNO.B/112, Sheetal Shopping Center, B P Road, Near Saibaba Mandir, Bhayandar East',
    addressLocality: 'Mira-Bhayandar',
    postalCode: '401105',
    phone: '+91 7977336546',
    badge: 'Head Office',
    geo: { lat: 19.2952, lng: 72.8544 },
    popularEquipment: ['Oxygen Concentrators', 'Hospital Beds', 'CPAP / BiPAP', 'Wheelchairs'],
    coverageAreas: ['Andheri', 'Bandra', 'Borivali', 'Dadar', 'Thane', 'Navi Mumbai', 'Mira Road', 'Bhayandar', 'Vasai', 'Virar'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Mumbai on the same day?',
        answer: 'Yes, Zimedcare offers 2-hour express delivery for medical equipment in Mumbai, Mira Road, and Bhayandar. Same-day delivery is available for oxygen concentrators, hospital beds, wheelchairs, and CPAP machines across most Mumbai pin codes.',
      },
      {
        question: 'Which areas in Mumbai does Zimedcare service?',
        answer: 'Zimedcare services all areas of Mumbai including Andheri, Bandra, Borivali, Dadar, Thane, Navi Mumbai, Mira Road, Bhayandar, Vasai, and Virar. Our head office is in Mira-Bhayandar for rapid dispatch.',
      },
      {
        question: 'Can I rent a hospital bed in Mumbai for a month?',
        answer: 'Yes, Zimedcare offers monthly rental plans for hospital beds, oxygen concentrators, air beds, and other home care equipment in Mumbai. Delivery includes free assembly and biomedical demo by a certified technician.',
      },
      {
        question: 'How do I book a medical equipment repair in Mumbai?',
        answer: 'You can book a doorstep repair in Mumbai through our website or by calling +91 7977336546. Our biomedical engineers cover all Mumbai localities and typically schedule inspection within 24 hours.',
      },
    ],
  },
  {
    slug: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    area: 'Mangalwar Peth',
    address: 'Ganesh Complex, 445, New Mangalwar Peth, 15 August Chowk, Pune, Maharashtra 411011',
    streetAddress: 'Ganesh Complex, 445, New Mangalwar Peth, 15 August Chowk',
    addressLocality: 'Pune',
    postalCode: '411011',
    phone: '+91 7977336546',
    badge: 'Branch',
    geo: { lat: 18.5204, lng: 73.8567 },
    popularEquipment: ['Oxygen Concentrators', 'CPAP / BiPAP', 'Patient Monitors', 'Wheelchairs'],
    coverageAreas: ['Shivajinagar', 'Kothrud', 'Hinjewadi', 'Wakad', 'Viman Nagar', 'Hadapsar', 'Pimpri-Chinchwad', 'Kondhwa', 'Baner', 'Aundh'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Pune?',
        answer: 'Yes, Zimedcare delivers medical equipment across Pune including Shivajinagar, Kothrud, Hinjewadi, Wakad, Viman Nagar, Hadapsar, and Pimpri-Chinchwad. Same-day delivery is available for most areas.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Pune?',
        answer: 'Yes, Zimedcare offers oxygen concentrator rentals in Pune on daily, weekly, and monthly plans. Delivery includes free installation and demo by a certified biomedical technician.',
      },
      {
        question: 'Is there a Zimedcare service center in Pune?',
        answer: 'Yes, our Pune branch is at Ganesh Complex, New Mangalwar Peth, Pune 411011. We handle equipment repair, rental, and sales with same-day service for critical equipment.',
      },
      {
        question: 'How quickly can Zimedcare repair my CPAP machine in Pune?',
        answer: 'Our Pune biomedical engineers typically schedule doorstep repair within 24 hours. For urgent cases, same-day inspection is available. Book via the website or call +91 7977336546.',
      },
    ],
  },
  {
    slug: 'lucknow',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    area: 'Chinhat',
    address: 'Tiwari Ganj, Plot No. B-4, Opposite Prime Rose Villa, Chinhat, Lucknow, Uttar Pradesh 226028',
    streetAddress: 'Tiwari Ganj, Plot No. B-4, Opposite Prime Rose Villa, Chinhat',
    addressLocality: 'Lucknow',
    postalCode: '226028',
    phone: '+91 7977336546',
    badge: 'Branch',
    geo: { lat: 26.8467, lng: 80.9462 },
    popularEquipment: ['Oxygen Concentrators', 'Hospital Beds', 'BiPAP / CPAP', 'Air Beds'],
    coverageAreas: ['Gomti Nagar', 'Hazratganj', 'Aliganj', 'Indira Nagar', 'Alambagh', 'Chinhat', 'Vikas Nagar', 'Mahanagar'],
    faqs: [
      {
        question: 'Does Zimedcare provide medical equipment in Lucknow?',
        answer: 'Yes, Zimedcare operates a service branch in Chinhat, Lucknow covering Gomti Nagar, Hazratganj, Aliganj, Indira Nagar, Alambagh, and surrounding areas. We offer rental, sales, and repair for medical equipment.',
      },
      {
        question: 'Can I rent a hospital bed in Lucknow?',
        answer: 'Yes, Zimedcare offers hospital bed rentals in Lucknow with free delivery, assembly, and caregiver training. Monthly rental plans are available for post-surgery and long-term home care.',
      },
      {
        question: 'Is oxygen concentrator rental available in Lucknow?',
        answer: 'Yes, we offer oxygen concentrator rentals in Lucknow for home use, post-COVID recovery, and palliative care. Available in 5L and 10L capacities with 24/7 support.',
      },
      {
        question: 'How do I book a medical equipment repair in Lucknow?',
        answer: 'Book via our website at zimedcare.com/repair or call +91 7977336546. Our Lucknow biomedical team at Chinhat covers doorstep repair for all medical equipment brands.',
      },
    ],
  },
];

export function getCityBySlug(slug: string): CityConfig | undefined {
  return CITIES.find((c) => c.slug === slug);
}
