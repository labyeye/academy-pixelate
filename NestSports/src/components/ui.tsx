import { notifyError } from '../utils/notifyError';
import FadeInUp from './motion/FadeInUp';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Image,
  LayoutAnimation,
  Platform,
  UIManager,
  KeyboardTypeOptions,
  ScrollView,
  FlatList,
  Alert,
  Animated,
  Switch,
} from 'react-native';
import Modal from './common/Modal';
import {
  LucideIcon,
  Camera,
  Search,
  X,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
  FileUp,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { pick, types } from '@react-native-documents/picker';
import { colors, FONT } from '../theme/colors';
import { cropFile } from '../utils/cropImage';
import StatTile from './common/StatTile';
import Skeleton from './Skeleton';

export function ScreenContainer({ children }: { children: React.ReactNode }) {
  return <View style={styles.screen}>{children}</View>;
}

export function Card({
  children,
  style,
  accentColor,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  // Color-coded left-accent border, e.g. to flag a record's status —
  // same pattern as NestHR's attendance list cards.
  accentColor?: string;
}) {
  return (
    <FadeInUp distance={10} duration={350}>
      <View
        style={[
          styles.card,
          accentColor
            ? { borderLeftWidth: 4, borderLeftColor: accentColor }
            : null,
          style,
        ]}
      >
        {children}
      </View>
    </FadeInUp>
  );
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {sub ? <Text style={styles.sectionSub}>{sub}</Text> : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  color = colors.blue,
  loading,
  disabled,
  variant = 'solid',
}: {
  title: string;
  onPress: () => void;
  color?: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'solid' | 'outline';
}) {
  const isOutline = variant === 'outline';
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        isOutline
          ? { backgroundColor: colors.white, borderColor: colors.black }
          : { backgroundColor: color, borderColor: colors.black },
        (disabled || loading) && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? colors.black : colors.white} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            { color: isOutline ? colors.black : colors.white },
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function Badge({
  label,
  color = colors.blue,
}: {
  label: string;
  color?: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text
        style={[
          styles.badgeText,
          color === colors.yellow && { color: colors.black },
        ]}
      >
        {label.replace(/_/g, ' ')}
      </Text>
    </View>
  );
}

// Soft-tinted pill with a black outline and hard bottom/right shadow — the
// same status chip the web Students table uses (pale fill, colored label).
export function StatusPill({
  label,
  color,
  bg,
}: {
  label: string;
  color: string;
  bg?: string;
}) {
  return (
    <View style={[styles.statusPill, { backgroundColor: bg || color + '1A' }]}>
      <Text style={[styles.statusPillText, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  sub,
  icon: Icon,
}: {
  title: string;
  sub?: string;
  icon?: LucideIcon;
}) {
  return (
    <View style={styles.empty}>
      {Icon ? (
        <Icon
          size={40}
          color="#D1D5DB"
          strokeWidth={1.5}
          style={{ marginBottom: 10 }}
        />
      ) : null}
      <Text style={styles.emptyTitle}>{title}</Text>
      {sub ? <Text style={styles.emptySub}>{sub}</Text> : null}
    </View>
  );
}

export function LoadingView() {
  return (
    <SafeAreaView edges={['top']} style={styles.loading}>
      <Skeleton />
    </SafeAreaView>
  );
}

export function KpiTile({
  label,
  value,
  sub,
  color = colors.blue,
  icon: Icon,
  solid,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  // Solid color chip with a white icon — the web dashboard's KPI-card look.
  solid?: boolean;
  // Bordered icon chip, matching NestHR's stat-card formula. Falls back to a
  // plain color dot when no icon is given.
  icon?: LucideIcon;
}) {
  // Same card as the Dashboard stat tiles.
  return (
    <View style={styles.kpiCell}>
      <StatTile
        compact
        width="100%"
        label={label}
        value={value}
        color={color}
        icon={Icon}
      />
    </View>
  );
}

export function Row({
  title,
  subtitle,
  left,
  right,
  onPress,
  noBorder,
}: {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  noBorder?: boolean;
}) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      onPress={onPress}
      style={[styles.row, noBorder && { borderBottomWidth: 0 }]}
    >
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Wrapper>
  );
}

// Circular photo with an initials fallback — used anywhere a student,
// guardian, or employee photo may or may not be set yet, so a screen never
// has to branch on whether `uri` is present.
export function Avatar({
  uri,
  name,
  size = 44,
  onPress,
}: {
  uri?: string;
  name?: string;
  size?: number;
  onPress?: () => void;
}) {
  const Wrapper = onPress ? TouchableOpacity : View;
  const dim = { width: size, height: size, borderRadius: size / 2 };
  return (
    <Wrapper onPress={onPress} style={[styles.avatar, dim]}>
      {uri ? (
        <Image source={{ uri }} style={dim} />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>
          {(name?.[0] || '?').toUpperCase()}
        </Text>
      )}
      {onPress ? (
        <View style={styles.avatarEditBadge}>
          <Camera size={size * 0.28} color={colors.white} strokeWidth={2.5} />
        </View>
      ) : null}
    </Wrapper>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  multiline,
  required,
  icon: Icon,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  multiline?: boolean;
  required?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      <View style={styles.fieldLabelRow}>
        {Icon ? <Icon size={13} color={colors.blue} strokeWidth={2.5} /> : null}
        <Text style={[styles.fieldLabel, Icon && { marginBottom: 0 }]}>
          {label}
          {required ? ' *' : ''}
        </Text>
      </View>
      <TextInput
        style={[
          styles.fieldInput,
          multiline && { height: 80, textAlignVertical: 'top' },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
      />
    </View>
  );
}

// Tappable field that opens a searchable option sheet — the RN equivalent of
// a web <select>, for lists too long for ChipSelect's wrapping chips (e.g.
// India's 36 states, or a state's full city list).
export function PickerField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  disabled,
  disabledHint,
  required,
  icon: Icon,
  onAdd,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  disabledHint?: string;
  required?: boolean;
  icon?: LucideIcon;
  // Lets the user add what they typed when it is not in the list; returns the
  // name to use (save it first if it belongs to a list on the server).
  onAdd?: (name: string) => Promise<string>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const filtered = query
    ? options.filter(o => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  const typed = query.trim();
  const canAdd =
    !!onAdd &&
    !!typed &&
    !options.some(o => o.toLowerCase() === typed.toLowerCase());

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const add = async () => {
    try {
      onChange(await onAdd!(typed));
      close();
    } catch (e) {
      notifyError(e);
    }
  };

  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      <View style={styles.fieldLabelRow}>
        {Icon ? <Icon size={13} color={colors.blue} strokeWidth={2.5} /> : null}
        <Text style={[styles.fieldLabel, Icon && { marginBottom: 0 }]}>
          {label}
          {required ? ' *' : ''}
        </Text>
      </View>
      <TouchableOpacity
        style={[
          styles.fieldInput,
          styles.pickerFieldBox,
          disabled && { opacity: 0.5 },
        ]}
        onPress={() => !disabled && setOpen(true)}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Text
          style={{
            fontFamily: FONT.medium,
            fontSize: 14,
            color: value ? colors.black : colors.muted,
          }}
          numberOfLines={1}
        >
          {value || (disabled ? disabledHint || placeholder : placeholder)}
        </Text>
        <ChevronDown size={16} color={colors.muted} strokeWidth={2.5} />
      </TouchableOpacity>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={close}
      >
        <TouchableOpacity
          style={styles.sheetBackdrop}
          activeOpacity={1}
          onPress={close}
        >
          <TouchableOpacity activeOpacity={1} style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <TouchableOpacity
                onPress={close}
                hitSlop={8}
                style={{ marginLeft: 'auto' }}
              >
                <X size={18} color={colors.black} />
              </TouchableOpacity>
            </View>
            {/* Short lists need no search; long ones open without the keyboard. */}
            {options.length > 8 || onAdd ? (
              <TextInput
                style={[styles.fieldInput, { marginBottom: 10 }]}
                placeholder={onAdd ? 'Search or type a new name' : 'Search...'}
                maxLength={60}
                placeholderTextColor={colors.muted}
                value={query}
                onChangeText={setQuery}
              />
            ) : null}
            {canAdd ? (
              <TouchableOpacity style={styles.sheetRow} onPress={add}>
                <Text style={[styles.sheetRowText, { color: colors.blue }]}>
                  + Add "{typed}"
                </Text>
              </TouchableOpacity>
            ) : null}
            <FlatList
              data={filtered}
              keyExtractor={(opt, i) => `${opt}-${i}`}
              style={{ maxHeight: 360 }}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={{ color: colors.muted, paddingVertical: 12 }}>
                  {query ? 'No matches' : 'Nothing to choose from yet'}
                </Text>
              }
              renderItem={({ item: opt }) => (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    onChange(opt);
                    close();
                  }}
                >
                  <Text
                    style={[
                      styles.sheetRowText,
                      opt === value && { color: colors.blue },
                    ]}
                  >
                    {opt}
                  </Text>
                  {opt === value ? (
                    <Check size={16} color={colors.blue} strokeWidth={2.5} />
                  ) : null}
                </TouchableOpacity>
              )}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// PickerField for a list of students or staff; the value is the record's _id.
// The ID is part of the label, so two people with the same name stay apart.
export function PersonPicker({
  people,
  value,
  onChange,
  allowNone,
  ...rest
}: {
  label: string;
  people: any[];
  value: string;
  onChange: (id: string) => void;
  allowNone?: boolean;
  required?: boolean;
  icon?: LucideIcon;
}) {
  const nameOf = (p: any) => {
    const id = p.studentId || p.employeeId;
    return `${p.firstName || ''} ${p.lastName || ''}`.trim() + (id ? ` (${id})` : '');
  };
  const current = people.find(p => p._id === value);
  return (
    <PickerField
      {...rest}
      value={current ? nameOf(current) : ''}
      options={[...(allowNone ? ['None'] : []), ...people.map(nameOf)]}
      onChange={n => onChange(people.find(p => nameOf(p) === n)?._id || '')}
    />
  );
}

export function ChipSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  labels,
  icon: Icon,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Partial<Record<T, string>>;
  icon?: LucideIcon;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={styles.fieldLabelRow}>
        {Icon ? <Icon size={13} color={colors.blue} strokeWidth={2.5} /> : null}
        <Text style={[styles.fieldLabel, Icon && { marginBottom: 0 }]}>
          {label}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(opt => {
          const selected = value === opt;
          return (
            <TouchableOpacity
              key={opt}
              onPress={() => onChange(opt)}
              style={[
                styles.chip,
                selected
                  ? { backgroundColor: colors.blue, borderColor: colors.black }
                  : null,
              ]}
            >
              <Text
                style={[styles.chipText, selected && { color: colors.white }]}
              >
                {labels?.[opt] || opt.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// Search input with a leading icon and a clear button, for list-screen
// search bars (Students, Employees, Departments, etc.).
export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.searchBar}>
      <Search size={16} color={colors.muted} strokeWidth={2} />
      <TextInput
        style={styles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
      />
      {value.length > 0 ? (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={8}>
          <X size={16} color={colors.muted} strokeWidth={2} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Horizontal scrollable pill bar for single-select filtering (status, sport,
// department, ...), matching NestHR's status-chip filter bar.
export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  inset,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  // Adds 16px side gutters — for bars that sit edge-to-edge on the screen
  // rather than inside an already-padded container/card.
  inset?: boolean;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.pillContent,
        inset && { paddingHorizontal: 16 },
      ]}
      style={styles.pillScroll}
    >
      {options.map(opt => {
        const selected = value === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.pill, selected && styles.pillActive]}
          >
            <Text style={[styles.pillText, selected && styles.pillTextActive]}>
              {opt.label}
              {opt.count !== undefined ? ` (${opt.count})` : ''}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export interface StatPillOption<T extends string> {
  value: T;
  label: string;
  count: number;
  color?: string;
}

// Count + label pill bar that doubles as both the stats summary and the
// status filter — matches NestHR's EmployeesScreen summary-pill bar, where
// tapping a stat card filters the list by that status.
export function StatPills<T extends string>({
  options,
  value,
  onChange,
}: {
  options: StatPillOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.statPillScroll}
      contentContainerStyle={styles.statPillContent}
    >
      {options.map(opt => {
        const active = value === opt.value;
        const color = opt.color || colors.blue;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.8}
            style={[
              styles.statPill,
              {
                borderColor: color,
                backgroundColor: active ? color : colors.white,
              },
            ]}
          >
            <Text
              style={[
                styles.statPillCount,
                { color: active ? colors.white : color },
              ]}
            >
              {opt.count}
            </Text>
            <Text
              style={[
                styles.statPillLabel,
                { color: active ? colors.white : color },
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export interface SortOption {
  key: string;
  label: string;
}

// Bottom-sheet for choosing a sort field + direction. Kept as a single
// reusable sheet so every list screen sorts the same way.
export function SortSheet({
  visible,
  onClose,
  options,
  sortBy,
  sortDir,
  onApply,
}: {
  visible: boolean;
  onClose: () => void;
  options: SortOption[];
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onApply: (sortBy: string, sortDir: 'asc' | 'desc') => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.sheetBackdrop}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1} style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <ArrowUpDown size={16} color={colors.black} strokeWidth={2.5} />
            <Text style={styles.sheetTitle}>Sort by</Text>
          </View>
          {options.map(opt => {
            const selected = opt.key === sortBy;
            return (
              <TouchableOpacity
                key={opt.key}
                style={styles.sheetRow}
                onPress={() => onApply(opt.key, sortDir)}
              >
                <Text
                  style={[
                    styles.sheetRowText,
                    selected && { color: colors.blue },
                  ]}
                >
                  {opt.label}
                </Text>
                {selected ? (
                  <Check size={16} color={colors.blue} strokeWidth={2.5} />
                ) : null}
              </TouchableOpacity>
            );
          })}
          <View style={styles.sheetDirRow}>
            <TouchableOpacity
              style={[
                styles.sheetDirBtn,
                sortDir === 'asc' && styles.pillActive,
              ]}
              onPress={() => onApply(sortBy, 'asc')}
            >
              <Text
                style={[
                  styles.pillText,
                  sortDir === 'asc' && styles.pillTextActive,
                ]}
              >
                Ascending
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.sheetDirBtn,
                sortDir === 'desc' && styles.pillActive,
              ]}
              onPress={() => onApply(sortBy, 'desc')}
            >
              <Text
                style={[
                  styles.pillText,
                  sortDir === 'desc' && styles.pillTextActive,
                ]}
              >
                Descending
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// Footer for a FlatList doing page-based load-more.
export function LoadMoreFooter({
  loading,
  hasMore,
}: {
  loading: boolean;
  hasMore: boolean;
}) {
  if (!hasMore) return null;
  return (
    <View style={{ paddingVertical: 16, alignItems: 'center' }}>
      {loading ? <Skeleton rows={3} flat /> : null}
    </View>
  );
}

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// RN accordion built from the existing Card styling — used to group the
// many optional form sections on the Event form/detail screens without
// overwhelming a single scroll view.
export function CollapsibleSection({
  title,
  icon: Icon,
  defaultOpen,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <View style={styles.collapsible}>
      <TouchableOpacity
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOpen(o => !o);
        }}
        style={styles.collapsibleHeader}
        activeOpacity={0.7}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            flex: 1,
          }}
        >
          {Icon ? (
            <Icon size={16} color={colors.black} strokeWidth={2.5} />
          ) : null}
          <Text style={styles.collapsibleTitle}>{title}</Text>
        </View>
        {open ? (
          <ChevronUp size={18} color={colors.black} strokeWidth={2.5} />
        ) : (
          <ChevronDown size={18} color={colors.black} strokeWidth={2.5} />
        )}
      </TouchableOpacity>
      {open ? <View style={styles.collapsibleBody}>{children}</View> : null}
    </View>
  );
}

export { DateTimeField } from './common/DateTimeField';

// The RN equivalent of a browser File for a picked photo — structurally
// compatible with api/client.ts's RNFile so it can be passed straight into
// toFormData()/upload() without conversion.
export interface PickedImage {
  uri: string;
  name: string;
  type: string;
}

// Wraps the already-installed react-native-image-picker with a thumbnail
// preview, for cover/banner/gallery image fields.
export function ImagePicker({
  label,
  value,
  previewUrl,
  onChange,
  icon: Icon,
}: {
  label: string;
  value?: PickedImage;
  previewUrl?: string;
  onChange: (file: PickedImage) => void;
  icon?: LucideIcon;
}) {
  const handle = async (r: any) => {
    const a = r?.assets?.[0];
    if (a?.uri) {
      const cropped = await cropFile({
        uri: a.uri,
        name: a.fileName || `photo-${Date.now()}.jpg`,
        type: a.type || 'image/jpeg',
      });
      if (cropped) onChange(cropped);
    }
  };

  const openPicker = () => {
    Alert.alert(label, 'Choose a source', [
      {
        text: 'Camera',
        onPress: () =>
          launchCamera({ mediaType: 'photo', quality: 0.7 }, handle),
      },
      {
        text: 'Gallery',
        onPress: () =>
          launchImageLibrary({ mediaType: 'photo', quality: 0.7 }, handle),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const uri = value?.uri || previewUrl;

  return (
    <View style={{ marginBottom: 14 }}>
      <View style={styles.fieldLabelRow}>
        {Icon ? <Icon size={13} color={colors.blue} strokeWidth={2.5} /> : null}
        <Text style={[styles.fieldLabel, Icon && { marginBottom: 0 }]}>
          {label}
        </Text>
      </View>
      <TouchableOpacity onPress={openPicker} style={styles.imagePickerBox}>
        {uri ? (
          <Image source={{ uri }} style={styles.imagePickerPreview} />
        ) : (
          <>
            <Camera size={22} color={colors.muted} strokeWidth={1.5} />
            <Text style={styles.imagePickerHint}>Tap to select image</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

// The RN equivalent of a browser File for a picked document.
export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

// Wraps the already-installed @react-native-documents/picker for the
// Documents tab (rule books, consent forms, etc.).
export function FilePicker({
  label,
  value,
  onChange,
  icon: Icon,
}: {
  label?: string;
  value?: PickedFile;
  onChange: (file: PickedFile) => void;
  icon?: LucideIcon;
}) {
  const pickFile = async () => {
    try {
      const [file] = await pick({ type: [types.allFiles] });
      if (file) {
        onChange({
          uri: file.uri,
          name: file.name || 'file',
          type: file.type || 'application/octet-stream',
        });
      }
    } catch {
      // user cancelled — no-op
    }
  };

  return (
    <View style={{ marginBottom: 14 }}>
      {label ? (
        <View style={styles.fieldLabelRow}>
          {Icon ? (
            <Icon size={13} color={colors.blue} strokeWidth={2.5} />
          ) : null}
          <Text style={[styles.fieldLabel, Icon && { marginBottom: 0 }]}>
            {label}
          </Text>
        </View>
      ) : null}
      <TouchableOpacity onPress={pickFile} style={styles.filePickerBox}>
        <FileUp size={16} color={colors.black} strokeWidth={2.5} />
        <Text style={styles.filePickerText} numberOfLines={1}>
          {value?.name || 'Choose file'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

interface ToastAPI {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
}

const noopToast: ToastAPI = {
  success: () => {},
  error: () => {},
  info: () => {},
};

const ToastContext = React.createContext<ToastAPI>(noopToast);

// Lightweight fade-banner toast — mobile currently only has Alert.alert
// (which blocks with a modal); this gives non-blocking success/error
// feedback, matching the web app's useToast API shape.
export function useToast(): ToastAPI {
  return React.useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{
    msg: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (msg: string, type: 'success' | 'error' | 'info') => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToast({ msg, type });
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
      hideTimer.current = setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(() => setToast(null));
      }, 2500);
    },
    [opacity],
  );

  const api = useMemo<ToastAPI>(
    () => ({
      success: m => show(m, 'success'),
      error: m => show(m, 'error'),
      info: m => show(m, 'info'),
    }),
    [show],
  );

  const bg =
    toast?.type === 'error'
      ? colors.red
      : toast?.type === 'info'
      ? colors.blue
      : colors.green;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.toast, { backgroundColor: bg, opacity }]}
        >
          <Text style={styles.toastText}>{toast.msg}</Text>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

// Pinned bottom Save/Cancel row for long forms (EventFormScreen).
export function StickyFooter({
  onSave,
  onCancel,
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
  saving,
}: {
  onSave: () => void;
  onCancel?: () => void;
  saveLabel?: string;
  cancelLabel?: string;
  saving?: boolean;
}) {
  return (
    <View style={styles.stickyFooter}>
      {onCancel ? (
        <TouchableOpacity
          onPress={onCancel}
          disabled={saving}
          style={styles.stickyFooterCancel}
        >
          <Text style={styles.stickyFooterCancelText}>{cancelLabel}</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        onPress={onSave}
        disabled={saving}
        style={[styles.stickyFooterSave, saving && { opacity: 0.6 }]}
      >
        {saving ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.stickyFooterSaveText}>{saveLabel}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

// Labelled boolean switch — for the many yes/no automation/participation
// fields on the Event form (built on RN's native Switch, no new dependency).
export function ToggleRow({
  label,
  value,
  onChange,
  sub,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  sub?: string;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1, marginRight: 10 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {sub ? <Text style={styles.toggleSub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#D1D5DB', true: colors.blue }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const textStyle: TextStyle = {
  fontFamily: FONT.bold,
  fontWeight: '400',
  color: colors.black,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  card: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderColor: colors.black,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: { ...textStyle, fontSize: 16 },
  sectionSub: {
    fontFamily: FONT.medium,
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  button: {
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: FONT.bold, fontWeight: '400', fontSize: 14 },
  badge: {
    borderWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderColor: colors.black,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontFamily: FONT.bold,
    color: colors.white,
    fontWeight: '400',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statusPill: {
    borderWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderColor: colors.black,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  statusPillText: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  empty: { padding: 24, alignItems: 'center' },
  emptyTitle: { ...textStyle, fontSize: 14 },
  emptySub: {
    fontFamily: FONT.medium,
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  kpiCell: { flexBasis: '22%', flexGrow: 1, minWidth: 0, margin: 3 },
  kpi: {
    flexBasis: '48%',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderColor: colors.black,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kpiDot: { width: 10, height: 10 },
  kpiIconWrap: {
    width: 42,
    height: 42,
    borderWidth: 2,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: { ...textStyle, fontSize: 22, flexShrink: 1 },
  kpiLabel: {
    fontFamily: FONT.bold,
    color: colors.muted,
    fontSize: 11,
    fontWeight: '400',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginTop: 2,
  },
  kpiSub: {
    fontFamily: FONT.medium,
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#0000001A',
    gap: 8,
  },
  rowTitle: { ...textStyle, fontSize: 14 },
  rowSubtitle: {
    fontFamily: FONT.medium,
    color: colors.muted,
    fontSize: 12,
    marginTop: 1,
  },
  avatar: {
    borderWidth: 2,
    borderRadius: 8,
    borderColor: colors.black,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: { color: colors.white, fontFamily: FONT.bold, fontWeight: '400' },
  avatarEditBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.white,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontFamily: FONT.bold,
    fontSize: 11,
    fontWeight: '400',
    color: colors.black,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 6,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  fieldInput: {
    fontFamily: FONT.medium,
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.black,
  },
  pickerFieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chip: {
    borderWidth: 2,
    borderRadius: 8,
    borderColor: '#D1D5DB',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 12,
    color: colors.black,
    textTransform: 'capitalize',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 14,
    color: colors.black,
    padding: 0,
  },
  pillScroll: { flexGrow: 0, flexShrink: 0, marginBottom: 6 },
  pillContent: { gap: 10, alignItems: 'center', paddingVertical: 8 },
  statPillScroll: { flexGrow: 0, marginBottom: 12 },
  statPillContent: { gap: 8, paddingVertical: 2 },
  statPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 72,
  },
  statPillCount: { fontFamily: FONT.bold, fontSize: 20, fontWeight: '400' },
  statPillLabel: {
    fontFamily: FONT.bold,
    fontSize: 9,
    fontWeight: '400',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginTop: 2,
  },
  pill: {
    borderWidth: 2,
    borderRadius: 10,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 9,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: colors.blue },
  pillText: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 13,
    lineHeight: 18,
    color: colors.black,
  },
  pillTextActive: { color: colors.white },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: '#00000066',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopWidth: 2,
    borderColor: colors.black,
    padding: 16,
    paddingBottom: 30,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sheetTitle: { ...textStyle, fontSize: 16 },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#0000001A',
  },
  sheetRowText: { fontFamily: FONT.medium, fontSize: 14, color: colors.black },
  sheetDirRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  sheetDirBtn: {
    flex: 1,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingVertical: 10,
    alignItems: 'center',
  },
  collapsible: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    marginBottom: 12,
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  collapsibleTitle: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 14,
    color: colors.black,
  },
  collapsibleBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: '#0000001A',
    paddingTop: 14,
  },
  imagePickerBox: {
    height: 110,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  imagePickerPreview: { width: '100%', height: '100%' },
  imagePickerHint: {
    fontFamily: FONT.medium,
    fontSize: 12,
    color: colors.muted,
    marginTop: 6,
  },
  filePickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  filePickerText: {
    fontFamily: FONT.medium,
    fontSize: 13,
    color: colors.black,
    flex: 1,
  },
  toast: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    paddingHorizontal: 14,
    paddingVertical: 12,
    zIndex: 999,
  },
  toastText: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 13,
    color: colors.white,
  },
  stickyFooter: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 2,
    borderTopColor: colors.black,
    backgroundColor: colors.white,
  },
  stickyFooterCancel: {
    flex: 1,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  stickyFooterCancelText: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 14,
    color: colors.black,
  },
  stickyFooterSave: {
    flex: 2,
    borderWidth: 2,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 8,
    borderColor: colors.black,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  stickyFooterSaveText: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 14,
    color: colors.white,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#0000001A',
  },
  toggleLabel: {
    fontFamily: FONT.bold,
    fontWeight: '400',
    fontSize: 13,
    color: colors.black,
  },
  toggleSub: {
    fontFamily: FONT.medium,
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
});
