import { utcDayNumber } from "@/lib/select/daily";
import { site } from "@/lib/site";

/** `offset` gives each mood page its own note on the same day. */
export function makerNoteFor(date: Date, offset = 0): string {
  const notes = site.makerNotes;
  const index = (((utcDayNumber(date) + offset) % notes.length) + notes.length) % notes.length;
  return notes[index] ?? notes[0];
}
