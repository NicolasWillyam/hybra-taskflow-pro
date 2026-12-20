import { IssuePriorityOption } from "@/presentation/components/board/issue-detail/issue-detail.types";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  CheckSquare,
  CircleDot,
  Equal,
  GitBranch,
  Zap,
} from "lucide-react";

export function IssueTypeIcon({
  name,
  iconUrl,
}: {
  name: string;
  iconUrl?: string | null;
}) {
  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt={name}
        className="h-4 w-4 shrink-0 rounded-[2px] object-contain"
      />
    );
  }

  const normalized = name.trim().toLowerCase();
  if (normalized.includes("epic")) {
    return (
      <Zap className="h-3.5 w-3.5 shrink-0 fill-[#6554C0] text-[#6554C0]" />
    );
  }
  if (normalized.includes("story")) {
    return (
      <Bookmark className="h-3.5 w-3.5 shrink-0 fill-[#36B37E] text-[#36B37E]" />
    );
  }
  if (normalized.includes("bug")) {
    return <CircleDot className="h-3.5 w-3.5 shrink-0 text-[#DE350B]" />;
  }
  if (normalized.includes("sub")) {
    return <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#4BADE8]" />;
  }
  return (
    <CheckSquare className="h-3.5 w-3.5 shrink-0 fill-[#4BADE8] text-white" />
  );
}

export function PriorityIcon({ priority }: { priority: IssuePriorityOption }) {
  if (priority === "Highest") {
    return <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#DE350B]" />;
  }
  if (priority === "High") {
    return <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#FF8B00]" />;
  }
  if (priority === "Low") {
    return <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[#0065FF]" />;
  }
  return <Equal className="h-3.5 w-3.5 shrink-0 text-[#FF991F]" />;
}
