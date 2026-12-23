"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";

type MemberKind = "user" | "group";
type RoleValue =
  | "ADMIN"
  | "MEMBER"
  | "VIEWER"
  | "CHANGE_BUILDER"
  | "CHANGE_REQUESTER"
  | "DEVELOPER"
  | "USER"
  | "MULTIPLE";

interface UserDirectoryItem {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}

interface ProjectMemberApiItem {
  id?: string;
  userId?: string;
  memberId?: string;
  kind?: MemberKind;
  name?: string | null;
  displayName?: string | null;
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  role?: RoleValue | string | null;
  roleCount?: number;
}

interface NormalizedMember {
  id: string;
  userId: string;
  kind: MemberKind;
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
  role: RoleValue;
  roleCount?: number;
}

interface ProjectMeta {
  id: string;
  key: string;
  name: string;
}

const ROLE_LABELS: Record<RoleValue, string> = {
  ADMIN: "Administrator",
  MEMBER: "Member",
  VIEWER: "Viewer",
  CHANGE_BUILDER: "Change Builder",
  CHANGE_REQUESTER: "Change Requester",
  DEVELOPER: "Developer",
  USER: "User",
  MULTIPLE: "Multiple roles",
};

const ASSIGNABLE_ROLES: ReadonlyArray<{ value: RoleValue; label: string }> = [
  { value: "ADMIN", label: "Administrator" },
  { value: "MEMBER", label: "Member" },
  { value: "VIEWER", label: "Viewer" },
];

const AVATAR_TONES = [
  "bg-[#0052CC] text-white",
  "bg-indigo-600 text-white",
  "bg-purple-600 text-white",
  "bg-emerald-700 text-white",
  "bg-amber-600 text-white",
];

