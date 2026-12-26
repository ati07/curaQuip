export interface CategoryFAQ {
  question: string;
  answer: string;
}

export interface CategoryRepairInfo {
  faults: string[];
  crossSellHint: string | null;
}

export function getCategoryRepairInfo(slug: string): CategoryRepairInfo {
  const map: Record<string, CategoryRepairInfo> = {
    'oxygen-concentrator': {
      faults: [
        'Low oxygen purity / Low O₂ percentage alarm',
        'No power / machine not starting',
        'Compressor failure or loud unusual noise',
        'Sieve bed exhaustion (zeolite replacement)',
        'Flow sensor fault / inaccurate flow reading',
        'PCB failure / error codes on display',
        'Overheating alarm or auto-shutdown',
        'Broken or cracked flow meter',
      ],
      crossSellHint: 'rent',
    },
    'bipap': {
      faults: [
        'Machine not starting or no power',
        'Blower / motor failure',
        'Pressure not reaching prescribed IPAP/EPAP',
        'Air leak alarm — mask seal or circuit issue',
        'Humidifier not heating / chamber leak',
        'Display or touchscreen failure',
        'Error code on display',
        'Noisy operation / vibration',
      ],
      crossSellHint: 'rent',
    },
    'cpap': {
      faults: [
        'Machine not reaching prescribed pressure',
        'Motor wear or unusual noise',
        'Humidifier chamber crack or heating failure',
        'AHI data not recording',
        'Ramp feature malfunction',
        'Display or software error',
        'Air leak from device body',
        'Power supply / charging issue',
      ],
      crossSellHint: 'rent',
    },
    'hospital-bed': {
      faults: [
        'Electric motor / actuator not working',
        'Backrest or knee-break not raising / lowering',
        'Height adjustment mechanism failure',
        'Side rails broken or not locking',
        'Caster wheel brake failure',
        'Control handset malfunction',
        'Frame weld crack or structural damage',
        'IV pole holder loose or missing',
      ],
      crossSellHint: 'rent',
    },
    'portable-ventilator': {
      faults: [
        'High-priority alarm — patient disconnection',
        'Blower / turbine motor failure',
        'Tidal volume or pressure not meeting set values',
        'Battery not charging or short runtime',
        'Circuit disconnect or leak alarm',
        'Sensor fault (flow, pressure, O₂)',
        'Display / touchscreen failure',
        'Software or firmware error',
      ],
      crossSellHint: 'rent',
    },
    'suction-machine': {
      faults: [
        'Machine not generating enough suction',
        'Motor failure or not starting',
        'Broken or cracked collection jar',
        'Filter clogged / dirty',
        'Suction tube or catheter leak',
        'Excessive noise / vibration',
        'Overflow safety shutoff triggering',
        'Gauge / vacuum meter not working',
      ],
      crossSellHint: null,
    },
    'wheelchair': {
      faults: [
        'Flat or punctured tyre',
        'Wheel bearing worn / squeaking',
        'Footrest hinge broken or missing',
        'Armrest padding worn or cracked',
        'Seat sling torn',
        'Brake cable slack or brake not locking',
        'Foldable frame hinge stiff or broken',
        'Anti-tippers missing or bent',
      ],
      crossSellHint: 'rent',
    },
    'air-bed': {
      faults: [
        'Pump not inflating / deflating',
        'Air cell puncture or leak',
        'Pump motor burnt / overheating',
        'Timer or pressure control malfunction',
        'Connecting tube cracked or disconnected',
        'Mattress cover torn or stained',
        'Pump alarm not silencing',
        'Alternating sequence not cycling',
      ],
      crossSellHint: null,
    },
  };
  return map[slug] ?? { faults: [], crossSellHint: null };
}

