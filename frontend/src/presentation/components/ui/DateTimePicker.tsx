"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from "lucide-react";
import { DayPicker } from "react-day-picker";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface JiraDateTimePickerProps {
  value: string; // "YYYY-MM-DDTHH:mm" hoặc ""
  onChange: (nextValue: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseDateTime(value: string): {
  date: Date | undefined;
  time: string;
} {
  if (!value) return { date: undefined, time: "09:00" };
  const [datePart, timePart] = value.split("T");
  const [y, m, d] = (datePart ?? "").split("-").map(Number);
  if (!y || !m || !d) return { date: undefined, time: "09:00" };

  const date = new Date(y, m - 1, d);
  const time =
    timePart && /^\d{2}:\d{2}$/.test(timePart.slice(0, 5))
      ? timePart.slice(0, 5)
      : "09:00";

  return { date, time };
}

function formatDateTimeValue(date: Date, time: string): string {
  const [hh, mm] = (time || "09:00").split(":");
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}T${pad2(Number(hh) || 0)}:${pad2(Number(mm) || 0)}`;
}

function formatTime12h(time24: string): string {
  const [hStr, mStr] = (time24 || "09:00").split(":");
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${pad2(h12)}:${pad2(m)} ${period}`;
}

function formatDisplayLabel(value: string): string | null {
  const { date, time } = parseDateTime(value);
  if (!date) return null;
  const formattedDate = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return `${formattedDate} · ${formatTime12h(time)}`;
}

const TIME_SLOTS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "17:30",
  "18:00",
];

export function JiraDateTimePicker({
  value,
  onChange,
  placeholder = "Select date & time",
  disabled = false,
  className,
}: JiraDateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);

  const parsed = useMemo(() => parseDateTime(value), [value]);
  const [timeInput, setTimeInput] = useState<string>(parsed.time);
  const [month, setMonth] = useState<Date>(() => parsed.date ?? new Date());

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      const nextParsed = parseDateTime(value);
      setTimeInput(nextParsed.time);
      setMonth(nextParsed.date ?? new Date());
      setTimeMenuOpen(false);
    }
    setOpen(nextOpen);
  };

  const handleSelectDate = (nextDate: Date | undefined) => {
    if (!nextDate) {
      onChange("");
      return;
    }
    setMonth(nextDate);
    onChange(formatDateTimeValue(nextDate, timeInput));
  };

  const handlePickTime = (nextTime: string) => {
    setTimeInput(nextTime);
    setTimeMenuOpen(false);
    const currentDate = parseDateTime(value).date ?? new Date();
    onChange(formatDateTimeValue(currentDate, nextTime));
  };

  const displayLabel = formatDisplayLabel(value);

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "flex h-9 w-full cursor-pointer items-center justify-between rounded-[3px] border border-[#DFE1E6] bg-white px-3 pr-8 text-left text-[13px] transition-colors hover:bg-[#F7F8F9] focus:border-[#2684FF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
              displayLabel ? "text-[#172B4D]" : "text-[#5E6C84]",
              className,
            )}
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#5E6C84]" />
              <span className="truncate">{displayLabel ?? placeholder}</span>
            </span>
          </button>

          {value && !disabled && (
            <button
              type="button"
              aria-label="Clear date and time"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="absolute right-2 cursor-pointer rounded-[2px] p-0.5 text-[#5E6C84] hover:bg-[#EBECF0] hover:text-[#172B4D]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-[300px] rounded-[3px] border border-[#DFE1E6] bg-white p-0 shadow-[0_4px_8px_-2px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)]"
      >
        {/* Calendar */}
        <div className="px-3 pt-3 pb-2">
          <DayPicker
            mode="single"
            month={month}
            onMonthChange={setMonth}
            selected={parsed.date}
            onSelect={handleSelectDate}
            showOutsideDays
            weekStartsOn={0}
            classNames={{
              root: "w-full select-none",
              months: "relative flex flex-col",
              month_caption: "flex h-8 items-center justify-center px-8",
              caption_label: "text-[13px] font-semibold text-[#172B4D]",
              nav: "absolute top-0 right-0 left-0 flex h-8 items-center justify-between px-0.5",
              button_previous:
                "inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[3px] text-[#42526E] hover:bg-[#F1F2F4] hover:text-[#172B4D]",
              button_next:
                "inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[3px] text-[#42526E] hover:bg-[#F1F2F4] hover:text-[#172B4D]",
              month_grid: "mt-1.5 w-full border-collapse",
              weekdays: "grid grid-cols-7",
              weekday:
                "flex h-7 items-center justify-center text-[11px] font-semibold text-[#5E6C84]",
              weeks: "mt-0.5 flex flex-col gap-0.5",
              week: "grid grid-cols-7",
              day: "flex h-8 items-center justify-center p-0",
              day_button:
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[3px] text-[13px] font-normal text-[#172B4D] transition-colors hover:bg-[#EBECF0]",
              outside: "text-[#97A0AF] opacity-70",
              today:
                "font-semibold text-[#0052CC] ring-1 ring-inset ring-[#0052CC]/40",
              selected:
                "!bg-[#0052CC] !font-semibold !text-white hover:!bg-[#0747A6]",
            }}
            components={{
              Chevron: ({ orientation }) =>
                orientation === "left" ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                ),
            }}
          />
        </div>

        {/* Footer kiểu Jira: Time dropdown + Now + Done */}
        <div className="relative flex items-center justify-between gap-2 border-t border-[#EBECF0] bg-[#F7F8F9] px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-[12px] font-medium text-[#5E6C84]">
              Time
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setTimeMenuOpen((v) => !v)}
                className="flex h-8 w-[112px] cursor-pointer items-center justify-between rounded-[3px] border border-[#DFE1E6] bg-white px-2.5 text-[12px] font-medium text-[#172B4D] hover:border-[#B3BAC5] focus:border-[#2684FF] focus:outline-none"
              >
                <span className="truncate">{formatTime12h(timeInput)}</span>
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#5E6C84]" />
              </button>

              {timeMenuOpen && (
                <div className="absolute bottom-full left-0 z-30 mb-1 max-h-44 w-[112px] overflow-y-auto rounded-[3px] border border-[#DFE1E6] bg-white py-1 shadow-lg">
                  {TIME_SLOTS.map((slot) => {
                    const active = slot === timeInput;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => handlePickTime(slot)}
                        className={cn(
                          "flex w-full cursor-pointer items-center px-2.5 py-1.5 text-left text-[12px] hover:bg-[#F4F5F7]",
                          active && "bg-[#E9F2FF] font-semibold text-[#0052CC]",
                        )}
                      >
                        {formatTime12h(slot)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                const now = new Date();
                const nowTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
                setMonth(now);
                setTimeInput(nowTime);
                setTimeMenuOpen(false);
                onChange(formatDateTimeValue(now, nowTime));
              }}
              className="h-8 cursor-pointer rounded-[3px] px-2.5 text-[12px] font-semibold text-[#0052CC] hover:bg-[#E9F2FF]"
            >
              Now
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setTimeMenuOpen(false);
                setOpen(false);
              }}
              className="h-8 cursor-pointer rounded-[3px] bg-[#0052CC] px-3 text-[12px] font-semibold text-white hover:bg-[#0747A6]"
            >
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
