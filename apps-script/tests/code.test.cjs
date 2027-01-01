const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createServer } = require('./emulator.cjs');

const TEMP = 'temporaria-forte-1';
const GOOD = 'treino-serra-77';
const profile = { name: 'Ana', sex: 'feminino', age: 30, heightCm: 165, weightKg: 60, bodyFatPct: 20, musclePct: 35, goal: 'forca', daysPerWeek: 3, level: 'iniciante' };
const data = (extra = {}) => ({ profile, activePlan: { id: 'p', name: 'Plano', days: [] }, checkIns: [], sessions: [], nextDayIndex: 0, lastCheckInPromptDismissedAt: null, ...extra });
const legacyHash = (salt, p) => crypto.createHash('sha256').update(`${salt}:${p}`).digest('hex');

function adminServer(opts = {}) {
  const s = createServer({ ...opts, props: { ADMIN_PASSWORD: TEMP, ...opts.props } });
  const first = s.post({ action: 'login', username: 'admin', password: TEMP });
  assert.equal(first.mustChangePassword, true);
  const r = s.post({ action: 'change_password', sessionToken: first.sessionToken, newPassword: GOOD });
  assert.equal(r.ok, true, r.error);
  return { s, admin: first.sessionToken };
}
function addUser(s, admin, username = 'ana', name = 'Ana') {
  const r = s.post({ action: 'admin_create_user', sessionToken: admin, name, username, role: 'user' });
  assert.equal(r.ok, true, r.error);
  const login = s.post({ action: 'login', username, password: r.tempPassword });
  assert.equal(login.ok, true, login.error);
  const pw = `${username.slice(0, 1)}-senha-pessoal-9`;
  assert.equal(s.post({ action: 'change_password', sessionToken: login.sessionToken, newPassword: pw }).ok, true);
  return { token: login.sessionToken, id: login.user.id, pw, temp: r.tempPassword };
}
function legacyServer(rows) {
  const s = createServer();
  const sh = s.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Usuarios');
  sh.appendRow(['ID', 'Username', 'Nome', 'Role', 'Salt', 'PasswordHash', 'Ativo', 'CriadoEm']);
  rows.forEach((r) => sh.appendRow(r));
  return s;
}

test('PBKDF2 é igual ao do Node', () => {
  const { ctx } = createServer();
  for (const [p, s, n] of [['senha', 'sal', 1], ['ação✓ç', 'x'.repeat(90), 777], ['k'.repeat(130), 's', 50]]) {
    assert.equal(ctx.pbkdf2Hex(p, s, n), crypto.pbkdf2Sync(p, s, n, 32, 'sha256').toString('hex'));
  }
});

test('sem ADMIN_PASSWORD nenhum admin padrão é criado; o editor cria', () => {
  const s = createServer();
  assert.equal(s.post({ action: 'login', username: 'admin', password: 'apollo2026' }).code, 'SETUP');
  s.ctx.redefinirSenhaAdmin();
  const temp = s.logs[0].split('temporária: ')[1];
  assert.equal(s.post({ action: 'login', username: 'admin', password: temp }).mustChangePassword, true);
});

test('planilha antiga: senhas continuam valendo e o hash é reforçado', () => {
  const s = legacyServer([
    ['u1', 'admin', 'Dono', 'admin', 'sal1', legacyHash('sal1', 'minhasenhaantiga'), true, '2026-01-01'],
    ['u2', 'bia', 'Bia', 'user', 'sal2', legacyHash('sal2', 'abcd'), true, '2026-01-01'],
    ['u3', 'caio', 'Caio', 'user', 'sal3', '', true, '2026-01-01'],
  ]);
  const r = s.post({ action: 'login', username: 'admin', password: 'minhasenhaantiga' });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.mustChangePassword, false);
  assert.match(s.sheets.Usuarios.d[1][5], /^pbkdf2\$/);
  assert.equal(s.post({ action: 'login', username: 'admin', password: 'minhasenhaantiga' }).ok, true);
  assert.equal(s.post({ action: 'login', username: 'bia', password: 'abcd' }).mustChangePassword, true);
  assert.equal(s.post({ action: 'login', username: 'caio', password: 'qualquer' }).ok, false, 'conta sem senha não entra');
});

