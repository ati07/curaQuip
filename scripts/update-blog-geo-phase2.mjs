import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updatePost(slug, patchFn) {
  const row = await prisma.blogPost.findUnique({ where: { slug } });
  if (!row) {
    console.warn(`⚠️  Slug not found: ${slug}`);
    return;
  }
  const updated = patchFn(row.data);
  await prisma.blogPost.update({ where: { slug }, data: { data: updated } });
  console.log(`✅ Updated: ${slug}`);
}

// ── 1. rent-vs-buy: year footnote + metaTitle + declarative opener + HowTo ───
await updatePost('rent-vs-buy-medical-equipment-india', (d) => {
  let content = d.content;

  // Add declarative first sentence
  content = content.replace(
    `The right answer depends on one thing: **how long will you need the equipment?**`,
    `Renting medical equipment in India costs less than buying when therapy is needed for under 12 months; buying becomes cheaper once cumulative monthly rental payments approach the purchase price, typically at 10–18 months.\n\nThe right answer depends on one thing: **how long will you need the equipment?**`
  );

  // Fix "as of 2025" footnote
  content = content.replace(
    'as of 2025',
    'as of December 2026'
  );

  return {
    ...d,
    content,
    seo: {
      ...d.seo,
      metaTitle: d.seo.metaTitle.replace('2025', '2026'),
    },
    howTo: {
      name: 'How to Decide Whether to Rent or Buy Medical Equipment in India',
      description: 'Four-step process for calculating whether renting or buying home medical equipment is more economical',
      step: [
        {
          name: 'Confirm therapy duration with your doctor',
          text: 'Ask your treating physician whether the therapy is for a defined recovery period or a lifelong condition. This single answer determines whether renting or buying is the right financial decision.',
        },
        {
          name: 'Look up the monthly rental cost',
          text: 'Get a quote from your equipment provider for the specific device and model. Include the security deposit in your calculation — it is refundable but represents upfront capital.',
        },
        {
          name: 'Calculate the break-even point',
          text: 'Divide the purchase price by the monthly rental cost: purchase price ÷ monthly rent = break-even months. Example: ₹35,000 ÷ ₹2,499/month = approximately 14 months.',
        },
        {
          name: 'Compare to expected therapy duration',
          text: 'If therapy is expected to last less than the break-even period, rent. If therapy is lifelong or will exceed the break-even point, buying is more economical. When duration is uncertain, rent first and reassess at 3–6 months.',
        },
      ],
    },
  };
});