function getInitials(name?: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTone(seed?: string | null): string {
  const value = (seed ?? "").trim();
  if (!value) return AVATAR_TONES[0];
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function normalizeRole(role?: string | null): RoleValue {
  const upper = (role ?? "MEMBER").trim().toUpperCase();
  if (
    upper === "ADMIN" ||
    upper === "MEMBER" ||
    upper === "VIEWER" ||
    upper === "CHANGE_BUILDER" ||
    upper === "CHANGE_REQUESTER" ||
    upper === "DEVELOPER" ||
    upper === "USER" ||
    upper === "MULTIPLE"
  ) {
    return upper;
  }
  return "MEMBER";
}

function extractUsersList(payload: unknown): UserDirectoryItem[] {
  const rawList = Array.isArray(payload)
    ? payload
    : ((payload as { items?: unknown[]; data?: unknown[]; users?: unknown[] })
        ?.items ??
      (payload as { data?: unknown[] })?.data ??
      (payload as { users?: unknown[] })?.users ??
      []);

  return rawList
    .map((item) => {
      const record = item as {
        id?: string;
        userId?: string;
        email?: string | null;
        name?: string | null;
        displayName?: string | null;
        fullName?: string | null;
        avatarUrl?: string | null;
      };
      const id = (record.id ?? record.userId ?? "").trim();
      const email = (record.email ?? "").trim();
      const name =
        (
          record.name ??
          record.displayName ??
          record.fullName ??
          email
        )?.trim() || "";
      if (!id) return null;
      return {
        id,
        email,
        name: name || email || id,
        avatarUrl: record.avatarUrl ?? null,
      };
    })
    .filter((u): u is UserDirectoryItem => Boolean(u));
}

function normalizeMember(
  raw: ProjectMemberApiItem,
  index: number,
  userMap?: Map<string, UserDirectoryItem>,
): NormalizedMember {
  const nestedUser = (raw as { user?: ProjectMemberApiItem }).user;
  const userId =
    raw.userId?.trim() ||
    nestedUser?.id?.trim() ||
    raw.memberId?.trim() ||
    raw.id?.trim() ||
    "";
  const directoryUser = userId ? userMap?.get(userId) : undefined;
  const id = raw.id?.trim() || userId || `member-${index}`;
  const email =
    raw.email?.trim() ||
    nestedUser?.email?.trim() ||
    directoryUser?.email ||
    null;
  const name =
    raw.name?.trim() ||
    nestedUser?.name?.trim() ||
    raw.displayName?.trim() ||
    nestedUser?.displayName?.trim() ||
    raw.fullName?.trim() ||
    nestedUser?.fullName?.trim() ||
    directoryUser?.name ||
    email ||
    (userId ? `User ${userId.slice(0, 8)}` : "Unknown member");
  const avatarUrl =
    raw.avatarUrl ?? nestedUser?.avatarUrl ?? directoryUser?.avatarUrl ?? null;
  const kind: MemberKind = raw.kind === "group" ? "group" : "user";
  const role = normalizeRole(raw.role);

  return {
    id,
    userId,
    kind,
    name,
    email,
    avatarUrl,
    role,
    roleCount: raw.roleCount,
  };
}

function formatRoleLabel(member: NormalizedMember): string {
  if (member.role === "MULTIPLE") {
    return member.roleCount
      ? `Multiple (${member.roleCount} roles)`
      : "Multiple roles";
  }
  return ROLE_LABELS[member.role] ?? member.role;
}

export default function ProjectPeoplePage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params?.projectId ?? "";

  const [projectMeta, setProjectMeta] = useState<ProjectMeta | null>(null);
  const [members, setMembers] = useState<NormalizedMember[]>([]);
  const [users, setUsers] = useState<UserDirectoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<Set<RoleValue>>(
    () => new Set(),
  );
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [addOpen, setAddOpen] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [emailSearch, setEmailSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserDirectoryItem | null>(
    null,
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<RoleValue>("MEMBER");
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingInvite, setSubmittingInvite] = useState(false);

  const [memberToRemove, setMemberToRemove] = useState<NormalizedMember | null>(
    null,
  );
  const [removing, setRemoving] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const fetchAllUsers = useCallback(async (): Promise<UserDirectoryItem[]> => {
    try {
      const res = await container.useCases.listUsers({ page: 1, limit: 100 });
      const list = Array.isArray(res)
        ? res
        : ((res as { items?: unknown[]; data?: unknown[]; users?: unknown[] })
            ?.items ??
          (res as { data?: unknown[] })?.data ??
          (res as { users?: unknown[] })?.users ??
          []);

      const mapped = extractUsersList(list);
      if (mapped.length > 0) return mapped;
    } catch {
      // fallback to direct endpoints
    }

    const endpoints = ["/users", "/users/assignees", "/auth/users"];
    for (const endpoint of endpoints) {
      try {
        const res = await container.httpClient.get<unknown>(endpoint, {
          params: { offset: 0, limit: 200 },
        });
        const parsed = extractUsersList(res);
        if (parsed.length > 0) return parsed;
      } catch {
        // try next endpoint
      }
    }
    return [];
  }, []);

  const loadPeople = useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);

    try {
      const [projectRes, membersRes, usersList] = await Promise.all([
        container.httpClient
          .get<
            ProjectMeta | { data?: ProjectMeta }
          >(`/projects/${encodeURIComponent(projectId)}`)
          .catch(() => null),
        container.httpClient
          .get<
            | ProjectMemberApiItem[]
            | { items?: ProjectMemberApiItem[]; data?: ProjectMemberApiItem[] }
          >(`/projects/${encodeURIComponent(projectId)}/members`, {
            params: { offset: 0, limit: 100 },
          })
          .catch(() => null),
        fetchAllUsers(),
      ]);

      const userMap = new Map(usersList.map((u) => [u.id, u]));
      setUsers(usersList);

      if (projectRes) {
        const raw = projectRes as { data?: ProjectMeta } & ProjectMeta;
        const meta = raw.data ?? raw;
        if (meta?.id) {
          setProjectMeta({
            id: meta.id,
            key: meta.key || projectId,
            name: meta.name || projectId,
          });
        }
      }

      if (membersRes) {
        const rawMembers = membersRes as {
          items?: ProjectMemberApiItem[];
          data?: ProjectMemberApiItem[];
        };
        const list = Array.isArray(membersRes)
          ? membersRes
          : (rawMembers.items ?? rawMembers.data ?? []);
        setMembers(list.map((m, idx) => normalizeMember(m, idx, userMap)));
      } else {
        setMembers([]);
      }
    } catch (cause) {
      setError(safeApiErrorMessage(cause, "Could not load project people."));
    } finally {
      setHasLoadedOnce(true);
      setIsLoading(false);
    }
  }, [projectId, fetchAllUsers]);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  const openAddModal = async () => {
    setFormError(null);
    setEmailSearch("");
    setSelectedUser(null);
    setInviteRole("MEMBER");
    setDropdownOpen(false);
    setAddOpen(true);

    if (users.length === 0) {
      setUsersLoading(true);
      try {
        const list = await fetchAllUsers();
        setUsers(list);
      } finally {
        setUsersLoading(false);
      }
    }
  };

  const existingMemberUserIds = useMemo(
    () => new Set(members.map((m) => m.userId).filter(Boolean)),
    [members],
  );

  const matchingUsers = useMemo(() => {
    const q = emailSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    });
  }, [users, emailSearch]);

  const toggleRoleFilter = (role: RoleValue) => {
    setSelectedRoles((prev) => {
      const next = new Set(prev);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  };

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members
      .filter((m) => {
        if (selectedRoles.size > 0 && !selectedRoles.has(m.role)) return false;
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.userId.toLowerCase().includes(q) ||
          (m.email ?? "").toLowerCase().includes(q) ||
          formatRoleLabel(m).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const cmp = a.name.localeCompare(b.name);
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [members, query, selectedRoles, sortDir]);

  const handleRoleChange = async (
    member: NormalizedMember,
    nextRole: RoleValue,
  ) => {
    const targetUserId = member.userId || member.id;
    if (!targetUserId) return;

    const prevMembers = members;
    setMembers((curr) =>
      curr.map((m) => (m.id === member.id ? { ...m, role: nextRole } : m)),
    );

    try {
      await container.httpClient.patch(
        `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(targetUserId)}`,
        { role: nextRole },
      );
      showToast(`Updated ${member.name}'s role to ${ROLE_LABELS[nextRole]}.`);
    } catch (cause) {
      setMembers(prevMembers);
      showToast(safeApiErrorMessage(cause, "Could not update role."));
    }
  };

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser?.id) {
      setFormError("Please search and select a user by email.");
      return;
    }

    setFormError(null);
    setSubmittingInvite(true);
    try {
      const created = await container.httpClient.post<
        ProjectMemberApiItem | { data?: ProjectMemberApiItem }
      >(`/projects/${encodeURIComponent(projectId)}/members`, {
        userId: selectedUser.id,
        role: inviteRole,
      });

      const userMap = new Map(users.map((u) => [u.id, u]));
      userMap.set(selectedUser.id, selectedUser);

      const raw = created as { data?: ProjectMemberApiItem };
      const added = normalizeMember(
        raw?.data ??
          (created as ProjectMemberApiItem) ?? {
            id: selectedUser.id,
            userId: selectedUser.id,
            email: selectedUser.email,
            name: selectedUser.name,
            avatarUrl: selectedUser.avatarUrl,
            kind: "user",
            role: inviteRole,
          },
        0,
        userMap,
      );

      setMembers((prev) => [
        added,
        ...prev.filter((m) => m.userId !== added.userId),
      ]);
      setAddOpen(false);
      setSelectedUser(null);
      setEmailSearch("");
      showToast(`Added ${added.email || added.name} to project.`);
    } catch (cause) {
      setFormError(safeApiErrorMessage(cause, "Could not add person."));
    } finally {
      setSubmittingInvite(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!memberToRemove) return;
    const targetUserId = memberToRemove.userId || memberToRemove.id;
    if (!targetUserId) return;

    setRemoving(true);
    try {
      await container.httpClient.delete(
        `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(targetUserId)}`,
      );
      setMembers((prev) => prev.filter((m) => m.id !== memberToRemove.id));
      showToast(`Removed ${memberToRemove.name}.`);
      setMemberToRemove(null);
    } catch (cause) {
      showToast(safeApiErrorMessage(cause, "Could not remove member."));
    } finally {
      setRemoving(false);
    }
  };

  const isDataReady = hasLoadedOnce && !isLoading;
  const projectLabel = projectMeta?.key || projectId || "project";
  const hasSearchQuery = emailSearch.trim().length > 0;

  return (
    <div className="min-h-full w-full bg-white">
      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-[4px] bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-[1160px] px-8 py-6">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500"
        >
          <Link
            href="/projects"
            className="hover:text-[#0052CC] hover:underline"
          >
            Projects
          </Link>
          <span>/</span>
          <Link
            href={`/projects/${encodeURIComponent(projectId)}/board`}
            className="hover:text-[#0052CC] hover:underline"
          >
            {projectLabel}
          </Link>
          <span>/</span>
          <Link
            href={`/projects/${encodeURIComponent(projectId)}/settings`}
            className="hover:text-[#0052CC] hover:underline"
          >
            Project settings
          </Link>
        </nav>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-900">
            People
          </h1>
          <Button
            type="button"
            onClick={() => void openAddModal()}
            className="h-8 rounded-[3px] bg-[#0052CC] px-3.5 text-xs font-semibold text-white hover:bg-[#0747A6]"
          >
            Add people
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <div className="relative w-72">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for names, groups or email addresses"
              className="h-8 rounded-[3px] border-slate-300 pr-8 text-xs text-slate-900 focus-visible:border-[#0052CC]"
            />
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 gap-1.5 rounded-[3px] bg-slate-100 px-3 text-xs font-medium text-slate-700 hover:bg-slate-200/80"
              >
                <span>
                  Roles
                  {selectedRoles.size > 0 ? ` (${selectedRoles.size})` : ""}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 rounded-[4px]">
              {ASSIGNABLE_ROLES.map((r) => (
                <DropdownMenuCheckboxItem
                  key={r.value}
                  checked={selectedRoles.has(r.value)}
                  onCheckedChange={() => toggleRoleFilter(r.value)}
                  className="text-xs"
                >
                  {r.label}
                </DropdownMenuCheckboxItem>
              ))}
              <DropdownMenuCheckboxItem
                checked={selectedRoles.has("MULTIPLE")}
                onCheckedChange={() => toggleRoleFilter("MULTIPLE")}
                className="text-xs"
              >
                Multiple roles
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {(query || selectedRoles.size > 0) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedRoles(new Set());
              }}
              className="cursor-pointer text-xs font-medium text-[#0052CC] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-[4px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <div className="mt-5 overflow-hidden rounded-[4px] border border-slate-200 bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-slate-200 hover:bg-transparent">
                <TableHead className="h-10 w-[38%] text-xs font-semibold text-slate-700">
                  <button
                    type="button"
                    onClick={() =>
                      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                  >
                    <span>Name</span>
                    {sortDir === "asc" ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )}
                  </button>
                </TableHead>
                <TableHead className="h-10 w-[26%] text-xs font-semibold text-slate-700">
                  Email
                </TableHead>
                <TableHead className="h-10 w-[24%] text-xs font-semibold text-slate-700">
                  Role
                </TableHead>
                <TableHead className="h-10 w-[12%] text-right text-xs font-semibold text-slate-700">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {!isDataReady ? (
                [1, 2, 3, 4, 5].map((n) => (
                  <TableRow key={n}>
                    <TableCell colSpan={4} className="py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 animate-pulse rounded-full bg-slate-100" />
                        <div className="h-3.5 w-44 animate-pulse rounded bg-slate-100" />
                        <div className="ml-auto h-7 w-36 animate-pulse rounded bg-slate-100" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredMembers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                      <Users className="h-6 w-6 text-slate-400" />
                      <p className="text-sm font-medium text-slate-800">
                        No people match your filters
                      </p>
                      <p className="text-xs text-slate-500">
                        Try another search term or add someone to this project.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredMembers.map((member) => {
                  const isCustomRole =
                    member.role === "MULTIPLE" ||
                    !ASSIGNABLE_ROLES.some((r) => r.value === member.role);

                  return (
                    <TableRow
                      key={member.id}
                      className="border-b border-slate-100 hover:bg-slate-50/70"
                    >
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-3">
                          {member.kind === "group" ? (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-400 text-white">
                              <Users className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <Avatar className="h-7 w-7 shrink-0">
                              {member.avatarUrl && (
                                <AvatarImage
                                  src={member.avatarUrl}
                                  alt={member.name}
                                />
                              )}
                              <AvatarFallback
                                className={cn(
                                  "text-[10px] font-semibold",
                                  getAvatarTone(
                                    member.userId ||
                                      member.email ||
                                      member.name,
                                  ),
                                )}
                              >
                                {getInitials(member.name)}
                              </AvatarFallback>
                            </Avatar>
                          )}
                          <span className="truncate text-[13px] font-medium text-slate-900">
                            {member.name}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-2.5 text-[13px] text-slate-500">
                        {member.email?.trim() ? member.email : "-"}
                      </TableCell>

                      <TableCell className="py-2.5">
                        {isCustomRole ? (
                          <div className="inline-flex h-8 w-44 items-center justify-between rounded-[3px] border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700">
                            <span className="truncate">
                              {formatRoleLabel(member)}
                            </span>
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                          </div>
                        ) : (
                          <Select
                            value={member.role}
                            onValueChange={(val) =>
                              void handleRoleChange(member, val as RoleValue)
                            }
                          >
                            <SelectTrigger className="h-8 w-44 rounded-[3px] border-slate-200 bg-slate-50/70 text-xs text-slate-800 hover:bg-slate-100/70">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ASSIGNABLE_ROLES.map((r) => (
                                <SelectItem
                                  key={r.value}
                                  value={r.value}
                                  className="text-xs"
                                >
                                  {r.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>

                      <TableCell className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setMemberToRemove(member)}
                          className="cursor-pointer text-xs font-medium text-[#0052CC] hover:underline"
                        >
                          Remove
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleAddPerson(e)}
            className="w-full max-w-md rounded-[6px] border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#0052CC]" />
                <h2 className="text-base font-semibold text-slate-900">
                  Add people
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="relative">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Search by email
                </label>
                <div className="relative">
                  <Input
                    value={emailSearch}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      setEmailSearch(nextValue);
                      setSelectedUser(null);
                      setDropdownOpen(nextValue.trim().length > 0);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Type email to search users..."
                    className="h-9 rounded-[4px] pr-8 text-xs"
                    autoComplete="off"
                  />
                  <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                {dropdownOpen && hasSearchQuery && (
                  <div className="mt-1 max-h-48 overflow-y-auto rounded-[4px] border border-slate-200 bg-white shadow-md">
                    {usersLoading ? (
                      <div className="px-3 py-2.5 text-xs text-slate-500">
                        Loading users...
                      </div>
                    ) : matchingUsers.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-slate-500">
                        No users found
                      </div>
                    ) : (
                      matchingUsers.map((u) => {
                        const alreadyInProject = existingMemberUserIds.has(
                          u.id,
                        );
                        const isSelected = selectedUser?.id === u.id;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            disabled={alreadyInProject}
                            onClick={() => {
                              setSelectedUser(u);
                              setEmailSearch(u.email || u.name);
                              setDropdownOpen(false);
                              setFormError(null);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors",
                              alreadyInProject
                                ? "cursor-not-allowed bg-slate-50 text-slate-400"
                                : "cursor-pointer hover:bg-[#E9F2FF]/60",
                              isSelected && "bg-[#E9F2FF]",
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-medium text-slate-900">
                                {u.email || u.name}
                              </div>
                              {u.email && u.name !== u.email && (
                                <div className="truncate text-[11px] text-slate-500">
                                  {u.name}
                                </div>
                              )}
                            </div>
                            {alreadyInProject ? (
                              <span className="shrink-0 text-[10px] font-medium text-slate-400">
                                Added
                              </span>
                            ) : isSelected ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#0052CC]" />
                            ) : null}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}

                {selectedUser && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Selected:{" "}
                    <span className="font-medium text-slate-800">
                      {selectedUser.email || selectedUser.name}
                    </span>
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Role
                </label>
                <Select
                  value={inviteRole}
                  onValueChange={(val) => setInviteRole(val as RoleValue)}
                >
                  <SelectTrigger className="h-9 rounded-[4px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((r) => (
                      <SelectItem
                        key={r.value}
                        value={r.value}
                        className="text-xs"
                      >
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600">{formError}</p>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submittingInvite}
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submittingInvite || !selectedUser}
                className="bg-[#0052CC] text-white hover:bg-[#0747A6]"
              >
                {submittingInvite ? "Adding..." : "Add"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {memberToRemove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[6px] border border-slate-200 bg-white p-5 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900">
              Remove from project
            </h2>
            <p className="mt-1.5 text-xs text-slate-600">
              Remove{" "}
              <span className="font-semibold text-slate-900">
                {memberToRemove.name}
              </span>{" "}
              from this project? They will lose access to project roles.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={removing}
                onClick={() => setMemberToRemove(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={removing}
                onClick={() => void handleConfirmRemove()}
              >
                {removing ? "Removing..." : "Remove"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
