"use client";

import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  FileText,
  Paperclip,
  Plus,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Card } from "@/presentation/components/ui/Card";

export function HeroSection() {
  return (
    <section className="bg-gradient-to-b from-[#f7f8f9] to-[#eef2f6] px-4 pt-16 pb-20 text-[#172b4d]">
      <div className="mx-auto flex max-w-[1160px] flex-col items-center">
        <h1 className="text-center text-3xl tracking-tight text-[#172b4d] sm:text-5xl">
          <span className="font-extrabold">Great outcomes</span>{" "}
          <span className="font-normal">start with </span>
          <span className="relative inline-block font-normal">
            HYBRA
            <svg
              viewBox="0 0 120 14"
              fill="none"
              className="absolute -bottom-2.5 left-0 h-3 w-full text-[#f5cd47]"
              preserveAspectRatio="none"
            >
              <path
                d="M2 9C10 2 18 12 26 6C34 1 42 12 50 6C58 1 66 12 74 6C82 1 90 12 98 6C106 1 112 11 118 6"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-center text-sm text-[#44546f] sm:text-base">
          The only project management tool you need to plan and track work
          across every team.
        </p>

        <div className="mt-7">
          <Button
            asChild
            className="h-11 rounded-full px-6 text-sm font-semibold"
          >
            <Link href="/register">Get HYBRA free</Link>
          </Button>
        </div>

        <div className="mt-14 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="flex h-[340px] flex-col overflow-hidden rounded-xl border-[#ebecf0] bg-white pt-4 px-4 shadow-xs">
            <span className="text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
              PRODUCT &amp; ISSUE TRACKING
            </span>
            <h3 className="mt-1 text-base font-bold leading-snug text-[#172b4d]">
              Software
              <br />
              Development
            </h3>
            <div className="mt-4 flex-1 rounded-t-lg bg-[#1d2125] p-3 text-white">
              <div className="text-[9px] font-bold tracking-wider text-[#9fadbc] uppercase">
                IN PROGRESS
              </div>
              <div className="mt-2 space-y-2">
                <div className="rounded bg-[#282e33] p-2.5">
                  <p className="text-[10px] leading-snug text-[#dee4ea]">
                    Optimize experience for mobile web
                  </p>
                  <span className="mt-1.5 inline-block rounded-[2px] bg-[#0c66e4] px-1.5 py-0.5 text-[8px] font-bold uppercase">
                    FEEDBACK
                  </span>
                  <div className="mt-2 flex items-center justify-between text-[9px] text-[#9fadbc]">
                    <span>NUC-335</span>
                    <span className="h-3.5 w-3.5 rounded-full bg-[#1f845a]" />
                  </div>
                </div>
                <div className="rounded bg-[#282e33] p-2.5">
                  <p className="text-[10px] leading-snug text-[#dee4ea]">
                    Bump version for new API
                  </p>
                  <span className="mt-1.5 inline-block rounded-[2px] bg-[#6e5dc6] px-1.5 py-0.5 text-[8px] font-bold uppercase">
                    FORMS
                  </span>
                  <div className="mt-2 flex items-center justify-between text-[9px] text-[#9fadbc]">
                    <span>NUC-336</span>
                    <span className="h-3.5 w-3.5 rounded-full bg-[#e56910]" />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="flex h-[340px] flex-col overflow-hidden rounded-xl border-[#ebecf0] bg-white pt-4 px-4 shadow-xs">
            <span className="text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
              PLAN &amp; LAUNCH CAMPAIGNS
            </span>
            <h3 className="mt-1 text-base font-bold leading-snug text-[#172b4d]">
              Marketing
            </h3>
            <div className="mt-6 flex-1 rounded-t-lg border border-b-0 border-[#ebecf0] bg-white text-[10px]">
              <div className="grid grid-cols-2 border-b border-[#ebecf0] px-2.5 py-1.5 font-semibold text-[#626f86]">
                <span>SUN</span>
                <span>MON</span>
              </div>
              <div className="divide-y divide-[#ebecf0]">
                <div className="p-2.5">
                  <div className="flex justify-between text-[#44546f]">
                    <span>27</span>
                    <span>28</span>
                  </div>
                  <div className="mt-1.5 truncate rounded bg-[#dcfff1] px-1.5 py-1 text-[9px] font-medium text-[#1f845a]">
                    FIN-23 workshop with...
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="flex justify-between text-[#44546f]">
                    <span>4</span>
                    <span>5</span>
                  </div>
                  <div className="mt-1.5 truncate rounded bg-[#e9f2ff] px-1.5 py-1 text-[9px] font-medium text-[#0c66e4]">
                    FIN-45 Do something useful
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="flex justify-between text-[#44546f]">
                    <span>11</span>
                    <span>12</span>
                  </div>
                  <div className="mt-1.5 truncate rounded bg-[#f3f0ff] px-1.5 py-1 text-[9px] font-medium text-[#5e4db2]">
                    FIN-56 Design spec kick off
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="flex h-[340px] flex-col overflow-hidden rounded-xl border-[#ebecf0] bg-white pt-4 px-4 shadow-xs">
            <span className="text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
              MANAGE &amp; TRACK REQUEST
            </span>
            <h3 className="mt-1 text-base font-bold leading-snug text-[#172b4d]">
              IT
            </h3>
            <div className="mt-6 flex-1 space-y-2.5 rounded-t-lg border border-b-0 border-[#ebecf0] bg-white p-3">
              <div className="flex items-center gap-1 text-[9px] font-medium text-[#1f845a]">
                <CheckCircle2 className="h-3 w-3" />
                <span>All changes saved</span>
              </div>
              <div className="text-xs font-bold text-[#172b4d]">
                Licensing and billing form
              </div>
              <div className="rounded border border-[#dcdfe4] p-2">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-[#172b4d]">
                  <FileText className="h-3 w-3 text-[#44546f]" />
                  <span>Summary *</span>
                </div>
                <div className="mt-1.5 rounded bg-[#f7f8f9] px-2 py-1 text-[9px] text-[#626f86]">
                  Answer will be written here
                </div>
              </div>
              <div className="rounded border border-[#dcdfe4] p-2">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-[#172b4d]">
                  <Calendar className="h-3 w-3 text-[#44546f]" />
                  <span>Due Date</span>
                </div>
                <div className="mt-1.5 rounded bg-[#f7f8f9] px-2 py-1 text-[9px] text-[#626f86]">
                  Answer will be written here
                </div>
              </div>
            </div>
          </Card>

          <Card className="flex h-[340px] flex-col overflow-hidden rounded-xl border-[#ebecf0] bg-white pt-4 px-4 shadow-xs">
            <span className="text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
              BUILD CREATIVE WORKFLOWS
            </span>
            <h3 className="mt-1 text-base font-bold leading-snug text-[#172b4d]">
              Design
            </h3>
            <div className="mt-6 flex-1 rounded-t-lg border border-b-0 border-[#ebecf0] bg-white p-3">
              <div className="flex items-center gap-2 text-[9px] font-semibold text-[#626f86]">
                <span className="rounded bg-[#f3f0ff] px-1 py-0.5 text-[#5e4db2]">
                  EXP-21
                </span>
                <span className="rounded bg-[#dcfff1] px-1 py-0.5 text-[#1f845a]">
                  EXP-1
                </span>
              </div>
              <div className="mt-2 text-xs font-bold text-[#172b4d]">
                Implement integrations in
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded bg-[#f1f2f4] px-2 py-0.5 text-[9px] font-medium text-[#172b4d]">
                  <Paperclip className="h-2.5 w-2.5" />
                  Attach
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#f1f2f4] px-2 py-0.5 text-[9px] font-medium text-[#172b4d]">
                  <Plus className="h-2.5 w-2.5" />
                  Create subtask
                </span>
              </div>
              <div className="mt-3 rounded border border-[#ebecf0] bg-[#f7f8f9] p-2">
                <div className="text-[9px] font-semibold text-[#44546f]">
                  Figma
                </div>
                <div className="mt-1.5 h-20 rounded bg-white p-2 text-[9px] text-[#626f86]">
                  Design system components
                </div>
              </div>
            </div>
          </Card>

          <Card className="flex h-[340px] flex-col overflow-hidden rounded-xl border-[#ebecf0] bg-white pt-4 px-4 shadow-xs">
            <span className="text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
              CREATE CUSTOM PROCESSES
            </span>
            <h3 className="mt-1 text-base font-bold leading-snug text-[#172b4d]">
              Operations
            </h3>
            <div className="mt-6 flex-1 rounded-t-lg border border-b-0 border-[#ebecf0] bg-white text-[10px]">
              <div className="flex items-center justify-between border-b border-[#ebecf0] px-2.5 py-1.5 font-semibold text-[#626f86]">
                <span>@Assignee</span>
                <span>Due</span>
              </div>
              <div className="divide-y divide-[#ebecf0]">
                {[
                  "Alana Song",
                  "Fraz Peres",
                  "FraAz Peres",
                  "Alana Song",
                  "Fraz Peres",
                  "Alana Song",
                ].map((person, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-2.5 py-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="h-4 w-4 rounded-full bg-[#60c6a8]" />
                      <span className="text-[10px] font-medium text-[#172b4d]">
                        {person}
                      </span>
                    </div>
                    <span className="rounded bg-[#f1f2f4] px-1.5 py-0.5 text-[9px] text-[#44546f]">
                      17 Aug
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