export function getCategoryRepairFaqs(slug: string, city: string): CategoryFAQ[] {
  const map: Record<string, CategoryFAQ[]> = {
    'oxygen-concentrator': [
      {
        question: `How much does oxygen concentrator repair cost in ${city}?`,
        answer: `Repair costs in ${city} typically range from ₹500 to ₹5,000 depending on the fault. We provide a free diagnostic and transparent quote before beginning any work. Common repairs like sieve bed replacement or flow sensor servicing fall in the ₹1,500–₹3,500 range.`,
      },
      {
        question: `How long does oxygen concentrator repair take in ${city}?`,
        answer: `Most repairs in ${city} are completed within 24–48 hours. For critical patient emergencies we offer same-day service. Complex issues like compressor replacement may take up to 72 hours. We arrange a rental unit so your care is never interrupted.`,
      },
      {
        question: `Do you repair oxygen concentrators at home in ${city}?`,
        answer: `Yes, our biomedical engineers visit your home in ${city} to diagnose and repair on-site wherever possible. You do not need to transport heavy equipment to any service centre.`,
      },
      {
        question: `Which oxygen concentrator brands do you repair in ${city}?`,
        answer: `We service all major brands in ${city} — Philips Respironics, DeVilbiss, Invacare, Nidek, Longfian, BMC, React Health, and more. Both 5L and 10L models, stationary and portable, are covered.`,
      },
    ],
    'bipap': [
      {
        question: `How much does BiPAP machine repair cost in ${city}?`,
        answer: `BiPAP repair in ${city} typically costs ₹800–₹4,500. We give a transparent quote after a free diagnosis. Motor issues, PCB faults, and display replacement are the most common repairs.`,
      },
      {
        question: `Do you offer BiPAP repair at home in ${city}?`,
        answer: `Yes, our biomedical engineers visit your home in ${city} for BiPAP diagnostics and repair. We service ResMed, Philips Respironics, BMC, DeVilbiss, and other brands right at your doorstep.`,
      },
      {
        question: `My BiPAP shows an error code — can you fix it in ${city}?`,
        answer: `Yes. Our engineers in ${city} diagnose error codes on all BiPAP brands and perform the necessary repair — whether it's a sensor fault, motor issue, or PCB failure. Call us or WhatsApp for a quick assessment.`,
      },
      {
        question: `Can you repair a BiPAP machine still under warranty in ${city}?`,
        answer: `For in-warranty machines we recommend contacting the manufacturer first. For out-of-warranty BiPAPs or urgent repairs in ${city}, our team can service it quickly with a 30-day service warranty on parts.`,
      },
    ],
    'cpap': [
      {
        question: `How much does CPAP machine repair cost in ${city}?`,
        answer: `CPAP repair in ${city} ranges from ₹500–₹4,000 based on the fault. Common issues like motor wear, humidifier problems, or software errors are diagnosed free of charge before any repair begins.`,
      },
      {
        question: `Do you repair CPAP machines at home in ${city}?`,
        answer: `Yes, we provide doorstep CPAP repair in ${city}. Our certified biomedical engineers service ResMed AirSense, Philips DreamStation, BMC Luna, and other brands at your home.`,
      },
      {
        question: `How long does CPAP repair take in ${city}?`,
        answer: `Most CPAP repairs in ${city} are completed within 24 hours. If spare parts need to be ordered, turnaround is 48–72 hours. Emergency same-day visits are available.`,
      },
      {
        question: `Can a faulty CPAP humidifier be repaired in ${city}?`,
        answer: `Yes, humidifier chamber cracks, heating element failures, and leaks are all repairable by our engineers in ${city}. We carry common spare parts for top brands to minimise turnaround time.`,
      },
    ],
    'hospital-bed': [
      {
        question: `Do you repair hospital beds at home in ${city}?`,
        answer: `Yes, our engineers repair manual, semi-electric, and fully electric hospital beds at your home in ${city}. We handle motor failures, side-rail issues, height adjustment, and frame repairs without you needing to dismantle or transport the bed.`,
      },
      {
        question: `How much does hospital bed repair cost in ${city}?`,
        answer: `Hospital bed repair in ${city} costs between ₹500–₹6,000 depending on the type and fault. Electric beds typically cost more to repair than manual ones. We provide a free assessment and quote before starting any work.`,
      },
      {
        question: `My electric hospital bed motor is not working — can you fix it in ${city}?`,
        answer: `Yes, electric motor and actuator repairs are among our most common services in ${city}. We carry spare motors for major brands and can typically complete the repair same-day or next-day.`,
      },
      {
        question: `Which hospital bed brands do you repair in ${city}?`,
        answer: `We repair all major brands in ${city} including Stiegelmeyer, Linak, Paramount, Medequip, Volker, and local brands. Both imported and Indian-manufactured hospital beds are covered.`,
      },
    ],
    'portable-ventilator': [
      {
        question: `Do you repair portable ventilators in ${city}?`,
        answer: `Yes, our biomedical engineers are trained on major ventilator brands including Philips Trilogy, ResMed Lumis, Mindray, and others in ${city}. Given their critical nature, ventilator repairs are prioritised with 24-hour emergency response.`,
      },
      {
        question: `How long does portable ventilator repair take in ${city}?`,
        answer: `We aim to complete ventilator repairs in ${city} within 24 hours. We can arrange a rental ventilator while yours is under repair to ensure your care continuity.`,
      },
      {
        question: `Can you service a ventilator on annual maintenance contract (AMC) in ${city}?`,
        answer: `Yes, we offer AMC plans for portable ventilators in ${city} covering preventive maintenance visits, priority emergency response, and discounted repair rates. Contact us for AMC pricing.`,
      },
      {
        question: `My ventilator is showing an alarm — what should I do?`,
        answer: `Treat ventilator alarms as emergencies — if the patient is in distress, call emergency services immediately. For equipment faults in ${city}, call our 24/7 line and we will dispatch a biomedical engineer as quickly as possible.`,
      },
    ],
    'suction-machine': [
      {
        question: `Do you repair suction machines in ${city}?`,
        answer: `Yes, we repair portable and electric suction machines at your home in ${city}. We service Romsons, Medline, Laerdal, and other brands for motor failure, suction loss, and jar seal problems.`,
      },
      {
        question: `How much does suction machine repair cost in ${city}?`,
        answer: `Suction machine repair in ${city} costs ₹400–₹3,000 depending on the fault. Motor replacement is on the higher end; seal and jar issues are typically quick and inexpensive fixes.`,
      },
      {
        question: `My suction machine is not generating enough suction — can you fix it?`,
        answer: `Yes, reduced suction is usually caused by a worn motor, blocked filter, or a damaged seal — all of which our engineers in ${city} can diagnose and repair on-site.`,
      },
      {
        question: `How long does suction machine repair take in ${city}?`,
        answer: `Most suction machine repairs in ${city} are completed within the same visit (1–2 hours). If a specific part needs to be sourced, turnaround is typically 24–48 hours.`,
      },
    ],
    'wheelchair': [
      {
        question: `Do you repair wheelchairs at home in ${city}?`,
        answer: `Yes, we repair manual and electric wheelchairs at your home in ${city}. Common repairs include tyre replacement, brake adjustment, footrest and armrest repair, and seat sling replacement — all done on-site.`,
      },
      {
        question: `How much does wheelchair repair cost in ${city}?`,
        answer: `Wheelchair repair in ${city} costs between ₹200–₹2,500 depending on the fault. Tyre and tube replacement are low-cost; wheel bearing or electric motor issues cost more. Free diagnosis before any commitment.`,
      },
      {
        question: `Can you repair a punctured wheelchair tyre in ${city}?`,
        answer: `Yes, puncture repair and tyre replacement are quick and inexpensive services we provide at your home in ${city}. We carry common tyre sizes for standard and wide-frame wheelchairs.`,
      },
      {
        question: `Do you repair electric / motorised wheelchairs in ${city}?`,
        answer: `Yes, we service electric wheelchairs in ${city} for battery, joystick, motor, and control board issues. Electric wheelchair repairs typically take 24–48 hours depending on part availability.`,
      },
    ],
    'air-bed': [
      {
        question: `Do you repair air beds (anti-decubitus mattresses) in ${city}?`,
        answer: `Yes, we repair alternating pressure air mattresses and their pumps in ${city}. Common repairs include pump motor replacement, air cell patching, and pressure controller servicing — all done at your home.`,
      },
      {
        question: `My air bed pump is not working — can you fix it in ${city}?`,
        answer: `Yes, pump motor failure is the most common air bed repair we handle in ${city}. We carry spare pumps for most brands and can typically replace or repair the same day.`,
      },
      {
        question: `How much does air bed repair cost in ${city}?`,
        answer: `Air bed repair in ${city} costs ₹500–₹3,000 depending on whether it's the pump, air cells, or tubing. We provide a free diagnosis before any charge.`,
      },
      {
        question: `My air bed is not alternating — is that repairable?`,
        answer: `Yes, a non-alternating air bed is usually a pump motor or pressure cycle controller issue. Our engineers in ${city} diagnose and fix this on-site in most cases.`,
      },
    ],
  };
  return map[slug] ?? [];
}

