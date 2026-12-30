// App-wide component defaults. Import this first in index.js.
//
// 1. DM Sans is the default typeface. React 19 ignores defaultProps on function
// components, so the old `Text.defaultProps.style` trick silently stopped working
// and every <Text> without its own fontFamily showed the phone's system font.
// Instead the font is added where elements are created.
// 2. With the keyboard open, a tap inside a scroll view presses what was tapped.
// React Native's own default spends the first tap on closing the keyboard, so
// Save buttons and picker rows needed two taps.

import { ScrollView, Text, TextInput } from 'react-native';
import { FONT } from './colors';

const base = { fontFamily: FONT.regular };

const withDefaults = (type: any, props: any) => {
  if (type === Text || type === TextInput) {
    return { ...props, style: props?.style ? [base, props.style] : base };
  }
  // FlatList and SectionList render a ScrollView, so they are covered too.
  if (type === ScrollView && !props?.keyboardShouldPersistTaps) {
    return { ...props, keyboardShouldPersistTaps: 'handled' };
  }
  return props;
};

const patch = (runtime: any, name: string) => {
  const create = runtime?.[name];
  if (!create) return;
  runtime[name] = (type: any, props: any, ...rest: any[]) =>
    create(type, withDefaults(type, props), ...rest);
};

const runtime = require('react/jsx-runtime');
patch(runtime, 'jsx');
patch(runtime, 'jsxs');
if (__DEV__) patch(require('react/jsx-dev-runtime'), 'jsxDEV');
