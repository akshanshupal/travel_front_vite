/**
 * Photography mail templates for Settings → Mailer.
 *
 * These are the *editable presets* an admin picks from when creating a mailer
 * record. Every rule here is mobile-safe for real e-mail clients:
 *  - no <style> blocks or media queries — everything is inline;
 *  - fluid layout via width="100%" + max-width, never fixed widths on containers;
 *  - data tables collapse to stacked label/value rows conceptually by using
 *    single-column "key / value" pairs instead of wide multi-column grids;
 *  - images are width-capped and height:auto so logos never overflow.
 */

/** Photography brand mark — matches the logo used by the backend mail layout. */
export const PHOTOGRAPHY_LOGO = "https://travelimg.b-cdn.net/urbanYatras/Capturing_Logo.png";

/** Brand colours sampled from the Capturing Moments logo. */
export const PHOTOGRAPHY_BRAND = {
    navy: "#12284B",
    navyDeep: "#0B1B33",
    gold: "#F2A93B",
    ink: "#1F2937",
    muted: "#6B7280",
    line: "#E5E7EB",
    surface: "#F9FAFB",
    white: "#FFFFFF",
};

const { navy, gold, ink, muted, line, surface, white } = PHOTOGRAPHY_BRAND;

/** Rounded wrapper used by every photography template. */
/** Brand values resolved from Photography → More → Company Info. */
export type PhotographyBrand = {
    companyName: string;
    companyEmail: string;
    companyAddress: string;
    companyGst?: string;
    companyLocation?: string;
    companyLogoUrl?: string;
};

const shellOpen = (title: string, logoUrl: string = PHOTOGRAPHY_LOGO) => `<div style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="width:100%;padding:24px 12px;box-sizing:border-box;">
<div style="max-width:600px;margin:0 auto;background-color:${white};border-radius:14px;overflow:hidden;border:1px solid ${line};">

<!-- Header -->
<div style="background-color:${navy};padding:22px 20px;text-align:center;">
<!-- The logo artwork is navy, so it needs a light chip to stay legible on the navy header. -->
<div style="display:inline-block;background-color:${white};border-radius:12px;padding:12px 16px;">
<img src="${logoUrl}" alt="Capturing Moments" style="display:block;width:150px;max-width:100%;height:auto;border:0;" />
</div>
<div style="margin-top:12px;font-size:11px;line-height:16px;letter-spacing:0.16em;text-transform:uppercase;color:${gold};font-weight:700;">${title}</div>
</div>`;

const shellClose = (companyName: string, secondaryLine: string | undefined, companyEmail: string, companyAddress: string) => `
<!-- Footer -->
<div style="background-color:${surface};padding:20px;text-align:center;border-top:1px solid ${line};">
<div style="font-size:13px;line-height:20px;color:${ink};font-weight:700;">${companyName}</div>
${secondaryLine && secondaryLine !== companyAddress ? `<div style="margin-top:4px;font-size:12px;line-height:18px;color:${muted};">${secondaryLine}</div>` : ""}
<div style="margin-top:4px;font-size:12px;line-height:18px;color:${muted};">${companyAddress}</div>
<div style="margin-top:6px;font-size:12px;line-height:18px;color:${muted};">
<a href="mailto:${companyEmail}" style="color:${navy};text-decoration:none;font-weight:600;">${companyEmail}</a>
</div>
<div style="margin-top:12px;padding-top:12px;border-top:1px solid ${line};font-size:11px;line-height:16px;color:#9CA3AF;">
This is a system generated e-mail. Thank you for choosing ${companyName}.
</div>
</div>

</div>
</div>
</div>`;

/** Section heading with a gold accent bar. */
const section = (title: string, subtitle?: string) => `<div style="padding:0 20px;margin-top:22px;">
<div style="display:flex;align-items:center;gap:8px;">
<div style="width:4px;height:16px;border-radius:2px;background-color:${gold};"></div>
<div style="font-size:15px;line-height:22px;font-weight:700;color:${navy};">${title}</div>
</div>
${subtitle ? `<div style="margin-top:4px;font-size:12px;line-height:18px;color:${muted};">${subtitle}</div>` : ""}
</div>`;

