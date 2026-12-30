import { getReferenceOverview } from "@/lib/reference-data";

export const runtime = "nodejs";

export async function GET() {
  return Response.json(getReferenceOverview());
}
