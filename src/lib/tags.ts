export function applyTagChanges(
  current: string[],
  add: string[],
  remove: string[],
) {
  const kept = current.filter((name) => !remove.includes(name));

  return [...kept, ...add.filter((name) => !kept.includes(name))];
}

export function countVideoTags(videos: { tags?: string[] }[]) {
  const counts = new Map<string, number>();

  for (const video of videos) {
    for (const name of new Set(video.tags ?? [])) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }

  return counts;
}
