import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { COPY, formatCopy } from '@unveil/shared';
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
  onCheck: (number: string, barcode?: string) => void;
};

const barcodeTypes: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'];

export const ScanLayer = ({ cameraAsked, onCameraAsked, onClose, onCheck }: Props) => {
  const theme = useTheme();
  const [, requestPermission, getPermission] = useCameraPermissions({ get: false, request: false });
  const [granted, setGranted] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [scannedCode, setScannedCode] = useState<string>();
  const [notice, setNotice] = useState('');
  const [number, setNumber] = useState('');
  const lastScannedCode = useRef<string | undefined>(undefined);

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

  const message = !granted ? (canAskAgain ? COPY.cameraDenied : COPY.cameraBlocked) : COPY.scanHint;

  return (
    <Layer variant="full" accessibilityLabel={COPY.scanLayer}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base, flexGrow: 1 }}>
        <TextLink label={COPY.close} onPress={onClose} />
        <AppText role="headlineSmall" accessibilityRole="header">
          {COPY.scan}
        </AppText>
        <AppText role="bodyMedium">{message}</AppText>
        {!granted ? (
          <TextLink label={COPY.openSettings} onPress={() => void Linking.openSettings()} />
        ) : null}
        {notice ? <AppText role="bodyMedium">{notice}</AppText> : null}

        {granted ? (
          <View
            accessible
            accessibilityLabel={COPY.scanLayer}
            style={{ flex: 1, borderRadius: theme.radius.large, overflow: 'hidden' }}
          >
            <CameraView
              style={{ flex: 1 }}
              barcodeScannerSettings={{ barcodeTypes }}
              onBarcodeScanned={({ data }) => {
                if (data === lastScannedCode.current) return;
                lastScannedCode.current = data;
                setScannedCode(data);
                setNotice(formatCopy(COPY.codeRead, { barcode: data }));
              }}
              onMountError={() => {
                setGranted(false);
                setCanAskAgain(false);
              }}
            />
          </View>
        ) : null}

        <TextField
          label={COPY.registrationNumber}
          value={number}
          onChangeText={setNumber}
          keyboardType="default"
          autoCapitalize="characters"
          maxLength={32}
        />
        <Button
          label={COPY.checkRecord}
          onPress={() => onCheck(number.trim(), scannedCode)}
          disabled={number.trim() === ''}
        />
      </ScrollView>
    </Layer>
  );
};
