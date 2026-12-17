import type { SchematicItem } from "@/types";
import { SchematicCard } from "@/components/schematics/schematic-card";

interface SchematicGridProps {
  schematics: SchematicItem[];
  layout?: "grid" | "list";
}

export function SchematicGrid({
  schematics,
  layout = "grid",
}: SchematicGridProps) {
  if (layout === "list") {
    return (
      <div className="space-y-4">
        {schematics.map((item) => (
          <SchematicCard key={item.id} schematic={item} layout="list" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {schematics.map((item) => (
        <SchematicCard key={item.id} schematic={item} layout="grid" />
      ))}
    </div>
  );
}
