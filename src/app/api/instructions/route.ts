import { NextRequest, NextResponse } from "next/server";
import { getInstructionSet, getAllInstructionSets } from "@/lib/store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const instructionSet = getInstructionSet(id);
    if (!instructionSet) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(instructionSet);
  }

  return NextResponse.json(getAllInstructionSets());
}
