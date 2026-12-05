import { NextResponse } from "next/server";
import { getUser, DEMO_USER_ID } from "@/lib/store";

export const dynamic = "force-dynamic"; // reads the live in-memory store; never cache at build time

export async function GET() {
  const user = getUser(DEMO_USER_ID);
  if (!user) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ user });
}
