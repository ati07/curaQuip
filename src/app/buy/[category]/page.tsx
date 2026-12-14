import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { BuyFaqList } from '@/components/buy/BuyFaqList';
import { ShieldCheck, Truck, RotateCcw, PhoneCall, HelpCircle } from 'lucide-react';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const categories = await categoryRepo.getAll();
  return categories
    .filter((c) => c.isActive && c.slug)
    .map((c) => ({ category: c.slug }));
}

// ─── Buying guide content per category ───────────────────────────────────────

interface BuyGuide {
  h2: string;
  body: string;
  faqs: { q: string; a: string }[];
}

const BUY_GUIDE: Record<string, BuyGuide> = {
  'oxygen-concentrator': {
    h2: 'How to Choose an Oxygen Concentrator',
    body: `When buying an oxygen concentrator, the most important spec is the flow rate — measured in litres per minute (LPM). A 5 LPM concentrator suits most home-care patients with mild to moderate oxygen needs, while a 10 LPM unit is recommended for COPD patients or those requiring supplemental oxygen around the clock. Next, decide between continuous flow and pulse-dose models: continuous flow delivers a steady stream of oxygen and is better for sleeping and severe conditions, while pulse-dose models conserve oxygen and are lighter for daily mobility. Check the noise level (look for under 45 dB) and power consumption — 24/7 operation means electricity costs add up. Trusted brands available in India include Philips, DeVilbiss, Nidek, Longfian, and Inogen. All Zimedcare models are ISO 13485 certified and come with manufacturer warranty, free doorstep delivery, and professional biomedical installation by a certified engineer.`,
    faqs: [
      { q: 'What is the price of an oxygen concentrator in India?', a: 'Oxygen concentrator prices in India range from ₹25,000 for a basic 5 LPM model to ₹1,20,000 for a 10 LPM continuous-flow unit from premium brands like Philips or Inogen. Zimedcare offers certified OEM devices with free delivery and installation.' },
      { q: 'Which is the best oxygen concentrator to buy in India?', a: 'The best oxygen concentrator depends on your flow rate requirement. For 1–5 LPM: Philips Everflow or Nidek Nuvo Lite. For 5–10 LPM: DeVilbiss 10L or Longfian 10 LPM. All are available at Zimedcare with manufacturer warranty.' },
      { q: 'Is a 5 LPM or 10 LPM oxygen concentrator better for home use?', a: 'A 5 LPM concentrator is sufficient for most home-care patients with mild oxygen needs. A 10 LPM unit is recommended for COPD, severe respiratory conditions, or when the doctor prescribes high-flow oxygen therapy.' },
      { q: 'Does an oxygen concentrator work during a power cut?', a: 'Standard home oxygen concentrators require mains power and do not have a battery backup. If power cuts are frequent, we recommend pairing the unit with an online UPS, or choosing a portable pulse-dose model with an internal battery.' },
      { q: 'What warranty comes with an oxygen concentrator from Zimedcare?', a: 'All oxygen concentrators sold by Zimedcare carry a 1 to 3-year manufacturer warranty depending on the brand and model. Post-warranty AMC service is also available through our biomedical workshop.' },
    ],
  },
  'cpap': {
    h2: 'How to Choose a CPAP Machine',
    body: `A CPAP (Continuous Positive Airway Pressure) machine delivers a steady stream of pressurised air to keep your airway open during sleep. When buying, the first question is whether you need a fixed-pressure CPAP or an Auto-CPAP (APAP). Fixed CPAP is set to a specific pressure by your sleep physician; APAP automatically adjusts pressure breath by breath and is now the preferred choice for most patients. Look for a built-in heated humidifier — it prevents dry mouth and nasal congestion, which are the most common reasons people stop CPAP therapy. Travel-friendliness matters if you fly often: compact models like the ResMed AirMini are dual-voltage and FAA-approved. Data recording (AHI, leak rate, usage hours) helps your doctor monitor compliance and fine-tune your prescription. Trusted brands available in India include ResMed, Philips Respironics, BMC, DeVilbiss, and Fisher & Paykel. All Zimedcare units include free delivery, mask fitting, and biomedical setup.`,
    faqs: [
      { q: 'What is the price of a CPAP machine in India?', a: 'CPAP machine prices in India range from ₹18,000 for a basic fixed-pressure unit to ₹65,000 for a premium Auto-CPAP with integrated humidifier and data recording. Zimedcare offers certified CPAP machines with free delivery and setup.' },
      { q: 'What is the difference between CPAP and Auto-CPAP (APAP)?', a: 'A CPAP delivers one fixed pressure throughout the night. An Auto-CPAP (APAP) detects breathing events in real time and adjusts pressure automatically — often improving comfort and compliance without sacrificing therapy effectiveness.' },
      { q: 'Do I need a prescription to buy a CPAP machine?', a: 'Yes, a prescription from a sleep physician specifying your required pressure settings is recommended. This ensures the device is configured correctly for your therapy needs.' },
      { q: 'Which CPAP brand is best in India — ResMed or Philips?', a: 'Both ResMed and Philips Respironics are top-tier brands. ResMed AirSense models are known for quiet operation and excellent data apps. Philips DreamStation is well-regarded for comfort and humidification. The best choice depends on your pressure requirements and budget.' },
      { q: 'Does CPAP therapy cure sleep apnoea?', a: 'CPAP manages sleep apnoea by keeping the airway open during sleep. It does not permanently cure the condition, but consistent nightly use virtually eliminates symptoms and reduces cardiovascular risks associated with untreated OSA.' },
    ],
  },
  'bipap': {
    h2: 'How to Choose a BiPAP Machine',
    body: `A BiPAP (Bilevel Positive Airway Pressure) machine delivers two separate pressures: a higher pressure for inhalation (IPAP) and a lower pressure for exhalation (EPAP). This makes it easier to breathe out against pressure — which is why BiPAP is prescribed for COPD, OHS, neuromuscular disease, and central sleep apnoea where standard CPAP is insufficient. When buying, look for BiPAP S (Spontaneous) mode for most conditions, and BiPAP ST (Spontaneous/Timed) if your doctor requires a backup respiratory rate. Models with integrated humidifiers significantly reduce dryness and discomfort. Data recording (AHI, minute ventilation, leak rate) is important for monitoring chronic conditions remotely. Leading brands in India include ResMed Lumis, Philips DreamStation BiPAP, BMC, and Löwenstein. All Zimedcare BiPAP units come with free home delivery, mask fitting, and biomedical setup by a certified respiratory therapist.`,
    faqs: [
      { q: 'What is the price of a BiPAP machine in India?', a: 'BiPAP machine prices in India range from ₹35,000 for a basic BiPAP S model to ₹1,50,000 for a premium BiPAP ST with advanced data management. Zimedcare offers certified OEM BiPAP machines with free delivery and installation.' },
      { q: 'What is the difference between CPAP and BiPAP?', a: 'CPAP delivers one constant pressure. BiPAP delivers a higher pressure on inhalation and a lower pressure on exhalation, making it easier to breathe out. BiPAP is prescribed when CPAP therapy is insufficient or when the patient has COPD, OHS, or neuromuscular conditions.' },
      { q: 'Do I need BiPAP S or BiPAP ST?', a: 'BiPAP S (Spontaneous) triggers pressure based on your own breathing. BiPAP ST (Spontaneous/Timed) adds a mandatory backup rate if you stop breathing for a set time — required for neuromuscular disease or central sleep apnoea. Your pulmonologist will specify which mode is needed.' },
      { q: 'Which BiPAP machine is best in India?', a: 'ResMed Lumis 100 and Philips DreamStation BiPAP are the most prescribed models in India. The ResMed Lumis 150 VPAP ST is recommended for complex respiratory conditions requiring a backup rate.' },
      { q: 'Can I rent a BiPAP machine before buying?', a: 'Yes, Zimedcare offers monthly BiPAP rental plans starting from ₹1,999/month. This is a good option to trial therapy or for short-term post-surgery needs before committing to a purchase.' },
    ],
  },
  'hospital-bed': {
    h2: 'How to Choose a Hospital Bed',
    body: `Hospital beds for home use come in three main configurations: manual (crank-operated), semi-electric (head/foot movement motorised, height manual), and fully electric (all positions motorised via remote). Electric beds are strongly recommended for heavier patients, bedridden individuals, or caregivers who operate the bed frequently — the motorised functions dramatically reduce caregiver strain. Look for a bed with adjustable side rails on both sides and a detachable IV pole slot. The number of articulating sections matters: a two-section bed raises the head only; a three-section model adds knee elevation; a four-section ICU-style bed provides full Trendelenburg and reverse-Trendelenburg positioning. Check the weight capacity — most home-care beds support 150–200 kg; bariatric patients may need a 250+ kg model. Mattress type is equally important: for bedridden patients, an alternating pressure (air) mattress should accompany the bed to prevent pressure sores. All Zimedcare hospital beds include free delivery, professional assembly, and caregiver training.`,
    faqs: [
      { q: 'What is the price of a hospital bed in India?', a: 'Hospital bed prices in India range from ₹12,000 for a basic manual two-section bed to ₹1,80,000 for a fully electric four-section ICU bed. Zimedcare offers certified hospital beds with free delivery and professional assembly.' },
      { q: 'Should I buy a manual or electric hospital bed?', a: 'Electric hospital beds are recommended for bedridden patients or when caregivers need to adjust positions frequently. Manual beds are more economical and suitable for patients who can partially move on their own and require only occasional adjustments.' },
      { q: 'What mattress should I use with a hospital bed?', a: 'For short-term post-surgery patients, a standard foam mattress is sufficient. For bedridden or immobile patients, pair the bed with an alternating pressure (anti-decubitus) air mattress to prevent pressure sores — Zimedcare supplies these together.' },
      { q: 'What is the weight capacity of a hospital bed?', a: 'Standard home-care hospital beds support 150–200 kg. If the patient weighs more, ask for a bariatric model rated at 250 kg or above. Zimedcare can help you select the right frame based on patient weight.' },
      { q: 'Does the hospital bed come with side rails?', a: 'Yes, all hospital beds sold by Zimedcare include bilateral side rails as standard. Full-length rails, half-length rails, and detachable options are available depending on the model.' },
    ],
  },
  'wheelchair': {
    h2: 'How to Choose a Wheelchair',
    body: `Choosing the right wheelchair depends on the user's condition, lifestyle, and caregiver availability. Manual wheelchairs are lightweight, foldable, and suitable for users who have arm strength or will primarily be pushed by a caregiver. Self-propelled models have large rear wheels for independent use; transit (attendant) models have four small wheels and are designed to be pushed. Electric (powered) wheelchairs are ideal for users with limited upper-body strength — they are joystick-controlled and can cover longer distances without fatigue. Key measurements are seat width and depth: measure the user's hip width and add 2–3 cm on each side. Look for padded armrests, adjustable footrests, and anti-tip wheels. If the user will be transported in a car, a foldable lightweight model (under 15 kg) is preferable. All Zimedcare wheelchairs are delivered with a free demo and fitting.`,
    faqs: [
      { q: 'What is the price of a wheelchair in India?', a: 'Wheelchair prices in India range from ₹4,500 for a basic manual transit model to ₹1,20,000 for a powered electric wheelchair. Zimedcare offers a wide range of certified wheelchairs with free delivery across India.' },
      { q: 'What is the difference between a self-propelled and an attendant wheelchair?', a: 'A self-propelled wheelchair has large rear wheels the user can push independently. An attendant (transit) wheelchair has four small wheels and must be pushed by a caregiver. If the user has sufficient arm strength, a self-propelled model gives more independence.' },
      { q: 'Which wheelchair is best for elderly patients in India?', a: 'For elderly patients who need occasional outdoor mobility, a lightweight foldable wheelchair (8–12 kg) with padded armrests and anti-tip wheels is ideal. Electric wheelchairs are suitable for users with Parkinson\'s, paralysis, or severe weakness.' },
      { q: 'How do I measure the correct wheelchair seat size?', a: 'Measure the user\'s hip width while seated and add 3–5 cm for a comfortable fit. For seat depth, measure from the back of the thigh to the back of the knee and subtract 5 cm so the edge does not press behind the knees.' },
      { q: 'Can a wheelchair be rented instead of purchased?', a: 'Yes, Zimedcare offers monthly wheelchair rental plans — ideal for temporary post-surgery needs or trial before purchase. Rental includes free delivery and collection when no longer needed.' },
    ],
  },
  'air-bed': {
    h2: 'How to Choose an Anti-Decubitus Air Mattress',
    body: `Anti-decubitus (pressure-relieving) air mattresses are essential for bedridden patients to prevent pressure ulcers (bed sores). They work through an alternating pressure pump that inflates and deflates different cells cyclically, redistributing body weight every few minutes. When buying, the most important consideration is the alternating cycle time — most medical-grade mattresses cycle every 10 minutes. Check the number of cells (tubes): a larger number of smaller tubes provides more granular pressure relief and is better for high-risk patients. Look for a quiet pump — noise below 35 dB is important for night-time comfort. If the patient is very heavy, choose a high-weight-capacity model (250 kg+). Some premium models include a low-air-loss function that circulates air to keep skin dry, which is critical for patients who sweat heavily. Zimedcare stocks bubble (cell) mattresses for mild risk and tube mattresses for severe risk patients, with free delivery and biomedical fitting.`,
    faqs: [
      { q: 'What is the price of an anti-decubitus air mattress in India?', a: 'Anti-decubitus air mattress prices in India range from ₹3,500 for a basic bubble cell model to ₹25,000 for a premium alternating pressure tube mattress with low-air-loss. Zimedcare supplies medical-grade mattresses with free delivery.' },
      { q: 'When does a bedridden patient need an air bed?', a: 'An air bed is recommended as soon as a patient is immobile for more than 2 hours at a stretch. Early use prevents pressure ulcers from forming, which are painful, slow to heal, and can become life-threatening if infected.' },
      { q: 'What is the difference between a bubble mattress and a tube mattress?', a: 'A bubble (cell) mattress has small individual air cells and suits patients at mild to moderate risk of pressure sores. A tube mattress has long alternating columns and provides superior pressure relief for high-risk patients or those who already have wounds.' },
      { q: 'Can the air mattress be placed on top of a regular hospital bed?', a: 'Yes, alternating pressure mattresses are designed to fit on standard hospital bed frames. Simply place the mattress on top of the existing foam mattress or directly on the bed spring.' },
      { q: 'How often should an air mattress be replaced?', a: 'With proper care, a medical-grade air mattress lasts 2–3 years. If cells start to deflate frequently, the pump motor weakens, or seams begin to leak, it is time to replace. Zimedcare also offers pump repair and cell replacement services.' },
    ],
  },
  'suction-machine': {
    h2: 'How to Choose a Suction Machine',
    body: `Medical suction machines (also called aspirators) are used to clear mucus, secretions, and fluids from airways in patients who cannot do so themselves — post-surgery patients, tracheostomy patients, and those with dysphagia or neurological conditions. The two key specifications are vacuum pressure (measured in mmHg) and flow rate (L/min). For general home use, a machine with 400–600 mmHg vacuum and 15–20 L/min flow is sufficient. For thick secretions or tracheostomy patients, a higher-flow model (25+ L/min) is preferred. Portable suction machines run on battery and mains power and are ideal for patients who travel or need suctioning on the go. Tabletop models are more powerful and suited for bedside use. Look for a large collection canister (500 mL+), easy-to-clean design, and clear overflow indicator. Zimedcare stocks portable and electric suction machines with free delivery and biomedical demonstration.`,
    faqs: [
      { q: 'What is the price of a suction machine in India?', a: 'Suction machine prices in India range from ₹4,500 for a basic portable model to ₹30,000 for a high-flow electric suction unit. Zimedcare offers certified suction machines with free delivery and usage demo.' },
      { q: 'What vacuum pressure do I need in a suction machine?', a: 'For clearing general oral secretions, 300–400 mmHg is sufficient. For tracheostomy patients or thick mucus, choose a model with 600–700 mmHg maximum vacuum. Your doctor or nurse can advise the right specification for your patient.' },
      { q: 'Is a portable or tabletop suction machine better for home use?', a: 'A portable battery-operated suction machine is ideal if the patient is mobile or travels. A tabletop model is more powerful and suited for bedside use in a fixed location, such as after surgery or for long-term tracheostomy care.' },
      { q: 'How often should the suction canister be cleaned?', a: 'The suction canister should be emptied after each use and cleaned with hospital-grade disinfectant daily. Disposable canister liners are available to simplify hygiene and reduce infection risk.' },
      { q: 'Can a suction machine be used for a child?', a: 'Yes, paediatric suction tips and smaller catheters are available for use with standard home suction machines. Zimedcare can guide you on the right catheter size and suction pressure for a child patient.' },
    ],
  },
  'portable-ventilator': {
    h2: 'How to Choose a Portable Ventilator',
    body: `Portable ventilators (also called home ventilators or transport ventilators) are prescribed for patients with respiratory failure, neuromuscular disease (ALS, spinal muscular atrophy), COPD with hypercapnia, or post-ICU weaning needs. When buying, check whether the ventilator supports volume-controlled (VC), pressure-controlled (PC), and assist-control (AC) modes — most home ventilators offer VC-AC and PC-SIMV at minimum. Battery life is critical: look for a minimum 4-hour internal battery and compatibility with an external battery. A good alarm system (high-pressure, low-pressure, power disconnect, apnoea) is non-negotiable. Tidal volume range, respiratory rate range, and PEEP capability should match the patient's prescription exactly. For non-invasive ventilation (NIV) through a mask rather than a tracheostomy, check that the device supports NIV mode with leak compensation. Zimedcare supplies certified home ventilators with biomedical commissioning and 24/7 technical support.`,
    faqs: [
      { q: 'What is the price of a portable ventilator in India?', a: 'Portable ventilator prices in India range from ₹85,000 for a basic single-circuit model to ₹5,00,000 for a dual-circuit ICU-grade home ventilator. Zimedcare supplies certified OEM ventilators with professional commissioning.' },
      { q: 'What is the difference between NIV and invasive ventilation?', a: 'Non-invasive ventilation (NIV) delivers support through a face mask or nasal mask without a tracheostomy. Invasive ventilation delivers support through a tracheostomy tube. Most home ventilators support both modes. Your pulmonologist will prescribe the appropriate interface.' },
      { q: 'What battery life should a home ventilator have?', a: 'For home use, a minimum 4-hour internal battery is recommended. For patients who experience frequent power cuts or travel regularly, choose a model compatible with an external battery pack providing 8+ hours of operation.' },
      { q: 'Is an AMC (annual maintenance contract) available for home ventilators?', a: 'Yes, Zimedcare offers annual maintenance contracts (AMC) for all home ventilators we supply. AMC includes preventive maintenance, firmware updates, and priority response for equipment faults.' },
      { q: 'Can a home ventilator be rented in India?', a: 'Yes, Zimedcare offers monthly rental plans for home ventilators — suitable for short-term post-ICU discharge needs or while waiting for insurance approval for purchase. Call +91 7977336546 to check current availability.' },
    ],
  },
};

