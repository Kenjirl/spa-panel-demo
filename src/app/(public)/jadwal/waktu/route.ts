import type { NextRequest } from "next/server";

import { loadPublicSchedule } from "@/lib/spa/data";
import { isDate } from "@/lib/spa/dates";

/** One day of the public schedule, for the booking panel. The same answer everyone already sees on /jadwal. */
export async function GET(request: NextRequest) {
  const day = request.nextUrl.searchParams.get("tanggal");
  return Response.json(await loadPublicSchedule(isDate(day) ? day : undefined));
}
