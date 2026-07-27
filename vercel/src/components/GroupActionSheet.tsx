'use client';

import { useEffect, useState } from 'react';
import type { GroupWithMembers } from '@/lib/types';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { PencilIcon, TrashIcon } from './icons';
import { ConfirmAction, ErrorText, SheetAction, SheetButton, TextField } from './ui';

interface GroupActionSheetProps {
  group: GroupWithMembers | null;
  onClose: () => void;
  onRename: (id: number, name: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function GroupActionSheet({ group, onClose, onRename, onDelete }: GroupActionSheetProps) {
  const shown = useRetained(group);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!group) return;
    setRenaming(false);
    setError('');
    setName(group.name);
  }, [group]);

  if (!shown) return null;

  const save = async () => {
    if (!name.trim()) {
      setError('Nama grup belum diisi.');
      return;
    }
    await onRename(shown.id, name.trim());
    onClose();
  };

  return (
    <BottomSheet
      open={group !== null}
      onClose={onClose}
      title={shown.name}
      subtitle={`${shown.members.length} tamu · ${shown.total_pax} pax${
        shown.invited_by ? ` · ${shown.invited_by}` : ''
      }`}
    >
      {renaming ? (
        <div className="space-y-4 pb-2">
          <TextField
            label="Nama grup"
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
            label="Ubah nama grup"
            onClick={() => setRenaming(true)}
          />
          <ConfirmAction
            icon={<TrashIcon className="h-5 w-5" />}
            label="Hapus grup"
            confirmLabel="Ya, hapus grup"
            hint={`${shown.members.length} tamu tetap ada, pindah ke Tamu lainnya`}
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