// ── 2. choosing-oxygen-concentrator: brand table + LPM rule + HowTo ──────────
await updatePost('choosing-oxygen-concentrator-india', (d) => {
  let content = d.content;

  // Add brand comparison table after the brands section prose
  const brandTableInsert = `
| Brand | Best for | Service network | Available sizes |
|---|---|---|---|
| **Philips Respironics** | Most home users, quiet operation | Strong in metros (Mumbai, Pune, Delhi, Lucknow) | 5L (EverFlo), Portable (SimplyGo) |
| **DeVilbiss Healthcare** | High-flow, severe COPD | Good in metro cities | 5L, 10L |
| **BPL Medical Technologies** | Tier 2/3 cities, broad service | Widest India coverage including small cities | 5L |
| **Nidek Medical** | High-flow home therapy | Strong in Maharashtra and UP | 5L (NUVO Lite), 10L (NUVO 10) |
| **Invacare** | Home oxygen globally trusted | Limited in smaller Indian cities | 5L (Perfecto2) |

`;
  content = content.replace(
    '## Stationary vs Portable: Which Do You Need?',
    brandTableInsert + '## Stationary vs Portable: Which Do You Need?'
  );

  // Sharpen the LPM rule as a named rule
  content = content.replace(
    '**Rule of thumb:** If the prescription reads 1–5 LPM, a 5-litre machine is fine. If the prescription is 6 LPM, only a 10-litre machine can deliver it reliably throughout the night.',
    '**The LPM Matching Rule:** Always select a concentrator whose maximum flow rating equals or exceeds your prescribed flow rate. A 5-litre machine handles prescriptions up to 5 LPM; a 10-litre machine is required for prescriptions of 6 LPM or above. A 5L machine cannot safely deliver a 6 LPM prescription — it will under-deliver oxygen without any visible alarm.'
  );

  return {
    ...d,
    content,
    howTo: {
      name: 'How to Choose an Oxygen Concentrator in India',
      description: 'Five steps to select the right home oxygen concentrator based on prescription and use case',
      step: [
        {
          name: 'Confirm your prescribed flow rate (LPM)',
          text: 'Your prescription specifies the required flow rate in litres per minute (LPM). This single number is the most important factor — do not select a machine before confirming it with your doctor.',
        },
        {
          name: 'Select 5-litre for ≤5 LPM or 10-litre for ≥6 LPM',
          text: 'A 5-litre concentrator handles prescriptions up to 5 LPM. If the prescription is 6 LPM or above, only a 10-litre unit can deliver it reliably during continuous use. When in doubt, confirm with your prescribing doctor before renting or buying.',
        },
        {
          name: 'Verify oxygen purity at your prescribed flow rate',
          text: 'Ask for the purity specification at your prescribed LPM — not the peak specification. A good concentrator delivers ≥90% oxygen purity at its rated maximum flow. Some cheaper units drop to 82–85% at higher settings.',
        },
        {
          name: 'Check noise level if used in a bedroom overnight',
          text: '5-litre concentrators run at 40–45 dBA (quiet room hum). 10-litre units run at 48–55 dBA. If the patient will sleep in the same room as the machine, noise is a significant comfort factor worth comparing between models.',
        },
        {
          name: 'Verify brand service availability in your city',
          text: 'Confirm the brand has a service centre or authorised technician in Mumbai, Pune, or Lucknow. BPL has the broadest India network. Philips is strong in metros. Nidek and DeVilbiss are well-supported in Maharashtra and Uttar Pradesh.',
        },
      ],
    },
  };
});

// ── 3. medical-equipment-rental-lucknow: opener + HowTo ───────────────────────
await updatePost('medical-equipment-rental-lucknow', (d) => {
  let content = d.content;

  // Replace service-claim opener with geographic + scope definitional opener
  content = content.replace(
    `Medical equipment rental in Lucknow is available with same-day delivery for most areas of the city. Whether you need an oxygen concentrator for home oxygen therapy, a hospital bed for a recovering family member, or a CPAP machine for sleep apnea treatment, equipment can be at your door within hours of a confirmed order.

Zimedcare serves Lucknow from its base in Chinhat and delivers across the city — from Gomti Nagar and Hazratganj to Alambagh, Indira Nagar, and surrounding districts.`,
    `Lucknow, the capital of Uttar Pradesh, is served by Zimedcare (Madina Medical Services) for home medical equipment rental — including oxygen concentrators, hospital beds, CPAP machines, and wheelchairs — with same-day delivery across central, east, south, and west localities of the city.

Zimedcare operates from its Lucknow base in Chinhat and delivers across the city — from Gomti Nagar and Hazratganj to Alambagh, Indira Nagar, and surrounding districts. Orders confirmed before 12 noon typically receive same-day delivery and biomedical setup by evening.`
  );

  // Add Lucknow-specific voltage note to the rent vs buy section
  content = content.replace(
    'The key advantage of renting in Lucknow specifically: **biomedical support is included**.',
    'The key advantage of renting in Lucknow specifically: **biomedical support is included**. Lucknow experiences frequent power fluctuations, particularly in older residential areas — Zimedcare technicians assess whether a voltage stabiliser is needed during the setup visit and advise on UPS compatibility for oxygen concentrators.'
  );

  return {
    ...d,
    content,
    howTo: {
      name: 'How to Rent Medical Equipment in Lucknow',
      description: 'Five steps to arrange medical equipment rental, delivery, and setup in Lucknow',
      step: [
        {
          name: 'Place your order',
          text: 'Call +91 7977336546 or submit an enquiry at zimedcare.com. For oxygen concentrators, share the prescription via WhatsApp at the same number — this confirms the prescribed flow rate and allows pre-setup before delivery.',
        },
        {
          name: 'Confirm your delivery timeline',
          text: 'Orders confirmed before 12 noon receive same-day delivery by evening. Orders after 12 noon receive next-morning delivery. Emergency same-day delivery is available across most Lucknow localities on request.',
        },
        {
          name: 'Receive biomedical setup',
          text: 'A trained biomedical technician delivers and positions the equipment, sets all prescribed parameters (flow rate, pressure settings), and trains the primary caregiver on operation and alarm responses. Setup takes 20–45 minutes depending on equipment.',
        },
        {
          name: 'Use the 24/7 support line during rental',
          text: 'Call +91 7977336546 at any time for equipment questions, alarms, or breakdown replacements. Replacement equipment is dispatched for confirmed failures, including overnight.',
        },
        {
          name: 'Return and deposit refund',
          text: 'Send one WhatsApp message or call to arrange pickup. The security deposit is refunded within 3–5 working days after the technician inspects the returned equipment.',
        },
      ],
    },
  };
});

