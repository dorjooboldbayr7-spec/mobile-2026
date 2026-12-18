import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, TextInput } from 'react-native';
import { Shell, Field, Btn, Err, Title } from '../components/UI';
import Logo from '../components/Logo';
import { colors } from '../theme';
import { kind, login, sendCode } from '../auth';
import * as api from '../api';
import ApiLog from '../components/ApiLog';

export default function LoginScreen({ onBack, onSuccess, onSignUp, onForgot, onNeedVerify, onPublicData, prefill, notice }) {
  const [id, setId] = useState(prefill || '');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState([]);
  const [pubErr, setPubErr] = useState('');

  const [srv, setSrv] = useState(api.getBase());
  const [editing, setEditing] = useState(false);
  const [srvIn, setSrvIn] = useState('');

  // 2 PUBLIC request (token heregguy): GET /api/live, GET /api/highlights
  const loadPublic = () => {
    setPubErr('');
    return Promise.allSettled([api.getLive(), api.getHighlights()]).then(([a, b]) => {
      const matches = a.status === 'fulfilled' ? a.value.matches : [];
      const highlights = b.status === 'fulfilled' ? b.value.highlights : [];
      setLive(matches);
      if (a.status === 'rejected') setPubErr(a.reason.message);
      else if (b.status === 'rejected') setPubErr(b.reason.message);
      if (onPublicData) onPublicData({ matches, highlights });
    });
  };

  useEffect(() => {
    setSrv(api.getBase());
    loadPublic();
  }, []);

  const saveServer = async () => {
    const v = await api.setBase(srvIn);
    setSrv(v);
    setEditing(false);
    setErr('');
    loadPublic();
  };

  const go = async () => {
    setErr('');
    if (!kind(id)) return setErr('Email esvel utasnii dugaaraa zuv oruulna uu.');
    if (!pw) return setErr('Nuuts ugee oruulna uu.');
    setLoading(true);
    const r = await login(id, pw);
    setLoading(false);
    if (r.error === 'unverified') {
      const c = await sendCode(id);
      if (c.error) return setErr(c.error);
      return onNeedVerify(id, c.shownCode);
    }
    if (r.error) return setErr(r.error);
    onSuccess(r.user);
  };

  const soon = (n) => Alert.alert(n, 'Udahgui nemegdene.');

  return (
    <Shell onBack={onBack}>
      <View style={{ alignItems: 'center', marginBottom: 26 }}><Logo size={44} /></View>
      <Title title="Welcome back" sub="Sign in to continue watching live sports" />
      {!!notice && (
        <View style={s.notice}><Text style={s.noticeT}>{notice}</Text></View>
      )}
      <Field icon="person-outline" label="Email or phone" placeholder="you@example.com / 99112233" keyboardType="email-address" value={id} onChangeText={setId} />
      <Field icon="lock-closed-outline" label="Password" placeholder="********" secure value={pw} onChangeText={setPw} />
      <TouchableOpacity style={{ alignSelf: 'flex-end', marginTop: 12 }} onPress={onForgot}>
        <Text style={s.link}>Forgot password?</Text>
      </TouchableOpacity>
      <Err text={err} />
      <Btn title="Sign In" onPress={go} loading={loading} />

      <View style={s.divRow}><View style={s.line} /><Text style={s.or}>or continue with</Text><View style={s.line} /></View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TouchableOpacity style={s.social} onPress={() => soon('Google')}><Text style={s.socialText}>Google</Text></TouchableOpacity>
        <TouchableOpacity style={s.social} onPress={() => soon('Apple')}><Text style={s.socialText}>Apple</Text></TouchableOpacity>
      </View>

      <Text style={s.footer}>
        Don't have an account? <Text style={s.link} onPress={onSignUp}>Sign Up</Text>
      </Text>

      <View style={s.pub}>
        <Text style={s.pubTitle}>Live now <Text style={s.pubTag}>PUBLIC - token heregguy</Text></Text>
        {!!pubErr && <Text style={{ color: '#FFB3C0', fontSize: 12 }}>{pubErr}</Text>}
        {live.slice(0, 3).map((m) => (
          <View key={m.id} style={s.pubRow}>
            <Text style={s.pubTeams} numberOfLines={1}>{m.h} vs {m.a}</Text>
            <Text style={s.pubScore}>{m.hs} - {m.as}</Text>
          </View>
        ))}
      </View>
      <View style={s.srv}>
        <Text style={s.srvT}>Server: {srv}</Text>
        {!editing ? (
          <TouchableOpacity onPress={() => { setSrvIn(srv); setEditing(true); }}>
            <Text style={s.link}>Hayag solih / dahin oroldoh</Text>
          </TouchableOpacity>
        ) : (
          <View>
            <TextInput
              style={s.srvIn}
              value={srvIn}
              onChangeText={setSrvIn}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="172.20.10.2:3001"
              placeholderTextColor="#5A6190"
            />
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <TouchableOpacity onPress={saveServer}><Text style={s.link}>Hadgalaad shalgah</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setEditing(false)}><Text style={[s.link, { color: colors.muted }]}>Bolih</Text></TouchableOpacity>
            </View>
          </View>
        )}
      </View>
      <ApiLog title="Login deer hiigdsen request (2 public + auth)" only={['public', 'auth']} />
    </Shell>
  );
}

const s = StyleSheet.create({
  notice: { backgroundColor: 'rgba(46,200,120,0.15)', borderColor: '#2EC878', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 4 },
  noticeT: { color: '#7DF0B0', fontSize: 13 },
  link: { color: '#7C7CFF', fontWeight: '600', fontSize: 13 },
  divRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { color: colors.muted, marginHorizontal: 12, fontSize: 12 },
  social: { flex: 1, height: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14 },
  socialText: { color: '#fff', fontWeight: '600' },
  pub: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, marginTop: 22 },
  pubTitle: { color: '#fff', fontWeight: '700', fontSize: 14, marginBottom: 8 },
  pubTag: { color: '#7DF0B0', fontSize: 10, fontWeight: '700' },
  srv: { marginTop: 14 },
  srvT: { color: colors.muted, fontSize: 12, marginBottom: 4 },
  srvIn: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary, borderRadius: 10, color: '#fff', paddingHorizontal: 12, height: 42, fontSize: 14 },
  pubRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  pubTeams: { color: '#C9CDEE', fontSize: 13, flex: 1 },
  pubScore: { color: '#fff', fontWeight: '800', fontSize: 14 },
  footer: { color: colors.muted, textAlign: 'center', marginTop: 26, fontSize: 13 },
});