function getDefaultGuide(name: string): BuyGuide {
  return {
    h2: `How to Choose a ${name}`,
    body: `When buying ${name} for home care, look for certified OEM products from established brands with manufacturer warranty. Check that the device is appropriate for your specific clinical requirement and confirm it includes free delivery and biomedical installation. Zimedcare carries ISO 13485-certified ${name} from top brands with professional setup and 7-day return policy.`,
    faqs: [
      { q: `What is the price of ${name} in India?`, a: `${name} prices in India vary by brand and model. Contact Zimedcare at +91 7977336546 for current pricing with free delivery and warranty.` },
      { q: `Which ${name} brand is best in India?`, a: `The best brand depends on your specific clinical needs. Zimedcare's biomedical team can guide you to the right model based on your doctor's prescription.` },
    ],
  };
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata(
  { params }: { params: Promise<{ category: string }> }
): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await categoryRepo.getBySlug(slug);
  if (!category) return { title: 'Not Found | Zimedcare' };

  const title = `Buy ${category.name} Online India — Best Price | Zimedcare`;
  const description = `Buy ${category.name} online at the best price in India. Certified OEM products, manufacturer warranty, free doorstep delivery & professional biomedical installation. EMI available. 7-day returns.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/buy/${slug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/buy/${slug}`,
      type: 'website',
      images: category.image ? [{ url: category.image, alt: category.name }] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const TRUST_BADGES = [
  { icon: ShieldCheck, label: 'Certified OEM Products', sub: 'ISO 13485 verified' },
  { icon: Truck, label: 'Free Doorstep Delivery', sub: 'Pan-India shipping' },
  { icon: PhoneCall, label: 'Biomedical Installation', sub: 'By certified engineers' },
  { icon: RotateCcw, label: '7-Day Return Policy', sub: 'Hassle-free returns' },
];

const CITIES = [
  { slug: 'mumbai', name: 'Mumbai' },
  { slug: 'pune', name: 'Pune' },
  { slug: 'lucknow', name: 'Lucknow' },
  { slug: 'delhi', name: 'Delhi' },
  { slug: 'bangalore', name: 'Bangalore' },
  { slug: 'hyderabad', name: 'Hyderabad' },
  { slug: 'chennai', name: 'Chennai' },
  { slug: 'ahmedabad', name: 'Ahmedabad' },
];

export default async function BuyCategoryPage(
  { params }: { params: Promise<{ category: string }> }
) {
  const { category: slug } = await params;

  const category = await categoryRepo.getBySlug(slug);
  if (!category || !category.isActive) notFound();

  const allProducts = await productRepo.getAll();
  const products = allProducts.filter(
    (p) =>
      p.categoryId === category.id &&
      p.status === 'published' &&
      p.purchase?.enabled &&
      (p.purchase?.salePrice ?? 0) > 0
  );

  const guide = BUY_GUIDE[slug] ?? getDefaultGuide(category.name);

  // ── Schema ──────────────────────────────────────────────────────────────────

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Buy Medical Equipment', item: `${SITE_URL}/buy` },
      { '@type': 'ListItem', position: 3, name: `Buy ${category.name}`, item: `${SITE_URL}/buy/${slug}` },
    ],
  };

  const itemListJsonLd = products.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Buy ${category.name} Online — Zimedcare`,
    url: `${SITE_URL}/buy/${slug}`,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: p.name,
        url: `${SITE_URL}/product/${p.slug}`,
        image: p.images?.[0]?.url,
        brand: { '@type': 'Brand', name: p.brand },
        ...(p.sku && { sku: p.sku }),
        ...(p.rating > 0 && {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: p.rating,
            reviewCount: Math.max(1, p.reviews?.length ?? 1),
          },
        }),
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: p.purchase.salePrice,
          availability: (p.inventory?.quantity ?? 0) > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          url: `${SITE_URL}/product/${p.slug}`,
          seller: { '@type': 'Organization', name: 'Zimedcare Medical' },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7,
            returnFees: 'https://schema.org/FreeReturn',
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
            },
          },
        },
      },
    })),
  } : null;

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {itemListJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href="/buy" className="hover:text-white">Buy Equipment</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">{category.name}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Buy {category.name} Online in India —{' '}
                <span className="text-teal-400">Certified &amp; Delivered Free</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {products.length > 0
                  ? `${products.length} certified model${products.length !== 1 ? 's' : ''} available. `
                  : ''}
                ISO 13485 certified OEM products with manufacturer warranty. Free doorstep delivery and professional biomedical installation across India. EMI available.
              </p>

              <div className="mt-6">
                <Link
                  href={`/category/${slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                >
                  Also need Rent or Repair? →
                </Link>
              </div>
            </div>
          </section>

          {/* Trust badges */}
          <div className="bg-white border-b border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {TRUST_BADGES.map(({ icon: Icon, label, sub }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-teal-700" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{label}</div>
                      <div className="text-[11px] text-slate-500">{sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Product grid */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-6 tracking-tight">
              {category.name} — Available for Purchase
            </h2>

            {products.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <p className="text-slate-600 font-medium mb-2">No models currently listed for purchase.</p>
                <p className="text-sm text-slate-500 mb-6">
                  Call us at{' '}
                  <a href="tel:+917977336546" className="font-bold text-teal-700">+91 7977336546</a>
                  {' '}— we may have stock not yet listed online.
                </p>
                <Link
                  href={`/category/${slug}`}
                  className="inline-block px-6 py-2.5 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition-colors"
                >
                  View All {category.name} Options
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

          {/* Buying guide + FAQ */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-5 tracking-tight">
                {guide.h2}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {guide.body}
              </p>

              <div className="mt-12">
                <div className="flex items-center gap-2 mb-6">
                  <HelpCircle className="w-5 h-5 text-teal-600 shrink-0" />
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    Frequently Asked Questions — Buying {category.name}
                  </h2>
                </div>
                <BuyFaqList faqs={guide.faqs} />
              </div>
            </div>
          </section>

          {/* City buy links */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-slate-100">
            <h2 className="text-lg font-black text-slate-900 mb-5">
              Buy {category.name} by City
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {CITIES.map((city) => (
                <Link
                  key={city.slug}
                  href={`/location/${city.slug}/buy`}
                  className="flex items-center justify-between gap-2 p-4 bg-white rounded-2xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/50 transition-colors group"
                >
                  <span className="text-xs font-bold text-slate-900 group-hover:text-teal-800">
                    {city.name}
                  </span>
                  <span className="text-teal-600 text-xs font-bold">→</span>
                </Link>
              ))}
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
