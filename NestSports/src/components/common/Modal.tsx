import React from 'react';
import { KeyboardAvoidingView, Modal as RNModal, ModalProps } from 'react-native';

// Use this instead of react-native's Modal. A modal is its own window, so the
// keyboard covers its inputs and buttons unless the content makes room for it.
export default function Modal({ children, ...props }: ModalProps) {
  return (
    <RNModal {...props}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {children}
      </KeyboardAvoidingView>
    </RNModal>
  );
}
