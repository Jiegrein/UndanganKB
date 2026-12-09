'use client';

import { useEffect, useState } from 'react';
import type { GroupWithMembers } from '@/lib/types';
import { BottomSheet } from './BottomSheet';
import { GroupPicker } from './GroupPicker';
import { ErrorText, SheetButton } from './ui';

interface AssignGroupSheetProps {
  open: boolean;
  onClose: () => void;
  groups: GroupWithMembers[];
  selectedCount: number;
  onAssign: (groupId: number) => Promise<string | null>;
}

/** Bulk-assigns the current selection into an existing group. */
export function AssignGroupSheet({
  open,
  onClose,
  groups,
  selectedCount,
  onAssign,
}: AssignGroupSheetProps) {
  const [error, setError] = useState('');
  // Held so the subtitle does not blink to zero as the selection clears on success.
  const [count, setCount] = useState(selectedCount);

  useEffect(() => {
    if (!open) return;
    setError('');
    setCount(selectedCount);
  }, [open, selectedCount]);

  const assign = async (groupId: number | null) => {
    if (groupId === null) return;
    setError('');
    const failure = await onAssign(groupId);
    if (failure) {
      setError(failure);
      return;
    }
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Pilih Grup"
      subtitle={`${count} tamu dipilih`}
    >
      <div className="space-y-4 pb-2">
        <GroupPicker
          groups={groups}
          value={null}
          onChange={assign}
          allowNone={false}
          label="Grup tujuan"
          emptyHint="Belum ada grup yang cocok dengan pengundang tamu terpilih."
        />
        <ErrorText>{error}</ErrorText>
        <SheetButton variant="neutral" className="w-full" onClick={onClose}>
          Batal
        </SheetButton>
      </div>
    </BottomSheet>
  );
}
