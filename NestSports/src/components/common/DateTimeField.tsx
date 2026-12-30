// The app's only date/time picker. Values stay plain strings, "YYYY-MM-DD" and
// 24h "HH:mm", which is what the API and every form already use.

import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Modal from './Modal';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  LucideIcon,
} from 'lucide-react-native';
import { colors, FONT } from '../../theme/colors';
import {
  formatHm,
  monthWeeks,
  parseHm,
  parseYmd,
  toHm,
  toYmd,
  todayYmd,
} from '../../utils/date';

type Mode = 'date' | 'time';

const MONTHS =
  'January February March April May June July August September October November December'.split(
    ' ',
  );
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const YEARS = Array.from({ length: 151 }, (_, i) => 1950 + i);
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ROW = 44;
const LIST_HEIGHT = ROW * 5;

// A scrolling list of numbers, opened at the selected one.
function NumberList({
  data,
  value,
  onPick,
  pad,
  name,
}: {
  data: number[];
  value: number;
  onPick: (n: number) => void;
  pad?: boolean;
  name: string;
}) {
  // Two rows above the selected one, but never past the end of the list.
  const start = Math.min(
    Math.max(0, data.indexOf(value) - 2),
    Math.max(0, data.length - 5),
  );
  return (
    <FlatList
      data={data}
      extraData={value}
      keyExtractor={String}
      style={s.list}
      showsVerticalScrollIndicator={false}
      initialScrollIndex={start}
      getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
      renderItem={({ item }) => (
        <TouchableOpacity
          onPress={() => onPick(item)}
          style={[s.listRow, item === value && s.selected]}
          accessibilityRole="button"
          accessibilityLabel={`${name} ${item}`}
          accessibilityState={{ selected: item === value }}
        >
          <Text style={[s.listText, item === value && s.selectedText]}>
            {pad ? String(item).padStart(2, '0') : item}
          </Text>
        </TouchableOpacity>
      )}
    />
  );
}

