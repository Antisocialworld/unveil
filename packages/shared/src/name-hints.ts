export type NameHintInputRow = {
  name?: string;
  number?: string;
  holder?: string;
};

export type NameHint = {
  name: string;
  number?: string;
  holder?: string;
};

export const pickNameHints = (rows: readonly NameHintInputRow[], typedName?: string): NameHint[] => {
  const needle = typedName?.trim().toLowerCase();
  if (!needle) return [];

  const hints: NameHint[] = [];
  for (const row of rows) {
    const name = row.name?.trim();
    if (!name || !name.toLowerCase().includes(needle)) continue;
    hints.push({
      name,
      ...(row.number?.trim() ? { number: row.number.trim() } : {}),
      ...(row.holder?.trim() ? { holder: row.holder.trim() } : {}),
    });
    if (hints.length >= 3) break;
  }
  return hints;
};
