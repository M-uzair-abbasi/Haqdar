// Browser-side copy of what this visitor created (audits and complaints).
// On Vercel every API route runs as its own serverless function, so the server's in-memory store
// (lib/store.ts) isn't shared between routes: the bill saved by /api/audit is unknown to /api/bill/[id].
// The browser keeps what it created and sends it back with the requests that need it.
// Locally (one Node process) the server finds everything itself and this is only a fallback.
import type { AuditNotice, Bill, Complaint, OverchargeResult } from "@/types";

export type AuditPayload = {
  bill: Bill;
  overcharges: OverchargeResult[];
  totalOvercharge: number;
  notices?: AuditNotice[];
};

export type ComplaintPayload = {
  complaint: Complaint;
  overcharges: OverchargeResult[];
  bill: Bill;
};

function save(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode / storage full: the server copy still works locally
  }
}

function load<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveAudit(data: AuditPayload): void {
  save(`haqdar:audit:${data.bill.id}`, {
    bill: data.bill,
    overcharges: data.overcharges,
    totalOvercharge: data.totalOvercharge,
    notices: data.notices ?? [],
  });
}

export function loadAudit(billId: string): AuditPayload | null {
  return load<AuditPayload>(`haqdar:audit:${billId}`);
}

export function saveComplaint(data: ComplaintPayload): void {
  save(`haqdar:complaint:${data.complaint.id}`, data);
}

export function loadComplaint(complaintId: string): ComplaintPayload | null {
  return load<ComplaintPayload>(`haqdar:complaint:${complaintId}`);
}
