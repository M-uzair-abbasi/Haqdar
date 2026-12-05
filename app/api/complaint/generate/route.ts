import { NextRequest, NextResponse } from "next/server";
import { getBill, getOvercharges, hydrateAudit, insertComplaint, DEMO_USER_ID } from "@/lib/store";
import { buildComplaintEnglish, buildComplaintUrdu } from "@/lib/complaintTemplates";
import { getTotalOvercharge, runAllDetections } from "@/lib/detection";
import type { Bill } from "@/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  // On Vercel this function doesn't share memory with /api/audit, so use the browser's copy if needed.
  const bill = getBill(body.billId) ?? billFromBrowserCopy(body);
  if (!bill) return NextResponse.json({ error: "bill not found" }, { status: 404 });

  const overcharges = getOvercharges(bill.id);
  const totalRefund = getTotalOvercharge(overcharges);
  const today = new Date().toISOString().slice(0, 10);

  const tpl = {
    consumerName: body.consumerName ?? "Consumer",
    cnic: body.cnic ?? "",
    mobile: body.mobile ?? "",
    email: body.email ?? "",
    address: body.address ?? "",
    discoName: bill.disco_name,
    referenceNumber: bill.reference_number,
    billDate: today,
    billingPeriod: `${bill.reading_date_from} to ${bill.reading_date_to}`,
    overcharges,
    totalRefund,
    date: today,
  };

  const english = buildComplaintEnglish(tpl);
  const urdu = buildComplaintUrdu(tpl);

  const complaint = insertComplaint({
    user_id: body.userId ?? DEMO_USER_ID,
    bill_id: bill.id,
    overcharge_ids: overcharges.map((o) => o.id!).filter(Boolean),
    regulator: bill.disco_name === "SNGPL" || bill.disco_name === "SSGC" ? "OGRA" : "NEPRA",
    total_refund_claimed: totalRefund,
    complaint_text_english: english,
    complaint_text_urdu: urdu,
    pdf_url: null,
    status: "generated",
    filed_at: null,
    resolved_at: null,
    refund_amount: null,
    consumer_name: tpl.consumerName,
    cnic: tpl.cnic,
    mobile: tpl.mobile,
    email: tpl.email,
    address: tpl.address,
    disco_name: bill.disco_name,
    reference_number: bill.reference_number,
    language: body.language ?? "both",
  });

  return NextResponse.json({
    complaintId: complaint.id,
    complaint,
    complaintTextEnglish: english,
    complaintTextUrdu: urdu,
  });
}

// Rebuild a bill from the browser's copy. Only the bill's input fields are taken from the browser (the same
// fields anyone can type into the form); the findings are recomputed here with the same rules as /api/audit,
// so a forged copy can't inject overcharge amounts.
function billFromBrowserCopy(body: any): Bill | null {
  const b = body?.bill;
  if (!b || typeof b !== "object" || b.id !== body.billId || typeof b.id !== "string") return null;
  const numbers = [b.units_billed, b.total_amount, b.fuel_price_adjustment ?? 0, b.pug_charge ?? 0];
  if (!numbers.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0)) return null;
  const bill: Bill = { ...b, user_id: DEMO_USER_ID };
  try {
    const { overcharges, notices } = runAllDetections(bill);
    return hydrateAudit(bill, overcharges, notices);
  } catch {
    return null;
  }
}
