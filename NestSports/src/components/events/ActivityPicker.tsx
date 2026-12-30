import React from 'react';
import { PickerField } from '../ui';
import { GroupPicker, useGroupOptions } from '../GroupPickers';
import {
  activityCategories,
  ActivityCategoryKey,
} from '../../config/eventTypeConfig';

const SUGGESTIONS = Object.values(activityCategories)
  .flatMap(c => c.activities as readonly string[])
  .filter(a => a !== 'Custom');

// Competitions ("sports" category) only accept students of the chosen group,
// so they pick a real group. Other events may use any activity name.
export default function ActivityPicker({
  activityCategory,
  value,
  onChange,
}: {
  activityCategory: ActivityCategoryKey | string | null;
  value: string;
  onChange: (v: string) => void;
}) {
  const { groups } = useGroupOptions();
  if (activityCategory === 'sports') {
    return (
      <GroupPicker
        label="Group / Activity"
        value={value}
        onChange={onChange}
        required
      />
    );
  }
  return (
    <PickerField
      label="Group / Activity"
      value={value}
      onChange={onChange}
      options={[...new Set([...groups, ...SUGGESTIONS])]}
      onAdd={async name => name}
      required
    />
  );
}
