import { useEffect, useState } from "react";
import { sportAPI } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { notifyError } from "@/hooks/use-toast";
import { CreatableSelect } from "@/components/ui/CreatableSelect";

interface PickerProps {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  required?: boolean;
  placeholder?: string;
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

/**
 * Picks a group (Dance, Maths, Cricket…). The database field is still called
 * `sport`; every screen shows it as "Group". Only owners can create one.
 */
export function SportPicker(props: PickerProps) {
  const { user } = useAuth();
  const isOwner = user?.role === "super_admin" || user?.role === "hr_manager";
  const { groups } = useGroupOptions();
  return (
    <CreatableSelect
      placeholder="Select group..."
      {...props}
      options={groups}
      addLabel={isOwner ? "+ Add new group" : ""}
      onAdd={async (name) => {
        const r: any = await sportAPI.create({ name });
        return r.data.name;
      }}
    />
  );
}

/** Picks a batch already used by students or the timetable, or adds a new name. */
export function BatchPicker({
  group,
  ...props
}: PickerProps & { group?: string }) {
  const { batches } = useGroupOptions();
  return (
    <CreatableSelect
      placeholder="Select batch..."
      {...props}
      options={[
        ...new Set(
          batches.filter((b) => !group || b.sport === group).map((b) => b.batch),
        ),
      ]}
      addLabel="+ Add new batch"
    />
  );
}
