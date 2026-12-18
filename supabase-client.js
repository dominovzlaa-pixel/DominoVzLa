const SUPABASE_URL = 'https://fllptbhbntqclnfqtuqh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_UqIFyiJZ9XIkTUa5_IZ3zg_iIUPh2dy';
const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

function saveGuestSession(name = 'Invitado', balance = 50) {
  sessionStorage.setItem('domino_guest', '1');
  sessionStorage.setItem('domino_guest_name', name);
  sessionStorage.setItem('domino_guest_bal', String(balance));
}

function clearGuestSession() {
  sessionStorage.removeItem('domino_guest');
  sessionStorage.removeItem('domino_guest_name');
  sessionStorage.removeItem('domino_guest_bal');
}

function isGuestSession() {
  return sessionStorage.getItem('domino_guest') === '1';
}

function getGuestBalance() {
  return Number(sessionStorage.getItem('domino_guest_bal') || 50);
}

function setGuestBalance(val) {
  sessionStorage.setItem('domino_guest_bal', String(val));
}

function getGuestName() {
  return sessionStorage.getItem('domino_guest_name') || 'Invitado';
}

async function getCurrentProfile() {
  if (!sb) return null;
  const { data: sessionData } = await sb.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return null;

  let { data: prof } = await sb
    .from('profiles')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (!prof) {
    const defaultName = user.email ? user.email.split('@')[0] : 'Jugador';
    const { data: created } = await sb
      .from('profiles')
      .insert({
        auth_user_id: user.id,
        username: defaultName,
        is_guest: false,
        balance_usdt: 0
      })
      .select()
      .single();
    prof = created;
  }
  return { user, profile: prof };
}
