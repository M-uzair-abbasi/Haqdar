import { NextRequest, NextResponse } from "next/server";
import { updateComplaint, bumpImpact, getImpact, getComplaint } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { complaintId } = body;
  const filedAt = new Date().toISOString();
  if (!getComplaint(complaintId)) {
    // On Vercel the complaint was created by another function instance. Acknowledge the browser's own copy
    // without storing it, so nothing the browser sends ends up in the shared store or the impact counters.
    if (body.complaint?.id && body.complaint.id === complaintId) {
      return NextResponse.json({ success: true, trackingId: complaintId, complaint: { ...body.complaint, status: "filed", filed_at: filedAt } });
    }
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const updated = updateComplaint(complaintId, { status: "filed", filed_at: filedAt });
  if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });
  const cur = getImpact();
  bumpImpact({ total_complaints_filed: cur.total_complaints_filed + 1 });
  return NextResponse.json({ success: true, trackingId: updated.id, complaint: updated });
}
