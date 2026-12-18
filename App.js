import React, { useState, useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SplashScreen from './screens/SplashScreen';
import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import ForgotScreen from './screens/ForgotScreen';
import VerifyScreen from './screens/VerifyScreen';
import ResetScreen from './screens/ResetScreen';
import HomeScreen from './screens/HomeScreen';
import LiveScreen from './screens/LiveScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import { loadPrefs, savePrefs } from './prefs';
import { currentUser, logout, resetPassword } from './auth';
import * as api from './api';
import { SKIP_LOGIN } from './config';
import { loadLang, useLang } from './i18n';
import { applyTheme, themeColorFor, loadThemeKey, onThemeChange } from './theme';

export default function App() {
  // Apps bosoo; zuvhun Football toglolt hevtee bolno
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }, []);
  const [screen, setScreen] = useState('splash');
  const [user, setUser] = useState(null);
  const [ctx, setCtx] = useState({ id: '', mode: 'signup', code: null, resetToken: null });
  const [prefill, setPrefill] = useState('');
  const [showLive, setShowLive] = useState(false); // buh sportiin LIVE dels
  const [notice, setNotice] = useState('');
  const [pub, setPub] = useState({ matches: [], highlights: [] }); // PUBLIC data (Login deer avsan)
  const [prefs, setPrefs] = useState(null); // durtai sport, bag
  const lang = useLang(); // hel solihod dahin zurna
  const [themeV, setThemeV] = useState(0); // bagiin ongo solihod dahin zurna
  useEffect(() => onThemeChange(() => setThemeV((v) => v + 1)), []);

  // Nevtersnii daraa: songolt hiigeegui bol Onboarding, hiisen bol Home
  const enter = async (u) => {
    setUser(u);
    const p = await loadPrefs(u && u.id);
    applyTheme(themeColorFor(await loadThemeKey(), p && p.teams)); // durtai bagiin ongo
    setPrefs(p);
    setScreen(p ? 'home' : 'onboard');
  };

  const afterSplash = async () => {
    if (SKIP_LOGIN) {
      await loadLang();
      await enter({ name: 'Fan', guest: true });
      return;
    }
    await loadLang(); // hadgalsan hel (en/mn)
    await api.loadBase(); // hadgalsan server hayag
    const u = await currentUser(); // PRIVATE: GET /api/me
    if (u) {
      // token baigaa tul Login-g davaad shuud Home: public 2-g end ni avna
      const [a, b] = await Promise.allSettled([api.getLive(), api.getHighlights()]);
      setPub({
        matches: a.status === 'fulfilled' ? a.value.matches : [],
        highlights: b.status === 'fulfilled' ? b.value.highlights : [],
      });
      await enter(u);
    } else setScreen('welcome');
  };

  const startVerify = (id, mode, code) => {
    setCtx({ id, mode, code, resetToken: null });
    setScreen('verify');
  };

  const goLogin = () => {
    setNotice('');
    setScreen('login');
  };

  const doLogout = async () => {
    await logout();
    setUser(null);
    setPrefs(null);
    setShowLive(false);
    setScreen('welcome');
  };

  let content;
  if (screen === 'splash') {
    content = <SplashScreen onDone={afterSplash} />;
  } else if (screen === 'welcome') {
    content = <WelcomeScreen onGetStarted={goLogin} onSignIn={goLogin} />;
  } else if (screen === 'login') {
    content = (
      <LoginScreen
        prefill={prefill}
        notice={notice}
        onPublicData={setPub}
        onBack={() => setScreen('welcome')}
        onSignUp={() => {
          setNotice('');
          setScreen('signup');
        }}
        onForgot={() => {
          setNotice('');
          setScreen('forgot');
        }}
        onNeedVerify={(id, code) => startVerify(id, 'signup', code)}
        onSuccess={(u) => {
          setNotice('');
          setPrefill('');
          enter(u);
        }}
      />
    );
  } else if (screen === 'signup') {
    content = <SignUpScreen onBack={goLogin} onSignIn={goLogin} onNext={(id, code) => startVerify(id, 'signup', code)} />;
  } else if (screen === 'forgot') {
    content = <ForgotScreen onBack={goLogin} onNext={(id, code) => startVerify(id, 'reset', code)} />;
  } else if (screen === 'verify') {
    content = (
      <VerifyScreen
        id={ctx.id}
        mode={ctx.mode}
        initialCode={ctx.code}
        onBack={() => setScreen(ctx.mode === 'reset' ? 'forgot' : 'signup')}
        onVerified={async (resetToken) => {
          if (ctx.mode === 'reset') {
            setCtx({ ...ctx, resetToken });
            setScreen('reset');
          } else {
            setPrefill(ctx.id);
            setNotice('Amjilttai batalgaajlaa! Odoo Sign In hiine uu.');
            setScreen('login');
          }
        }}
      />
    );
  } else if (screen === 'reset') {
    content = (
      <ResetScreen
        onBack={goLogin}
        onSave={async (pw) => {
          const r = await resetPassword(ctx.resetToken, pw);
          if (r.error) return r.error;
          setPrefill(ctx.id);
          setNotice('Nuuts ug shinechlegdlee. Odoo Sign In hiine uu.');
          setScreen('login');
          return null;
        }}
      />
    );
  } else if (screen === 'onboard') {
    content = (
      <OnboardingScreen
        name={user && user.name}
        initial={prefs}
        onDone={async (p) => {
          await savePrefs(user && user.id, p);
          applyTheme(themeColorFor(await loadThemeKey(), p && p.teams));
          setPrefs(p);
          setScreen('home');
        }}
      />
    );
  } else {
    content = showLive ? (
      <LiveScreen onBack={() => setShowLive(false)} />
    ) : (
      <HomeScreen user={user} prefs={prefs} onLogout={doLogout} onEditPrefs={() => setScreen('onboard')} />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <React.Fragment key={lang + ':' + themeV}>{content}</React.Fragment>
    </SafeAreaProvider>
  );
}