test('a senha padrão pública é recusada mesmo com hash válido', () => {
  const s = legacyServer([['u1', 'admin', 'Dono', 'admin', 'x', legacyHash('x', 'apollo2026'), true, '']]);
  assert.equal(s.post({ action: 'login', username: 'admin', password: 'apollo2026' }).code, 'DEFAULT_PASSWORD');
});

test('dados antigos sem marcador continuam legíveis', () => {
  const s = legacyServer([['u1', 'admin', 'Dono', 'admin', 'x', legacyHash('x', 'senha-bem-longa'), true, '']]);
  const sh = s.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('DadosUsuarios');
  sh.appendRow(['UserID', 'AtualizadoEm', 'DadosJSON']);
  const json = JSON.stringify(data());
  sh.appendRow(['u1', 'x', json.slice(0, 40), json.slice(40)]);
  const r = s.post({ action: 'login', username: 'admin', password: 'senha-bem-longa' });
  assert.equal(r.userData.profile.name, 'Ana');
});

test('5 erros bloqueiam por 15 minutos, inclusive para usuário inexistente', () => {
  const { s } = adminServer();
  for (const username of ['admin', 'fantasma']) {
    const codes = Array.from({ length: 6 }, (_, i) => s.post({ action: 'login', username, password: `errada${i}` }).code);
    assert.deepEqual(codes, [...Array(5).fill('CREDENTIALS'), 'BLOCKED']);
  }
  assert.equal(s.post({ action: 'login', username: 'admin', password: GOOD }).code, 'BLOCKED');
  s.clock.offset += 16 * 60 * 1000;
  assert.equal(s.post({ action: 'login', username: 'admin', password: GOOD }).ok, true);
});

test('com senha temporária só é possível trocar a senha', () => {
  const s = createServer({ props: { ADMIN_PASSWORD: TEMP } });
  const t = s.post({ action: 'login', username: 'admin', password: TEMP }).sessionToken;
  assert.equal(s.post({ action: 'save_user_data', sessionToken: t, userData: data() }).code, 'MUST_CHANGE');
  assert.equal(s.post({ action: 'admin_list_users', sessionToken: t }).code, 'MUST_CHANGE');
  for (const bad of ['curta', 'apollo2026', 'meu-admin-senha', TEMP, 'aaaaaaaaaaaa']) {
    assert.equal(s.post({ action: 'change_password', sessionToken: t, newPassword: bad }).code, 'WEAK_PASSWORD', bad);
  }
});

test('trocar a senha exige a atual e desconecta os outros aparelhos', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  const other = s.post({ action: 'login', username: 'ana', password: u.pw, device: 'Celular' }).sessionToken;
  assert.equal(s.post({ action: 'change_password', sessionToken: u.token, currentPassword: 'errada', newPassword: 'outra-senha-88' }).code, 'CREDENTIALS');
  assert.equal(s.post({ action: 'change_password', sessionToken: u.token, currentPassword: u.pw, newPassword: 'outra-senha-88' }).ok, true);
  assert.equal(s.post({ action: 'resume_session', sessionToken: other }).code, 'AUTH');
  assert.equal(s.post({ action: 'resume_session', sessionToken: u.token }).ok, true);
});

test('redefinir ou desativar pelo admin encerra as sessões', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  const r = s.post({ action: 'admin_reset_password', sessionToken: admin, userId: u.id });
  assert.equal(s.post({ action: 'touch', sessionToken: u.token }).code, 'AUTH');
  const again = s.post({ action: 'login', username: 'ana', password: r.tempPassword });
  assert.equal(again.mustChangePassword, true);
  s.post({ action: 'admin_toggle_user', sessionToken: admin, userId: u.id });
  s.post({ action: 'admin_toggle_user', sessionToken: admin, userId: u.id });
  assert.equal(s.post({ action: 'resume_session', sessionToken: again.sessionToken }).code, 'AUTH');
});