// ── 4. bipap-vs-cpap: definitional opener + IPAP/EPAP table + switch guidance ─
await updatePost('bipap-vs-cpap-difference-india', (d) => {
  let content = d.content;

  // Add two mechanical definition sentences before the existing opener
  content = content.replace(
    `CPAP and BiPAP are both positive airway pressure (PAP) therapies for sleep-disordered breathing, but they work differently and are prescribed for different conditions. The short answer: **most people with obstructive sleep apnea (OSA) need CPAP; BiPAP is prescribed when CPAP is insufficient or uncomfortable at the required pressure**.`,
    `CPAP (Continuous Positive Airway Pressure) delivers one fixed pressure level throughout the breathing cycle. BiPAP (Bilevel Positive Airway Pressure) delivers a higher pressure on inhale (IPAP) and a lower pressure on exhale (EPAP), typically 4–6 cmH₂O apart.

Both are PAP therapies for sleep-disordered breathing, but they are prescribed for different conditions. Most people with obstructive sleep apnea (OSA) start on CPAP; BiPAP is prescribed when CPAP pressure needs to be very high or when CPAP fails at the prescribed pressure.`
  );

  // Add IPAP/EPAP definition table before the bullet points
  content = content.replace(
    `- **IPAP (Inspiratory Positive Airway Pressure):** The higher pressure delivered when you inhale — keeps the airway open`,
    `| Term | Full name | Function |
|---|---|---|
| **IPAP** | Inspiratory Positive Airway Pressure | Higher pressure during inhale — holds the airway open |
| **EPAP** | Expiratory Positive Airway Pressure | Lower pressure during exhale — reduces effort to breathe out against the machine |

- **IPAP (Inspiratory Positive Airway Pressure):** The higher pressure delivered when you inhale — keeps the airway open`
  );

  // Replace vague "discuss it at next follow-up" with actionable procedural guidance
  content = content.replace(
    `If your CPAP therapy is uncomfortable and you believe BiPAP might suit you better, discuss it at your next follow-up with supporting data from your CPAP machine (AHI, leak rate, usage hours).`,
    `If your CPAP therapy is uncomfortable and you believe BiPAP might suit you better, bring your CPAP compliance data (AHI, leak rate, and usage hours from the last 30–90 days) to your sleep specialist appointment, describe the specific discomfort — typically difficulty exhaling against the prescribed pressure — and ask whether a pressure titration study is appropriate to determine IPAP/EPAP settings.`
  );

  return { ...d, content };
});

