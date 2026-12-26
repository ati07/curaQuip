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
  rentIntro?: string;
  rentDeliveryTime?: string;
  faqs: CityFAQ[];
  repairFaqs?: CityFAQ[];
  rentFaqs?: CityFAQ[];
  buyFaqs?: CityFAQ[];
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
    rentIntro: 'With our head office in Mira-Bhayandar, we serve Greater Mumbai, Thane, Navi Mumbai, and the extended Metropolitan Region. 2–4 hour express delivery is available for most pin codes — including Andheri, Bandra, Borivali, Dadar, Mira Road, and Virar.',
    rentDeliveryTime: 'Same-day — typically 2–4 hours within MMR',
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
    repairFaqs: [
      {
        question: 'How much does oxygen concentrator repair cost in Mumbai?',
        answer: 'Oxygen concentrator repair in Mumbai starts from ₹499 for a doorstep inspection. Full repair including sieve bed replacement costs ₹1,500–₹4,500 depending on the fault. All repairs carry a service warranty.',
      },
      {
        question: 'How quickly can you repair my medical equipment in Mumbai?',
        answer: 'Our Mira-Bhayandar engineers can reach most Mumbai pin codes within 2–4 hours of booking. Same-day repair is available for critical oxygen concentrator faults; most other repairs are completed within 24–48 hours.',
      },
      {
        question: 'Which CPAP and BiPAP brands do you repair in Mumbai?',
        answer: 'We repair all major CPAP and BiPAP brands in Mumbai including ResMed, Philips Respironics, BMC, DeVilbiss, and Fisher & Paykel — covering motor faults, humidifier issues, pressure calibration, and PCB failures.',
      },
      {
        question: 'Can you repair a hospital bed at my home in Mumbai?',
        answer: 'Yes, our engineers repair electric and manual hospital beds at your home across Mumbai — including Thane, Navi Mumbai, and Mira Road. We handle motor replacement, remote control faults, side rail repairs, and frame adjustments.',
      },
    ],
    rentFaqs: [
      {
        question: 'What is the monthly rental price for an oxygen concentrator in Mumbai?',
        answer: 'Oxygen concentrator rental in Mumbai starts from ₹999/month for a 5L unit and ₹1,499/month for a 10L unit. All rentals include free home delivery, biomedical setup, and 24/7 support. Security deposit is fully refundable on return.',
      },
      {
        question: 'Can I get a hospital bed on rent in Mumbai for one month?',
        answer: 'Yes, Zimedcare offers monthly hospital bed rental in Mumbai from ₹1,500/month for a manual bed and from ₹3,000/month for a motorised ICU bed. Free delivery, assembly, and caregiver training are included across all Mumbai areas.',
      },
      {
        question: 'Do you deliver rental medical equipment to Thane and Navi Mumbai?',
        answer: 'Yes, Zimedcare delivers rental equipment across Greater Mumbai including Thane, Navi Mumbai, Mira Road, Bhayandar, Vasai, and Virar. Same-day delivery is available for most areas. Call +91 7977336546 to confirm availability.',
      },
      {
        question: 'What documents are needed to rent medical equipment in Mumbai?',
        answer: 'You need a valid photo ID (Aadhaar, PAN, or passport) and a prescription for clinical equipment like oxygen concentrators. No lengthy paperwork — we complete the process during delivery.',
      },
    ],
    buyFaqs: [
      {
        question: 'Where can I buy an oxygen concentrator in Mumbai?',
        answer: 'Zimedcare sells certified oxygen concentrators in Mumbai with free home delivery and biomedical installation. Models from Philips, DeVilbiss, Inogen, Nidek, and Longfian are available. Call +91 7977336546 or order online.',
      },
      {
        question: 'Can I buy a hospital bed with home delivery in Mumbai?',
        answer: 'Yes, Zimedcare delivers hospital beds across Mumbai — including Andheri, Bandra, Borivali, Thane, and Navi Mumbai. Free professional assembly and caregiver training are included with every purchase.',
      },
      {
        question: 'Do you offer EMI for buying medical equipment in Mumbai?',
        answer: 'Yes, EMI is available on most orders above ₹5,000 through Razorpay — via leading banks and credit card networks. Select your plan at checkout.',
      },
      {
        question: 'What warranty comes with medical equipment bought from Zimedcare in Mumbai?',
        answer: 'All equipment sold by Zimedcare carries manufacturer warranty — typically 1 to 3 years depending on the brand and model. Post-warranty AMC support is also available through our Mira-Bhayandar workshop.',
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
    rentIntro: 'Our Pune branch at Mangalwar Peth covers all major Pune localities — from Hinjewadi and Wakad in the west to Hadapsar and Viman Nagar in the east. Same-day delivery is available across the city, with collection from Pimpri-Chinchwad, Baner, Aundh, Kothrud, and Kondhwa.',
    rentDeliveryTime: 'Same-day delivery across Pune',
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
        answer: 'Yes, our Pune branch is at Ganesh Complex, New Mangalwar Peth, Pune 411011. We handle equipment repair, rental, and buy with same-day service for critical equipment.',
      },
      {
        question: 'How quickly can Zimedcare repair my CPAP machine in Pune?',
        answer: 'Our Pune biomedical engineers typically schedule doorstep repair within 24 hours. For urgent cases, same-day inspection is available. Book via the website or call +91 7977336546.',
      },
    ],
    repairFaqs: [
      {
        question: 'How much does medical equipment repair cost in Pune?',
        answer: 'Repair in Pune starts from ₹499 for a doorstep inspection. Oxygen concentrator repair and sieve bed replacement ranges from ₹1,500 to ₹4,500. CPAP/BiPAP motor and PCB repair is ₹1,299 onwards. All repairs come with a service warranty.',
      },
      {
        question: 'How quickly can you repair my oxygen concentrator in Pune?',
        answer: 'Our Pune biomedical engineers respond within 24 hours. Same-day inspection is available for critical oxygen concentrator faults. We cover Hinjewadi, Wakad, Viman Nagar, Kothrud, and Pimpri-Chinchwad.',
      },
      {
        question: 'Do you repair BiPAP machines at home in Pune?',
        answer: 'Yes, Zimedcare repairs all BiPAP and CPAP machines at your home in Pune. We service ResMed, Philips Respironics, and BMC devices — covering motor faults, pressure calibration, humidifier issues, and PCB repairs.',
      },
      {
        question: 'Can I get an air bed or anti-decubitus mattress repaired in Pune?',
        answer: 'Yes, Zimedcare repairs air mattresses and anti-decubitus systems in Pune. We handle pump motor failures, cell replacements, controller faults, and tube or valve repairs. Call +91 7977336546 to book a doorstep visit.',
      },
    ],
    rentFaqs: [
      {
        question: 'What is the monthly rental price for a BiPAP machine in Pune?',
        answer: 'BiPAP machine rental in Pune starts from ₹1,999/month. CPAP machines are available from ₹1,299/month. Free mask fitting, device setup, and 24/7 support are included. Deposit is fully refundable on return.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Pune for a week?',
        answer: 'Yes, Zimedcare offers weekly oxygen concentrator rentals in Pune. A 5L concentrator is available on weekly plans with free delivery, installation, and biomedical support. Contact us at +91 7977336546 for weekly pricing.',
      },
      {
        question: 'Do you deliver rental equipment in Hinjewadi and IT Park areas of Pune?',
        answer: 'Yes, Zimedcare delivers medical equipment on rent across all major Pune localities including Hinjewadi, Wakad, Baner, Aundh, Viman Nagar, and Kharadi. Same-day delivery is available for most pin codes.',
      },
      {
        question: 'What is the security deposit for renting medical equipment in Pune?',
        answer: 'Refundable security deposit varies by equipment — typically ₹2,000 to ₹10,000 depending on the value and rental duration. The deposit is 100% refunded when equipment is returned in good condition.',
      },
    ],
    buyFaqs: [
      {
        question: 'Where can I buy a CPAP machine in Pune?',
        answer: 'Zimedcare sells certified CPAP and BiPAP machines in Pune with home delivery. We carry ResMed, Philips Respironics, BMC, and DeVilbiss devices. Order online at zimedcare.com or call +91 7977336546 for expert guidance.',
      },
      {
        question: 'Can I buy a wheelchair with home delivery in Pune?',
        answer: 'Yes, Zimedcare delivers manual and motorised wheelchairs across Pune — including Shivajinagar, Kothrud, Hadapsar, and Pimpri-Chinchwad. Free delivery and setup demonstration are included with every purchase.',
      },
      {
        question: 'Do you sell oxygen concentrators with warranty in Pune?',
        answer: 'Yes, all oxygen concentrators sold by Zimedcare carry manufacturer warranty of 1–3 years. Models include Philips Everflow, DeVilbiss 5L, Nidek Nuvo Lite, and Inogen One. Free home delivery to all Pune areas.',
      },
      {
        question: 'What payment options are available for buying medical equipment in Pune?',
        answer: 'Zimedcare accepts UPI, credit/debit cards, net banking, and Razorpay payment links with EMI options. EMI is available on most orders above ₹5,000 through leading banks and credit card networks.',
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
    rentIntro: 'We deliver medical equipment on rent across Delhi NCR — covering South Delhi, Dwarka, Rohini, Pitampura, Lajpat Nagar, Saket, Vasant Kunj, and extending to Noida and Gurgaon. Same-day delivery is available for most areas.',
    rentDeliveryTime: 'TODO: confirm delivery SLA for Delhi NCR',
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
    rentIntro: 'Our Bangalore service team covers all major tech corridors and residential areas — Whitefield, Koramangala, Indiranagar, HSR Layout, Electronic City, Marathahalli, JP Nagar, and Sarjapur Road. Same-day delivery is available across Bengaluru Urban.',
    rentDeliveryTime: 'TODO: confirm delivery SLA for Bangalore',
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
    rentIntro: 'We serve the entire Hyderabad metropolitan area — Banjara Hills, Jubilee Hills, Hitech City, Kukatpally, Secunderabad, Ameerpet, and Gachibowli — with same-day delivery available across the city and Secunderabad.',
    rentDeliveryTime: 'Same-day delivery across Hyderabad',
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
    repairFaqs: [
      {
        question: 'Is medical equipment repair available at home in Hyderabad?',
        answer: 'Yes, Zimedcare offers doorstep biomedical repair across Hyderabad including Banjara Hills, Jubilee Hills, Hitech City, Kukatpally, and Secunderabad. Inspection is typically scheduled within 24 hours of booking.',
      },
      {
        question: 'How much does oxygen concentrator repair cost in Hyderabad?',
        answer: 'Oxygen concentrator repair in Hyderabad starts from ₹499 for a doorstep inspection. Sieve bed replacement and compressor repair ranges from ₹1,500 to ₹4,500. We service Philips, Nidek, Longfian, and other major brands.',
      },
      {
        question: 'Which CPAP and BiPAP brands do you repair in Hyderabad?',
        answer: 'Zimedcare repairs all major CPAP and BiPAP brands in Hyderabad including ResMed, Philips Respironics, BMC, DeVilbiss, and Fisher & Paykel. We cover motor faults, pressure calibration, humidifier leaks, and PCB failures.',
      },
      {
        question: 'Can you repair a hospital bed at my home in Hyderabad?',
        answer: 'Yes, our biomedical engineers repair electric and manual hospital beds at your home across Hyderabad — including Gachibowli, Kondapur, Madhapur, and Ameerpet. We handle motor replacement, remote control faults, side rail repairs, and frame adjustments.',
      },
    ],
    rentFaqs: [
      {
        question: 'What is the monthly rental price for a BiPAP machine in Hyderabad?',
        answer: 'BiPAP machine rental in Hyderabad starts from ₹1,999/month. CPAP machines are available from ₹1,299/month. Free mask fitting, device setup by a certified respiratory technician, and 24/7 support are included. Security deposit is fully refundable on return.',
      },
      {
        question: 'Can I rent an oxygen concentrator in Hyderabad?',
        answer: 'Yes, Zimedcare offers oxygen concentrator rentals in Hyderabad from ₹999/month for a 5L unit and ₹1,499/month for a 10L unit. Free home delivery and biomedical installation across Banjara Hills, Jubilee Hills, Hitech City, Kukatpally, and surrounding areas.',
      },
      {
        question: 'Is hospital bed on rent available in Hyderabad?',
        answer: 'Yes, Zimedcare provides hospital bed and electric ICU bed rentals in Hyderabad. Manual beds are available from ₹1,500/month and motorised beds from ₹3,000/month. Includes free delivery, assembly, and caregiver training across all Hyderabad localities.',
      },
      {
        question: 'What areas in Hyderabad does Zimedcare deliver rental equipment to?',
        answer: 'Zimedcare delivers medical equipment on rent across all major Hyderabad areas including Banjara Hills, Jubilee Hills, Madhapur, Hitech City, Kukatpally, Secunderabad, Ameerpet, Begumpet, Kondapur, and Gachibowli. Call +91 7977336546 to confirm same-day availability.',
      },
    ],
    buyFaqs: [
      {
        question: 'Where can I buy an oxygen concentrator in Hyderabad?',
        answer: 'Zimedcare sells certified oxygen concentrators in Hyderabad with free home delivery and biomedical installation. Models from Philips, DeVilbiss, Nidek, and Longfian are available. Order online at zimedcare.com or call +91 7977336546.',
      },
      {
        question: 'Can I buy a CPAP machine with warranty in Hyderabad?',
        answer: 'Yes, Zimedcare sells CPAP and BiPAP machines in Hyderabad from brands like ResMed, Philips Respironics, and BMC. Each device comes with manufacturer warranty of 1–3 years, free home delivery, and professional setup.',
      },
      {
        question: 'Do you deliver hospital beds across Hyderabad?',
        answer: 'Yes, Zimedcare delivers manual and motorised hospital beds across Hyderabad including Banjara Hills, Madhapur, Hitech City, Kondapur, and Secunderabad. Free professional assembly and caregiver instructions are included with every purchase.',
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
    rentIntro: 'Zimedcare delivers medical equipment on rent across Chennai — from Anna Nagar and T. Nagar to Adyar, Velachery, and Tambaram. Same-day delivery is available for most Chennai pin codes including Nungambakkam, Mylapore, and Chrompet.',
    rentDeliveryTime: 'TODO: confirm delivery SLA for Chennai',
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
    rentIntro: 'We serve all major Ahmedabad localities including Navrangpura, Satellite, Bopal, Vastrapur, CG Road, SG Highway, Thaltej, and Chandkheda. Same-day delivery is available across Ahmedabad Urban.',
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
    coverageAreas: ['Gomti Nagar', 'Hazratganj', 'Aliganj', 'Indira Nagar', 'Alambagh', 'Chinhat', 'Vikas Nagar', 'Mahanagar', 'Rajajipuram', 'Charbagh'],
    rentIntro: 'Operated from our Lucknow branch in Chinhat, we cover all major Lucknow localities — Gomti Nagar, Hazratganj, Indira Nagar, Aliganj, Alambagh, Mahanagar, Rajajipuram, and Charbagh. Same-day delivery available from our branch.',
    rentDeliveryTime: 'Same-day delivery from Chinhat branch',
    faqs: [
      {
        question: 'Does Zimedcare provide medical equipment in Lucknow?',
        answer: 'Yes, Zimedcare operates a service branch in Chinhat, Lucknow covering Gomti Nagar, Hazratganj, Aliganj, Indira Nagar, Alambagh, and surrounding areas. We offer rental, buy, and repair for medical equipment.',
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
    repairFaqs: [
      {
        question: 'Is medical equipment repair available at home in Lucknow?',
        answer: 'Yes, Zimedcare offers doorstep repair for all medical equipment in Lucknow from our Chinhat service branch. We cover Gomti Nagar, Hazratganj, Aliganj, Indira Nagar, Alambagh, and surrounding areas. Inspection is booked within 24 hours.',
      },
      {
        question: 'How much does oxygen concentrator repair cost in Lucknow?',
        answer: 'Oxygen concentrator repair in Lucknow starts from ₹499 for a doorstep inspection. Sieve bed replacement and compressor repair ranges from ₹1,500 to ₹4,000. We service Philips, Nidek, Longfian, and other major brands.',
      },
      {
        question: 'Can you repair a hospital bed at my home in Lucknow?',
        answer: 'Yes, Zimedcare repairs manual and motorised hospital beds at your home in Lucknow — including motor replacement, remote control repair, side rail adjustment, and height mechanism fixes. Call +91 7977336546 to book.',
      },
      {
        question: 'Which medical equipment brands do you service in Lucknow?',
        answer: 'Zimedcare services Philips, ResMed, BMC, Nidek, Longfian, Drive Medical, and other brands in Lucknow. We handle oxygen concentrators, CPAP/BiPAP, hospital beds, air beds, suction machines, and more.',
      },
    ],
    rentFaqs: [
      {
        question: 'What is the rental price for an oxygen concentrator in Lucknow?',
        answer: 'Oxygen concentrator rental in Lucknow starts from ₹999/month for a 5L unit and ₹1,499/month for a 10L unit. Free delivery and setup from our Chinhat branch. Available for post-surgery, COPD, and home care.',
      },
      {
        question: 'Can I rent a hospital bed in Lucknow for a month?',
        answer: 'Yes, Zimedcare offers monthly hospital bed rentals in Lucknow with free delivery, assembly, and caregiver instructions from our Chinhat service branch. Manual beds from ₹1,500/month, motorised ICU beds from ₹3,500/month.',
      },
      {
        question: 'Do you deliver rental equipment in Gomti Nagar and Indira Nagar, Lucknow?',
        answer: 'Yes, Zimedcare delivers across Lucknow including Gomti Nagar, Indira Nagar, Hazratganj, Aliganj, Alambagh, Chinhat, Vikas Nagar, and Mahanagar. Call +91 7977336546 to confirm same-day availability.',
      },
      {
        question: 'Is a prescription required to rent medical equipment in Lucknow?',
        answer: 'A prescription is recommended for clinical equipment like oxygen concentrators, BiPAP, and suction machines. For general home care equipment such as hospital beds and wheelchairs, no prescription is required.',
      },
    ],
    buyFaqs: [
      {
        question: 'Where can I buy an oxygen concentrator in Lucknow?',
        answer: 'Zimedcare sells certified oxygen concentrators in Lucknow with free doorstep delivery from our Chinhat branch. We carry Philips, Nidek, and Longfian models. Order online at zimedcare.com or call +91 7977336546.',
      },
      {
        question: 'Can I buy a hospital bed with free delivery in Lucknow?',
        answer: 'Yes, Zimedcare delivers hospital beds across Lucknow including Gomti Nagar, Hazratganj, Indira Nagar, and Alambagh. Free professional assembly and caregiver training are included with every purchase.',
      },
      {
        question: 'Do you sell CPAP machines in Lucknow?',
        answer: 'Yes, Zimedcare sells CPAP and BiPAP machines in Lucknow from brands like ResMed, Philips Respironics, and BMC. Each device comes with manufacturer warranty, free home delivery, and setup assistance.',
      },
      {
        question: 'What is the return policy for medical equipment bought in Lucknow?',
        answer: 'Zimedcare offers a 7-day return window for purchased equipment in original condition. Defective equipment can be returned anytime within warranty. For support, call +91 7977336546 or visit our Chinhat service center.',
      },
    ],
  },
];

export function getCityBySlug(slug: string): CityConfig | undefined {
  return CITIES.find((c) => c.slug === slug);
}