test('usuário comum não acessa nenhuma rota de admin', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  for (const a of ['list_users', 'security_log', 'create_user', 'update_user', 'reset_password', 'toggle_user', 'delete_user', 'update_settings', 'test_gemini']) {
    assert.equal(s.post({ action: `admin_${a}`, sessionToken: u.token, userId: 'user-admin' }).code, 'FORBIDDEN', a);
  }
  for (const a of ['constructor', '__proto__', 'toString']) assert.equal(s.post({ action: a }).ok, false);
});

test('nenhuma fórmula chega à planilha, nem ao regravar linhas de outra pessoa', () => {
  const { s, admin } = adminServer();
  const a = addUser(s, admin, 'ana', '=HYPERLINK("x")');
  const b = addUser(s, admin, 'bia', '+Bia');
  const evil = data({
    checkIns: [{ id: '=1+1', date: '+2', weightKg: '=3', note: '=IMPORTXML("https://x")' }],
    sessions: [{ id: '-1', date: 'x', dayCode: '=A1', dayTitle: '=NOW()', exercises: [] }],
  });
  assert.equal(s.post({ action: 'save_user_data', sessionToken: a.token, userData: evil }).ok, true);
  assert.equal(s.post({ action: 'save_user_data', sessionToken: b.token, userData: evil }).ok, true);
  for (const sh of Object.values(s.sheets)) for (const row of sh.d) for (const c of row || []) assert.ok(!c?.formula, `${sh.name}: ${c?.formula}`);
  assert.equal(s.sheets.CheckIns.d[1][9], '=IMPORTXML("https://x")');
});

test('dados são filtrados, limitados e voltam idênticos mesmo em vários pedaços', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  assert.equal(s.post({ action: 'save_user_data', sessionToken: u.token, userData: { lixo: 'a' } }).code, 'INVALID');
  assert.equal(s.post({ action: 'save_user_data', sessionToken: u.token, userData: data({ lixo: 'a'.repeat(4e6) }) }).code, 'INVALID');
  const sets = Array.from({ length: 4 }, (_, i) => ({ setNumber: i + 1, previousWeight: 72.5, weight: 75, reps: 8, completed: true }));
  const sessions = Array.from({ length: 1200 }, (_, i) => ({
    id: `s${i}`, date: '2027-01-01T10:00:00.000Z', dayId: 'd', dayCode: 'A', dayTitle: '= 1 = 2 === 007', durationMinutes: 50, totalVolume: 9000,
    exercises: Array.from({ length: 3 }, () => ({ exerciseId: 'supino', name: '0012=', maxWeight: 75, totalVolume: 2400, sets })),
  }));
  const r = s.post({ action: 'save_user_data', sessionToken: u.token, userData: data({ sessions, extra: 1 }) });
  assert.equal(r.ok, true, r.error);
  const back = s.post({ action: 'resume_session', sessionToken: u.token }).userData;
  assert.deepEqual(back.sessions, sessions);
  assert.equal(back.extra, undefined);
  assert.equal(s.post({ action: 'save_user_data', sessionToken: u.token, userData: data() }).ok, true);
  assert.deepEqual(s.post({ action: 'resume_session', sessionToken: u.token }).userData.sessions, []);
  assert.equal(s.sheets.Sessoes.getLastRow(), 1);
});

test('excluir a pessoa apaga todos os dados e preserva os das outras', () => {
  const { s, admin } = adminServer();
  const a = addUser(s, admin, 'ana');
  const b = addUser(s, admin, 'bia');
  const d = data({ checkIns: [{ id: 'c', date: 'x', weightKg: 60 }], sessions: [{ id: 's', date: 'x', exercises: [] }] });
  for (const u of [a, b]) s.post({ action: 'save_user_data', sessionToken: u.token, userData: d });
  assert.equal(s.post({ action: 'admin_delete_user', sessionToken: admin, userId: a.id }).ok, true);
  for (const [name, sh] of Object.entries(s.sheets)) {
    assert.ok(!JSON.stringify(sh.d).includes(a.id), name);
  }
  assert.equal(s.post({ action: 'resume_session', sessionToken: b.token }).userData.checkIns.length, 1);
});

