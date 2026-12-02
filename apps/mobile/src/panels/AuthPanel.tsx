import { useEffect, useRef, useState } from 'react';
import { Pressable, type ScrollViewInstance, View } from 'react-native';
import {
  COPY,
  SIGNUP_CODE_LENGTH,
  SIGNUP_RESEND_WAIT_SECONDS,
  formatCopy,
  validateLoginInput,
  validateResetInput,
  validateSignupInput,
} from '@unveil/shared';
import { api } from '../api/client';
import { errorMessage } from '../api/message';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Panel } from '../components/Panel';
import { TextLink } from '../components/TextLink';
import { TextField } from '../components/TextField';
import { AppText } from '../components/AppText';
import { useTheme } from '../theme/ThemeContext';

export type AuthMode = 'login' | 'signup' | 'confirm' | 'forgot' | 'reset';

type Props = {
  mode: AuthMode;
  email: string;
  notice?: string;
  onChangeMode: (mode: AuthMode) => void;
  onAuthenticated: (token: string, email: string) => void;
  onNeedsConfirmation: (email: string) => void;
  onForgot: (email: string) => void;
  onResetDone: () => void;
  onOpenPrivacy?: () => void;
};

const titles: Record<AuthMode, string> = {
  login: COPY.logIn,
  signup: COPY.createAccount,
  confirm: COPY.confirmEmailTitle,
  forgot: COPY.forgotPassword,
  reset: COPY.setNewPassword,
};

