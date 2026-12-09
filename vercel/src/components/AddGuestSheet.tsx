'use client';

import { useEffect, useRef, useState } from 'react';
import type { GroupWithMembers } from '@/lib/types';
import { INVITED_BY_OPTIONS } from '@/lib/guestTree';
import { BottomSheet } from './BottomSheet';
import { GroupPicker } from './GroupPicker';
import { ChipGroup, ErrorText, PaxQuota, SheetButton, TextField } from './ui';

interface AddGuestSheetProps {
  open: boolean;
  onClose: () => void;
  groups: GroupWithMembers[];
  /** Resolves to the refusal reason (the inviter's pax limit), or null once added. */
  onAdd: (name: string, pax: number, invitedBy: string, groupId: number | null) => Promise<string | null>;
  /** Pax the inviter may still add; null when uncapped. */
  remainingPax: (inviter: string) => number | null;
}

/**
 * Replaces the four cramped controls that used to wrap across the top of the
 * page. Picking the inviter narrows the group list, so a guest can be filed
 * into the right group at creation time instead of add → select → group.
 */
export function AddGuestSheet({ open, onClose, groups, onAdd, remainingPax }: AddGuestSheetProps) {
  const [name, setName] = useState('');
  const [pax, setPax] = useState<number | ''>('');
  const [invitedBy, setInvitedBy] = useState(INVITED_BY_OPTIONS[0]);
  const [groupId, setGroupId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const availableGroups = groups.filter(g => g.invited_by === invitedBy);

  useEffect(() => {
    if (open) {
      setError('');
      setName('');
      setPax('');
      setGroupId(null);
    }
  }, [open]);

  const changeInviter = (next: string) => {
    setInvitedBy(next);
    // A group belongs to exactly one inviter, so the previous pick may no longer apply.
    setGroupId(current =>
      current !== null && groups.find(g => g.id === current)?.invited_by === next ? current : null
    );
  };

  const finalPax = pax === '' || pax < 1 ? 1 : pax;

  const submit = async (keepOpen: boolean) => {
    if (!name.trim()) {
      setError('Nama tamu belum diisi.');
      return;
    }
    setSaving(true);
    setError('');
    const refused = await onAdd(name.trim(), finalPax, invitedBy, groupId);
    setSaving(false);
    if (refused) {
      setError(refused);
      return;
    }

    if (keepOpen) {
      setName('');
      setPax('');
      nameRef.current?.focus();
    } else {
      onClose();
    }
  };

  const targetGroupName = groups.find(g => g.id === groupId)?.name;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Tambah Tamu"
      subtitle={
        targetGroupName ? `Masuk ke grup ${targetGroupName}` : 'Tanpa grup — bisa dikelompokkan nanti'
      }
    >
      <div className="space-y-4 pb-2">
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <TextField
              ref={nameRef}
              label="Nama"
              placeholder="Nama tamu"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit(false)}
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
              onKeyDown={e => e.key === 'Enter' && submit(false)}
            />
          </div>
        </div>

        <ChipGroup
          label="Diundang oleh"
          value={invitedBy}
          onChange={changeInviter}
          options={INVITED_BY_OPTIONS.map(opt => ({ value: opt, label: opt }))}
        />

        <PaxQuota inviter={invitedBy} remaining={remainingPax(invitedBy)} pax={finalPax} />

        <GroupPicker
          groups={availableGroups}
          value={groupId}
          onChange={setGroupId}
          emptyHint={`${invitedBy} belum punya grup. Tamu akan masuk ke Tamu lainnya.`}
        />

        <ErrorText>{error}</ErrorText>

        <div className="flex gap-2 pt-1">
          <SheetButton variant="primary" className="flex-1" onClick={() => submit(false)} disabled={saving}>
            Tambah
          </SheetButton>
          <SheetButton variant="secondary" className="flex-1" onClick={() => submit(true)} disabled={saving}>
            Tambah lagi
          </SheetButton>
        </div>
      </div>
    </BottomSheet>
  );
}
