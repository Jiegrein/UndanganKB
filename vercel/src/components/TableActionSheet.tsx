'use client';

import { useEffect, useState } from 'react';
import type { TableWithMembers } from '@/lib/types';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { MoveIcon, PencilIcon, TrashIcon } from './icons';
import { ConfirmAction, ErrorText, SheetAction, SheetButton, TextField } from './ui';

interface TableActionSheetProps {
  table: TableWithMembers | null;
  onClose: () => void;
  onRename: (id: number, name: string) => Promise<void>;
  onClear: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function TableActionSheet({
  table,
  onClose,
  onRename,
  onClear,
  onDelete,
}: TableActionSheetProps) {
  const shown = useRetained(table);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!table) return;
    setRenaming(false);
    setError('');
    setName(table.name);
  }, [table]);

  if (!shown) return null;

  const save = async () => {
    if (!name.trim()) {
      setError('Nama meja belum diisi.');
      return;
    }
    await onRename(shown.id, name.trim());
    onClose();
  };

  return (
    <BottomSheet
      open={table !== null}
      onClose={onClose}
      title={shown.name}
      subtitle={`${shown.members.length} undangan · ${shown.occupied}/${shown.capacity} pax · sisa ${shown.remaining} kursi`}
    >
      {renaming ? (
        <div className="space-y-4 pb-2">
          <TextField
            label="Nama meja"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && save()}
            autoFocus
          />
          <ErrorText>{error}</ErrorText>
          <div className="flex gap-2">
            <SheetButton variant="primary" className="flex-1" onClick={save}>
              Simpan
            </SheetButton>
            <SheetButton variant="neutral" className="flex-1" onClick={() => setRenaming(false)}>
              Batal
            </SheetButton>
          </div>
        </div>
      ) : (
        <div className="space-y-0.5 pb-2">
          <SheetAction
            icon={<PencilIcon className="h-5 w-5" />}
            label="Ubah nama meja"
            hint="Misal: VIP, Keluarga"
            onClick={() => setRenaming(true)}
          />
          {shown.members.length > 0 && (
            <ConfirmAction
              icon={<MoveIcon className="h-5 w-5" />}
              label="Kosongkan meja"
              confirmLabel="Ya, kosongkan"
              hint={`${shown.members.length} undangan kembali ke daftar belum duduk`}
              onConfirm={async () => {
                await onClear(shown.id);
                onClose();
              }}
            />
          )}
          <ConfirmAction
            icon={<TrashIcon className="h-5 w-5" />}
            label="Hapus meja"
            confirmLabel="Ya, hapus meja"
            hint="Tamunya tetap ada, hanya kehilangan meja"
            onConfirm={async () => {
              await onDelete(shown.id);
              onClose();
            }}
          />
        </div>
      )}
    </BottomSheet>
  );
}
