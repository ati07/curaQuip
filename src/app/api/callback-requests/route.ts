import { callbackRequestRepo } from '@/lib/repositories';
import { handle, created, badRequest } from '@/lib/api-helpers';
import { sendAdminWhatsApp } from '@/lib/whatsapp';
import { sendEmail } from '@/lib/email';
import { COMPANY } from '@/lib/company';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => callbackRequestRepo.getAll());
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json();
    const name = body.name?.trim();
    const mobile = body.mobile?.trim();
    const productInterest = body.productInterest?.trim() || undefined;

    if (!name) return badRequest('Name is required');
    if (!mobile || !/^\d{10}$/.test(mobile)) return badRequest('Valid 10-digit mobile number is required');

    const cbr = await callbackRequestRepo.create({ name, mobile, productInterest });

    const interestLine = cbr.productInterest ? `\nInterest: ${cbr.productInterest}` : '';
    sendAdminWhatsApp(
      `📞 New Callback Request\nName: ${cbr.name}\nMobile: ${cbr.mobile}${interestLine}\nID: ${cbr.id}`
    ).catch((e) => console.error('[callback] whatsapp:', e));

    const adminEmail = process.env.ADMIN_EMAIL || COMPANY.email;
    sendEmail({
      to: adminEmail,
      subject: `New Callback Request — ${cbr.name}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#334155;"><h2 style="color:#0f172a;">New Callback Request</h2><p><b>Name:</b> ${cbr.name}<br><b>Mobile:</b> ${cbr.mobile}${cbr.productInterest ? `<br><b>Interest:</b> ${cbr.productInterest}` : ''}<br><b>ID:</b> ${cbr.id}</p><p><a href="${process.env.NEXT_PUBLIC_SITE_URL || ''}/admin/callback-requests" style="color:#0d9488;">View in Admin</a></p></div>`,
      text: `New Callback Request\nName: ${cbr.name}\nMobile: ${cbr.mobile}${interestLine}\nID: ${cbr.id}`,
    }).catch((e) => console.error('[callback] email:', e));

    return created(cbr);
  });
}
