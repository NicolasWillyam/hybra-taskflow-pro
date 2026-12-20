export function getJiraStatusBadgeClass(
  category?: string | null,
  name?: string | null,
): string {
  const key = `${category ?? ""} ${name ?? ""}`
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  if (
    key.includes("DONE") ||
    key.includes("CLOSED") ||
    key.includes("COMPLETE")
  ) {
    return "bg-[#E3FCEF] text-[#006644]";
  }
  if (
    key.includes("IN_PROGRESS") ||
    key.includes("PROGRESS") ||
    key.includes("ACTIVE")
  ) {
    return "bg-[#DEEBFF] text-[#0052CC]";
  }
  return "bg-[#EBECF0] text-[#42526E]";
}
