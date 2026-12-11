export interface GridItem {
  id: string;
  name: string;
  color: string;
  col: number; // 1-based start
  row: number;
  colSpan: number;
  rowSpan: number;
}

export interface GridState {
  cols: number;
  rows: number;
  gap: number;
  padding: number;
  items: GridItem[];
}

export const COLORS = [
  "#6366f1", "#ec4899", "#f59e0b", "#10b981", "#06b6d4",
  "#8b5cf6", "#ef4444", "#84cc16", "#f97316", "#14b8a6",
];

export function slug(name: string): string {
  const s = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || "item";
}

export function clampItem(item: GridItem, cols: number, rows: number): GridItem {
  const colSpan = Math.max(1, Math.min(item.colSpan, cols));
  const rowSpan = Math.max(1, Math.min(item.rowSpan, rows));
  return {
    ...item,
    colSpan,
    rowSpan,
    col: Math.max(1, Math.min(item.col, cols - colSpan + 1)),
    row: Math.max(1, Math.min(item.row, rows - rowSpan + 1)),
  };
}

export function overlaps(a: GridItem, b: GridItem): boolean {
  return (
    a.col < b.col + b.colSpan && b.col < a.col + a.colSpan &&
    a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan
  );
}

export function overlappingIds(items: GridItem[]): Set<string> {
  const bad = new Set<string>();
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++)
      if (overlaps(items[i], items[j])) { bad.add(items[i].id); bad.add(items[j].id); }
  return bad;
}

export function coverage(state: GridState): number {
  const used = new Set<string>();
  for (const it of state.items)
    for (let c = it.col; c < it.col + it.colSpan; c++)
      for (let r = it.row; r < it.row + it.rowSpan; r++) used.add(`${c},${r}`);
  return Math.round((used.size / (state.cols * state.rows)) * 100);
}

export function generateCss(state: GridState): string {
  const lines = [
    ".layout {",
    "  display: grid;",
    `  grid-template-columns: repeat(${state.cols}, 1fr);`,
    `  grid-template-rows: repeat(${state.rows}, 1fr);`,
    `  gap: ${state.gap}px;`,
    `  padding: ${state.padding}px;`,
    "}",
    "",
  ];
  for (const it of state.items) {
    lines.push(
      `.${slug(it.name)} {`,
      `  grid-column: ${it.col} / span ${it.colSpan};`,
      `  grid-row: ${it.row} / span ${it.rowSpan};`,
      `  background: ${it.color};`,
      "}",
      "",
    );
  }
  return lines.join("\n").trimEnd();
}

export function generateTailwind(state: GridState): string {
  const lines = [
    `<div class="grid grid-cols-${state.cols} grid-rows-${state.rows} gap-[${state.gap}px] p-[${state.padding}px]">`,
  ];
  for (const it of state.items) {
    lines.push(
      `  <div class="col-start-${it.col} col-span-${it.colSpan} row-start-${it.row} row-span-${it.rowSpan}" style="background:${it.color}">`,
      `    ${it.name}`,
      "  </div>",
    );
  }
  lines.push("</div>");
  return lines.join("\n");
}

