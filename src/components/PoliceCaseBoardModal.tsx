import React, { useState } from 'react';
import { FileText, Shield, X } from 'lucide-react';
import type { FighterId } from '../engine/types';
import {
  POLICE_CASE_BOARD_ENTRIES,
  POLICE_CASE_BOARD_SUBTITLE,
  POLICE_CASE_BOARD_TITLE,
  type PoliceCaseEntryId,
} from '../exploration/policeCaseBoard';

interface PoliceCaseBoardModalProps {
  activeAvatarId: FighterId;
  activeAvatarName: string;
  activeAvatarColor: string;
  onClose: () => void;
}

export const PoliceCaseBoardModal: React.FC<PoliceCaseBoardModalProps> = ({
  activeAvatarId,
  activeAvatarName,
  activeAvatarColor,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<PoliceCaseEntryId>(
    POLICE_CASE_BOARD_ENTRIES[0].id
  );

  const selectedEntry =
    POLICE_CASE_BOARD_ENTRIES.find((entry) => entry.id === selectedId) ??
    POLICE_CASE_BOARD_ENTRIES[0];

  const reactionText = selectedEntry.characterReactions[activeAvatarId];
  const darkBadgeText =
    activeAvatarId === 'white' ||
    activeAvatarId === 'orange' ||
    activeAvatarId === 'green';

  return (
    <div
      data-testid="police-case-board-modal"
      role="dialog"
      aria-modal="true"
      aria-label={POLICE_CASE_BOARD_TITLE}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#14151C]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14151C] bg-[#1E3A8A] px-5 py-3.5 text-[#FAF6EC]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FAF6EC]/30 bg-[#FACC15] text-[#14151C]">
              <Shield className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <div className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A]">
                {POLICE_CASE_BOARD_SUBTITLE}
              </div>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight sm:text-xl">
                {POLICE_CASE_BOARD_TITLE}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="police-case-board-close-btn"
            onClick={onClose}
            aria-label="Close case board"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-[#FAF6EC]/35 bg-[#14151C] px-3 text-xs font-extrabold text-[#FAF6EC] hover:border-[#FAF6EC] cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
            <span className="rounded bg-[#FAF6EC]/15 px-1.5 py-0.5 font-mono-num text-[10px]">
              ESC
            </span>
          </button>
        </div>

        {/* Corkboard Split Layout */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[minmax(260px,0.95fr)_minmax(0,1.45fr)] md:overflow-hidden">
          {/* Left: Pinned Case Files List */}
          <div
            data-testid="police-case-board-list"
            className="flex flex-col gap-2 overflow-y-auto border-b-2 border-[#14151C] bg-[#EADBC3] p-3.5 md:border-r-2 md:border-b-0"
          >
            <div className="px-1 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#6E4121]">
              Pinned Station Files ({POLICE_CASE_BOARD_ENTRIES.length})
            </div>

            {POLICE_CASE_BOARD_ENTRIES.map((entry) => {
              const isSelected = entry.id === selectedEntry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  data-testid={`police-case-tab-${entry.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(entry.id)}
                  className={`flex flex-col items-start gap-1 rounded-xl border-2 px-3 py-2.5 text-left transition-transform cursor-pointer ${
                    isSelected
                      ? 'border-[#14151C] bg-[#FFFFFF] shadow-[4px_4px_0px_#14151C] -translate-y-0.5'
                      : 'border-[#14151C]/25 bg-[#FAF6EC]/90 hover:border-[#14151C] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-num text-[9.5px] font-extrabold uppercase tracking-wider text-[#FAF6EC]"
                      style={{ backgroundColor: entry.accentColor }}
                    >
                      {entry.caseNumber}
                    </span>
                    <span className="font-mono-num text-[9.5px] font-extrabold uppercase tracking-wider text-[#64748B]">
                      {entry.tag}
                    </span>
                  </div>
                  <div className="font-display text-sm font-extrabold leading-snug text-[#14151C]">
                    {entry.title}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Case Detail & Character Commentary */}
          <div
            data-testid="police-case-board-detail"
            className="flex flex-col justify-between gap-4 overflow-y-auto bg-[#FAF6EC] p-5"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#14151C] px-2.5 py-1 font-mono-num text-[11px] font-extrabold uppercase tracking-wider text-[#FAF6EC]"
                  style={{ backgroundColor: selectedEntry.accentColor }}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{selectedEntry.caseNumber}</span>
                  <span>·</span>
                  <span>{selectedEntry.tag}</span>
                </span>
                <span className="rounded-lg border-2 border-[#14151C]/25 bg-[#E2E8F0] px-2.5 py-1 font-mono-num text-[10.5px] font-extrabold uppercase tracking-wider text-[#1E293B]">
                  {selectedEntry.status}
                </span>
              </div>

              <div>
                <h3
                  data-testid="police-case-detail-title"
                  className="font-display text-xl font-extrabold tracking-tight text-[#14151C] sm:text-2xl"
                >
                  {selectedEntry.title}
                </h3>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-[#334155]">
                  {selectedEntry.summary}
                </p>
              </div>

              <div className="rounded-xl border-2 border-[#14151C]/20 bg-[#FFFFFF] p-4">
                <div className="mb-2 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                  Station Log Notes
                </div>
                <ul className="space-y-2 text-xs font-semibold leading-relaxed text-[#1E293B] sm:text-sm">
                  {selectedEntry.details.map((line, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: selectedEntry.accentColor }}
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Active Playable Character Commentary Card */}
            <div
              data-testid="police-case-character-reaction"
              className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center rounded-md border border-[#14151C] px-2 py-0.5 font-display text-xs font-extrabold"
                  style={{
                    backgroundColor: activeAvatarColor,
                    color: darkBadgeText ? '#14151C' : '#FAF6EC',
                  }}
                >
                  {activeAvatarName}
                </span>
                <span className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                  Looking at the board
                </span>
              </div>
              <p className="mt-2 text-sm font-bold leading-relaxed text-[#14151C]">
                “{reactionText}”
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