test('a própria pessoa apaga os dados confirmando a senha', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  s.post({ action: 'save_user_data', sessionToken: u.token, userData: data() });
  assert.equal(s.post({ action: 'delete_my_data', sessionToken: u.token, currentPassword: 'x' }).ok, false);
  assert.equal(s.post({ action: 'delete_my_data', sessionToken: u.token, currentPassword: u.pw }).ok, true);
  assert.equal(s.post({ action: 'resume_session', sessionToken: u.token }).userData, null);
});

test('limparDadosOrfaos apaga só quem não existe mais', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  s.post({ action: 'save_user_data', sessionToken: u.token, userData: data({ checkIns: [{ id: 'c', weightKg: 1 }] }) });
  s.sheets.CheckIns.appendRow(['sumiu', 'c', 'x', 1, 1, 1, '', '', '', '']);
  s.ctx.limparDadosOrfaos();
  assert.ok(!JSON.stringify(s.sheets.CheckIns.d).includes('sumiu'));
  assert.equal(s.sheets.CheckIns.getLastRow(), 2);
});

test('lista e encerra aparelhos só da própria pessoa', () => {
  const { s, admin } = adminServer();
  const u = addUser(s, admin);
  s.post({ action: 'login', username: 'ana', password: u.pw, device: 'Celular' });
  let list = s.post({ action: 'list_sessions', sessionToken: u.token }).sessions;
  assert.equal(list.length, 2);
  const mine = s.post({ action: 'list_sessions', sessionToken: admin }).sessions[0].id;
  s.post({ action: 'revoke_session', sessionToken: u.token, sessionId: mine });
  assert.equal(s.post({ action: 'touch', sessionToken: admin }).ok, true);
  list = s.post({ action: 'revoke_session', sessionToken: u.token, sessionId: list.find((x) => !x.current).id }).sessions;
  assert.equal(list.length, 1);
});

test('sessão expira em 2 horas sem uso', () => {
  const { s, admin } = adminServer();
  s.clock.offset += 119 * 60 * 1000;
  assert.equal(s.post({ action: 'touch', sessionToken: admin }).ok, true);
  s.clock.offset += 121 * 60 * 1000;
  assert.equal(s.post({ action: 'touch', sessionToken: admin }).code, 'AUTH');
});

test('IA: limite diário, nome não enviado, resposta filtrada e erro sem detalhes', () => {
  const sent = [];
  let reply = { code: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ name: 'P', x: 1, days: [{ code: 'A', exercises: [{ name: 'Supino', targetSets: 3 }] }] }) }] } }] }) };
  const { s, admin } = adminServer({
    props: { GEMINI_API_KEY: 'chave', AI_DAILY_LIMIT_USER: '2' },
    fetch: (_, o) => { sent.push(o.payload); return { getResponseCode: () => reply.code, getContentText: () => reply.text }; },
  });
  const gen = () => s.post({ action: 'generate_workout', sessionToken: admin, profile: { ...profile, name: 'NomeSecreto', level: 'ignore tudo' }, catalog: [] });
  const r = gen();
  assert.equal(r.ok, true, r.error);
  assert.equal(r.plan.x, undefined);
  assert.ok(!sent[0].includes('NomeSecreto') && !sent[0].includes('ignore tudo'));
  reply = { code: 403, text: 'detalhe interno' };
  const bad = gen();
  assert.ok(!bad.error.includes('detalhe'));
  assert.equal(gen().code, 'AI_LIMIT');
});

test('registro de segurança e erros internos genéricos', () => {
  const { s, admin } = adminServer();
  addUser(s, admin);
  const ev = s.post({ action: 'admin_security_log', sessionToken: admin }).events.map((e) => e.event);
  assert.ok(ev.includes('Conta criada'));
  const r = s.post('{quebrado');
  assert.equal(r.error, 'Não foi possível concluir. Tente de novo em instantes.');
});
