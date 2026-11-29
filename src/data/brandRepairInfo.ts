export interface BrandFAQ {
  question: string;
  answer: string;
}

export interface BrandRepairData {
  tagline: string;
  description: string;
  equipmentCategories: string[];
  commonModels: string[];
  commonFaults: string[];
  faqs: BrandFAQ[];
}

function generic(brand: string): BrandRepairData {
  return {
    tagline: `Certified ${brand} equipment repair across India`,
    description: `Our biomedical engineers are trained on ${brand} medical equipment across a wide range of categories. We provide doorstep diagnosis, repair, and annual maintenance contracts (AMC) for all ${brand} devices. Transparent pricing — no charge for the initial diagnostic quote.`,
    equipmentCategories: ['Medical Equipment', 'Home Care Devices'],
    commonModels: [],
    commonFaults: [
      'Device not powering on',
      'Error code or alarm display',
      'Performance below rated specification',
      'Display or touchscreen failure',
      'Sensor or probe fault',
      'Motor or pump failure',
      'Battery not charging / short runtime',
      'Unusual noise or vibration',
    ],
    faqs: [
      {
        question: `How much does ${brand} equipment repair cost?`,
        answer: `We provide a free on-site diagnostic before quoting any repair cost for ${brand} equipment. Repair prices vary by fault and model — minor servicing starts from ₹500, while component replacements may range up to ₹5,000. You approve the quote before work begins.`,
      },
      {
        question: `Do you offer doorstep repair for ${brand} equipment?`,
        answer: `Yes. Our certified biomedical engineers visit your home or facility to diagnose and repair ${brand} equipment on-site. For major repairs requiring workshop equipment, we arrange a loaner unit so your care is never interrupted.`,
      },
      {
        question: `How long does ${brand} equipment repair take?`,
        answer: `Most repairs are completed within 24–48 hours. Routine servicing and minor faults are often fixed in a single visit. For complex repairs requiring spare parts, turnaround is typically 48–72 hours.`,
      },
      {
        question: `Do you provide an AMC for ${brand} equipment?`,
        answer: `Yes, we offer Annual Maintenance Contracts (AMC) for ${brand} equipment covering preventive maintenance visits, priority emergency response, and discounted repair rates. Contact us for a customised AMC quote.`,
      },
    ],
  };
}