export interface RentFaqPrices {
  monthly?: number;      // lowest rental.monthly across in-category products
  deposit?: number;      // lowest rental.securityDeposit across in-category products
}

function fmt(n: number): string {
  return `₹${n.toLocaleString('en-IN')}`;
}

export function getCategoryRentFaqs(slug: string, city: string, prices?: RentFaqPrices): CategoryFAQ[] {
  const mp = prices?.monthly;

  const map: Record<string, CategoryFAQ[]> = {
    'oxygen-concentrator': [
      {
        question: `What is the monthly rent for an oxygen concentrator in ${city}?`,
        answer: mp
          ? `Rental starts from ${fmt(mp)}/month in ${city}. Higher-flow 10L models are priced higher. Longer durations attract better rates. All rentals include free delivery, installation, and biomedical support.`
          : `Contact us for current rental pricing in ${city}. All rentals include free delivery, installation, and biomedical support.`,
      },
      {
        question: `How quickly can I get an oxygen concentrator on rent in ${city}?`,
        answer: `In most areas of ${city}, we can deliver a rental oxygen concentrator within 2–4 hours of booking. For urgent cases involving critical patients, call us and we'll prioritise your request.`,
      },
      {
        question: `Do you deliver oxygen concentrators at home in ${city}?`,
        answer: `Yes, we offer free doorstep delivery across ${city} with same-day availability in most areas. Our biomedical team installs, calibrates, and demonstrates operation before leaving.`,
      },
      {
        question: `What flow rates are available in rental oxygen concentrators in ${city}?`,
        answer: `We have 1–5 LPM portable concentrators and 5–10 LPM home-use stationary concentrators available for rent in ${city}. The right flow rate depends on your prescription — our team can help you choose.`,
      },
    ],
    'hospital-bed': [
      {
        question: `What is the monthly rent for a hospital bed in ${city}?`,
        answer: mp
          ? `Hospital bed rental in ${city} starts from ${fmt(mp)}/month. Semi-electric and fully electric models are priced higher. All rentals include delivery, assembly, and collection.`
          : `Contact us for current hospital bed rental pricing in ${city}. All rentals include delivery, assembly, and collection.`,
      },
      {
        question: `Do you deliver and assemble hospital beds at home in ${city}?`,
        answer: `Yes, our team delivers, assembles, and sets up the bed in your chosen room in ${city} at no extra charge. We also collect it when you're done — you don't need to dismantle anything yourself.`,
      },
      {
        question: `Can I rent a Fowler bed with side rails in ${city}?`,
        answer: `Yes, we have Fowler (backrest-adjustable) beds with safety side rails available for rent in ${city}. Add-ons such as IV pole attachments, caster wheels, and over-bed tables are also available.`,
      },
      {
        question: `Is there a minimum rental period for hospital beds in ${city}?`,
        answer: `Our minimum rental period is 1 week. We offer weekly, monthly, and long-term contracts in ${city}. For post-surgery or short-term recovery, the weekly plan is most flexible.`,
      },
    ],
    'bipap': [
      {
        question: `What is the monthly rent for a BiPAP machine in ${city}?`,
        answer: mp
          ? `BiPAP machine rental in ${city} starts from ${fmt(mp)}/month. Auto BiPAP and ventilator-mode devices are priced higher. All rentals include humidifier, mask, and free biomedical setup configured to your prescription.`
          : `Contact us for current BiPAP rental pricing in ${city}. All rentals include humidifier, mask, and free biomedical setup.`,
      },
      {
        question: `Does the rental BiPAP in ${city} come with a mask and humidifier?`,
        answer: `Yes, all our BiPAP rentals in ${city} include a full-face or nasal mask (based on preference), humidifier chamber, and a 2m breathing circuit — sanitised and ready to use.`,
      },
      {
        question: `Can I rent a BiPAP configured to my specific pressure settings in ${city}?`,
        answer: `Yes, our team in ${city} configures the BiPAP to match your prescribed IPAP/EPAP settings before delivery. We carry ResMed, Philips, and BMC devices to suit different clinical requirements.`,
      },
      {
        question: `How quickly can I get a BiPAP on rent in ${city}?`,
        answer: `We typically deliver rental BiPAP machines in ${city} within the same day or next day. For urgent cases, call us and we'll do our best to arrange priority delivery.`,
      },
    ],
    'cpap': [
      {
        question: `What is the monthly rent for a CPAP machine in ${city}?`,
        answer: mp
          ? `CPAP machine rental in ${city} starts from ${fmt(mp)}/month. Auto-CPAP devices with data tracking are priced higher. All rentals include mask, humidifier, and free biomedical setup at your prescribed pressure.`
          : `Contact us for current CPAP rental pricing in ${city}. All rentals include mask, humidifier, and free biomedical setup.`,
      },
      {
        question: `Can I try a CPAP machine on rent before buying in ${city}?`,
        answer: `Yes, renting is a great way to trial CPAP therapy in ${city} before committing to a purchase. Many patients rent for 1–3 months, evaluate comfort and compliance, then decide on the right long-term device.`,
      },
      {
        question: `Does the rental CPAP in ${city} include a mask and data recording?`,
        answer: `Yes, our CPAP rentals in ${city} include a full kit — mask, headgear, humidifier, and circuit. Data recording is active on devices that support it, allowing compliance reporting for your sleep physician.`,
      },
      {
        question: `How quickly can I get a CPAP on rent in ${city}?`,
        answer: `We deliver rental CPAP machines across ${city} within 24 hours. For urgent post-sleep-study prescriptions, same-day delivery is available. Call or WhatsApp to confirm availability.`,
      },
    ],
    'wheelchair': [
      {
        question: `What is the monthly rent for a wheelchair in ${city}?`,
        answer: mp
          ? `Manual wheelchair rental in ${city} starts from ${fmt(mp)}/month. Electric and self-propelled wheelchairs are priced higher. All include free delivery and collection.`
          : `Contact us for current wheelchair rental pricing in ${city}. All include free delivery and collection.`,
      },
      {
        question: `Do you deliver wheelchairs at home in ${city}?`,
        answer: `Yes, we deliver wheelchairs across ${city} free of charge. Our team adjusts seat width, footrests, and armrests to fit the user and provides a brief usage demo.`,
      },
      {
        question: `Can I rent a wheelchair for travel or short-term use in ${city}?`,
        answer: `Yes, we offer weekly wheelchair rentals in ${city} for travel, post-surgery recovery, and short-term mobility needs. No deposit is required for weekly rentals — just a valid ID.`,
      },
      {
        question: `Do you have bariatric or extra-wide wheelchairs for rent in ${city}?`,
        answer: `Yes, we carry wide and bariatric wheelchairs (up to 60 cm seat width) for rent in ${city}. Contact us with the user's weight and measurements and we'll recommend the right model.`,
      },
    ],
    'portable-ventilator': [
      {
        question: `Can I rent a portable ventilator in ${city}?`,
        answer: `Yes, we offer portable and home ventilator rentals in ${city} for patients with respiratory support needs. Our team handles full biomedical setup, ventilator mode configuration, and provides 24/7 on-call support throughout the rental period.`,
      },
      {
        question: `What is the rental cost of a portable ventilator in ${city}?`,
        answer: mp
          ? `Portable ventilator rental in ${city} starts from ${fmt(mp)}/month depending on model and features required. The price includes full biomedical support, emergency call-out, and all consumables. Contact us for a detailed quote.`
          : `Portable ventilator rental pricing varies by model. Contact us for a detailed quote — the price includes full biomedical support and all consumables.`,
      },
      {
        question: `Does the rental ventilator in ${city} come with biomedical support?`,
        answer: `Yes, all our ventilator rentals in ${city} include dedicated 24/7 biomedical support for the entire rental period, plus weekly performance check-ins to verify equipment function.`,
      },
      {
        question: `How do I return the rental ventilator in ${city}?`,
        answer: `When you're done, call or WhatsApp us and we'll collect the ventilator from your home in ${city} at a convenient time. No deposit is forfeited as long as the device is returned in normal working condition.`,
      },
    ],
    'suction-machine': [
      {
        question: `What is the monthly rent for a suction machine in ${city}?`,
        answer: mp
          ? `Suction machine rental in ${city} starts from ${fmt(mp)}/month for a portable model. Electric high-vacuum models for home ICU care are priced higher. All include free delivery and collection.`
          : `Contact us for current suction machine rental pricing in ${city}. All include free delivery and collection.`,
      },
      {
        question: `Do you deliver suction machines at home in ${city}?`,
        answer: `Yes, we deliver suction machines across ${city} free of charge. Our team demonstrates correct usage, suction pressure settings, and jar maintenance before leaving.`,
      },
      {
        question: `Who needs a home suction machine?`,
        answer: `Patients who cannot clear their airway independently — such as those with tracheostomies, neurological conditions, or recovering from throat/airway surgery — commonly require a suction machine at home. Our team in ${city} can advise on the right model.`,
      },
      {
        question: `How quickly can I get a suction machine on rent in ${city}?`,
        answer: `We deliver rental suction machines in ${city} within 2–6 hours for most areas. Emergency same-day delivery is available. Call us or WhatsApp for fastest response.`,
      },
    ],
    'air-bed': [
      {
        question: `What is the monthly rent for an air bed in ${city}?`,
        answer: mp
          ? `Air bed (anti-decubitus mattress) rental in ${city} starts from ${fmt(mp)}/month for a ripple mattress. Dynamic alternating pressure systems are priced higher. Free delivery and setup included.`
          : `Contact us for current air bed rental pricing in ${city}. Free delivery and setup included.`,
      },
      {
        question: `Who needs an air bed for home use?`,
        answer: `Air beds are recommended for bedridden patients, those with limited mobility, post-surgical patients, and patients at risk of pressure sores (bedsores). Our team in ${city} can advise on the right pressure setting and usage protocol.`,
      },
      {
        question: `Does the rental air bed in ${city} include the pump and tubes?`,
        answer: `Yes, all our air bed rentals in ${city} include the full system: mattress, alternating pressure pump, and connecting tubes — cleaned and sanitised before delivery.`,
      },
      {
        question: `How quickly can I get an air bed on rent in ${city}?`,
        answer: `We deliver rental air beds across ${city} within 4–8 hours in most areas. Same-day delivery is available on urgent request. Call or WhatsApp us to check availability.`,
      },
    ],
  };
  return map[slug] ?? [];
}
