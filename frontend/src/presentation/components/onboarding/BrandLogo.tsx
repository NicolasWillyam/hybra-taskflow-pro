import { Layers } from "lucide-react";

export function BrandLogo({ showParent = false }: { showParent?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 select-none">
      {showParent && (
        <span className="text-[10px] font-bold tracking-[0.18em] text-[#44546f] uppercase">
          HYBRA CLOUD
        </span>
      )}
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0c66e4] text-white">
          <Layers className="h-4 w-4 stroke-[2.5]" />
        </div>
        <span className="text-2xl font-bold tracking-tight text-[#172b4d]">
          HYBRA
        </span>
      </div>
    </div>
  );
}
