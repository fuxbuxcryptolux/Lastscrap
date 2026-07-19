import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Polygon } from 'react-native-svg';

import { ReceiptConfig } from '@/src/types';
import { resolveDisplay } from '@/src/receiptUtils';
import { fonts, PAPER_TEXTURE } from '@/src/theme';
import { ReceiptBarcode } from './Barcode';

export const CANVAS_WIDTH = 320;

const CLEAN = {
  paper: '#FFFFFF',
  ink: '#0A0A0A',
  faint: '#333333',
};
const REAL = {
  paper: '#F4F1E9',
  ink: '#211D17',
  faint: '#4A443B',
};

function Zigzag({
  width,
  color,
  dir,
}: {
  width: number;
  color: string;
  dir: 'up' | 'down';
}) {
  const h = 8;
  const teeth = Math.max(6, Math.floor(width / 12));
  const step = width / teeth;
  const pts: string[] = [];
  if (dir === 'up') {
    // sawtooth pointing up, flat base at bottom
    for (let i = 0; i < teeth; i += 1) {
      pts.push(`${i * step},${h}`);
      pts.push(`${i * step + step / 2},0`);
    }
    pts.push(`${width},${h}`);
    pts.push(`0,${h}`);
  } else {
    // sawtooth pointing down, flat base at top
    for (let i = 0; i < teeth; i += 1) {
      pts.push(`${i * step},0`);
      pts.push(`${i * step + step / 2},${h}`);
    }
    pts.push(`${width},0`);
    pts.push(`0,0`);
  }
  return (
    <Svg width={width} height={h}>
      <Polygon points={pts.join(' ')} fill={color} />
    </Svg>
  );
}

interface ReceiptCanvasProps {
  config: ReceiptConfig;
  realistic: boolean;
  width?: number;
}

export function ReceiptCanvas({
  config,
  realistic,
  width = CANVAS_WIDTH,
}: ReceiptCanvasProps) {
  const t = realistic ? REAL : CLEAN;
  const totals = resolveDisplay(config);

  const center = (text: string, size = 11, bold = false, extra?: object) => (
    <Text
      style={[
        styles.line,
        { color: t.ink, fontSize: size, textAlign: 'center' },
        bold && { fontFamily: fonts.monoBold },
        extra,
      ]}
    >
      {text}
    </Text>
  );

  const left = (text: string, size = 11) => (
    <Text
      style={[styles.line, { color: t.ink, fontSize: size, textAlign: 'left' }]}
    >
      {text}
    </Text>
  );

  const moneyRow = (label: string, value: string, bold = false) => (
    <View style={styles.moneyRow}>
      <Text
        style={[
          styles.line,
          { color: t.ink, fontSize: 11.5, flex: 1, textAlign: 'right' },
          bold && { fontFamily: fonts.monoBold },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.line,
          styles.moneyVal,
          { color: t.ink, fontSize: 11.5 },
          bold && { fontFamily: fonts.monoBold },
        ]}
      >
        {value}
      </Text>
    </View>
  );

  return (
    <View style={{ width }} testID="receipt-canvas">
      {realistic && <Zigzag width={width} color={t.paper} dir="up" />}
      <View style={[styles.body, { backgroundColor: t.paper, width }]}>
        {realistic && (
          <Image
            source={PAPER_TEXTURE}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={0}
            // eslint-disable-next-line react-native/no-inline-styles
            opacity={0.28}
          />
        )}
        <View style={styles.content}>
          {/* header */}
          {center(config.feedbackLine, 10.5)}
          {center(`Thank you! ID #:${config.thankYouId}`, 10.5)}

          <View style={{ height: 10 }} />
          {center(config.storeName, config.storeName.length > 10 ? 20 : 26, true, {
            letterSpacing: 1,
          })}
          <View style={{ height: 8 }} />

          {center(`${config.phone}   Mgr:${config.manager}`)}
          {center(config.address)}
          {center(config.cityLine)}
          {center(config.storeInfoLine, 10)}

          <View style={{ height: 8 }} />

          {/* items */}
          {config.items.map((it) => (
            <View style={styles.itemRow} key={it.key}>
              <Text
                style={[styles.line, { color: t.ink, flex: 1, fontSize: 10.5 }]}
                numberOfLines={1}
              >
                {it.name}
              </Text>
              <Text
                style={[styles.line, { color: t.ink, fontSize: 10.5, marginLeft: 4 }]}
              >
                {it.code}
              </Text>
              <Text
                style={[
                  styles.line,
                  { color: t.ink, fontSize: 10.5, width: 14, textAlign: 'center' },
                ]}
              >
                {it.flag}
              </Text>
              <Text
                style={[
                  styles.line,
                  { color: t.ink, fontSize: 10.5, width: 48, textAlign: 'right' },
                ]}
              >
                {it.price}
              </Text>
              <Text
                style={[
                  styles.line,
                  { color: t.ink, fontSize: 10.5, width: 14, textAlign: 'right' },
                ]}
              >
                {it.taxCode}
              </Text>
            </View>
          ))}

          <View style={{ height: 6 }} />
          {moneyRow('SUBTOTAL', totals.subtotal)}
          {totals.taxes.map((tx, i) => (
            <View key={i}>{moneyRow(`${tx.label}  ${tx.rate} %`, tx.amount)}</View>
          ))}
          {moneyRow('TOTAL', totals.total, true)}

          <View style={{ height: 6 }} />
          {moneyRow(config.tenderType, config.tenderAmount)}
          {moneyRow('CHANGE DUE', config.changeDue)}

          <View style={{ height: 10 }} />
          <View style={styles.spread}>
            <Text style={[styles.line, { color: t.ink, fontSize: 11 }]}>
              {config.paymentMethod}
            </Text>
            <Text style={[styles.line, { color: t.ink, fontSize: 11 }]}>
              {config.payFrom}
            </Text>
          </View>
          {left(`${config.totalPurchase}  TOTAL PURCHASE`)}
          {left(
            `${config.cardType}  **** **** **** ${config.cardLast4} I 0`,
          )}
          {left(`REF # ${config.refNumber}`)}
          {left(`NETWORK ID. ${config.networkId} APPR CODE ${config.apprCode}`, 10)}
          {left(config.cardType)}
          {left(`AID ${config.aid}`)}
          {left(`AAC ${config.aac}`)}
          {left(`TERMINAL # ${config.terminal}`)}
          {left(`${config.date}    ${config.time}`)}

          <View style={{ height: 10 }} />
          {center(`# ITEMS SOLD ${config.itemsSold}`)}
          {center(`TC# ${config.tcNumber}`, 10.5)}

          <View style={{ height: 12 }} />
          <ReceiptBarcode value={config.barcodeValue} color={t.ink} />

          <View style={{ height: 12 }} />
          {center(config.tagline, 11, true)}
          {center(`${config.footerDate}    ${config.footerTime}`, 10.5)}
        </View>
      </View>
      {realistic && <Zigzag width={width} color={t.paper} dir="down" />}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { overflow: 'hidden' },
  content: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  line: {
    fontFamily: fonts.mono,
    lineHeight: 16,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  moneyRow: { flexDirection: 'row', alignItems: 'center' },
  moneyVal: { width: 80, textAlign: 'right' },
  spread: { flexDirection: 'row', justifyContent: 'space-between' },
});
