/** Cleans up a list of tags: lowercase, no duplicates, five at most. */
export function cleanTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return []
  const clean = tags.filter((tag) => typeof tag === 'string').map((tag) => tag.replace(/^#/, '').trim().toLowerCase().slice(0, 30))
  return [...new Set(clean.filter(Boolean))].slice(0, 5)
}

/** Finds tags typed in a note, such as #work. */
export const hashtags = (text: string) => cleanTags(text.match(/(?<=^|\s)#[\p{L}\p{N}_-]*\p{L}[\p{L}\p{N}_-]*/gu) ?? [])

export function readTags(stored: string) {
  try {
    return cleanTags(JSON.parse(stored))
  } catch {
    return []
  }
}
