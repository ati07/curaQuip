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
    slug: 'delhi',
    name: 'Delhi',
    state: 'Delhi',
    area: 'Central Delhi',
    address: 'Doorstep service across Delhi NCR. Contact our helpline or book online for same-day delivery.',
    streetAddress: 'Service operations — Delhi NCR',
    addressLocality: 'New Delhi',
    postalCode: '110001',
    phone: '+91 7977336546',
    badge: 'Service Area',
    geo: { lat: 28.6139, lng: 77.2090 },
    popularEquipment: ['Oxygen Concentrators', 'Hospital Beds', 'CPAP / BiPAP', 'Wheelchairs'],
    coverageAreas: ['South Delhi', 'North Delhi', 'Dwarka', 'Rohini', 'Pitampura', 'Lajpat Nagar', 'Saket', 'Vasant Kunj', 'Noida', 'Gurgaon'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Delhi?',
        answer: 'Yes, Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP machines, and wheelchairs across Delhi NCR including South Delhi, Dwarka, Rohini, Noida, and Gurgaon. Same-day delivery is available for most areas.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Delhi?',
        answer: 'Yes, Zimedcare offers oxygen concentrator rentals in Delhi on daily, weekly, and monthly plans. Delivery includes free setup and demo by a certified biomedical technician. Call +91 7977336546 to book.',
      },
      {
        question: 'Is medical equipment repair available in Delhi?',
        answer: 'Yes, Zimedcare provides doorstep repair for all medical equipment brands across Delhi NCR. Book a repair visit online at zimedcare.com/repair or call +91 7977336546. Inspection within 24 hours.',
      },
      {
        question: 'What areas in Delhi does Zimedcare cover?',
        answer: 'Zimedcare covers all major Delhi NCR localities including South Delhi, North Delhi, East Delhi, West Delhi, Dwarka, Rohini, Vasant Kunj, Lajpat Nagar, Saket, Noida, and Gurgaon.',
      },
    ],
  },
  {
    slug: 'bangalore',
    name: 'Bangalore',
    state: 'Karnataka',
    area: 'Bengaluru Urban',
    address: 'Doorstep service across Bangalore. Contact our helpline or book online for same-day delivery.',
    streetAddress: 'Service operations — Bangalore',
    addressLocality: 'Bengaluru',
    postalCode: '560001',
    phone: '+91 7977336546',
    badge: 'Service Area',
    geo: { lat: 12.9716, lng: 77.5946 },
    popularEquipment: ['Oxygen Concentrators', 'CPAP / BiPAP', 'Hospital Beds', 'Patient Monitors'],
    coverageAreas: ['Whitefield', 'Koramangala', 'Indiranagar', 'Jayanagar', 'HSR Layout', 'Electronic City', 'Marathahalli', 'JP Nagar', 'Bannerghatta Road', 'Sarjapur Road'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Bangalore?',
        answer: 'Yes, Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP machines, and patient monitors across Bangalore including Whitefield, Koramangala, Indiranagar, HSR Layout, and Electronic City.',
      },
      {
        question: 'Can I rent a CPAP machine in Bangalore?',
        answer: 'Yes, Zimedcare offers CPAP and BiPAP machine rentals in Bangalore on monthly plans. Delivery includes free mask fitting and device setup by a certified respiratory therapy technician.',
      },
      {
        question: 'Is hospital bed rental available in Bangalore?',
        answer: 'Yes, Zimedcare provides motorised and manual hospital bed rentals in Bangalore with free delivery, assembly, and caregiver training. Monthly plans available for post-surgery and home care.',
      },
      {
        question: 'How do I book medical equipment repair in Bangalore?',
        answer: 'Book a doorstep repair in Bangalore at zimedcare.com/repair or call +91 7977336546. Our biomedical engineers cover all Bangalore localities and schedule inspection within 24 hours.',
      },
    ],
  },
  {
    slug: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    area: 'Hyderabad Urban',
    address: 'Doorstep service across Hyderabad. Contact our helpline or book online for same-day delivery.',
    streetAddress: 'Service operations — Hyderabad',
    addressLocality: 'Hyderabad',
    postalCode: '500001',
    phone: '+91 7977336546',
    badge: 'Service Area',
    geo: { lat: 17.3850, lng: 78.4867 },
    popularEquipment: ['Oxygen Concentrators', 'Hospital Beds', 'BiPAP / CPAP', 'Wheelchairs'],
    coverageAreas: ['Banjara Hills', 'Jubilee Hills', 'Madhapur', 'Hitech City', 'Kukatpally', 'Secunderabad', 'Ameerpet', 'Begumpet', 'Kondapur', 'Gachibowli'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Hyderabad?',
        answer: 'Yes, Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP, and wheelchairs across Hyderabad including Banjara Hills, Jubilee Hills, Hitech City, Kukatpally, and Secunderabad.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Hyderabad?',
        answer: 'Yes, Zimedcare offers oxygen concentrator rentals in Hyderabad for home use, post-surgery recovery, and palliative care. Available in 5L and 10L capacities with 24/7 support.',
      },
      {
        question: 'Is medical equipment available on rent in Hyderabad for a short period?',
        answer: 'Yes, Zimedcare offers daily, weekly, and monthly rental plans for all medical equipment in Hyderabad. No long-term lock-in — return the equipment when no longer needed.',
      },
      {
        question: 'How do I book medical equipment repair in Hyderabad?',
        answer: 'Book a doorstep repair in Hyderabad at zimedcare.com/repair or by calling +91 7977336546. Our biomedical engineers cover all Hyderabad and Secunderabad localities.',
      },
    ],
  },
  {
    slug: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    area: 'Chennai Urban',
    address: 'Doorstep service across Chennai. Contact our helpline or book online for same-day delivery.',
    streetAddress: 'Service operations — Chennai',
    addressLocality: 'Chennai',
    postalCode: '600001',
    phone: '+91 7977336546',
    badge: 'Service Area',
    geo: { lat: 13.0827, lng: 80.2707 },
    popularEquipment: ['Oxygen Concentrators', 'CPAP / BiPAP', 'Hospital Beds', 'Nebulizers'],
    coverageAreas: ['Anna Nagar', 'T. Nagar', 'Adyar', 'Velachery', 'Porur', 'Tambaram', 'Nungambakkam', 'Mylapore', 'Perambur', 'Chrompet'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Chennai?',
        answer: 'Yes, Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP machines, and nebulizers across Chennai including Anna Nagar, T. Nagar, Adyar, Velachery, and Tambaram.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Chennai?',
        answer: 'Yes, Zimedcare offers oxygen concentrator rentals in Chennai on daily, weekly, and monthly plans. Free delivery and setup included. Call +91 7977336546 to book.',
      },
      {
        question: 'Is hospital bed rental available in Chennai?',
        answer: 'Yes, Zimedcare provides hospital bed rentals in Chennai with free delivery, assembly, and caregiver training. Monthly plans are available for post-surgery recovery and long-term home care.',
      },
      {
        question: 'What medical equipment can I rent in Chennai?',
        answer: 'Zimedcare offers rentals for oxygen concentrators, hospital beds, CPAP/BiPAP machines, wheelchairs, air beds, nebulizers, and patient monitors across Chennai.',
      },
    ],
  },
  {
    slug: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    area: 'Ahmedabad Urban',
    address: 'Doorstep service across Ahmedabad. Contact our helpline or book online for same-day delivery.',
    streetAddress: 'Service operations — Ahmedabad',
    addressLocality: 'Ahmedabad',
    postalCode: '380001',
    phone: '+91 7977336546',
    badge: 'Service Area',
    geo: { lat: 23.0225, lng: 72.5714 },
    popularEquipment: ['Oxygen Concentrators', 'Hospital Beds', 'CPAP / BiPAP', 'Air Beds'],
    coverageAreas: ['Navrangpura', 'Satellite', 'Bopal', 'Prahladnagar', 'Vastrapur', 'Maninagar', 'CG Road', 'SG Highway', 'Thaltej', 'Chandkheda'],
    faqs: [
      {
        question: 'Does Zimedcare deliver medical equipment in Ahmedabad?',
        answer: 'Yes, Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP, and air beds across Ahmedabad including Navrangpura, Satellite, Bopal, Vastrapur, and Maninagar.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Ahmedabad?',
        answer: 'Yes, Zimedcare offers oxygen concentrator rentals in Ahmedabad for home use and post-surgery recovery. Daily, weekly, and monthly plans available with free delivery and biomedical setup.',
      },
      {
        question: 'Is hospital bed rental available in Ahmedabad?',
        answer: 'Yes, Zimedcare provides hospital bed rentals in Ahmedabad with free delivery, assembly, and caregiver instruction. Monthly plans available for home care and rehabilitation.',
      },
      {
        question: 'How do I book medical equipment in Ahmedabad?',
        answer: 'Book online at zimedcare.com or call +91 7977336546. We cover all major Ahmedabad localities including SG Highway, CG Road, Satellite, and surrounding areas.',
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
