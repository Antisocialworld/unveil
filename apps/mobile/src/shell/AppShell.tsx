import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme, BackHandler, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { buildTheme, resolveScheme } from '@unveil/shared/design-system';
import {
  CATEGORY_IDS,
  COPY,
  ERROR_MESSAGES,
  type AvatarId,
  type CategoryId,
  type HistoryItem,
  type MeResponse,
} from '@unveil/shared';
import { api } from '../api/client';
import { errorMessage } from '../api/message';
import {
  clearSession,
  getCameraAsked,
  getSession,
  saveSession,
  setCameraAsked,
  type StoredSession,
} from '../api/session';
import { getCheckRepository, unavailableRecord } from '../check/repository';
import type { CheckRecord } from '../check/types';
import { AppText } from '../components/AppText';
import { ProfileLayer } from '../layers/ProfileLayer';
import { ResultLayer } from '../layers/ResultLayer';
import { ScanLayer } from '../layers/ScanLayer';
import { SetupLayer } from '../layers/SetupLayer';
import { AuthPanel, type AuthMode } from '../panels/AuthPanel';
import { PrivacyNoticePanel } from '../panels/PrivacyNoticePanel';
import { HomeScreen } from '../screens/HomeScreen';
import { FontsContext } from '../theme/FontsContext';
import { ThemeContext } from '../theme/ThemeContext';
import { useAppFonts } from '../theme/useAppFonts';

type Screen = 'loading' | 'auth' | 'home';
type LayerName = 'setup' | 'scan' | 'result' | 'profile' | 'privacy';