export function generateHtml(state: GridState): string {
  const items = state.items
    .map((it) => `  <div class="${slug(it.name)}">${it.name}</div>`)
    .join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>My Grid Layout</title>
<style>
  * { box-sizing: border-box; margin: 0; font-family: system-ui, sans-serif; }
  .layout { min-height: 100vh; }
${generateCss(state).split("\n").map((l) => "  " + l).join("\n")}
  .layout > div {
    border-radius: 12px; color: #fff; font-weight: 600;
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
</style>
</head>
<body>
<div class="layout">
${items}
</div>
</body>
</html>`;
}

let counter = 0;
export function makeItem(partial: Partial<GridItem> & { name: string }): GridItem {
  counter += 1;
  return {
    id: `item-${Date.now()}-${counter}`,
    color: COLORS[(counter - 1) % COLORS.length],
    col: 1, row: 1, colSpan: 1, rowSpan: 1,
    ...partial,
  };
}

export const PRESETS: { name: string; desc: string; state: () => GridState }[] = [
  {
    name: "Dashboard",
    desc: "Sidebar + stats + chart",
    state: () => ({
      cols: 6, rows: 4, gap: 16, padding: 16,
      items: [
        makeItem({ name: "Sidebar", color: "#6366f1", col: 1, row: 1, colSpan: 1, rowSpan: 4 }),
        makeItem({ name: "Header", color: "#06b6d4", col: 2, row: 1, colSpan: 5, rowSpan: 1 }),
        makeItem({ name: "Stat A", color: "#10b981", col: 2, row: 2, colSpan: 2, rowSpan: 1 }),
        makeItem({ name: "Stat B", color: "#f59e0b", col: 4, row: 2, colSpan: 2, rowSpan: 1 }),
        makeItem({ name: "Alerts", color: "#ef4444", col: 6, row: 2, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "Chart", color: "#8b5cf6", col: 2, row: 3, colSpan: 3, rowSpan: 2 }),
        makeItem({ name: "Activity", color: "#ec4899", col: 5, row: 3, colSpan: 2, rowSpan: 2 }),
      ],
    }),
  },
  {
    name: "Holy Grail",
    desc: "Classic web page layout",
    state: () => ({
      cols: 4, rows: 4, gap: 12, padding: 12,
      items: [
        makeItem({ name: "Header", color: "#6366f1", col: 1, row: 1, colSpan: 4, rowSpan: 1 }),
        makeItem({ name: "Nav", color: "#06b6d4", col: 1, row: 2, colSpan: 1, rowSpan: 2 }),
        makeItem({ name: "Main", color: "#10b981", col: 2, row: 2, colSpan: 2, rowSpan: 2 }),
        makeItem({ name: "Aside", color: "#f59e0b", col: 4, row: 2, colSpan: 1, rowSpan: 2 }),
        makeItem({ name: "Footer", color: "#8b5cf6", col: 1, row: 4, colSpan: 4, rowSpan: 1 }),
      ],
    }),
  },
  {
    name: "Gallery",
    desc: "Masonry-style photo wall",
    state: () => ({
      cols: 4, rows: 4, gap: 10, padding: 10,
      items: [
        makeItem({ name: "Hero photo", color: "#ec4899", col: 1, row: 1, colSpan: 2, rowSpan: 2 }),
        makeItem({ name: "Photo 2", color: "#06b6d4", col: 3, row: 1, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "Photo 3", color: "#f59e0b", col: 4, row: 1, colSpan: 1, rowSpan: 2 }),
        makeItem({ name: "Photo 4", color: "#10b981", col: 3, row: 2, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "Photo 5", color: "#6366f1", col: 1, row: 3, colSpan: 1, rowSpan: 2 }),
        makeItem({ name: "Wide shot", color: "#8b5cf6", col: 2, row: 3, colSpan: 3, rowSpan: 1 }),
        makeItem({ name: "Photo 7", color: "#ef4444", col: 2, row: 4, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "Photo 8", color: "#14b8a6", col: 3, row: 4, colSpan: 2, rowSpan: 1 }),
      ],
    }),
  },
  {
    name: "Pricing",
    desc: "Three plans, featured middle",
    state: () => ({
      cols: 3, rows: 3, gap: 16, padding: 16,
      items: [
        makeItem({ name: "Heading", color: "#6366f1", col: 1, row: 1, colSpan: 3, rowSpan: 1 }),
        makeItem({ name: "Starter", color: "#06b6d4", col: 1, row: 2, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "Pro ★", color: "#ec4899", col: 2, row: 2, colSpan: 1, rowSpan: 2 }),
        makeItem({ name: "Enterprise", color: "#10b981", col: 3, row: 2, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "FAQ", color: "#f59e0b", col: 1, row: 3, colSpan: 1, rowSpan: 1 }),
        makeItem({ name: "Guarantee", color: "#8b5cf6", col: 3, row: 3, colSpan: 1, rowSpan: 1 }),
      ],
    }),
  },
  {
    name: "Magazine",
    desc: "Editorial article grid",
    state: () => ({
      cols: 6, rows: 4, gap: 14, padding: 14,
      items: [
        makeItem({ name: "Masthead", color: "#111827", col: 1, row: 1, colSpan: 6, rowSpan: 1 }),
        makeItem({ name: "Lead story", color: "#ef4444", col: 1, row: 2, colSpan: 4, rowSpan: 2 }),
        makeItem({ name: "Side story", color: "#f59e0b", col: 5, row: 2, colSpan: 2, rowSpan: 1 }),
        makeItem({ name: "Quote", color: "#06b6d4", col: 5, row: 3, colSpan: 2, rowSpan: 1 }),
        makeItem({ name: "Story 3", color: "#10b981", col: 1, row: 4, colSpan: 2, rowSpan: 1 }),
        makeItem({ name: "Story 4", color: "#8b5cf6", col: 3, row: 4, colSpan: 2, rowSpan: 1 }),
        makeItem({ name: "Newsletter", color: "#ec4899", col: 5, row: 4, colSpan: 2, rowSpan: 1 }),
      ],
    }),
  },
];
