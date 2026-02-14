import { InstructionSet } from "@/types";

// In-memory store for hackathon MVP
const store: Map<string, InstructionSet> = new Map();

export function getInstructionSet(id: string): InstructionSet | undefined {
  return store.get(id);
}

export function saveInstructionSet(data: InstructionSet): void {
  store.set(data.id, data);
}

export function getAllInstructionSets(): InstructionSet[] {
  return Array.from(store.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