export const AppShell = () => {
  const fontsReady = useAppFonts();
  const systemScheme = useColorScheme();
  const theme = useMemo(() => buildTheme(resolveScheme('system', systemScheme)), [systemScheme]);
  const [screen, setScreen] = useState<Screen>('loading');
  const [session, setSession] = useState<StoredSession | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [layers, setLayers] = useState<LayerName[]>([]);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState<string | undefined>();
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('food');
  const [recent, setRecent] = useState<CheckRecord[]>([]);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [result, setResult] = useState<CheckRecord[]>([]);
  const [resultNumber, setResultNumber] = useState<string | undefined>();
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [historySaving, setHistorySaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [cameraAsked, setCameraAskedState] = useState(false);
  const setupAttempted = useRef(false);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.surface);
  }, [theme.colors.surface]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [savedSession, cameraAskedBefore] = await Promise.all([getSession(), getCameraAsked()]);
      if (!active) return;
      setCameraAskedState(cameraAskedBefore);
      if (!savedSession) {
        setScreen('auth');
        return;
      }
      try {
        const currentMe = await api.getMe(savedSession.token);
        if (!active) return;
        setSession(savedSession);
        setEmail(savedSession.email);
        setMe(currentMe);
        setScreen('home');
      } catch {
        await clearSession();
        if (active) {
          setSession(null);
          setScreen('auth');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (screen === 'home' && me && !me.onboarded && !setupAttempted.current) {
      setupAttempted.current = true;
      setLayers((current) => (current.includes('setup') ? current : [...current, 'setup']));
    }
  }, [screen, me]);

  const authenticate = useCallback((newToken: string, newEmail: string) => {
    void (async () => {
      try {
        const currentMe = await api.getMe(newToken);
        await saveSession({ token: newToken, email: newEmail });
        setupAttempted.current = false;
        setSession({ token: newToken, email: newEmail });
        setEmail(newEmail);
        setMe(currentMe);
        setNotice(undefined);
        setLayers([]);
        setRecent([]);
        setResult([]);
        setScreen('home');
      } catch {
        await clearSession();
        setNotice(ERROR_MESSAGES.GENERIC);
        setAuthMode('login');
        setScreen('auth');
      }
    })();
  }, []);

  const logout = useCallback(() => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    const token = session?.token;
    setupAttempted.current = false;
    setSession(null);
    setMe(null);
    setLayers([]);
    setRecent([]);
    setResult([]);
    setAuthMode('login');
    setNotice(undefined);
    setEmail('');
    setScreen('auth');
    void clearSession().catch(() => undefined);
    if (token) {
      void (async () => {
        try {
          await api.logout(token);
        } catch {
          await new Promise<void>((resolve) => setTimeout(resolve, 3000));
          await api.logout(token).catch(() => undefined);
        } finally {
          loggingOutRef.current = false;
        }
      })();
    } else {
      loggingOutRef.current = false;
    }
  }, [session?.token]);

  const changeMode = useCallback((mode: AuthMode) => {
    setNotice(undefined);
    setAuthMode(mode);
  }, []);

  const openLayer = useCallback((name: LayerName) => {
    setLayers((current) => (current.includes(name) ? current : [...current, name]));
  }, []);

  const closeTopLayer = useCallback(() => {
    setLayers((current) => current.slice(0, -1));
  }, []);

  const completeSetup = useCallback(
    async (avatarId: AvatarId, categories: CategoryId[], closeOnFailure = false) => {
      if (!session || setupBusy) return;
      setSetupBusy(true);
      setSetupError('');
      try {
        const updated = await api.onboarding(session.token, { avatarId, categories });
        setMe(updated);
        setLayers((current) => current.filter((layer) => layer !== 'setup'));
      } catch (caught) {
        setSetupError(errorMessage(caught));
        if (closeOnFailure) setLayers((current) => current.filter((layer) => layer !== 'setup'));
      } finally {
        setSetupBusy(false);
      }
    },
    [session, setupBusy],
  );

  const skipSetup = useCallback(() => {
    void completeSetup('a1', [...CATEGORY_IDS], true);
  }, [completeSetup]);

  const saveAvatar = useCallback(
    async (avatarId: AvatarId) => {
      if (!session || !me || profileBusy) return;
      setProfileBusy(true);
      setProfileError('');
      try {
        const categories = me.categories.length > 0 ? me.categories : [...CATEGORY_IDS];
        const updated = await api.onboarding(session.token, { avatarId, categories });
        setMe(updated);
      } catch (caught) {
        setProfileError(errorMessage(caught));
      } finally {
        setProfileBusy(false);
      }
    },
    [session, me, profileBusy],
  );

  const markCameraAsked = useCallback(() => {
    setCameraAskedState(true);
    void setCameraAsked().catch(() => undefined);
  }, []);

  const runCheck = useCallback(
    (input: { number: string; barcode?: string; batch?: string; name?: string; maker?: string; form?: string }) => {
      void (async () => {
        let records: CheckRecord[];
        try {
          records = await getCheckRepository().check({
            category: selectedCategory,
            market: me?.market ?? 'NG',
            number: input.number,
            barcode: input.barcode,
            name: input.name,
            maker: input.maker,
            form: input.form,
          });
        } catch {
          records = [unavailableRecord(COPY.checkReasonOffline)];
        }
        records = records.map((record) => ({ ...record, batch: input.batch?.trim() || undefined, category: selectedCategory }));
        const first = records[0];
        const shouldSaveHistory = me?.saveHistory !== false;
        if (first && shouldSaveHistory) setRecent((current) => [first, ...current]);
        setResult(records);
        setResultNumber(input.number?.trim() || undefined);
        setLayers((current) => [...current.filter((layer) => layer !== 'scan' && layer !== 'result'), 'result']);
        if (session?.token && first && shouldSaveHistory) {
          void api
            .saveHistory(session.token, {
              category: selectedCategory,
              number: first.number,
              barcode: first.barcode,
              productName: first.productName,
              label: first.label,
              sourceName: first.sourceName === COPY.sourceNotNamed ? undefined : first.sourceName,
              sourceId: first.sourceId,
              asOf: first.asOf,
              checkedAt: first.checkedOn,
            })
            .catch(() => undefined);
        }
      })();
    },
    [me?.market, me?.saveHistory, selectedCategory, session?.token],
  );

  useEffect(() => {
    const handler = () => {
      const top = layers[layers.length - 1];
      if (!top) return false;
      if (top === 'setup') skipSetup();
      else closeTopLayer();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => subscription.remove();
  }, [layers, skipSetup, closeTopLayer]);

  const historyToRecord = useCallback((item: HistoryItem): CheckRecord => ({
    sourceId: item.sourceId ?? 'history',
    label: item.label,
    category: item.category,
    ...(item.productName ? { productName: item.productName } : {}),
    ...(item.number ? { number: item.number } : {}),
    ...(item.barcode ? { barcode: item.barcode } : {}),
    sourceName: item.sourceName ?? COPY.sourceNotNamed,
    checkedOn: item.checkedAt,
    ...(item.asOf ? { asOf: item.asOf } : {}),
    sourceUrl: '',
  }), []);

  useEffect(() => {
    if (!session?.token || screen !== 'home') return;
    let active = true;
    void (async () => {
      try {
        const response = await api.getHistory(session.token);
        if (!active) return;
        setRecent(response.items.map(historyToRecord));
        setHistoryError('');
      } catch (caught) {
        if (active) setHistoryError(errorMessage(caught));
      }
    })();
    return () => {
      active = false;
    };
  }, [historyToRecord, screen, session?.token]);

  const clearHistory = useCallback(async (): Promise<boolean> => {
    if (!session?.token || historyBusy) return false;
    setHistoryBusy(true);
    setHistoryError('');
    try {
      await api.clearHistory(session.token);
      setRecent([]);
      return true;
    } catch (caught) {
      setHistoryError(errorMessage(caught));
      return false;
    } finally {
      setHistoryBusy(false);
    }
  }, [historyBusy, session?.token]);

  const deleteAccount = useCallback(async (password: string): Promise<boolean> => {
    if (!session?.token || profileBusy) return false;
    setProfileBusy(true);
    setProfileError('');
    try {
      await api.deleteAccount(session.token, { password });
      await clearSession();
      setupAttempted.current = false;
      setSession(null);
      setMe(null);
      setLayers([]);
      setRecent([]);
      setResult([]);
      setAuthMode('login');
      setNotice(undefined);
      setEmail('');
      setScreen('auth');
      return true;
    } catch (caught) {
      setProfileError(errorMessage(caught));
      return false;
    } finally {
      setProfileBusy(false);
    }
  }, [profileBusy, session?.token]);

  const copyMyData = useCallback(async (): Promise<boolean> => {
    if (!session?.token) return false;
    try {
      const exported = await api.exportMyData(session.token);
      await Clipboard.setStringAsync(JSON.stringify(exported, null, 2));
      return true;
    } catch {
      return false;
    }
  }, [session?.token]);

  const toggleSaveHistory = useCallback(
    async (value: boolean): Promise<void> => {
      if (!session?.token || !me || historySaving) return;
      const previous = me.saveHistory;
      setHistorySaving(true);
      setProfileError('');
      setMe({ ...me, saveHistory: value });
      try {
        const updated = await api.setHistoryPreference(session.token, { saveHistory: value });
        setMe((current) => (current ? { ...current, saveHistory: updated.saveHistory } : current));
      } catch {
        setMe((current) => (current ? { ...current, saveHistory: previous } : current));
        setProfileError(COPY.saveHistoryFailed);
      } finally {
        setHistorySaving(false);
      }
    },
    [historySaving, me, session?.token],
  );

  const view = () => {
    if (screen === 'loading') {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.base }}>
          <AppText role="bodyMedium">{COPY.loading}</AppText>
        </View>
      );
    }
    if (screen === 'auth') {
      return (
        <AuthPanel
          mode={authMode}
          email={email}
          notice={notice}
          onChangeMode={changeMode}
          onAuthenticated={authenticate}
          onNeedsConfirmation={(value) => {
            setEmail(value);
            setNotice(COPY.confirmEmailHint);
            setAuthMode('confirm');
          }}
          onForgot={(value) => {
            setEmail(value);
            setNotice(COPY.codeSent);
            setAuthMode('reset');
          }}
          onResetDone={() => {
            setNotice(COPY.passwordChanged);
            setAuthMode('login');
          }}
          onOpenPrivacy={() => openLayer('privacy')}
        />
      );
    }
    if (screen === 'home' && me) {
      return (
        <HomeScreen
          avatarId={me.avatarId ?? 'a1'}
          selectedCategory={selectedCategory}
          recent={recent}
          historyError={historyError}
          historyBusy={historyBusy}
          onSelectCategory={setSelectedCategory}
          onOpenProfile={() => openLayer('profile')}
          onScan={() => openLayer('scan')}
          onOpenResult={(record) => {
            setResult([record]);
            setResultNumber(record.number?.trim());
            openLayer('result');
          }}
          onClearHistory={clearHistory}
        />
      );
    }
    return null;
  };

  return (
    <FontsContext.Provider value={fontsReady}>
      <ThemeContext.Provider value={theme}>
        <StatusBar style={theme.statusBarStyle} />
        <View
          style={{ flex: 1 }}
          accessibilityElementsHidden={layers.length > 0}
          importantForAccessibility={layers.length > 0 ? 'no-hide-descendants' : 'auto'}
        >
          {view()}
        </View>
        {layers.includes('setup') && me ? (
          <SetupLayer
            initialAvatar={me.avatarId ?? 'a1'}
            initialCategories={me.categories}
            busy={setupBusy}
            error={setupError}
            onSave={(avatarId, categories) => void completeSetup(avatarId, categories)}
            onSkip={skipSetup}
          />
        ) : null}
        {layers.includes('scan') ? (
          <ScanLayer
            cameraAsked={cameraAsked}
            onCameraAsked={markCameraAsked}
            onClose={closeTopLayer}
            onCheck={runCheck}
          />
        ) : null}
        {layers.includes('result') && result.length > 0 ? <ResultLayer records={result} typedNumber={resultNumber} onClose={closeTopLayer} /> : null}
        {layers.includes('profile') && session && me ? (
          <ProfileLayer
            email={session.email}
            me={me}
            busy={profileBusy}
            historySaving={historySaving}
            error={profileError}
            onClose={closeTopLayer}
            onAvatar={(avatarId) => void saveAvatar(avatarId)}
            onLogout={logout}
            onDeleteAccount={deleteAccount}
            onOpenPrivacy={() => openLayer('privacy')}
            onCopyMyData={copyMyData}
            onToggleSaveHistory={toggleSaveHistory}
          />
        ) : null}
        {layers.includes('privacy') ? <PrivacyNoticePanel onClose={closeTopLayer} /> : null}
      </ThemeContext.Provider>
    </FontsContext.Provider>
  );
};