export const AuthPanel = ({
  mode,
  email: initialEmail,
  notice,
  onChangeMode,
  onAuthenticated,
  onNeedsConfirmation,
  onForgot,
  onResetDone,
  onOpenPrivacy,
}: Props) => {
  const theme = useTheme();
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendWait, setResendWait] = useState(0);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [error, setError] = useState('');
  const [localNotice, setLocalNotice] = useState('');
  const shownNotice = notice ?? localNotice;

  useEffect(() => {
    setError('');
    setLocalNotice('');
    setAgreedPrivacy(false);
    setCode('');
    setResendWait(mode === 'confirm' ? SIGNUP_RESEND_WAIT_SECONDS : 0);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'confirm' || resendWait <= 0) return;
    const timer = setInterval(() => {
      setResendWait((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, resendWait]);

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
        const loginError = validateLoginInput({ email, password });
        if (loginError) {
          setError(loginError);
          return;
        }
        const result = await api.login({ email, password });
        if ('needsConfirmation' in result && result.needsConfirmation) {
          onNeedsConfirmation(email);
          return;
        }
        if ('token' in result) {
          onAuthenticated(result.token, email);
        }
        return;
      }
      if (mode === 'signup') {
        const validated = validateSignupInput({ email, password, day, month, year, agreedPrivacy });
        if ('error' in validated) {
          setError(validated.error);
          return;
        }
        await api.signup({ email, password, dateOfBirth: validated.birthDate });
        onNeedsConfirmation(email);
        return;
      }
      if (mode === 'confirm') {
        const trimmedCode = code.trim();
        if (!new RegExp(`^\\d{${SIGNUP_CODE_LENGTH}}$`).test(trimmedCode)) {
          setError(COPY.confirmCodeInvalid);
          return;
        }
        const result = await api.confirmEmail({ email, code: trimmedCode });
        onAuthenticated(result.token, email);
        return;
      }
      if (mode === 'forgot') {
        await api.forgot({ email });
        onForgot(email);
        return;
      }
      const resetError = validateResetInput({ email, code, newPassword });
      if (resetError) {
        setError(resetError);
        return;
      }
      await api.reset({ email, code, newPassword });
      onResetDone();
    });
  };

  return (
    <Panel title={titles[mode]} scrollRef={scrollRef}>
      <View style={{ gap: theme.spacing.base }}>
        {shownNotice ? <AppText role="bodyMedium">{shownNotice}</AppText> : null}
        {error ? (
          <AppText role="bodyMedium" accessibilityRole="text">
            {error}
          </AppText>
        ) : null}

        {mode === 'reset' || mode === 'confirm' ? (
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
          <View style={{ gap: theme.spacing.xs }}>
            <TextField
              label={COPY.password}
              value={password}
              onChangeText={setPassword}
              secure
              hint={COPY.passwordHelper}
              autoComplete={mode === 'signup' ? 'off' : 'current-password'}
              textContentType={mode === 'signup' ? 'none' : 'password'}
            />
            {mode === 'signup' ? <AppText role="bodySmall">{COPY.passwordHelper}</AppText> : null}
          </View>
        ) : null}

        {mode === 'signup' ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="labelMedium">{COPY.dateOfBirth}</AppText>
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <TextField
                  label={COPY.day}
                  value={day}
                  onChangeText={setDay}
                  keyboardType="number-pad"
                  maxLength={2}
                  onFocus={() => scrollRef.current?.scrollToEnd({ animated: true })}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label={COPY.month}
                  value={month}
                  onChangeText={setMonth}
                  keyboardType="number-pad"
                  maxLength={2}
                  onFocus={() => scrollRef.current?.scrollToEnd({ animated: true })}
                />
              </View>
              <View style={{ flex: 2 }}>
                <TextField
                  label={COPY.year}
                  value={year}
                  onChangeText={setYear}
                  keyboardType="number-pad"
                  maxLength={4}
                  onFocus={() => scrollRef.current?.scrollToEnd({ animated: true })}
                />
              </View>
            </View>
            <View
              style={{
                minHeight: theme.minTouchTarget,
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
              }}
            >
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={COPY.privacyAgreeLabel}
                accessibilityState={{ checked: agreedPrivacy }}
                onPress={() => setAgreedPrivacy((current) => !current)}
                style={{
                  minHeight: theme.minTouchTarget,
                  minWidth: theme.minTouchTarget,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: theme.spacing.xl,
                    height: theme.spacing.xl,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: theme.borderWidth.hairline,
                    borderColor: theme.semantic.inputBorder,
                    borderRadius: theme.radius.small,
                    backgroundColor: theme.colors.surfaceContainerLowest,
                  }}
                >
                  {agreedPrivacy ? <Icon name="check" size="sm" /> : null}
                </View>
              </Pressable>
              <View style={{ flex: 1, flexShrink: 1 }}>
                {onOpenPrivacy ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={COPY.privacyAgreeLabel}
                    onPress={onOpenPrivacy}
                    style={{ minHeight: theme.minTouchTarget, justifyContent: 'center' }}
                  >
                    <AppText role="labelLarge" style={{ color: theme.semantic.accentOnSurface }}>
                      {COPY.privacyAgreeLabel}
                    </AppText>
                  </Pressable>
                ) : (
                  <AppText role="bodyMedium">{COPY.privacyAgreeLabel}</AppText>
                )}
              </View>
            </View>
          </View>
        ) : null}

        {mode === 'reset' ? (
          <View style={{ gap: theme.spacing.base }}>
            <TextField label={COPY.code} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
            <View style={{ gap: theme.spacing.xs }}>
              <TextField label={COPY.newPassword} value={newPassword} onChangeText={setNewPassword} secure textContentType="none" autoComplete="off" />
              <AppText role="bodySmall">{COPY.passwordHelper}</AppText>
            </View>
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

        {mode === 'confirm' ? (
          <TextField
            label={COPY.code}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={SIGNUP_CODE_LENGTH}
          />
        ) : null}

        <Button
          label={
            mode === 'login'
              ? COPY.logIn
              : mode === 'signup'
                ? COPY.createAccount
                : mode === 'confirm'
                  ? COPY.confirmButton
                  : mode === 'forgot'
                    ? COPY.sendCode
                    : COPY.setNewPassword
          }
          onPress={submit}
          loading={busy}
        />

        {mode === 'confirm' ? (
          <View style={{ gap: theme.spacing.xs }}>
            <TextLink
              label={
                resendWait > 0
                  ? formatCopy(COPY.resendCodeWait, { seconds: String(resendWait) })
                  : COPY.resendCode
              }
              onPress={() => {
                if (resendWait > 0 || busy) return;
                void run(async () => {
                  await api.resendCode({ email });
                  setResendWait(SIGNUP_RESEND_WAIT_SECONDS);
                  setLocalNotice(COPY.codeSent);
                });
              }}
            />
            <TextLink label={COPY.back} onPress={() => onChangeMode('login')} />
          </View>
        ) : null}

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
      </View>
    </Panel>
  );
};
