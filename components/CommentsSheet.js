// Reels-iin comment tsonh: BOT-iin hogjiltei comment + chinii comment, bot hariulna
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { botComments, botReply, getComments, addComment, fmtCount } from '../social';

export default function CommentsSheet({ item, visible, onClose, userName, onCount }) {
  const [mine, setMine] = useState([]);
  const [text, setText] = useState('');
  const [liked, setLiked] = useState({});
  const [typing, setTyping] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (item) getComments(item.id).then(setMine);
    return () => (alive.current = false);
  }, [item && item.id]);

  if (!item) return null;
  const bots = botComments(item);
  const all = [...mine, ...bots];

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    const c = { id: 'u' + Date.now(), user: userName || 'You', text: t, likes: 0, ago: 'now', mine: true };
    let list = await addComment(item.id, c);
    setMine(list);
    onCount && onCount(list.length + bots.length);
    // bot 1.5 sec-iin daraa hariulna
    setTyping(true);
    setTimeout(async () => {
      if (!alive.current) return;
      const r = { id: 'r' + Date.now(), bot: true, user: 'BanterBot', text: '@' + (userName || 'You') + ' ' + botReply(t), likes: 1, ago: 'now', reply: true };
      list = await addComment(item.id, r);
      setTyping(false);
      setMine(list);
      onCount && onCount(list.length + bots.length);
    }, 1500);
  };

  const Row = ({ c }) => {
    const on = liked[c.id];
    return (
      <View style={[s.row, c.reply && { marginLeft: 28 }]}>
        <View style={[s.av, c.bot ? { backgroundColor: '#5B5BF0' } : { backgroundColor: '#2BD47D' }]}>
          {c.bot ? <Ionicons name="hardware-chip" size={16} color="#fff" /> : <Text style={s.avT}>{(c.user || 'Y')[0].toUpperCase()}</Text>}
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.user}>{c.user}</Text>
            {c.bot && <View style={s.botTag}><Text style={s.botTagT}>BOT</Text></View>}
            <Text style={s.ago}>{c.ago}</Text>
          </View>
          <Text style={s.text}>{c.text}</Text>
        </View>
        <TouchableOpacity style={{ alignItems: 'center', width: 36 }} onPress={() => setLiked((l) => ({ ...l, [c.id]: !l[c.id] }))}>
          <Ionicons name={on ? 'heart' : 'heart-outline'} size={16} color={on ? '#FF4D6A' : colors.muted} />
          <Text style={s.cLikes}>{fmtCount(c.likes + (on ? 1 : 0))}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={s.backdrop}>
          <TouchableOpacity style={{ flex: 1 }} onPress={onClose} />
          <View style={s.sheet}>
            <View style={s.grab} />
            <View style={s.head}>
              <Text style={s.title}>{fmtCount(all.length)} comments</Text>
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto' }}><Ionicons name="close" size={22} color="#fff" /></TouchableOpacity>
            </View>
            <FlatList data={all} keyExtractor={(c) => c.id} renderItem={({ item: c }) => <Row c={c} />} style={{ flexGrow: 0, maxHeight: 420 }} contentContainerStyle={{ paddingBottom: 10 }} />
            {typing && <Text style={s.typing}>BanterBot is typing...</Text>}
            <View style={s.inputRow}>
              <TextInput value={text} onChangeText={setText} placeholder="Add a comment..." placeholderTextColor={colors.muted} style={s.input} onSubmitEditing={send} returnKeyType="send" />
              <TouchableOpacity onPress={send} style={[s.sendBtn, !text.trim() && { opacity: 0.4 }]}><Ionicons name="send" size={18} color="#fff" /></TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#0E1238', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingBottom: 26, borderTopWidth: 1, borderColor: '#2E3670' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A4180', marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  title: { color: '#fff', fontWeight: '900', fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 9 },
  av: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avT: { color: '#05071A', fontWeight: '900' },
  user: { color: '#C9CDEE', fontWeight: '800', fontSize: 12 },
  botTag: { backgroundColor: 'rgba(91,91,240,0.3)', borderRadius: 4, paddingHorizontal: 4 },
  botTagT: { color: '#B9B9FF', fontSize: 9, fontWeight: '900' },
  ago: { color: colors.muted, fontSize: 11 },
  text: { color: '#fff', fontSize: 14, marginTop: 2, lineHeight: 19 },
  cLikes: { color: colors.muted, fontSize: 10, marginTop: 2 },
  typing: { color: '#B9B9FF', fontSize: 12, fontStyle: 'italic', marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  input: { flex: 1, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', paddingHorizontal: 16 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#5B5BF0', alignItems: 'center', justifyContent: 'center' },
});
