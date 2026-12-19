import { NextResponse } from "next/server";

import {
  readCuratorVerificationSubmissions,
  reviewCuratorVerificationSubmission,
} from "@/lib/curator/verification-store";

// GET /api/admin/curator-verifications
// Lists every curator verification request, newest first.
export async function GET() {
  const submissions = await readCuratorVerificationSubmissions();
  const items = [...submissions].sort(
    (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt),
  );
  return NextResponse.json({ items });
}

// PATCH /api/admin/curator-verifications
// Body: { id: string, action: "approve" | "reject", notes?: string }
export async function PATCH(request: Request) {
  let body: { id?: unknown; action?: unknown; notes?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { id, action, notes } = body;
  if (typeof id !== "string" || (action !== "approve" && action !== "reject")) {
    return NextResponse.json(
      { error: "`id` and `action` (approve | reject) are required" },
      { status: 400 },
    );
  }
  if (notes !== undefined && typeof notes !== "string") {
    return NextResponse.json(
      { error: "`notes` must be a string" },
      { status: 400 },
    );
  }

  const updated = await reviewCuratorVerificationSubmission(
    id,
    action === "approve" ? "approved" : "rejected",
    notes,
  );
  if (!updated) {
    return NextResponse.json(
      { error: "Verification request not found" },
      { status: 404 },
    );
  }
  return NextResponse.json({ item: updated });
}
