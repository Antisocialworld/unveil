import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { buildTheme, resolveScheme } from '@unveil/shared/design-system';
import {
  CATEGORY_IDS,
  COPY,
  ERROR_MESSAGES,
  type AvatarId,
  type CategoryId,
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
import { HomeScreen } from '../screens/HomeScreen';
import { FontsContext } from '../theme/FontsContext';
import { ThemeContext } from '../theme/ThemeContext';
import { useAppFonts } from '../theme/useAppFonts';

type Screen = 'loading' | 'auth' | 'home';
type LayerName = 'setup' | 'scan' | 'result' | 'profile';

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
  const [result, setResult] = useState<CheckRecord | null>(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [cameraAsked, setCameraAskedState] = useState(false);
  const setupAttempted = useRef(false);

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
        setResult(null);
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
    void (async () => {
      if (session?.token) await api.logout(session.token).catch(() => undefined);
      await clearSession();
      setupAttempted.current = false;
      setSession(null);
      setMe(null);
      setLayers([]);
      setRecent([]);
      setResult(null);
      setAuthMode('login');
      setNotice(undefined);
      setEmail('');
      setScreen('auth');
    })();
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
    (number: string, barcode?: string) => {
      void (async () => {
        let record: CheckRecord;
        try {
          record = await getCheckRepository().check({ category: selectedCategory, number, barcode });
        } catch {
          record = unavailableRecord();
        }
        setRecent((current) => [record, ...current]);
        setResult(record);
        setLayers((current) => [...current.filter((layer) => layer !== 'scan' && layer !== 'result'), 'result']);
      })();
    },
    [selectedCategory],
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
          onForgot={(value) => {
            setEmail(value);
            setNotice(COPY.codeSent);
            setAuthMode('reset');
          }}
          onResetDone={() => {
            setNotice(COPY.passwordChanged);
            setAuthMode('login');
          }}
        />
      );
    }
    if (screen === 'home' && me) {
      return (
        <HomeScreen
          avatarId={me.avatarId ?? 'a1'}
          selectedCategory={selectedCategory}
          recent={recent}
          onSelectCategory={setSelectedCategory}
          onOpenProfile={() => openLayer('profile')}
          onScan={() => openLayer('scan')}
          onOpenResult={(record) => {
            setResult(record);
            openLayer('result');
          }}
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
        {layers.includes('result') && result ? <ResultLayer record={result} onClose={closeTopLayer} /> : null}
        {layers.includes('profile') && session && me ? (
          <ProfileLayer
            email={session.email}
            me={me}
            busy={profileBusy}
            error={profileError}
            onClose={closeTopLayer}
            onAvatar={(avatarId) => void saveAvatar(avatarId)}
            onLogout={logout}
          />
        ) : null}
      </ThemeContext.Provider>
    </FontsContext.Provider>
  );
};