const BRAND_DATA: Record<string, BrandRepairData> = {
  'Philips Respironics': {
    tagline: 'Philips Respironics CPAP, BiPAP & Oxygen Concentrator Repair in India',
    description:
      'Zimedcare biomedical engineers are trained on the full Philips Respironics range — from DreamStation CPAP and BiPAP devices to EverFlo oxygen concentrators and Trilogy ventilators. We provide doorstep diagnosis, repair, and AMC across India. All repairs use genuine-equivalent parts; we do not claim to be an authorised Philips service centre.',
    equipmentCategories: [
      'CPAP / Auto-CPAP Machines',
      'BiPAP / Auto-BiPAP Machines',
      'Portable Oxygen Concentrators',
      'Home Oxygen Concentrators',
      'Portable Ventilators',
    ],
    commonModels: [
      'DreamStation CPAP Pro',
      'DreamStation Auto CPAP',
      'DreamStation BiPAP Auto',
      'DreamStation Go (Travel)',
      'EverFlo 5L Oxygen Concentrator',
      'SimplyGo Mini Portable Concentrator',
      'SimplyGo Portable Concentrator',
      'Trilogy 100 / 200 Ventilator',
      'Respironics REMstar',
      'System One Series',
    ],
    commonFaults: [
      'DreamStation — "Service Required" error after power outage',
      'DreamStation — Humidifier chamber leak or heater failure',
      'EverFlo — Low O₂ purity or purity alarm (sieve bed exhaustion)',
      'EverFlo — Compressor noise or failure',
      'SimplyGo — Battery not charging or short run time',
      'BiPAP — Pressure not reaching prescribed IPAP/EPAP',
      'Trilogy ventilator — Alarm without audible patient cause',
      'Display or touchscreen unresponsive',
      'Flow sensor reading inaccurate',
      'Circuit disconnect or leak alarm',
    ],
    faqs: [
      {
        question: 'How much does Philips Respironics DreamStation repair cost?',
        answer:
          'DreamStation repairs typically cost ₹800–₹4,000 depending on the fault. Motor issues, humidifier failures, and PCB repairs are the most common. We provide a free on-site diagnostic before quoting any work.',
      },
      {
        question: 'How much does Philips EverFlo oxygen concentrator repair cost?',
        answer:
          'EverFlo repair costs ₹1,000–₹5,000 depending on the fault. Sieve bed replacement is the most common repair (₹2,500–₹3,500). Compressor replacement is higher. We carry common EverFlo spares for faster turnaround.',
      },
      {
        question: 'Is Zimedcare an authorised Philips Respironics service centre?',
        answer:
          'No. Zimedcare is an independent biomedical service provider. For in-warranty repairs, we recommend contacting Philips directly. For out-of-warranty devices or urgent repairs, our engineers provide doorstep service with a 30-day repair warranty.',
      },
      {
        question: 'How long does Philips CPAP or BiPAP repair take?',
        answer:
          'Most Philips CPAP and BiPAP repairs are completed within 24–48 hours. We carry common DreamStation spare parts. For devices requiring parts that need ordering, turnaround is 48–72 hours.',
      },
    ],
  },

  'Philips Healthcare': {
    tagline: 'Philips Healthcare Medical Equipment Repair & Service in India',
    description:
      'Our biomedical engineers service the full range of Philips Healthcare medical equipment — including patient monitors, defibrillators, and imaging accessories used in home and clinical settings. Doorstep diagnosis and repair across India with transparent pricing. Zimedcare is an independent service provider, not an authorised Philips agent.',
    equipmentCategories: [
      'Patient Monitors',
      'CPAP / BiPAP Machines',
      'Oxygen Concentrators',
      'Defibrillators',
      'Diagnostic Equipment',
    ],
    commonModels: [
      'Philips IntelliVue MX40',
      'Philips SureSigns VS2+',
      'DreamStation CPAP / BiPAP',
      'EverFlo Oxygen Concentrator',
      'Efficia CM10 Monitor',
      'HeartStart FRx Defibrillator',
    ],
    commonFaults: [
      'Patient monitor — SpO₂ probe reading error',
      'Monitor — ECG lead fault or no waveform',
      'Monitor — Display failure or dim screen',
      'DreamStation — "Service Required" error',
      'EverFlo — Low purity alarm',
      'Battery not holding charge',
      'Touch panel or keypad unresponsive',
      'Alarm system fault',
    ],
    faqs: [
      {
        question: 'Do you repair Philips patient monitors?',
        answer:
          'Yes, our biomedical engineers repair Philips IntelliVue and SureSigns patient monitors. Common repairs include ECG module faults, SpO₂ probe errors, display failures, and power supply issues. Doorstep service available.',
      },
      {
        question: 'How much does Philips Healthcare equipment repair cost?',
        answer:
          'Repair costs vary by equipment type and fault. Patient monitor repairs typically range from ₹1,500–₹8,000. We provide a free on-site diagnostic before quoting. No upfront payment required.',
      },
      {
        question: 'Is Zimedcare an authorised Philips Healthcare service provider?',
        answer:
          'No. Zimedcare is an independent biomedical service provider. For in-warranty repairs, please contact Philips Healthcare directly. For out-of-warranty equipment, we offer cost-effective doorstep repair with a 30-day service warranty.',
      },
      {
        question: 'Do you offer AMC for Philips Healthcare equipment?',
        answer:
          'Yes, we offer Annual Maintenance Contracts (AMC) for Philips monitors and other Philips Healthcare equipment covering preventive maintenance visits, priority emergency response, and discounted spare parts.',
      },
    ],
  },

  'ResMed': {
    tagline: 'ResMed CPAP, BiPAP & Ventilator Repair in India',
    description:
      'Zimedcare engineers are trained on the ResMed AirSense, AirCurve, Lumis, and Stellar product lines. We repair CPAP, Auto-CPAP, BiPAP, and home ventilators at your doorstep across India. All repairs come with a 30-day service warranty. Zimedcare is an independent service provider, not an authorised ResMed service centre.',
    equipmentCategories: [
      'CPAP / Auto-CPAP Machines',
      'BiPAP / VPAP Machines',
      'Non-Invasive Ventilators',
      'Travel CPAP Devices',
    ],
    commonModels: [
      'AirSense 10 AutoSet',
      'AirSense 10 Elite',
      'AirSense 11 AutoSet',
      'AirCurve 10 VAuto (BiPAP)',
      'AirCurve 10 CS-A',
      'AirMini Travel CPAP',
      'Lumis 100 / 150 BiPAP',
      'Stellar 100 / 150 Ventilator',
      'S9 Series (AutoSet, Elite)',
      'Astral 150 Ventilator',
    ],
    commonFaults: [
      'AirSense — Motor failure or unusual noise',
      'AirSense — Humidifier not heating (HumidAir fault)',
      'AirCurve — Pressure not reaching set IPAP/EPAP',
      'AirMini — Altitude adjustment or App connectivity error',
      'Lumis — Breath detection fault (triggering issues)',
      'Stellar — High priority alarm without patient trigger',
      'Battery backup module not charging',
      'ResMed myAir data not syncing',
      'Display touchscreen unresponsive or cracked',
      'Air leak from device body or port',
    ],
    faqs: [
      {
        question: 'How much does ResMed AirSense CPAP repair cost?',
        answer:
          'AirSense 10/11 repairs typically cost ₹800–₹4,500. Motor replacement is on the higher end; humidifier and software issues are often quicker and cheaper. We carry common AirSense spare parts for same-day or next-day turnaround.',
      },
      {
        question: 'How much does ResMed AirCurve BiPAP repair cost?',
        answer:
          'AirCurve 10 repairs range from ₹1,000–₹5,000 depending on the fault. Pressure algorithm faults, flow sensor issues, and motor wear are the most common. Free diagnostic before any work begins.',
      },
      {
        question: 'Is Zimedcare an authorised ResMed service centre?',
        answer:
          'No. Zimedcare is an independent biomedical service provider. For in-warranty ResMed devices, please contact ResMed India directly. For out-of-warranty repairs or urgent cases, our engineers provide doorstep service with a 30-day repair warranty.',
      },
      {
        question: 'Can you repair a ResMed Stellar or Lumis ventilator?',
        answer:
          'Yes. Our engineers are trained on the ResMed Stellar and Lumis ventilator series. Given their critical nature, ventilator repairs are prioritised with 24-hour turnaround. We arrange a rental unit if the repair exceeds one day.',
      },
    ],
  },

  'DeVilbiss Healthcare': {
    tagline: 'DeVilbiss Healthcare Oxygen Concentrator & CPAP Repair in India',
    description:
      'Zimedcare engineers service DeVilbiss Healthcare oxygen concentrators, portable units, and CPAP devices across India. We handle sieve bed replacement, compressor issues, flow sensor faults, and motor failures for the full DeVilbiss range. Doorstep repair with same-day response for critical patients. Zimedcare is an independent service provider.',
    equipmentCategories: [
      'Home Oxygen Concentrators',
      'Portable Oxygen Concentrators',
      'CPAP Machines',
    ],
    commonModels: [
      'DeVilbiss 5650E (5L Concentrator)',
      'DeVilbiss 10L Concentrator',
      'iGo2 Portable Oxygen Concentrator',
      'iGo Portable Oxygen Concentrator',
      'DeVilbiss 3 / 5 Litre',
      'Blue Point (3L / 5L)',
      'IntelliPAP AutoAdjust CPAP',
      'SleepCube CPAP',
    ],
    commonFaults: [
      'Low O₂ purity alarm (sieve bed exhaustion)',
      'Compressor failure — machine not producing flow',
      'Flow meter broken or reading inaccurately',
      'Fan not working — overheating alarm',
      'Error code E0x on display',
      'Power supply board failure',
      'iGo2 — battery not charging',
      'iGo2 — alarm not silencing',
      'Noisy operation / cabinet vibration',
      'Outlet pressure below specification',
    ],
    faqs: [
      {
        question: 'How much does DeVilbiss oxygen concentrator repair cost?',
        answer:
          'DeVilbiss concentrator repair costs ₹500–₹5,000. Sieve bed replacement is the most common repair (₹1,500–₹3,000). Compressor replacement is higher. We provide a free diagnostic before any charge.',
      },
      {
        question: 'How long does DeVilbiss concentrator repair take?',
        answer:
          'Most DeVilbiss repairs are done within 24–48 hours. We stock common sieve beds and filter kits for the 5650E and iGo series. For compressor replacements, turnaround is typically 48–72 hours.',
      },
      {
        question: 'Can you repair the DeVilbiss iGo2 portable concentrator?',
        answer:
          'Yes. We repair iGo2 portable units for battery issues, flow faults, alarm problems, and circuit board faults. The iGo2 is diagnosed and repaired at your location wherever possible.',
      },
      {
        question: 'Is Zimedcare an authorised DeVilbiss service centre?',
        answer:
          'No. Zimedcare is an independent biomedical service provider. For in-warranty DeVilbiss equipment, contact the authorised distributor. For out-of-warranty repairs or urgent care needs, our team provides doorstep service with a 30-day warranty.',
      },
    ],
  },

  'Paramount Care': {
    tagline: 'Paramount Care Hospital Bed & Patient Care Equipment Repair',
    description:
      'Zimedcare engineers repair and service the full Paramount Care hospital bed range — manual, semi-electric, and fully electric models. We fix actuator motors, side rail mechanisms, height adjustment systems, control handsets, and frame issues at your home or facility. Free diagnosis with no upfront charge.',
    equipmentCategories: [
      'Manual Hospital Beds',
      'Semi-Electric Hospital Beds',
      'Fully Electric Hospital Beds',
      'ICU & Fowler Beds',
      'Attendant Care Accessories',
    ],
    commonModels: [
      'Paramount Care Manual Fowler Bed',
      'Paramount Care Semi-Electric Bed',
      'Paramount Care Hi-Low Full Electric Bed',
      'Paramount Care ICU Bed with Side Rails',
      'Paramount Care Recliner Chair Bed',
    ],
    commonFaults: [
      'Electric actuator motor not raising/lowering',
      'Control handset not responding',
      'Side rail locking mechanism failure',
      'Height adjustment (Hi-Low) not working',
      'Backrest hinge stiff or broken',
      'Knee-break section not moving',
      'Caster wheel brake not locking',
      'Frame weld crack or structural damage',
      'IV pole holder loose or missing',
      'Mattress platform mesh damaged',
    ],
    faqs: [
      {
        question: 'Do you repair Paramount Care hospital beds at home?',
        answer:
          'Yes. Our engineers visit your home or facility to repair Paramount Care manual and electric hospital beds on-site. No need to dismantle or transport the bed. We handle motors, actuators, side rails, height adjustment, and frame repairs.',
      },
      {
        question: 'How much does Paramount Care electric bed repair cost?',
        answer:
          'Actuator motor repairs for Paramount Care electric beds typically cost ₹1,500–₅,000 depending on the fault. Manual bed repairs (hinges, rails, frames) are usually ₹500–₂,500. Free on-site diagnostic before any charge.',
      },
      {
        question: 'My Paramount Care bed control handset is not working — can you fix it?',
        answer:
          'Yes. Control handset failures are among our most common Paramount Care repairs. We carry compatible handsets and actuator components for most Paramount Care bed models.',
      },
      {
        question: 'How long does Paramount Care bed repair take?',
        answer:
          'Most Paramount Care bed repairs are completed in a single visit (1–3 hours). Actuator replacements where the part needs to be sourced may take 24–48 hours.',
      },
    ],
  },

  'Paramount Bed': {
    tagline: 'Paramount Bed Hospital Bed Repair & Maintenance',
    description:
      'Zimedcare engineers service Paramount Bed hospital and care beds — including electric models, ICU variants, and home care beds. We repair actuator motors, control systems, side rail mechanisms, and frames at your location across India.',
    equipmentCategories: [
      'Electric Hospital Beds',
      'ICU Beds',
      'Home Care Beds',
      'Nursing Beds',
    ],
    commonModels: [
      'Paramount Bed KA-83 Electric',
      'Paramount Bed NA Series',
      'Paramount Bed Home Care Bed',
    ],
    commonFaults: [
      'Actuator motor not operating',
      'Control pendant failure',
      'Side rail mechanism broken',
      'Hi-Low adjustment not working',
      'Backrest & knee-break fault',
      'Caster wheel brake failure',
    ],
    faqs: [
      {
        question: 'Do you repair Paramount Bed electric hospital beds at home?',
        answer:
          'Yes. Our engineers visit your location to diagnose and repair Paramount Bed electric beds on-site, handling motors, actuators, control systems, and side rails.',
      },
      {
        question: 'How much does Paramount Bed repair cost?',
        answer:
          'Repairs typically range from ₹1,000–₹5,000 depending on fault type. We provide a free on-site diagnostic before any work begins.',
      },
      {
        question: 'How long does the repair take?',
        answer:
          'Most repairs are completed in a single visit. Where parts need to be sourced, turnaround is 24–48 hours.',
      },
      {
        question: 'Is Zimedcare an authorised Paramount Bed service provider?',
        answer:
          'No. Zimedcare is an independent biomedical service provider. For in-warranty repairs, contact Paramount Bed directly. For out-of-warranty servicing, our engineers offer doorstep repair with a 30-day warranty.',
      },
    ],
  },

  'Mindray Medical': {
    tagline: 'Mindray Patient Monitor & Medical Equipment Repair in India',
    description:
      'Zimedcare engineers repair Mindray patient monitors, vital sign monitors, and associated medical devices. We service SpO₂, ECG, NIBP, and temperature modules, replace displays, and fix power supply faults across India. Doorstep repair available for clinical and home settings.',
    equipmentCategories: [
      'Multi-Parameter Patient Monitors',
      'Vital Signs Monitors',
      'Portable Patient Monitors',
      'Infusion Pumps',
    ],
    commonModels: [
      'Mindray VS-800 Vital Signs Monitor',
      'Mindray BeneView T1 / T5 / T8',
      'Mindray iPM-10 Portable Monitor',
      'Mindray ePM 10 / 12 Monitor',
      'Mindray BC-5300 Auto Hematology',
      'Mindray A5 Anesthesia System',
    ],
    commonFaults: [
      'SpO₂ probe not reading or low reading',
      'NIBP cuff cycling but no result',
      'ECG lead fail or no waveform',
      'Display failure — dim, blank, or cracked',
      'Power supply failure — not turning on',
      'Battery not charging or short runtime',
      'Temperature probe fault',
      'Alarm system triggering without cause',
      'Keypad or touchscreen unresponsive',
      'Network/WiFi module not connecting',
    ],
    faqs: [
      {
        question: 'Do you repair Mindray patient monitors?',
        answer:
          'Yes. Our biomedical engineers repair Mindray VS-800, BeneView, iPM, and ePM series monitors. We handle SpO₂ probe faults, ECG module issues, display failures, and power supply problems at your location.',
      },
      {
        question: 'How much does Mindray monitor repair cost?',
        answer:
          'Mindray monitor repairs typically cost ₹1,500–₹8,000 depending on the fault. Display replacements and power supply repairs are on the higher end. Free on-site diagnostic before any charge.',
      },
      {
        question: 'How long does Mindray equipment repair take?',
        answer:
          'Most Mindray monitor repairs are completed within 24–48 hours. Common modules (SpO₂, NIBP, ECG) are usually serviced in a single visit. Major repairs requiring parts may take 48–72 hours.',
      },
      {
        question: 'Do you offer AMC for Mindray monitors?',
        answer:
          'Yes, we offer Annual Maintenance Contracts for Mindray patient monitors and vital signs devices, covering preventive maintenance, calibration, emergency response, and discounted spare parts.',
      },
    ],
  },

  'Hamilton Medical': {
    tagline: 'Hamilton Medical Ventilator Repair & Maintenance Service in India',
    description:
      'Zimedcare biomedical engineers are trained on Hamilton Medical ventilators for home and clinical use. We service the Hamilton-C1, T1, and MR1 series for compressor faults, sensor issues, circuit problems, and alarm malfunctions. Given the critical nature of ventilators, all Hamilton repairs are prioritised with same-day or next-day response. We arrange a rental ventilator when repair exceeds 24 hours.',
    equipmentCategories: [
      'ICU Ventilators',
      'Transport Ventilators',
      'Home Ventilators',
      'Non-Invasive Ventilators',
    ],
    commonModels: [
      'Hamilton-C1 ICU Ventilator',
      'Hamilton-C3 Ventilator',
      'Hamilton-T1 Transport Ventilator',
      'Hamilton-MR1 MRI Ventilator',
      'Hamilton-G5 ICU Ventilator',
      'Hamilton-GALILEO',
    ],
    commonFaults: [
      'High priority ventilator alarm — no patient cause',
      'Compressor or turbine motor failure',
      'Tidal volume or pressure not meeting set values',
      'Flow sensor fault — inaccurate measurement',
      'O₂ sensor failure',
      'Battery not charging or short backup runtime',
      'Touchscreen or display unresponsive',
      'Exhalation valve leak',
      'Circuit disconnect alarm',
      'Firmware / software error code',
    ],
    faqs: [
      {
        question: 'Do you repair Hamilton Medical ventilators?',
        answer:
          'Yes, our engineers are trained on Hamilton-C1, T1, and other Hamilton Medical ventilators. These repairs are prioritised given their critical nature. We arrange a rental ventilator to ensure your care is not interrupted during repair.',
      },
      {
        question: 'How quickly can you respond to a Hamilton ventilator fault?',
        answer:
          'We aim to dispatch an engineer within 4–8 hours for Hamilton ventilator faults. For critical ICU cases, call our 24/7 emergency line and we will prioritise immediately.',
      },
      {
        question: 'How much does Hamilton Medical ventilator repair cost?',
        answer:
          'Hamilton ventilator repairs vary significantly by fault. Minor sensor replacements start at ₹2,000; major overhauls can be ₹15,000+. We provide a transparent quote after free on-site diagnostic before any work.',
      },
      {
        question: 'Do you offer AMC for Hamilton ventilators?',
        answer:
          'Yes, we offer AMC for Hamilton Medical ventilators covering planned preventive maintenance, emergency response, spare part replacement, and software checks. Contact us for a customised AMC proposal.',
      },
    ],
  },

  'Fisher & Paykel': {
    tagline: 'Fisher & Paykel CPAP, BiPAP & Humidifier Repair in India',
    description:
      'Zimedcare engineers service Fisher & Paykel CPAP, BiPAP, and heated humidifier equipment. We repair the ICON, SleepStyle, and F&P humidification systems, handling motor faults, humidifier chamber issues, circuit errors, and control board failures at your doorstep.',
    equipmentCategories: [
      'CPAP Machines',
      'Auto-CPAP Machines',
      'Heated Humidifiers',
      'Non-Invasive Ventilation Accessories',
    ],
    commonModels: [
      'F&P ICON CPAP',
      'F&P ICON+ Auto CPAP',
      'F&P SleepStyle Auto',
      'F&P 850 Heated Humidifier',
      'F&P 950 Heated Humidifier',
      'F&P Optiflow System',
    ],
    commonFaults: [
      'CPAP motor failure or unusual noise',
      'Humidifier not heating (heating plate fault)',
      'Chamber water leak into circuit',
      'Display failure or error code',
      'Auto pressure algorithm fault',
      'Power supply board failure',
      'Battery module not charging',
      'Mask pressure drop during therapy',
    ],
    faqs: [
      {
        question: 'Do you repair Fisher & Paykel CPAP machines?',
        answer:
          'Yes. We repair Fisher & Paykel ICON and SleepStyle CPAP devices for motor, humidifier, display, and circuit faults. Free on-site diagnostic before any repair charge.',
      },
      {
        question: 'How much does Fisher & Paykel repair cost?',
        answer:
          'F&P CPAP repairs typically cost ₹800–₹4,000 depending on the fault. Humidifier chamber and heating element repairs are usually ₹500–₹1,500. Motor replacements are ₹2,500–₃,500.',
      },
      {
        question: 'Is Zimedcare an authorised Fisher & Paykel service provider?',
        answer:
          'No. Zimedcare is an independent biomedical service provider. For in-warranty devices, contact Fisher & Paykel directly. For out-of-warranty repairs, we provide doorstep service with a 30-day repair warranty.',
      },
      {
        question: 'How long does Fisher & Paykel repair take?',
        answer:
          'Most F&P CPAP and humidifier repairs are completed within 24 hours. We carry common spare modules for the ICON and 850/950 humidifier range.',
      },
    ],
  },
};

export function getBrandRepairInfo(brand: string): BrandRepairData {
  return BRAND_DATA[brand] ?? generic(brand);
}

export function getBrandFaqJsonLd(brand: string): object {
  const info = getBrandRepairInfo(brand);
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: info.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}
