'use client';

import { useEffect, useState } from 'react';
import type { GroupWithMembers, Guest } from '@/lib/types';
import { INVITED_BY_OPTIONS } from '@/lib/guestTree';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { GroupPicker } from './GroupPicker';
import { MoveIcon, PencilIcon, TrashIcon } from './icons';
import { ChipGroup, ConfirmAction, ErrorText, SheetAction, SheetButton, TextField } from './ui';

interface GuestActionSheetProps {
  guest: Guest | null;
  groups: GroupWithMembers[];
  onClose: () => void;
  onUpdate: (id: number, name: string, pax: number, invitedBy: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onAddToGroup: (groupId: number, guestIds: number[]) => Promise<string | null>;
  onRemoveFromGroup: (guestId: number) => Promise<void>;
}

type View = 'menu' | 'edit' | 'move';

/** Everything you can do to a guest, reachable by tapping their row. */
export function GuestActionSheet({
  guest,
  groups,
  onClose,
  onUpdate,
  onDelete,
  onAddToGroup,
  onRemoveFromGroup,
}: GuestActionSheetProps) {
  const shown = useRetained(guest);
  const [view, setView] = useState<View>('menu');
  const [name, setName] = useState('');
  const [pax, setPax] = useState<number | ''>('');
  const [invitedBy, setInvitedBy] = useState(INVITED_BY_OPTIONS[0]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!guest) return;
    setView('menu');
    setError('');
    setName(guest.name);
    setPax(guest.pax);
    setInvitedBy(guest.invited_by);
  }, [guest]);

  if (!shown) return null;

  const currentGroup = groups.find(g => g.id === shown.group_id);
  const eligibleGroups = groups.filter(g => g.invited_by === shown.invited_by);
  const inviterChanged = invitedBy !== shown.invited_by;

  const save = async () => {
    if (!name.trim()) {
      setError('Nama tamu belum diisi.');
      return;
    }
    await onUpdate(shown.id, name.trim(), pax === '' || pax < 1 ? 1 : pax, invitedBy);
    // A group holds one inviter only, so a changed inviter has to leave the group.
    if (inviterChanged && shown.group_id !== null) {
      await onRemoveFromGroup(shown.id);
    }
    onClose();
  };

  const move = async (groupId: number | null) => {
    setError('');
    if (groupId === null) {
      if (shown.group_id !== null) await onRemoveFromGroup(shown.id);
      onClose();
      return;
    }
    const failure = await onAddToGroup(groupId, [shown.id]);
    if (failure) {
      setError(failure);
      return;
    }
    onClose();
  };

  return (
    <BottomSheet
      open={guest !== null}
      onClose={onClose}
      title={shown.name}
      subtitle={`${shown.pax} pax · ${shown.invited_by}${currentGroup ? ` · ${currentGroup.name}` : ''}`}
    >
      {view === 'menu' && (
        <div className="space-y-0.5 pb-2">
          <SheetAction
            icon={<PencilIcon className="h-5 w-5" />}
            label="Ubah data"
            hint="Nama, jumlah pax, pengundang"
            onClick={() => setView('edit')}
          />
          <SheetAction
            icon={<MoveIcon className="h-5 w-5" />}
            label={currentGroup ? 'Pindah grup' : 'Masukkan ke grup'}
            hint={currentGroup ? `Sekarang di ${currentGroup.name}` : 'Belum punya grup'}
            onClick={() => setView('move')}
          />
          <ConfirmAction
            icon={<TrashIcon className="h-5 w-5" />}
            label="Hapus tamu"
            confirmLabel="Ya, hapus"
            hint="Tidak bisa dibatalkan"
            onConfirm={async () => {
              await onDelete(shown.id);
              onClose();
            }}
          />
        </div>
      )}

      {view === 'edit' && (
        <div className="space-y-4 pb-2">
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <TextField
                label="Nama"
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && save()}
                autoFocus
              />
            </div>
            <div className="w-20 flex-shrink-0">
              <TextField
                label="Pax"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="1"
                value={pax}
                onChange={e => {
                  const parsed = parseInt(e.target.value, 10);
                  setPax(e.target.value === '' || isNaN(parsed) ? '' : parsed);
                }}
                onKeyDown={e => e.key === 'Enter' && save()}
              />
            </div>
          </div>

          <ChipGroup
            label="Diundang oleh"
            value={invitedBy}
            onChange={setInvitedBy}
            options={INVITED_BY_OPTIONS.map(opt => ({ value: opt, label: opt }))}
          />

          {inviterChanged && currentGroup && (
            <p className="text-xs text-amber-400">
              Mengubah pengundang akan mengeluarkan tamu dari grup {currentGroup.name}.
            </p>
          )}

          <ErrorText>{error}</ErrorText>

          <div className="flex gap-2">
            <SheetButton variant="primary" className="flex-1" onClick={save}>
              Simpan
            </SheetButton>
            <SheetButton variant="neutral" className="flex-1" onClick={() => setView('menu')}>
              Batal
            </SheetButton>
          </div>
        </div>
      )}

      {view === 'move' && (
        <div className="space-y-4 pb-2">
          <GroupPicker
            groups={eligibleGroups}
            value={shown.group_id}
            onChange={move}
            label={`Grup milik ${shown.invited_by}`}
            emptyHint={`${shown.invited_by} belum punya grup. Buat grup lewat mode Pilih.`}
          />
          <ErrorText>{error}</ErrorText>
          <SheetButton variant="neutral" className="w-full" onClick={() => setView('menu')}>
            Batal
          </SheetButton>
        </div>
      )}
    </BottomSheet>
  );
}
