import { SportPicker, useGroupOptions } from "@/components/SportPicker";
import { CreatableSelect } from "@/components/ui/CreatableSelect";
import { activityCategories } from "@/config/eventTypeConfig";

interface ActivityPickerProps {
  value: string;
  onChange: (activity: string) => void;
  activityCategory: string | null;
  required?: boolean;
}

// Competitions ("sports" category) only accept students of the chosen group,
// so they pick a real group. Other events may use any activity name.
export function ActivityPicker({
  value,
  onChange,
  activityCategory,
  required,
}: ActivityPickerProps) {
  const { groups } = useGroupOptions();
  const suggestions = Object.values(activityCategories)
    .flatMap((c) => c.activities as readonly string[])
    .filter((a) => a !== "Custom");

  return (
    <div>
      <label className="block text-xs font-bold uppercase mb-1">
        Group / Activity{required ? " *" : ""}
      </label>
      {activityCategory === "sports" ? (
        <SportPicker value={value} onChange={onChange} required={required} />
      ) : (
        <CreatableSelect
          value={value}
          onChange={onChange}
          required={required}
          options={[...new Set([...groups, ...suggestions])]}
          placeholder="Select activity..."
          addLabel="+ Other activity"
        />
      )}
    </div>
  );
}