// ── 5. cpap-machine-rental-india: break-even declarative + HowTo ──────────────
await updatePost('cpap-machine-rental-india', (d) => {
  let content = d.content;

  // Make break-even claim declarative and directly extractable
  content = content.replace(
    `If you are consistent on CPAP after 30–60 days, buying becomes more economical within a year. Here is the break-even calculation:`,
    `A CPAP user maintaining 4+ hours per night will reach the break-even point against an Auto-CPAP purchase (₹25,000–₹45,000) within 9–13 months at rental rates of ₹2,500–₹3,500/month. Here is the calculation:`
  );

  return {
    ...d,
    content,
    howTo: {
      name: 'How to Start CPAP Therapy in India',
      description: 'Step-by-step guide for new CPAP users through the first 30 days of therapy',
      step: [
        {
          name: 'Week 1–2: Acclimatise while awake',
          text: 'Wear the mask for 20–30 minutes while awake (watching TV or reading) before sleeping with it. Use the ramp feature — most machines start at low pressure and gradually increase over 20–30 minutes as you fall asleep.',
        },
        {
          name: 'Week 2–4: Build nightly usage to 4+ hours',
          text: 'Aim for 4+ hours per night. Insurance compliance rules and most doctors define adherence as 4+ hours on 70% of nights. Track usage in the machine app (ResMed myAir or Philips DreamMapper).',
        },
        {
          name: 'Troubleshoot common problems',
          text: 'Dry mouth: enable the humidifier and try a chin strap or full-face mask. Mask leaks: request a refitting or try a different cushion style. Difficulty exhaling: ask your doctor to enable EPR (expiratory pressure relief) or switch to Auto-CPAP.',
        },
        {
          name: 'Review data with your doctor at 30 days',
          text: 'Share your AHI, leak rate, and usage hours from the machine data. If AHI is below 5 events/hour and therapy is tolerable, the prescription is working. If not, settings or mask type may need adjustment.',
        },
        {
          name: 'Decide: continue renting or buy',
          text: 'If you are consistent after 30–60 days, calculate your break-even: purchase price (₹25,000–₹45,000) ÷ monthly rental (₹2,500–₹3,500) = 9–13 months. For lifelong OSA, buying before the 12-month mark is typically more economical.',
        },
      ],
    },
  };
});

// ── 6. post-surgery checklist: timeline city anchor + HowTo ──────────────────
await updatePost('post-surgery-home-care-equipment-checklist', (d) => {
  let content = d.content;

  // Add city-specific anchor to the timeline table
  content = content.replace(
    '| Day of discharge | Equipment delivered and set up before patient arrives home |',
    '| Day of discharge | Equipment delivered and set up before patient arrives home — confirm delivery slot with Zimedcare (+91 7977336546) for same-day service in Mumbai, Pune, and Lucknow |'
  );

  // Add date anchor to suction machine pricing
  content = content.replace(
    '**Rental cost:** ₹1,500–₹2,500/month.',
    '**Rental cost:** ₹1,500–₹2,500/month (as of December 2026, Zimedcare Mumbai/Lucknow rate).'
  );

  return {
    ...d,
    content,
    howTo: {
      name: 'How to Arrange Post-Surgery Home Care Equipment in India',
      description: 'Five-step timeline for organising home medical equipment before hospital discharge',
      step: [
        {
          name: 'Confirm the equipment list 2–3 days before discharge',
          text: 'Ask the treating surgeon, discharge nurse, or physiotherapist to specify every item needed: oxygen concentrator with prescribed flow rate, hospital bed type, anti-decubitus mattress, wheelchair, or walking aids. Do not start this process on discharge day.',
        },
        {
          name: 'Contact the equipment provider 2 days before discharge',
          text: 'Call +91 7977336546 to confirm availability of all required items, arrange the delivery slot, and share the oxygen prescription via WhatsApp if a concentrator is needed. Combined deliveries (bed + concentrator + mattress) can be arranged in a single visit.',
        },
        {
          name: 'Prepare the room 1 day before discharge',
          text: 'Clear a space near a power outlet for the concentrator or hospital bed. Ensure adequate room ventilation (keep a window slightly open for oxygen equipment). Confirm the room is accessible for the delivery technician with equipment.',
        },
        {
          name: 'Confirm delivery and setup on discharge day',
          text: 'All equipment must be delivered and set up by a biomedical technician before the patient arrives home. For oxygen concentrators, verify the technician sets the prescribed flow rate and tests purity before leaving.',
        },
        {
          name: 'Save the support line for the first 24 hours',
          text: 'Keep +91 7977336546 saved before the patient arrives home. Contact it immediately for any equipment issue — alarms, incorrect settings, damaged consumables, or unexpected equipment behaviour in the first night.',
        },
      ],
    },
  };
});

await prisma.$disconnect();
console.log('\nPhase 2 GEO fixes complete.');
