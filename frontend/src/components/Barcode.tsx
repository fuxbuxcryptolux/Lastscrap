import React from 'react';
import { View } from 'react-native';
import { Barcode as RNBarcode } from 'expo-barcode-generator';

interface ReceiptBarcodeProps {
  value: string;
  color: string;
  height?: number;
}

export function ReceiptBarcode({ value, color, height = 62 }: ReceiptBarcodeProps) {
  const clean = (value || '').trim();
  if (!clean) return null;

  let content: React.ReactNode = null;
  try {
    content = (
      <RNBarcode
        value={clean}
        options={{
          format: 'CODE128',
          displayValue: false,
          lineColor: color,
          width: 1,
          height,
          margin: 0,
          marginTop: 0,
          marginBottom: 0,
          marginLeft: 0,
          marginRight: 0,
        }}
      />
    );
  } catch {
    content = null;
  }

  return (
    <View style={{ alignItems: 'center', overflow: 'hidden' }}>{content}</View>
  );
}
