import React, { useState } from 'react';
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
import { currentUser, logout, resetPassword } from './auth';
import * as api from './api';
import { SKIP_LOGIN } from './config';

export default function App() {
  const [screen, setScreen] = useState('splash');
  const [user, setUser] = useState(null);
  const [ctx, setCtx] = useState({ id: '', mode: 'signup', code: null, resetToken: null });
  const [prefill, setPrefill] = useState('');
  const [showLive, setShowLive] = useState(false); // buh sportiin LIVE dels
  const [notice, setNotice] = useState('');
  const [pub, setPub] = useState({ matches: [], highlights: [] }); // PUBLIC data (Login deer avsan)

  const afterSplash = async () => {
    if (SKIP_LOGIN) {
      setUser({ name: 'Fan', guest: true });
      setScreen('home');
      return;
    }
    await api.loadBase(); // hadgalsan server hayag
    const u = await currentUser(); // PRIVATE: GET /api/me
    if (u) {
      // token baigaa tul Login-g davaad shuud Home: public 2-g end ni avna
      const [a, b] = await Promise.allSettled([api.getLive(), api.getHighlights()]);
      setPub({
        matches: a.status === 'fulfilled' ? a.value.matches : [],
        highlights: b.status === 'fulfilled' ? b.value.highlights : [],
      });
      setUser(u);
      setScreen('home');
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
          setUser(u);
          setScreen('home');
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
  } else {
    content = showLive ? (
      <LiveScreen onBack={() => setShowLive(false)} />
    ) : (
      <HomeScreen user={user} matches={pub.matches} highlights={pub.highlights} onLogout={doLogout} onOpenLive={() => setShowLive(true)} />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {content}
    </SafeAreaProvider>
  );
}
