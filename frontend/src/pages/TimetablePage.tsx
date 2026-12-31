// Batch timetable: owners add weekly slots per (sport, batch); staff see all;
// parents see only their children's batches (filtered server-side).
import { CreatableSelect } from "@/components/ui/CreatableSelect";
import { BatchPicker, SportPicker } from "@/components/SportPicker";
import { useState, useEffect, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { coachingAPI, facilityAPI } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { notifyError } from "@/hooks/use-toast";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { ContentSkeleton } from "@/components/ui/content-skeleton";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const input =
  "border-2 border-black px-3 py-2 text-sm font-medium bg-white outline-none";

export default function TimetablePage() {
  const { user } = useAuth();
  const canEdit = user?.role === "super_admin" || user?.role === "hr_manager";
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({
    sport: "",
    batch: "",
    startTime: "17:00",
    endTime: "18:00",
    venue: "",
  });
  const [days, setDays] = useState<number[]>([]);
  const [venues, setVenues] = useState<string[]>([]);
  useEffect(() => {
    if (!canEdit) return;
    facilityAPI
      .getAll({ limit: "200" })
      .then((r: any) => setVenues(r.data.map((x: any) => x.name)))
      .catch(notifyError);
  }, [canEdit]);

  const load = useCallback(
    () =>
      coachingAPI
        .schedules()
        .then((r: any) => setSlots(r.data || []))
        .catch(notifyError)
        .finally(() => setLoading(false)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await coachingAPI.createSchedule({ ...f, days });
      setDays([]);
      await load();
    } catch (err) {
      notifyError(err);
    }
  };
  const remove = (id: string) =>
    coachingAPI.deleteSchedule(id).then(load).catch(notifyError);

  return (
    <AppLayout title="Timetable">
      <h1 className="font-display font-bold text-2xl text-black mb-1">
        Batch Timetable
      </h1>
      <p className="text-sm text-muted-foreground mb-4">
        Weekly class slots for each batch.
      </p>

      {canEdit && (
        <form
          onSubmit={add}
          className="border-2 border-black p-3 mb-4 flex flex-wrap gap-2 items-end"
        >
          <SportPicker
            required
            value={f.sport}
            onChange={(sport) => setF({ ...f, sport })}
            className={input}
          />
          <BatchPicker
            required
            group={f.sport}
            value={f.batch}
            onChange={(batch) => setF({ ...f, batch })}
            className={input}
          />
          <input
            type="time"
            required
            value={f.startTime}
            onChange={(e) => setF({ ...f, startTime: e.target.value })}
            className={input}
          />
          <input
            type="time"
            required
            value={f.endTime}
            onChange={(e) => setF({ ...f, endTime: e.target.value })}
            className={input}
          />
          <CreatableSelect
            placeholder="Venue"
            options={venues}
            value={f.venue}
            onChange={(venue) => setF({ ...f, venue })}
            addLabel="+ Other venue"
            className={input}
          />
          <div className="flex gap-1">
            {DAYS.map((d, i) => (
              <button
                type="button"
                key={d}
                onClick={() =>
                  setDays(
                    days.includes(i)
                      ? days.filter((x) => x !== i)
                      : [...days, i],
                  )
                }
                className={`border-2 border-black px-2 py-1 text-xs font-bold ${days.includes(i) ? "bg-[#A3E635]" : "bg-white"}`}
              >
                {d}
              </button>
            ))}
          </div>
          <button
            disabled={!days.length}
            className="border-2 border-black bg-[#A3E635] px-3 py-2 text-sm font-bold flex items-center gap-1 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Add slot
          </button>
        </form>
      )}

      {loading ? (
        <ContentSkeleton rows={3} />
      ) : slots.length === 0 ? (
        <p className="text-sm text-muted-foreground">No timetable yet.</p>
      ) : (
        <div className="grid gap-2">
          {slots.map((s) => (
            <div
              key={s._id}
              className="border-2 border-black p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <CalendarDays className="w-5 h-5 text-[#024BAB]" />
                <div>
                  <p className="font-bold">
                    {s.sport} · {s.batch}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {s.days.map((d: number) => DAYS[d]).join(", ")} ·{" "}
                    {s.startTime}–{s.endTime}
                    {s.venue ? ` · ${s.venue}` : ""}
                    {s.coach
                      ? ` · Instructor ${s.coach.firstName} ${s.coach.lastName}`
                      : ""}
                  </p>
                </div>
              </div>
              {canEdit && (
                <button onClick={() => remove(s._id)} aria-label="Delete slot">
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