/** One row inside a bordered card: label on the left, value on the right. */
const row = (label: string, value: string, options: { strong?: boolean; danger?: boolean } = {}) => `<tr>
<td style="padding:10px 12px;border-bottom:1px solid ${line};font-size:13px;line-height:19px;color:${muted};width:50%;">${label}</td>
<td style="padding:10px 12px;border-bottom:1px solid ${line};font-size:13px;line-height:19px;text-align:right;font-weight:${options.strong ? 700 : 600};color:${options.danger ? "#DC2626" : ink};">${value}</td>
</tr>`;

const card = (inner: string) => `<div style="padding:0 20px;margin-top:10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid ${line};border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;">
${inner}
</table>
</div>`;

const paragraph = (text: string) => `<div style="padding:0 20px;margin-top:14px;font-size:14px;line-height:21px;color:${ink};">${text}</div>`;

/**
 * Photography Booking Voucher — the main client-facing confirmation.
 */
export const photographyBookingVoucherHtml = ({ companyName, companyEmail, companyAddress, companyLocation, companyLogoUrl }: PhotographyBrand) =>
    `${shellOpen("Photography Booking Confirmation", companyLogoUrl)}

<div style="padding:22px 20px 0 20px;text-align:center;">
<div style="font-size:20px;line-height:27px;font-weight:800;color:${navy};">Your booking is confirmed 🎉</div>
<div style="margin-top:6px;font-size:13px;line-height:19px;color:${muted};">Booking <strong style="color:${ink};">#[[bookingNumber]]</strong> · #[[bookingDate]]</div>
</div>

${paragraph(`Dear <strong>#[[clientName]]</strong>, thank you for choosing <strong>${companyName}</strong>. Here is everything for your shoot.`)}

${section("Booking summary")}
${card(
    row("Booking Number", "#[[bookingNumber]]") +
        row("Booking Date", "#[[bookingDate]]") +
        row("Client", "#[[clientName]]"),
)}

${section("Payment", "Amounts are in INR.")}
${card(
    row("Base Amount", "₹#[[amount]]") +
        row("GST", "₹#[[gst]]") +
        row("Total Amount", "₹#[[totalAmount]]", { strong: true }) +
        row("Token Paid", "₹#[[tokenAmount]]") +
        row("Balance Pending", "₹#[[pendingAmount]]", { strong: true, danger: true }),
)}

${section("Your events", "Date, timing and the team assigned to each event.")}
${card(
    `<tr><td colspan="2" style="padding:12px;font-size:13px;line-height:20px;color:${ink};">#[[eventRows]]</td></tr>`,
)}

${paragraph(`Questions? Reply to this e-mail or write to <a href="mailto:${companyEmail}" style="color:${navy};font-weight:600;text-decoration:none;">${companyEmail}</a>.`)}

<div style="padding:0 20px;margin-top:18px;font-size:14px;line-height:21px;color:${ink};">
Warm regards,<br /><strong>${companyName}</strong> team
</div>

${shellClose(companyName, companyLocation, companyEmail, companyAddress)}`;

/** Photography Crew Assignment — sent to an assigned team member. */
export const photographyCrewMailHtml = ({ companyName, companyEmail, companyAddress, companyLocation, companyLogoUrl }: PhotographyBrand) =>
    `${shellOpen("Crew Assignment", companyLogoUrl)}

<div style="padding:22px 20px 0 20px;text-align:center;">
<div style="font-size:20px;line-height:27px;font-weight:800;color:${navy};">You're on the crew 🎬</div>
<div style="margin-top:6px;font-size:13px;line-height:19px;color:${muted};">Booking <strong style="color:${ink};">#[[bookingNumber]]</strong></div>
</div>

