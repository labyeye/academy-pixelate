import React, { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { PickerField } from './ui';
import { sportAPI } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { notifyError } from '../utils/notifyError';

interface PickerProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  icon?: LucideIcon;
}

interface GroupOptions {
  groups: string[];
  batches: { sport?: string; batch: string }[];
}

export function useGroupOptions() {
  const [data, setData] = useState<GroupOptions>({ groups: [], batches: [] });
  useEffect(() => {
    sportAPI
      .options()
      .then((r: any) => setData(r.data))
      .catch(notifyError);
  }, []);
  return data;
}

// Picks a group (Dance, Maths, Cricket…). The database field is still called
// `sport`; every screen shows it as "Group". Only owners can create one.
export function GroupPicker({ label = 'Group', ...props }: PickerProps) {
  const { user } = useAuth();
  const isOwner = user?.role === 'super_admin' || user?.role === 'hr_manager';
  const { groups } = useGroupOptions();
  return (
    <PickerField
      {...props}
      label={label}
      options={groups}
      placeholder="Select group"
      onAdd={
        isOwner
          ? async name => {
              const r: any = await sportAPI.create({ name });
              return r.data.name;
            }
          : undefined
      }
    />
  );
}

// Picks a batch already used by students or the timetable, or adds a new name.
export function BatchPicker({
  label = 'Batch',
  group,
  ...props
}: PickerProps & { group?: string }) {
  const { batches } = useGroupOptions();
  return (
    <PickerField
      {...props}
      label={label}
      options={[
        ...new Set(
          batches.filter(b => !group || b.sport === group).map(b => b.batch),
        ),
      ]}
      placeholder="Select batch"
      onAdd={async name => name}
    />
  );
}
