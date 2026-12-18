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

function formatSupabaseError(err, fallback = 'Error inesperado') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  return err.message || err.details || fallback;
}

async function getFxRate(fallbackRate = 60) {
  if (!sb) return fallbackRate;
  const { data, error } = await sb
    .from('fx_rates')
    .select('rate_ves_usdt')
    .eq('id', 'default')
    .maybeSingle();

  if (error) return fallbackRate;
  const rate = Number(data?.rate_ves_usdt || 0);
  return rate > 0 ? rate : fallbackRate;
}

async function getCurrentProfile(_forceRefresh = false) {
  if (!sb) {
    return { user: null, profile: null, error: 'Cliente Supabase no inicializado' };
  }

  let { data: sessionData, error: sessionErr } = await sb.auth.getSession();
  let user = sessionData?.session?.user || null;

  if (!user) {
    const { data: userData } = await sb.auth.getUser();
    user = userData?.user || null;
  }

  if (!user && sessionData?.session) {
    const { data: refreshed } = await sb.auth.refreshSession();
    user = refreshed?.session?.user || null;
  }

  if (!user) {
    return { user: null, profile: null, error: sessionErr?.message || 'Sin sesión activa' };
  }

  const { data: prof, error: selectErr } = await sb
    .from('profiles')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (selectErr) {
    console.error('Error leyendo profile:', selectErr);
    return { user, profile: null, error: selectErr.message };
  }

  if (prof) {
    return { user, profile: prof, error: null };
  }

  const defaultName = user.email ? user.email.split('@')[0] : 'Jugador';
  const { data: created, error: upsertErr } = await sb
    .from('profiles')
    .upsert(
      {
        auth_user_id: user.id,
        username: defaultName,
        is_guest: false,
        balance_usdt: 0
      },
      { onConflict: 'auth_user_id' }
    )
    .select()
    .single();

  if (upsertErr) {
    console.error('Error creando profile:', upsertErr);
    return { user, profile: null, error: upsertErr.message };
  }

  return { user, profile: created, error: null };
}
