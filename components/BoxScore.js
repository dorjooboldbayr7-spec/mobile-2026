// Box score: bag songoh + STARTERS/BENCH husnegt. Toglochiin ner deer darna.
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image } from 'react-native';
import { colors } from '../theme';

const NAME_W = 132;
const COL_W = 52;
const ROW_H = 44;

export default function BoxScore({ box, onPlayer }) {
  const [ti, setTi] = useState(0);
  if (!box || box.length === 0) return <Text style={s.none}>Box score odoogoor alga (togloom ehleegui baij magadgui).</Text>;
  const t = box[Math.min(ti, box.length - 1)];

  return (
    <View>
      <View style={s.seg}>
        {box.map((b, i) => (
          <TouchableOpacity key={i} style={[s.segItem, i === ti && s.segOn]} onPress={() => setTi(i)}>
            {b.team.logo && <Image source={{ uri: b.team.logo }} style={{ width: 18, height: 18, marginRight: 6 }} />}
            <Text style={[s.segT, i === ti && { color: '#fff' }]} numberOfLines={1}>{b.team.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {t.groups.map((g) => (
        <View key={g.name} style={s.table}>
          <View style={{ flexDirection: 'row' }}>
            {/* zuun: togloch (tognmol) */}
            <View style={{ width: NAME_W }}>
              <View style={[s.cell, s.headCell, { width: NAME_W, alignItems: 'flex-start' }]}>
                <Text style={s.headT}>{g.name.toUpperCase()}</Text>
              </View>
              {g.rows.map((r, i) => (
                <TouchableOpacity key={r.id + i} onPress={() => onPlayer(r)} style={[s.cell, s.nameCell, i % 2 && s.alt]}>
                  <Text style={s.pName} numberOfLines={1}>{r.short}</Text>
                  {!!r.pos && <Text style={s.pPos}> {r.pos}</Text>}
                </TouchableOpacity>
              ))}
            </View>
            {/* baruun: statistik (hajuu tiish guilgene) */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ borderLeftWidth: 1, borderColor: colors.border }}>
              <View>
                <View style={{ flexDirection: 'row' }}>
                  {g.labels.map((l, k) => (
                    <View key={k} style={[s.cell, s.headCell]}><Text style={s.headT}>{l}</Text></View>
                  ))}
                </View>
                {g.rows.map((r, i) => (
                  <View key={r.id + i} style={[{ flexDirection: 'row' }, i % 2 && s.alt]}>
                    {g.labels.map((_, k) => (
                      <View key={k} style={s.cell}>
                        <Text style={[s.v, k === 1 && { fontWeight: '800', color: '#fff' }]}>{r.stats[k] !== undefined ? r.stats[k] : '-'}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      ))}
      <Text style={s.hint}>Togloch deer darj huviin medeelliig harna</Text>
    </View>
  );
}

const s = StyleSheet.create({
  none: { color: colors.muted, marginVertical: 16 },
  seg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 38, borderRadius: 10, paddingHorizontal: 8 },
  segOn: { backgroundColor: colors.border },
  segT: { color: colors.muted, fontWeight: '700', flexShrink: 1 },
  table: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', marginBottom: 12 },
  cell: { width: COL_W, height: ROW_H, alignItems: 'center', justifyContent: 'center' },
  headCell: { backgroundColor: '#0B0F2E', paddingHorizontal: 10 },
  headT: { color: '#fff', fontWeight: '800', fontSize: 12 },
  nameCell: { width: NAME_W, flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 10 },
  alt: { backgroundColor: 'rgba(255,255,255,0.03)' },
  pName: { color: '#fff', fontSize: 14, fontWeight: '600', flexShrink: 1 },
  pPos: { color: colors.muted, fontSize: 12 },
  v: { color: '#C9CDEE', fontSize: 13 },
  hint: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 2 },
});
