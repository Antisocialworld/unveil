import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Platform, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import {
  COPY,
  formatCopy,
  routeScannedCode,
  tidyRegistrationNumber,
} from '@unveil/shared';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Layer } from '../components/Layer';
import { TextField } from '../components/TextField';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  cameraAsked: boolean;
  onCameraAsked: () => void;
  onClose: () => void;
  onCheck: (input: { number: string; barcode?: string; batch?: string; name?: string; maker?: string; form?: string }) => void;
};

const barcodeTypes: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'];

export const ScanLayer = ({ cameraAsked, onCameraAsked, onClose, onCheck }: Props) => {
  const theme = useTheme();
  const [, requestPermission, getPermission] = useCameraPermissions({ get: false, request: false });
  const [granted, setGranted] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [barcode, setBarcode] = useState<string>();
  const [batch, setBatch] = useState('');
  const [notice, setNotice] = useState('');
  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [maker, setMaker] = useState('');
  const [form, setForm] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [scanPaused, setScanPaused] = useState(false);
  const lastScannedCode = useRef<string | undefined>(undefined);
  const numberFromScan = useRef(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const current = await getPermission();
      if (!active) return;
      setCanAskAgain(current.canAskAgain);
      if (current.granted) {
        setGranted(true);
        return;
      }
      if (current.canAskAgain && !cameraAsked) {
        onCameraAsked();
        const asked = await requestPermission();
        if (!active) return;
        setCanAskAgain(asked.canAskAgain);
        setGranted(asked.granted);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const message = !granted ? (canAskAgain ? COPY.cameraDenied : COPY.cameraBlocked) : COPY.scanHint;

  const handleScan = (data: string) => {
    if (scanPaused) return;
    const trimmed = data.trim();
    if (trimmed && trimmed === lastScannedCode.current) return;
    lastScannedCode.current = trimmed;
    setScanPaused(true);

    const route = routeScannedCode(data);
    if (route.kind === 'number') {
      setBarcode(undefined);
      setNumber(route.value);
      numberFromScan.current = true;
      setNotice(COPY.scanFilled);
      return;
    }
    if (route.kind === 'barcode') {
      if (numberFromScan.current) {
        setNumber('');
        numberFromScan.current = false;
      }
      setBarcode(route.value);
      setNotice(formatCopy(COPY.productCodeNote, { code: route.value }));
      return;
    }
    if (numberFromScan.current) {
      setNumber('');
      numberFromScan.current = false;
    }
    setBarcode(undefined);
    setNotice(COPY.scanNotRegistrationNumber);
  };

  return (
    <Layer variant="full" accessibilityLabel={COPY.scanLayer}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: theme.spacing.base, flexGrow: 1 }}
        >
        <TextLink label={COPY.close} onPress={onClose} />
        <AppText role="headlineSmall" accessibilityRole="header">
          {COPY.scan}
        </AppText>
        <AppText role="bodyMedium">{message}</AppText>
        {!granted ? (
          <TextLink label={COPY.openSettings} accessibilityRole="link" onPress={() => void Linking.openSettings()} />
        ) : null}
        {notice ? <AppText role="bodyMedium">{notice}</AppText> : null}

        {granted && !keyboardVisible ? (
          <View
            accessible
            accessibilityLabel={COPY.scanLayer}
            style={{ flex: 1, borderRadius: theme.radius.large, overflow: 'hidden' }}
          >
            <CameraView
              style={{ flex: 1 }}
              barcodeScannerSettings={{ barcodeTypes }}
              onBarcodeScanned={scanPaused ? undefined : ({ data }) => handleScan(data)}
              onMountError={() => {
                setGranted(false);
                setCanAskAgain(false);
              }}
            />
          </View>
        ) : null}
        {granted && scanPaused ? (
          <TextLink
            label={COPY.scanAgain}
            onPress={() => {
              lastScannedCode.current = undefined;
              setScanPaused(false);
            }}
          />
        ) : null}

        <TextField label={COPY.registrationNumber} value={number} onChangeText={(value) => { numberFromScan.current = false; setNumber(value); }} keyboardType="default" autoCapitalize="characters" maxLength={32} />
        <TextField label={COPY.product} value={name} onChangeText={setName} keyboardType="default" autoCapitalize="words" maxLength={256} />
        <TextField label={COPY.holder} value={maker} onChangeText={setMaker} keyboardType="default" autoCapitalize="words" maxLength={256} />
        <TextField label={COPY.form} value={form} onChangeText={setForm} keyboardType="default" autoCapitalize="none" maxLength={128} />
        <AppText role="bodySmall">{COPY.checkCompareHint}</AppText>
        <TextField label={COPY.batch} value={batch} onChangeText={setBatch} keyboardType="default" autoCapitalize="none" maxLength={32} />
        <Button
          label={COPY.checkRecord}
          onPress={() => onCheck({ number: tidyRegistrationNumber(number), barcode, batch: batch.trim() || undefined, name: name.trim() || undefined, maker: maker.trim() || undefined, form: form.trim() || undefined })}
          disabled={number.trim() === '' && !barcode}
        />
        </ScrollView>
      </KeyboardAvoidingView>
    </Layer>
  );
};
