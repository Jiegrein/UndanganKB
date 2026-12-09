'use client';

import { useEffect, useState } from 'react';
import type { SeatResult, TableWithMembers } from '@/lib/types';
import type { SeatTarget } from '@/lib/seating';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { TablePicker } from './TablePicker';
import { ErrorText } from './ui';

interface SeatPickerSheetProps {
  target: SeatTarget | null;
  tables: TableWithMembers[];
  onSeat: (tableId: number, guestIds: number[]) => Promise<SeatResult>;
  onClose: () => void;
}

/**
 * Seat an unseated guest or a whole group in one step: pick a table and it is
 * done. The server still has the final say on capacity, so a refusal from a
 * table that filled up meanwhile is shown instead of closing.
 */
export function SeatPickerSheet({ target, tables, onSeat, onClose }: SeatPickerSheetProps) {
  const shown = useRetained(target);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (target) setError('');
  }, [target]);

  if (!shown) return null;

  const choose = async (tableId: number | null) => {
    if (tableId === null || saving) return;
    setSaving(true);
    const result = await onSeat(tableId, shown.guestIds);
    setSaving(false);
    if (!result.ok) {
      setError(
        `Tidak cukup kursi. Meja terisi ${result.occupied}/${result.capacity}, perlu ${result.incoming} kursi.`
      );
      return;
    }
    onClose();
  };

  return (
    <BottomSheet
      open={target !== null}
      onClose={onClose}
      title={shown.label}
      subtitle={`${shown.guestIds.length > 1 ? `${shown.guestIds.length} undangan · ` : ''}butuh ${shown.pax} kursi`}
    >
      <div className="space-y-3 pb-2">
        <TablePicker
          tables={tables}
          value={shown.tableId}
          needed={shown.pax}
          onChange={choose}
          label="Pilih meja"
          allowUnseat={false}
        />
        <ErrorText>{error}</ErrorText>
      </div>
    </BottomSheet>
  );
}
