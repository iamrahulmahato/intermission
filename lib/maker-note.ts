import { utcDayNumber } from "@/lib/select/daily";
import { site } from "@/lib/site";

/** The maker's note for a UTC day. Each mood gets its own offset, so pages don't all show the same line. */
export function makerNoteFor(date: Date, offset = 0): string {
  const notes = site.makerNotes;
  const index = (((utcDayNumber(date) + offset) % notes.length) + notes.length) % notes.length;
  return notes[index] ?? notes[0];
}
