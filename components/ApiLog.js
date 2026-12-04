import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as api from '../api';
import { colors } from '../theme';

const BG = { private: '#5B5BF0', public: '#1E9E5A', auth: '#8A6D1E' };

// Request bolgonii turul (PUBLIC / PRIVATE / AUTH), status, hugatsaag haruulna.
// only = 'public' | 'private' ... => zuvhun tuhain turliin request-iig haruulna.
export default function ApiLog({ title, only }) {
  const [logs, setLogs] = useState(api.getLogs());
  useEffect(() => api.subscribe(setLogs), []);
  const list = only ? logs.filter((l) => only.includes(l.kind)) : logs;

  return (
    <View style={s.box}>
      <Text style={s.title}>{title || 'API requests'}</Text>
      {list.length === 0 && <Text style={s.row}>Request ali ch ilgeegdeegui</Text>}
      {list.map((l) => (
        <View key={l.id} style={s.line}>
          <Text style={[s.tag, { backgroundColor: BG[l.kind] || '#444' }]}>{l.kind.toUpperCase()}</Text>
          <Text style={s.row} numberOfLines={1}>
            {l.method} {l.path}
          </Text>
          <Text style={{ color: l.status >= 200 && l.status < 300 ? '#7DF0B0' : '#E5384F', fontSize: 12, fontWeight: '700' }}>
            {l.status || 'ERR'} - {l.ms}ms
          </Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, marginTop: 14 },
  title: { color: '#C9CDEE', fontWeight: '700', marginBottom: 8, fontSize: 13 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  row: { color: '#C9CDEE', fontSize: 12, flex: 1 },
  tag: { color: '#fff', fontSize: 9, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
});
