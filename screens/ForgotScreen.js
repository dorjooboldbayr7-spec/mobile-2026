import { useState } from 'react';
import { isEmail, isPhone, sendCode } from '../auth';
import { Btn, Err, Field, Seg, Shell, Title } from '../components/UI';

export default function ForgotScreen({ onBack, onNext }) {
  const [method, setMethod] = useState('email');
  const [id, setId] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const go = async () => {
    setErr('');
    if (method === 'email' && !isEmail(id)) return setErr('Email hayagaa zuv oruulna uu.');
    if (method === 'phone' && !isPhone(id)) return setErr('Utasnii dugaaraa zuv oruulna uu.');
    setLoading(true);
    const c = await sendCode(id);
    setLoading(false);
    if (c.error) return setErr(c.error);
    onNext(id, c.shownCode);
  };

  return (
    <Shell onBack={onBack}>
      <Title title="Forgot password" sub="We will send a verification code to reset it" />
      <Seg value={method} onChange={(m) => { setMethod(m); setId(''); }} options={[['email', 'Email'], ['phone', 'Phone']]} />
      <Field
        icon={method === 'email' ? 'mail-outline' : 'call-outline'}
        placeholder={method === 'email' ? 'you@example.com' : '99112233'}
        keyboardType={method === 'email' ? 'email-address' : 'phone-pad'}
        value={id}
        onChangeText={setId}
      />
      <Err text={err} />
      <Btn title="Send code" onPress={go} loading={loading} />
    </Shell>
  );
}