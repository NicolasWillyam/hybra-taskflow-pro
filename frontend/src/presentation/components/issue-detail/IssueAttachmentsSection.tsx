"use client";

import React, { useState } from "react";
import { Download, FileText, Maximize2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { IssueAttachmentItem } from "./issue-detail.types";

interface IssueAttachmentsSectionProps {
  attachments: IssueAttachmentItem[];
  onRemove: (id: string) => void;
}

export function IssueAttachmentsSection({
  attachments,
  onRemove,
}: IssueAttachmentsSectionProps) {
  const [previewItem, setPreviewItem] = useState<IssueAttachmentItem | null>(
    null,
  );

  if (attachments.length === 0) return null;

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between px-1.5">
        <h3 className="text-[13px] font-semibold text-[#172B4D]">
          Attachments ({attachments.length})
        </h3>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-3 px-1.5 sm:grid-cols-3">
        {attachments.map((att) => {
          const isImage =
            att.isImage ??
            (att.mimeType?.startsWith("image/") ||
              /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(att.name));

          return (
            <div
              key={att.id}
              className="group relative overflow-hidden rounded-[4px] border border-[#DFE1E6] bg-[#F7F8F9]"
            >
              {isImage ? (
                <button
                  type="button"
                  onClick={() => setPreviewItem(att)}
                  className="relative block h-28 w-full cursor-pointer overflow-hidden bg-[#EBECF0]"
                >
                  <img
                    src={att.url}
                    alt={att.name}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#172B4D]/75 text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </button>
              ) : (
                <div className="flex h-28 flex-col items-center justify-center gap-1.5 bg-[#F4F5F7] px-2 text-center">
                  <FileText className="h-6 w-6 text-[#5E6C84]" />
                  <span className="line-clamp-1 text-[11px] font-medium text-[#42526E]">
                    {att.mimeType || "FILE"}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-1.5 border-t border-[#EBECF0] bg-white px-2.5 py-1.5">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-[#172B4D]">
                    {att.name}
                  </p>
                  <p className="text-[10px] text-[#5E6C84]">
                    {att.sizeLabel} · {att.uploadedAgo}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <a
                    href={att.url}
                    download={att.name}
                    className="rounded-[3px] p-1 text-[#5E6C84] hover:bg-[#F1F2F4] hover:text-[#172B4D]"
                    title="Download"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemove(att.id)}
                    className="rounded-[3px] p-1 text-[#5E6C84] hover:bg-[#FFEBE6] hover:text-[#BF2600]"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => !open && setPreviewItem(null)}
      >
        <DialogContent
          showCloseButton={false}
          className="max-w-4xl border border-[#DFE1E6] bg-[#172B4D] p-0 text-white"
        >
          {previewItem && (
            <>
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <DialogTitle className="truncate text-sm font-medium text-white">
                  {previewItem.name}
                </DialogTitle>
                <div className="flex items-center gap-1">
                  <a
                    href={previewItem.url}
                    download={previewItem.name}
                    className="rounded-[3px] p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setPreviewItem(null)}
                    className="text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex max-h-[75vh] items-center justify-center bg-[#091E42] p-4">
                <img
                  src={previewItem.url}
                  alt={previewItem.name}
                  className="max-h-[70vh] w-auto rounded-[3px] object-contain"
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