${paragraph(`Hi <strong>#[[crewName]]</strong>, you have been assigned to the events below. Please arrive 15 minutes before your call time.`)}

${section("Assignment")}
${card(row("Booking Number", "#[[bookingNumber]]") + row("Client", "#[[clientName]]"))}

${section("Your events")}
${card(`<tr><td colspan="2" style="padding:12px;font-size:13px;line-height:20px;color:${ink};">#[[eventRows]]</td></tr>`)}

${paragraph(`Need anything? Contact the office at <a href="mailto:${companyEmail}" style="color:${navy};font-weight:600;text-decoration:none;">${companyEmail}</a>.`)}

<div style="padding:0 20px;margin-top:18px;font-size:14px;line-height:21px;color:${ink};">
Thanks,<br /><strong>${companyName}</strong> team
</div>

${shellClose(companyName, companyLocation, companyEmail, companyAddress)}`;

/** Photography Estimate — quotation sent to a prospective client. */
export const photographyEstimateMailHtml = ({ companyName, companyEmail, companyAddress, companyGst, companyLocation, companyLogoUrl }: PhotographyBrand) =>
    `${shellOpen("Photography Estimate", companyLogoUrl)}

<div style="padding:24px 20px 0 20px;text-align:center;">
<div style="font-size:12px;line-height:16px;letter-spacing:0.12em;text-transform:uppercase;color:${muted};font-weight:700;">Estimate</div>
<div style="margin-top:6px;font-size:26px;line-height:32px;font-weight:800;color:${navy};">#[[estimateNumber]]</div>
<div style="margin-top:6px;font-size:13px;line-height:19px;color:${muted};">Prepared on #[[estimateDate]] · Valid until #[[validUntil]]</div>
</div>

<div style="padding:18px 20px 0 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:separate;border-spacing:0;background-color:${surface};border:1px solid ${line};border-radius:12px;">
<tr>
<td style="padding:16px;text-align:center;">
<div style="font-size:11px;line-height:15px;letter-spacing:0.08em;text-transform:uppercase;color:${muted};font-weight:700;">Grand Total</div>
<div style="margin-top:4px;font-size:24px;line-height:30px;font-weight:800;color:${navy};">₹#[[grandTotal]]</div>
<div style="margin-top:2px;font-size:11px;line-height:16px;color:${muted};">inclusive of GST</div>
</td>
</tr>
</table>
</div>

${paragraph(`Dear <strong>#[[clientName]]</strong>, thank you for your interest in our photography services. Please find your estimate below.`)}

${section("Estimate details")}
${card(
    row("Estimate Number", "#[[estimateNumber]]") +
        row("Estimate Date", "#[[estimateDate]]") +
        row("Valid Until", "#[[validUntil]]") +
        row("Client", "#[[clientName]]"),
)}

${section("Pricing", "Amounts are in INR.")}
${card(
    row("Base Amount", "₹#[[baseAmount]]") +
        row("GST", "₹#[[gst]]") +
        row("Grand Total", "₹#[[grandTotal]]", { strong: true }),
)}

${section("Event details")}
${card(`<tr><td colspan="2" style="padding:12px;font-size:13px;line-height:20px;color:${ink};">#[[eventRows]]</td></tr>`)}

<div style="padding:0 20px;margin-top:18px;">
<div style="padding:14px 16px;border-radius:10px;background-color:#fef7e8;border:1px solid #f6d99a;font-size:13px;line-height:19px;color:#8a5a05;">
To confirm, simply reply to this e-mail and we will convert this estimate into a booking.
</div>
</div>

<div style="padding:0 20px;margin-top:18px;font-size:14px;line-height:21px;color:${ink};">
Warm regards,<br /><strong>${companyName}</strong> team
</div>

${shellClose(
    companyName,
    [companyGst ? `GSTIN: ${companyGst}` : "", companyLocation].filter(Boolean).join(" · ") || companyAddress,
    companyEmail,
    companyAddress,
)}`;

