import { NextResponse } from "next/server";
import { getJob } from "@/lib/fashn";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const res = await getJob(params.id);
  return NextResponse.json(res);
}
