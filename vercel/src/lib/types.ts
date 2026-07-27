export interface Guest {
  id: number;
  name: string;
  pax: number;
  invited_by: string;
  group_id: number | null;
}

export interface Group {
  id: number;
  name: string;
  invited_by: string | null;
  created_at?: string;
}

export interface GroupWithMembers extends Group {
  members: Guest[];
  total_pax: number;
}