function DateBody({
  value,
  onPick,
}: {
  value: string;
  onPick: (v: string) => void;
}) {
  const [view, setView] = useState(() => {
    const d = parseYmd(value) || new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [pickYear, setPickYear] = useState(false);
  const selected = parseYmd(value);
  const selectedYmd = selected ? toYmd(selected) : '';
  const today = todayYmd();

  const step = (n: number) => {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <View>
      <View style={s.monthRow}>
        <TouchableOpacity
          onPress={() => step(-1)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
        >
          <ChevronLeft size={22} color={colors.black} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setPickYear(v => !v)}
          style={s.monthBtn}
          accessibilityRole="button"
          accessibilityLabel="Change year"
        >
          <Text style={s.monthText}>
            {MONTHS[view.m]} {view.y}
          </Text>
          <ChevronDown size={16} color={colors.black} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => step(1)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Next month"
        >
          <ChevronRight size={22} color={colors.black} />
        </TouchableOpacity>
      </View>

      {pickYear ? (
        <View style={s.lists}>
          <NumberList
            name="Year"
            data={YEARS}
            value={view.y}
            onPick={y => {
              setView(v => ({ ...v, y }));
              setPickYear(false);
            }}
          />
        </View>
      ) : (
        <View>
          <View style={s.week}>
            {WEEKDAYS.map((w, i) => (
              <View key={i} style={s.cell}>
                <Text style={s.weekday}>{w}</Text>
              </View>
            ))}
          </View>
          {monthWeeks(view.y, view.m).map((week, wi) => (
            <View key={wi} style={s.week}>
              {week.map((day, i) => {
                if (!day) return <View key={i} style={s.cell} />;
                const ymd = toYmd(new Date(view.y, view.m, day));
                const on = ymd === selectedYmd;
                return (
                  <TouchableOpacity
                    key={i}
                    style={s.cell}
                    onPress={() => onPick(ymd)}
                    accessibilityRole="button"
                    accessibilityLabel={`${day} ${MONTHS[view.m]} ${view.y}`}
                    accessibilityState={{ selected: on }}
                  >
                    <View
                      style={[
                        s.day,
                        ymd === today && s.today,
                        on && s.selected,
                      ]}
                    >
                      <Text style={[s.listText, on && s.selectedText]}>
                        {day}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function TimeBody({
  value,
  onPick,
}: {
  value: string;
  onPick: (v: string) => void;
}) {
  const [t, setT] = useState(() => parseHm(value) || { h: 9, m: 0 });
  const pm = t.h >= 12;
  return (
    <View>
      <View style={s.lists}>
        <NumberList
          name="Hour"
          data={HOURS}
          value={t.h % 12 || 12}
          onPick={h => setT({ ...t, h: (h % 12) + (pm ? 12 : 0) })}
        />
        <NumberList
          name="Minute"
          data={MINUTES}
          pad
          value={t.m}
          onPick={m => setT({ ...t, m })}
        />
        <View style={s.ampm}>
          {(['AM', 'PM'] as const).map(x => {
            const on = pm === (x === 'PM');
            return (
              <TouchableOpacity
                key={x}
                onPress={() =>
                  setT({ ...t, h: (t.h % 12) + (x === 'PM' ? 12 : 0) })
                }
                style={[s.listRow, s.ampmBtn, on && s.selected]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[s.listText, on && s.selectedText]}>{x}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <TouchableOpacity
        style={s.done}
        onPress={() => onPick(toHm(t.h, t.m))}
        accessibilityRole="button"
      >
        <Text style={s.doneText}>Set {formatHm(toHm(t.h, t.m))}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function DateTimePickerModal({
  visible,
  title,
  mode = 'date',
  value,
  onPick,
  onClose,
  onClear,
}: {
  visible: boolean;
  title: string;
  mode?: Mode;
  value: string;
  onPick: (v: string) => void;
  onClose: () => void;
  onClear?: () => void;
}) {
  const Body = mode === 'date' ? DateBody : TimeBody;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={s.backdrop} onPress={onClose}>
        {/* Swallows taps so only the area outside the card closes it. */}
        <Pressable style={s.card} onPress={() => {}}>
          <Text style={s.title}>{title}</Text>
          <Body value={value} onPick={onPick} />
          <View style={s.footer}>
            {onClear ? (
              <TouchableOpacity onPress={onClear} hitSlop={10}>
                <Text style={[s.link, { color: colors.red }]}>Clear</Text>
              </TouchableOpacity>
            ) : (
              <View />
            )}
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Text style={s.link}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function DateTimeField({
  label,
  value,
  onChangeText,
  mode = 'date',
  required,
  icon: Icon,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  mode?: Mode;
  required?: boolean;
  icon?: LucideIcon;
}) {
  const [open, setOpen] = useState(false);
  const date = mode === 'date' ? parseYmd(value) : null;
  const shown =
    mode === 'time'
      ? formatHm(value)
      : date
      ? `${date.getDate()} ${MONTHS[date.getMonth()].slice(
          0,
          3,
        )} ${date.getFullYear()}`
      : '';
  const Trailing = mode === 'date' ? Calendar : Clock;
  const set = (v: string) => {
    onChangeText(v);
    setOpen(false);
  };

  return (
    <View style={{ marginBottom: 14 }}>
      <View style={s.labelRow}>
        {Icon ? <Icon size={13} color={colors.blue} strokeWidth={2.5} /> : null}
        <Text style={s.label}>
          {label}
          {required ? ' *' : ''}
        </Text>
      </View>
      <TouchableOpacity
        style={s.input}
        activeOpacity={0.7}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${shown || 'not set'}`}
      >
        <Text
          style={[s.inputText, !shown && { color: colors.muted }]}
          numberOfLines={1}
        >
          {shown || (mode === 'date' ? 'Select date' : 'Select time')}
        </Text>
        <Trailing size={16} color={colors.muted} strokeWidth={2.5} />
      </TouchableOpacity>
      <DateTimePickerModal
        visible={open}
        title={label}
        mode={mode}
        value={value}
        onPick={set}
        onClose={() => setOpen(false)}
        onClear={!required && shown ? () => set('') : undefined}
      />
    </View>
  );
}

const s = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  label: {
    fontFamily: FONT.bold,
    fontSize: 11,
    color: colors.black,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 46,
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputText: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 14,
    color: colors.black,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#00000066',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderColor: colors.black,
    borderRadius: 10,
    padding: 16,
  },
  title: {
    fontFamily: FONT.bold,
    fontSize: 16,
    color: colors.black,
    marginBottom: 12,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  monthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  monthText: { fontFamily: FONT.bold, fontSize: 15, color: colors.black },
  week: { flexDirection: 'row' },
  cell: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: { fontFamily: FONT.medium, fontSize: 12, color: colors.muted },
  day: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { borderWidth: 2, borderColor: colors.blue },
  selected: { backgroundColor: colors.blue },
  selectedText: { color: colors.white },
  lists: { flexDirection: 'row', gap: 8, height: LIST_HEIGHT },
  list: { flex: 1 },
  listRow: {
    height: ROW,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listText: { fontFamily: FONT.medium, fontSize: 15, color: colors.black },
  ampm: { flex: 1, justifyContent: 'center', gap: 8 },
  ampmBtn: { borderWidth: 2, borderColor: colors.black },
  done: {
    marginTop: 12,
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderColor: colors.black,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: FONT.bold, fontSize: 14, color: colors.white },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  link: { fontFamily: FONT.bold, fontSize: 14, color: colors.blue },
});
