"use client";

import React from "react";
import { DocumentItem } from "@/types/dashboard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  ClockIcon,
  DownloadIcon,
  EyeIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

export interface DocumentCardProps {
  document: DocumentItem;
  onRead: (doc: DocumentItem) => void;
  onExport: (doc: DocumentItem) => void;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({
  document,
  onRead,
  onExport,
}) => {
  return (
    <article
      className="group relative flex flex-col justify-between rounded-2xl border border-[#C6A36A]/20 bg-[#241D30]/80 p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#C6A36A]/50 hover:bg-[#2C2238] hover:shadow-xl hover:shadow-black/60 glow-plum"
    >
      <div>
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <Badge variant="gold" size="sm" icon={<SparklesIcon size={12} />}>
            {document.modeName} • {document.category}
          </Badge>

          {document.isDemoSample && (
            <Badge variant="muted" size="sm">
              Demo Data
            </Badge>
          )}
        </div>

        {/* Title */}
        <h3 className="font-serif text-xl font-normal text-[#F1E7D2] group-hover:text-[#DFC08A] transition-colors leading-snug">
          {document.title}
        </h3>

        {/* Metadata */}
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#F1E7D2]/50 font-mono">
          <span className="flex items-center gap-1">
            <ClockIcon size={13} className="text-[#C6A36A]" />
            <span>{document.durationFormatted || "N/A"}</span>
          </span>
          <span>•</span>
          <span>{document.wordCount.toLocaleString()} words</span>
          <span>•</span>
          <span>{document.createdAt}</span>
        </div>

        {/* Excerpt */}
        <p className="mt-3.5 text-sm leading-relaxed text-[#F1E7D2]/70 line-clamp-3">
          {document.excerpt}
        </p>
      </div>

      {/* Card Footer Actions */}
      <div className="mt-5 pt-4 border-t border-[#C6A36A]/15 flex items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<EyeIcon size={14} />}
          onClick={() => onRead(document)}
        >
          Read Chronicle
        </Button>

        <Button
          variant="ghost"
          size="sm"
          leftIcon={<DownloadIcon size={14} />}
          onClick={() => onExport(document)}
          className="text-[#F1E7D2]/60 hover:text-[#C6A36A]"
        >
          Export
        </Button>
      </div>
    </article>
  );
};

