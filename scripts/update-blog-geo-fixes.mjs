import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updatePost(slug, patchFn) {
  const row = await prisma.blogPost.findUnique({ where: { slug } });
  if (!row) {
    console.warn(`⚠️  Slug not found: ${slug}`);
    return;
  }
  const data = row.data;
  const updated = patchFn(data);
  await prisma.blogPost.update({
    where: { slug },
    data: { data: updated },
  });
  console.log(`✅ Updated: ${slug}`);
}

// ── Article 1: oxygen-concentrator-on-rent-in-mumbai ─────────────────────────
await updatePost('oxygen-concentrator-on-rent-in-mumbai', (d) => {
  let content = d.content;

  // Replace conditional intro opener with definitional version + date anchor
  content = content.replace(
    `If your doctor has prescribed supplemental oxygen, you can have an oxygen concentrator delivered to your home in Mumbai — set up and running — within hours. Rental starts from ₹2,499 per month, with no large upfront payment and no long-term commitment.`,
    `Oxygen concentrators on rent in Mumbai are available from ₹2,499/month (5-litre) and ₹3,999/month (10-litre), with same-day delivery and biomedical setup included — typically within hours of prescription confirmation (December 2026 prices).

If your doctor has prescribed supplemental oxygen, you can have a concentrator running at home within hours. No large upfront payment and no long-term commitment required.`
  );

  // Update pricing section year
  content = content.replace(
    '## Oxygen Concentrator Rental Prices in Mumbai (2025)',
    '## Oxygen Concentrator Rental Prices in Mumbai (December 2026)'
  );

  return {
    ...d,
    title: d.title.replace('2025', '2026'),
    content,
    howTo: {
      name: 'How to Rent an Oxygen Concentrator in Mumbai',
      description: 'Steps to arrange oxygen concentrator rental, delivery, and setup at home in Mumbai',
      step: [
        {
          name: 'Confirm the prescription',
          text: "Share your doctor's oxygen prescription (WhatsApp photo accepted) to confirm the prescribed flow rate and allow the technician to pre-set the machine before delivery.",
        },
        {
          name: 'Arrange delivery',
          text: 'Most Mumbai localities receive same-day delivery for orders confirmed before 12 noon. Confirm your area and delivery slot when you call +91 7977336546.',
        },
        {
          name: 'Biomedical installation',
          text: 'A trained biomedical technician positions the machine, sets the prescribed LPM on the flow dial, verifies outlet oxygen purity, and fits the nasal cannula. Setup takes 20–30 minutes.',
        },
        {
          name: 'Caregiver walkthrough',
          text: 'The technician explains how to read the alarm panel, clean the filter weekly, and who to call on the 24/7 support line (+91 7977336546) if equipment issues arise overnight.',
        },
        {
          name: 'Return at end of rental',
          text: 'One WhatsApp message or call arranges equipment pickup. The security deposit is refunded within 3–5 working days after the technician inspects the returned machine.',
        },
      ],
    },
  };
});

// ── Article 2: home-oxygen-therapy-india-setup-guide ─────────────────────────
await updatePost('home-oxygen-therapy-india-setup-guide', (d) => {
  let content = d.content;

  // Replace conditional intro with definitional version
  content = content.replace(
    `If a pulmonologist or physician has prescribed supplemental oxygen for home use, you do not need a nurse or hospital stay to receive it safely. With the right equipment, a proper setup, and a few daily habits, home oxygen therapy is manageable for most patients — and most caregivers.

This guide explains who needs home oxygen therapy, how to choose and set up a concentrator, and how to keep the patient and household safe throughout the therapy period.`,
    `Home oxygen therapy (HOT) in India is a medically supervised treatment that delivers prescribed supplemental oxygen to patients at home — avoiding ongoing hospitalisation for conditions including COPD, post-surgery recovery, and interstitial lung disease. With the right equipment and routine, it is manageable for most patients and caregivers.

This guide explains who qualifies for home oxygen therapy, how to choose and set up a concentrator, and how to keep the patient and household safe throughout the therapy period.`
  );

  // Add source signal to monitoring section
  content = content.replace(
    'A pulse oximeter (available for ₹800–₹2,500) is an essential companion device for any home oxygen patient.',
    'A pulse oximeter (available for ₹800–₹2,500) is an essential companion device for any home oxygen patient. The monitoring ranges above align with British Thoracic Society (BTS) guidelines for long-term oxygen therapy (LTOT) in adults.'
  );

  return {
    ...d,
    title: d.title.replace('2025', '2026'),
    content,
    howTo: {
      name: 'How to Set Up a Home Oxygen Concentrator in India',
      description: 'Step-by-step first-use setup of a home oxygen concentrator by a biomedical technician',
      step: [
        {
          name: 'Set the flow rate',
          text: "Set the flow rate dial to the LPM specified on the doctor's prescription. Never adjust the setting above or below the prescribed level without medical instruction.",
        },
        {
          name: 'Connect the humidifier bottle',
          text: 'Attach the humidifier bottle to the oxygen outlet. This is required when the prescribed flow rate is 3 LPM or above — it adds moisture to the delivered air and prevents nasal dryness.',
        },
        {
          name: 'Fit the nasal cannula',
          text: 'Insert the nasal cannula prongs into the nostrils and loop the tubing over the ears. Check that the prongs curve downward, the fit is comfortable, and the tubing is not kinked.',
        },
        {
          name: 'Test oxygen purity',
          text: 'Use a pulse oximeter or dedicated oxygen analyser to verify the concentrator is delivering ≥90% purity at the set flow rate. If the reading is below 90%, stop and call your equipment provider.',
        },
        {
          name: 'Complete caregiver training',
          text: 'Walk the primary caregiver through the alarm panel, what each alarm means, the weekly filter cleaning routine, and the 24/7 emergency support contact number before the technician leaves.',
        },
      ],
    },
  };
});

// ── Article 3: rent-vs-buy-medical-equipment-india ───────────────────────────
await updatePost('rent-vs-buy-medical-equipment-india', (d) => ({
  ...d,
  title: d.title.replace('2025', '2026'),
}));

// ── post-surgery-home-care-equipment-checklist ───────────────────────────────
await updatePost('post-surgery-home-care-equipment-checklist', (d) => ({
  ...d,
  seo: {
    ...d.seo,
    metaTitle: d.seo.metaTitle.replace('2025', '2026'),
  },
}));

// ── cpap-machine-rental-india ────────────────────────────────────────────────
await updatePost('cpap-machine-rental-india', (d) => ({
  ...d,
  content: d.content.replace(
    '## CPAP Rental Prices in India (2025)',
    '## CPAP Rental Prices in India (December 2026)'
  ),
}));

await prisma.$disconnect();
console.log('\nAll GEO fixes applied.');
