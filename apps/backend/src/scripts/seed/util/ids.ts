/** The `id`s of a Query graph relation (an array of linked records, possibly with null gaps). */
export function idsOf(relation: unknown): string[] {
  if (!Array.isArray(relation)) {
    return [];
  }
  return relation.flatMap((record: unknown) => {
    if (record && typeof record === 'object' && 'id' in record && typeof record.id === 'string') {
      return [record.id];
    }
    return [];
  });
}
