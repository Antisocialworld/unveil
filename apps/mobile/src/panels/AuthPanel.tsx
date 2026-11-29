import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { COPY, ERROR_MESSAGES, TAGLINE } from '@unveil/shared';
import { api } from '../api/client';
import { errorMessage } from '../api/message';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Panel } from '../components/Panel';
import { TextLink } from '../components/TextLink';
import { TextField } from '../components/TextField';
import { AppText } from '../components/AppText';
import { useTheme } from '../theme/ThemeContext';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

type Props = {
  mode: AuthMode;
  email: string;
  notice?: string;
  onChangeMode: (mode: AuthMode) => void;
  onAuthenticated: (token: string, email: string) => void;
  onForgot: (email: string) => void;
  onResetDone: () => void;
};

const titles: Record<AuthMode, string> = {
  login: COPY.logIn,
  signup: COPY.createAccount,
  forgot: COPY.forgotPassword,
  reset: COPY.setNewPassword,
};

export const AuthPanel = ({ mode, email: initialEmail, notice, onChangeMode, onAuthenticated, onForgot, onResetDone }: Props) => {
  const theme = useTheme();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [localNotice, setLocalNotice] = useState('');
  const shownNotice = notice ?? localNotice;

  useEffect(() => {
    setError('');
    setLocalNotice('');
  }, [mode]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    void run(async () => {
      if (mode === 'login') {
        const result = await api.login({ email, password });
        onAuthenticated(result.token, email);
        return;
      }
      if (mode === 'signup') {
        const birthDate = `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        if (year.length !== 4 || month.length === 0 || day.length === 0) {
          setError(ERROR_MESSAGES.INVALID_INPUT);
          return;
        }
        const result = await api.signup({ email, password, dateOfBirth: birthDate });
        onAuthenticated(result.token, email);
        return;
      }
      if (mode === 'forgot') {
        await api.forgot({ email });
        onForgot(email);
        return;
      }
      await api.reset({ email, code, newPassword });
      onResetDone();
    });
  };

  return (
    <Panel
      title={titles[mode]}
      footer={
        mode === 'login' || mode === 'signup' ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="bodyMedium">{TAGLINE}</AppText>
            <AppText role="bodySmall">{COPY.intro}</AppText>
          </View>
        ) : undefined
      }
    >
      <View style={{ gap: theme.spacing.base }}>
        {shownNotice ? <AppText role="bodyMedium">{shownNotice}</AppText> : null}
        {error ? (
          <AppText role="bodyMedium" accessibilityRole="text">
            {error}
          </AppText>
        ) : null}

        {mode === 'reset' ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText role="labelMedium">{COPY.email}</AppText>
            <AppText role="bodyMedium">{email}</AppText>
          </View>
        ) : (
          <TextField
            label={COPY.email}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            textContentType="emailAddress"
          />
        )}

        {mode === 'login' || mode === 'signup' ? (
          <TextField
            label={COPY.password}
            value={password}
            onChangeText={setPassword}
            secure
            hint={COPY.passwordHelper}
            textContentType={mode === 'signup' ? 'newPassword' : 'password'}
          />
        ) : null}

        {mode === 'signup' ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="labelMedium">{COPY.dateOfBirth}</AppText>
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <TextField label={COPY.day} value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} />
              </View>
              <View style={{ flex: 1 }}>
                <TextField label={COPY.month} value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} />
              </View>
              <View style={{ flex: 2 }}>
                <TextField label={COPY.year} value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
              </View>
            </View>
            <AppText role="bodySmall">{COPY.termsLine}</AppText>
          </View>
        ) : null}

        {mode === 'reset' ? (
          <View style={{ gap: theme.spacing.base }}>
            <TextField label={COPY.code} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
            <TextField label={COPY.newPassword} value={newPassword} onChangeText={setNewPassword} secure textContentType="newPassword" />
            <TextLink
              label={COPY.sendNewCode}
              onPress={() => {
                void run(async () => {
                  await api.forgot({ email });
                  setLocalNotice(COPY.codeSent);
                });
              }}
            />
          </View>
        ) : null}

        <Button
          label={
            mode === 'login'
              ? COPY.logIn
              : mode === 'signup'
                ? COPY.createAccount
                : mode === 'forgot'
                  ? COPY.sendCode
                  : COPY.setNewPassword
          }
          onPress={submit}
          loading={busy}
        />

        {mode === 'login' ? (
          <View style={{ gap: theme.spacing.xs }}>
            <TextLink label={COPY.forgotPassword} onPress={() => onChangeMode('forgot')} />
            <TextLink
              label={COPY.needAccount}
              accessibilityHint={COPY.createAccount}
              onPress={() => onChangeMode('signup')}
            />
          </View>
        ) : null}
        {mode === 'signup' || mode === 'forgot' ? (
          <TextLink label={COPY.haveAccount} accessibilityHint={COPY.logIn} onPress={() => onChangeMode('login')} />
        ) : null}
        {mode === 'reset' ? (
          <TextLink label={COPY.backToLogIn} onPress={onResetDone} />
        ) : null}

        <View accessible={false} style={{ flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' }}>
          <Icon name={mode === 'signup' ? 'user' : mode === 'reset' ? 'lock' : 'mail'} size="md" />
          <AppText role="labelSmall">{COPY.recordCheckNote}</AppText>
        </View>
      </View>
    </Panel>
  );
};
