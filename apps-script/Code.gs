/**
 * Apollo — Back-end Seguro em Google Apps Script (Multi-usuário no Servidor)
 * -------------------------------------------------------------------------
 * Arquitetura segura para GitHub Pages + Google Apps Script:
 *  - Autenticação individual no servidor com senhas protegidas por salt + SHA-256
 *  - Tokens de sessão temporários (2 horas, renovados automaticamente com uso)
 *  - Cada usuário comum acessa SOMENTE os próprios treinos, cargas e métricas
 *  - Funções de Admin (usuários, modelo Gemini, configurações) bloqueadas no servidor
 *    para qualquer usuário que não tenha role === 'admin'
 *  - GEMINI_API_KEY permanece 100% oculta nas Propriedades do Script
 *
 * Propriedades do Script (Configurações do projeto -> Propriedades do script):
 *  - GEMINI_API_KEY : sua chave da API Gemini (obrigatória para geração por IA)
 *  - ADMIN_USERNAME : opcional (padrão: 'admin')
 *  - ADMIN_PASSWORD : opcional (recomendado! Usada ao criar o admin inicial)
 *  - SPREADSHEET_ID : opcional (usa a planilha vinculada ou cria automaticamente)
 *
 * Implantação:
 *  Implantar -> Nova implantação -> App da Web
 *   - Executar como: Eu
 *   - Quem pode acessar: Qualquer pessoa
 *  Copie a URL terminada em /exec e defina como variável VITE_APPS_SCRIPT_URL
 *  no GitHub (Settings -> Secrets and variables -> Actions -> Variables).
 */

var GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';
var SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 horas
var CHUNK_SIZE = 45000;

var ALLOWED_MODELS = [
  'gemini-helium',
  'gemini-4-neon',
  'gemini-3.5-flash-lite',
];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function getProps() {
  return PropertiesService.getScriptProperties();
}

function getSpreadsheet() {
  var propId = getProps().getProperty('SPREADSHEET_ID');
  if (propId && propId.trim()) {
    return SpreadsheetApp.openById(propId.trim());
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  var created = SpreadsheetApp.create('Apollo — Dados de Treino');
  getProps().setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function sha256Hex(text) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(text),
    Utilities.Charset.UTF_8,
  );
  return bytes
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? '0' + v : v;
    })
    .join('');
}

function hashPassword(password, salt) {
  return sha256Hex(String(salt) + ':' + String(password));
}

function randomSalt() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 16);
}

function sanitizeUsername(raw) {
  return String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
}

function getUsersSheet(ss) {
  return ensureSheet(ss, 'Usuarios', [
    'ID',
    'Username',
    'Nome',
    'Role',
    'Salt',
    'PasswordHash',
    'Ativo',
    'CriadoEm',
  ]);
}

function getDataSheet(ss) {
  return ensureSheet(ss, 'DadosUsuarios', [
    'UserID',
    'AtualizadoEm',
    'DadosJSON',
  ]);
}

function getSessionsSheet(ss) {
  return ensureSheet(ss, 'SessoesAuth', [
    'TokenHash',
    'UserID',
    'Role',
    'ExpiraEm',
  ]);
}

function getConfigSheet(ss) {
  return ensureSheet(ss, 'Config', ['Chave', 'Valor']);
}

function getServerSettings(ss) {
  var sheet = getConfigSheet(ss);
  var settings = {
    selectedModel: 'gemini-helium',
    checkInIntervalDays: 14,
  };
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return settings;
  var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  rows.forEach(function (r) {
    var k = String(r[0] || '');
    var v = r[1];
    if (k === 'selectedModel' && ALLOWED_MODELS.indexOf(String(v)) !== -1) {
      settings.selectedModel = String(v);
    }
    if (k === 'checkInIntervalDays') {
      var n = Number(v);
      if (n === 7 || n === 14 || n === 30) settings.checkInIntervalDays = n;
    }
  });
  return settings;
}

function setServerSetting(ss, key, value) {
  var sheet = getConfigSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === key) {
        sheet.getRange(i + 2, 2).setValue(value);
        return;
      }
    }
  }
  sheet.appendRow([key, value]);
}

function readAllUsersInternal(ss) {
  var sheet = getUsersSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  return rows
    .filter(function (r) {
      return Boolean(String(r[0] || '').trim());
    })
    .map(function (r, idx) {
      return {
        rowIndex: idx + 2,
        id: String(r[0]),
        username: sanitizeUsername(r[1]),
        name: String(r[2] || ''),
        role: String(r[3]) === 'admin' ? 'admin' : 'user',
        salt: String(r[4] || ''),
        passwordHash: String(r[5] || ''),
        active: r[6] !== false && String(r[6]).toLowerCase() !== 'false',
        createdAt:
          r[7] instanceof Date ? r[7].toISOString() : String(r[7] || new Date().toISOString()),
      };
    });
}

function toPublicUser(u) {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    role: u.role,
    active: u.active,
    hasPassword: Boolean(u.passwordHash),
    createdAt: u.createdAt,
  };
}

function saveUserDataSpace(ss, userId, space) {
  var sheet = getDataSheet(ss);
  var nowIso = new Date().toISOString();
  var serialized = JSON.stringify(space || {});
  var chunks = [];
  for (var i = 0; i < serialized.length; i += CHUNK_SIZE) {
    chunks.push(serialized.slice(i, i + CHUNK_SIZE));
  }
  var lastRow = sheet.getLastRow();
  var targetRow = -1;
  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var r = 0; r < ids.length; r++) {
      if (String(ids[r][0]) === String(userId)) {
        targetRow = r + 2;
        break;
      }
    }
  }
  if (targetRow === -1) {
    targetRow = lastRow + 1;
  }
  var maxCols = Math.max(sheet.getLastColumn(), chunks.length + 2);
  if (targetRow <= sheet.getLastRow() && maxCols > 2) {
    sheet.getRange(targetRow, 1, 1, maxCols).clearContent();
  }
  var values = [String(userId), nowIso].concat(chunks);
  sheet.getRange(targetRow, 1, 1, values.length).setValues([values]);

  // Atualiza abas legíveis de auditoria por usuário
  syncReadableLogs(ss, userId, space);
  return nowIso;
}

function syncReadableLogs(ss, userId, space) {
  if (!space || typeof space !== 'object') return;

  if (Array.isArray(space.checkIns)) {
    var ciSheet = ensureSheet(ss, 'CheckIns', [
      'UserID',
      'ID',
      'Data',
      'PesoKg',
      'GorduraPct',
      'MusculoPct',
      'IMC',
      'AguaPct',
      'Visceral',
      'Nota',
    ]);
    replaceRowsForUser(
      ciSheet,
      userId,
      10,
      space.checkIns.map(function (c) {
        return [
          String(userId),
          c.id || '',
          c.date || '',
          c.weightKg || 0,
          c.bodyFatPct || 0,
          c.musclePct || 0,
          c.bmi !== undefined ? c.bmi : '',
          c.waterPct !== undefined ? c.waterPct : '',
          c.visceralFat !== undefined ? c.visceralFat : '',
          c.note || '',
        ];
      }),
    );
  }

  if (Array.isArray(space.sessions)) {
    var sSheet = ensureSheet(ss, 'Sessoes', [
      'UserID',
      'ID',
      'Data',
      'Codigo',
      'Titulo',
      'DuracaoMin',
      'VolumeTotalKg',
    ]);
    replaceRowsForUser(
      sSheet,
      userId,
      7,
      space.sessions.map(function (s) {
        return [
          String(userId),
          s.id || '',
          s.date || '',
          s.dayCode || '',
          s.dayTitle || '',
          s.durationMinutes || 0,
          s.totalVolume || 0,
        ];
      }),
    );
  }
}

function replaceRowsForUser(sheet, userId, numCols, newRows) {
  var lastRow = sheet.getLastRow();
  var kept = [];
  if (lastRow >= 2) {
    var existing = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
    for (var i = 0; i < existing.length; i++) {
      if (String(existing[i][0]) !== String(userId)) {
        kept.push(existing[i]);
      }
    }
    sheet.getRange(2, 1, lastRow - 1, numCols).clearContent();
  }
  var finalRows = kept.concat(newRows);
  if (finalRows.length > 0) {
    sheet.getRange(2, 1, finalRows.length, numCols).setValues(finalRows);
  }
}

function loadUserDataSpace(ss, userId) {
  var sheet = getDataSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var lastCol = Math.max(sheet.getLastColumn(), 3);
  var rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(userId)) {
      var combined = rows[i].slice(2).join('');
      if (!combined) return null;
      return JSON.parse(combined);
    }
  }
  return null;
}

/** Cria o admin inicial e migra dados legados da aba Estado (se existir) */
function ensureSeeded(ss) {
  var usersSheet = getUsersSheet(ss);
  if (usersSheet.getLastRow() >= 2) return;

  var props = getProps();
  var defaultAdminUser = sanitizeUsername(props.getProperty('ADMIN_USERNAME') || 'admin');
  var defaultAdminPass = String(props.getProperty('ADMIN_PASSWORD') || 'apollo2026').trim();

  // Tenta migrar da aba legada "Estado" (v1) se houver
  var legacySheet = ss.getSheetByName('Estado');
  if (legacySheet && legacySheet.getLastRow() >= 2) {
    try {
      var lastCol = Math.max(legacySheet.getLastColumn(), 2);
      var legacyRow = legacySheet.getRange(2, 1, 1, lastCol).getValues()[0];
      var legacyJson = legacyRow.slice(1).join('');
      if (legacyJson) {
        var legacy = JSON.parse(legacyJson);
        if (legacy.admin) {
          if (legacy.admin.selectedModel) {
            setServerSetting(ss, 'selectedModel', legacy.admin.selectedModel);
          }
          if (legacy.admin.checkInIntervalDays) {
            setServerSetting(ss, 'checkInIntervalDays', Number(legacy.admin.checkInIntervalDays));
          }
        }
        if (Array.isArray(legacy.users) && legacy.users.length > 0) {
          legacy.users.forEach(function (u) {
            var salt = randomSalt();
            var rawPwd = String(u.password || (u.role === 'admin' ? defaultAdminPass : '')).trim();
            var hash = rawPwd ? hashPassword(rawPwd, salt) : '';
            usersSheet.appendRow([
              String(u.id || 'user-' + randomSalt()),
              sanitizeUsername(u.username || 'user'),
              String(u.name || 'Usuário'),
              u.role === 'admin' ? 'admin' : 'user',
              salt,
              hash,
              u.active !== false,
              u.createdAt || new Date().toISOString(),
            ]);
            var space =
              legacy.userDataById && legacy.userDataById[u.id]
                ? legacy.userDataById[u.id]
                : null;
            if (space) {
              saveUserDataSpace(ss, String(u.id), space);
            }
          });
          return;
        }
      }
    } catch (e) {
      // Se falhar migração, cria admin padrão abaixo
    }
  }

  var adminSalt = randomSalt();
  usersSheet.appendRow([
    'user-admin',
    defaultAdminUser || 'admin',
    'Administrador',
    'admin',
    adminSalt,
    hashPassword(defaultAdminPass, adminSalt),
    true,
    new Date().toISOString(),
  ]);
}

function createSession(ss, user) {
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var tokenHash = sha256Hex(token);
  var expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  var sheet = getSessionsSheet(ss);
  cleanupExpiredSessions(sheet);
  sheet.appendRow([tokenHash, user.id, user.role, expiresAt]);
  return { token: token, expiresAt: expiresAt };
}

function cleanupExpiredSessions(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  var now = Date.now();
  var kept = rows.filter(function (r) {
    var exp = r[3] instanceof Date ? r[3].getTime() : Date.parse(String(r[3] || ''));
    return !isNaN(exp) && exp > now;
  });
  if (kept.length !== rows.length) {
    sheet.getRange(2, 1, lastRow - 1, 4).clearContent();
    if (kept.length > 0) {
      sheet.getRange(2, 1, kept.length, 4).setValues(kept);
    }
  }
}

function requireSession(ss, rawToken, requireAdmin) {
  var token = String(rawToken || '').trim();
  if (!token) return { ok: false, error: 'Sessão ausente. Faça login novamente.' };

  var tokenHash = sha256Hex(token);
  var sheet = getSessionsSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return { ok: false, error: 'Sessão expirada. Faça login novamente.' };

  var rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  var now = Date.now();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === tokenHash) {
      var expMs =
        rows[i][3] instanceof Date
          ? rows[i][3].getTime()
          : Date.parse(String(rows[i][3] || ''));
      if (isNaN(expMs) || expMs <= now) {
        sheet.deleteRow(i + 2);
        return { ok: false, error: 'Sessão expirada após 2 horas. Faça login novamente.' };
      }

      var userId = String(rows[i][1]);
      var users = readAllUsersInternal(ss);
      var user = null;
      for (var j = 0; j < users.length; j++) {
        if (users[j].id === userId) {
          user = users[j];
          break;
        }
      }
      if (!user || !user.active) {
        return { ok: false, error: 'Usuário inativo ou removido.' };
      }
      if (requireAdmin && user.role !== 'admin') {
        return { ok: false, error: 'Acesso negado. Apenas administradores podem realizar esta ação.' };
      }

      // Renova validade da sessão em +2h (sliding window)
      var newExpires = new Date(now + SESSION_TTL_MS).toISOString();
      sheet.getRange(i + 2, 4).setValue(newExpires);
      return { ok: true, user: user, expiresAt: newExpires };
    }
  }

  return { ok: false, error: 'Sessão inválida ou encerrada. Faça login novamente.' };
}

function removeSession(ss, rawToken) {
  var token = String(rawToken || '').trim();
  if (!token) return;
  var tokenHash = sha256Hex(token);
  var sheet = getSessionsSheet(ss);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var rows = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0]) === tokenHash) {
      sheet.deleteRow(i + 2);
    }
  }
}

function doGet() {
  var props = getProps();
  return jsonResponse({
    ok: true,
    service: 'Apollo Apps Script API',
    authMode: 'server',
    hasGeminiKey: Boolean((props.getProperty('GEMINI_API_KEY') || '').trim()),
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = String(body.action || '');
    var ss = getSpreadsheet();
    ensureSeeded(ss);

    if (action === 'ping') {
      var props = getProps();
      return jsonResponse({
        ok: true,
        authMode: 'server',
        hasGeminiKey: Boolean((props.getProperty('GEMINI_API_KEY') || '').trim()),
        message: 'Servidor Apollo conectado (autenticação individual ativa)!',
      });
    }

    if (action === 'login') {
      return handleLogin(ss, body.username, body.password);
    }

    if (action === 'resume_session') {
      return handleResumeSession(ss, body.sessionToken);
    }

    if (action === 'logout') {
      removeSession(ss, body.sessionToken);
      return jsonResponse({ ok: true });
    }

    if (action === 'save_user_data') {
      var authSave = requireSession(ss, body.sessionToken, false);
      if (!authSave.ok) return jsonResponse(authSave);
      var updatedAt = saveUserDataSpace(ss, authSave.user.id, body.userData);
      return jsonResponse({
        ok: true,
        updatedAt: updatedAt,
        expiresAt: authSave.expiresAt,
      });
    }

    if (action === 'generate_workout') {
      var authGen = requireSession(ss, body.sessionToken, false);
      if (!authGen.ok) return jsonResponse(authGen);
      var settings = getServerSettings(ss);
      var modelToUse =
        authGen.user.role === 'admin' && body.modelId && ALLOWED_MODELS.indexOf(body.modelId) !== -1
          ? body.modelId
          : settings.selectedModel;
      return handleGenerateWorkout(body.profile, modelToUse, body.catalog);
    }

    // ---- Rotas exclusivas de Admin ----
    if (action === 'admin_list_users') {
      var authList = requireSession(ss, body.sessionToken, true);
      if (!authList.ok) return jsonResponse(authList);
      return jsonResponse({
        ok: true,
        users: readAllUsersInternal(ss).map(toPublicUser),
      });
    }

    if (action === 'admin_create_user') {
      var authCreate = requireSession(ss, body.sessionToken, true);
      if (!authCreate.ok) return jsonResponse(authCreate);
      return handleAdminCreateUser(ss, body);
    }

    if (action === 'admin_update_user') {
      var authUpd = requireSession(ss, body.sessionToken, true);
      if (!authUpd.ok) return jsonResponse(authUpd);
      return handleAdminUpdateUser(ss, authUpd.user, body);
    }

    if (action === 'admin_toggle_user') {
      var authTog = requireSession(ss, body.sessionToken, true);
      if (!authTog.ok) return jsonResponse(authTog);
      return handleAdminToggleUser(ss, authTog.user, body.userId);
    }

    if (action === 'admin_delete_user') {
      var authDel = requireSession(ss, body.sessionToken, true);
      if (!authDel.ok) return jsonResponse(authDel);
      return handleAdminDeleteUser(ss, authDel.user, body.userId);
    }

    if (action === 'admin_update_settings') {
      var authSet = requireSession(ss, body.sessionToken, true);
      if (!authSet.ok) return jsonResponse(authSet);
      if (body.selectedModel && ALLOWED_MODELS.indexOf(body.selectedModel) !== -1) {
        setServerSetting(ss, 'selectedModel', body.selectedModel);
      }
      if (body.checkInIntervalDays) {
        var days = Number(body.checkInIntervalDays);
        if (days === 7 || days === 14 || days === 30) {
          setServerSetting(ss, 'checkInIntervalDays', days);
        }
      }
      return jsonResponse({ ok: true, settings: getServerSettings(ss) });
    }

    if (action === 'admin_test_gemini') {
      var authTest = requireSession(ss, body.sessionToken, true);
      if (!authTest.ok) return jsonResponse(authTest);
      return handleTestGemini(body.modelId || getServerSettings(ss).selectedModel);
    }

    return jsonResponse({
      ok: false,
      error: 'Ação desconhecida ou desatualizada: ' + action,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function handleLogin(ss, rawUsername, rawPassword) {
  var username = sanitizeUsername(rawUsername);
  var password = String(rawPassword || '').trim();
  if (!username) {
    return jsonResponse({ ok: false, error: 'Informe o usuário.' });
  }

  var users = readAllUsersInternal(ss);
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].username === username) {
      found = users[i];
      break;
    }
  }

  if (!found || !found.active) {
    return jsonResponse({ ok: false, error: 'Usuário ou senha inválidos.' });
  }

  if (found.passwordHash) {
    var candidate = hashPassword(password, found.salt);
    if (candidate !== found.passwordHash) {
      return jsonResponse({ ok: false, error: 'Usuário ou senha inválidos.' });
    }
  }

  var sess = createSession(ss, found);
  var userData = loadUserDataSpace(ss, found.id);
  var settings = getServerSettings(ss);
  var payload = {
    ok: true,
    sessionToken: sess.token,
    expiresAt: sess.expiresAt,
    user: toPublicUser(found),
    userData: userData,
    settings: settings,
  };
  if (found.role === 'admin') {
    payload.users = users.map(toPublicUser);
  }
  return jsonResponse(payload);
}

function handleResumeSession(ss, rawToken) {
  var auth = requireSession(ss, rawToken, false);
  if (!auth.ok) return jsonResponse(auth);
  var userData = loadUserDataSpace(ss, auth.user.id);
  var settings = getServerSettings(ss);
  var payload = {
    ok: true,
    expiresAt: auth.expiresAt,
    user: toPublicUser(auth.user),
    userData: userData,
    settings: settings,
  };
  if (auth.user.role === 'admin') {
    payload.users = readAllUsersInternal(ss).map(toPublicUser);
  }
  return jsonResponse(payload);
}

function handleAdminCreateUser(ss, body) {
  var name = String(body.name || '').trim();
  var username = sanitizeUsername(body.username);
  var password = String(body.password || '').trim();
  var role = body.role === 'admin' ? 'admin' : 'user';

  if (!name || !username) {
    return jsonResponse({ ok: false, error: 'Informe nome e usuário (login).' });
  }
  if (password && password.length < 4) {
    return jsonResponse({ ok: false, error: 'A senha deve ter pelo menos 4 caracteres.' });
  }

  var users = readAllUsersInternal(ss);
  for (var i = 0; i < users.length; i++) {
    if (users[i].username === username) {
      return jsonResponse({ ok: false, error: 'Já existe um usuário com este login.' });
    }
  }

  var id = 'user-' + new Date().getTime();
  var salt = randomSalt();
  var hash = password ? hashPassword(password, salt) : '';
  var sheet = getUsersSheet(ss);
  sheet.appendRow([id, username, name, role, salt, hash, true, new Date().toISOString()]);

  return jsonResponse({
    ok: true,
    createdUserId: id,
    users: readAllUsersInternal(ss).map(toPublicUser),
  });
}

function handleAdminUpdateUser(ss, actingAdmin, body) {
  var userId = String(body.userId || '');
  var name = String(body.name || '').trim();
  var username = sanitizeUsername(body.username);
  var password = String(body.password || '').trim();
  var role = body.role === 'admin' ? 'admin' : 'user';

  if (!name || !username) {
    return jsonResponse({ ok: false, error: 'Informe nome e usuário (login).' });
  }
  if (password && password.length < 4) {
    return jsonResponse({ ok: false, error: 'A nova senha deve ter pelo menos 4 caracteres.' });
  }

  var users = readAllUsersInternal(ss);
  var target = null;
  var adminCount = 0;
  for (var i = 0; i < users.length; i++) {
    if (users[i].role === 'admin') adminCount++;
    if (users[i].id === userId) target = users[i];
    if (users[i].id !== userId && users[i].username === username) {
      return jsonResponse({ ok: false, error: 'Já existe outro usuário com este login.' });
    }
  }
  if (!target) {
    return jsonResponse({ ok: false, error: 'Usuário não encontrado.' });
  }
  if (target.role === 'admin' && role !== 'admin' && adminCount <= 1) {
    return jsonResponse({ ok: false, error: 'O app precisa ter pelo menos 1 administrador.' });
  }
  if (target.id === actingAdmin.id && role !== 'admin') {
    return jsonResponse({ ok: false, error: 'Você não pode remover seu próprio acesso Admin.' });
  }

  var sheet = getUsersSheet(ss);
  var salt = target.salt || randomSalt();
  var hash = password ? hashPassword(password, salt) : target.passwordHash;
  sheet.getRange(target.rowIndex, 2, 1, 5).setValues([[username, name, role, salt, hash]]);

  return jsonResponse({
    ok: true,
    users: readAllUsersInternal(ss).map(toPublicUser),
  });
}

function handleAdminToggleUser(ss, actingAdmin, userId) {
  var id = String(userId || '');
  if (id === actingAdmin.id) {
    return jsonResponse({ ok: false, error: 'Você não pode desativar o usuário conectado.' });
  }
  var users = readAllUsersInternal(ss);
  var target = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].id === id) {
      target = users[i];
      break;
    }
  }
  if (!target) return jsonResponse({ ok: false, error: 'Usuário não encontrado.' });
  var sheet = getUsersSheet(ss);
  sheet.getRange(target.rowIndex, 7).setValue(!target.active);
  return jsonResponse({
    ok: true,
    users: readAllUsersInternal(ss).map(toPublicUser),
  });
}

function handleAdminDeleteUser(ss, actingAdmin, userId) {
  var id = String(userId || '');
  if (id === actingAdmin.id) {
    return jsonResponse({ ok: false, error: 'Você não pode excluir o usuário conectado.' });
  }
  var users = readAllUsersInternal(ss);
  var target = null;
  var adminCount = 0;
  for (var i = 0; i < users.length; i++) {
    if (users[i].role === 'admin') adminCount++;
    if (users[i].id === id) target = users[i];
  }
  if (!target) return jsonResponse({ ok: false, error: 'Usuário não encontrado.' });
  if (target.role === 'admin' && adminCount <= 1) {
    return jsonResponse({ ok: false, error: 'O app precisa ter pelo menos 1 administrador.' });
  }
  getUsersSheet(ss).deleteRow(target.rowIndex);
  return jsonResponse({
    ok: true,
    users: readAllUsersInternal(ss).map(toPublicUser),
  });
}

function handleTestGemini(requestedModel) {
  var apiKey = (getProps().getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    return jsonResponse({
      ok: false,
      error: 'GEMINI_API_KEY não configurada nas Propriedades do Script.',
    });
  }
  var modelId =
    ALLOWED_MODELS.indexOf(requestedModel) !== -1 ? requestedModel : 'gemini-helium';
  var url = GEMINI_BASE_URL + encodeURIComponent(modelId) + ':generateContent';
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': apiKey },
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ parts: [{ text: 'Responda apenas: OK' }] }],
      generationConfig: { maxOutputTokens: 10 },
    }),
  });
  var code = res.getResponseCode();
  if (code < 200 || code >= 300) {
    return jsonResponse({
      ok: false,
      error: 'Falha ao testar Gemini (HTTP ' + code + ').',
    });
  }
  return jsonResponse({
    ok: true,
    message: 'Gemini (' + modelId + ') respondeu com sucesso pelo servidor!',
  });
}

function handleGenerateWorkout(profile, requestedModel, catalog) {
  var apiKey = (getProps().getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    return jsonResponse({
      ok: false,
      error: 'Configure GEMINI_API_KEY nas Configurações do Projeto do Google Apps Script.',
    });
  }

  var modelId =
    ALLOWED_MODELS.indexOf(requestedModel) !== -1 ? requestedModel : 'gemini-helium';

  var goalLabels = {
    hipertrofia: 'Hipertrofia (ganho de massa muscular)',
    emagrecimento: 'Emagrecimento e preservação muscular',
    forca: 'Ganho de força máxima',
    resistencia: 'Resistência muscular e condicionamento',
  };

  var selectedGoals =
    Array.isArray(profile.goals) && profile.goals.length > 0
      ? profile.goals
      : [profile.goal];
  var goalsText = selectedGoals
    .map(function (g) {
      return goalLabels[g] || g;
    })
    .join(' + ');

  var prompt =
    'Você é um treinador de musculação especialista em fisiologia do exercício.\n' +
    'Crie um plano de treino semanal altamente assertivo para o seguinte perfil:\n' +
    '- Sexo: ' + profile.sex + '\n' +
    '- Idade: ' + profile.age + ' anos\n' +
    '- Altura: ' + profile.heightCm + ' cm\n' +
    '- Peso atual: ' + profile.weightKg + ' kg\n' +
    (profile.bmi !== undefined ? '- IMC: ' + profile.bmi + '\n' : '') +
    '- Gordura (%): ' + profile.bodyFatPct + '%\n' +
    (profile.fatWeightKg !== undefined ? '- Peso da gordura: ' + profile.fatWeightKg + ' kg\n' : '') +
    (profile.skeletalMusclePct !== undefined ? '- Massa muscular esquelética (%): ' + profile.skeletalMusclePct + '%\n' : '') +
    (profile.skeletalMuscleWeightKg !== undefined ? '- Peso da massa muscular esquelética: ' + profile.skeletalMuscleWeightKg + ' kg\n' : '') +
    '- Registro de massa muscular (%): ' + profile.musclePct + '%\n' +
    (profile.muscleWeightKg !== undefined ? '- Peso da massa muscular: ' + profile.muscleWeightKg + ' kg\n' : '') +
    (profile.waterPct !== undefined ? '- Água (%): ' + profile.waterPct + '%\n' : '') +
    (profile.waterWeightKg !== undefined ? '- Peso da água: ' + profile.waterWeightKg + ' kg\n' : '') +
    (profile.visceralFat !== undefined ? '- Gordura visceral: ' + profile.visceralFat + '\n' : '') +
    '- Objetivos principais: ' + goalsText + '\n' +
    '- Dias disponíveis por semana: ' + profile.daysPerWeek + '\n' +
    '- Nível de experiência: ' + profile.level + '\n\n' +
    'Use preferencialmente os exercícios deste catálogo (respeitando o campo "id"):\n' +
    JSON.stringify(catalog || []) +
    '\n\nRetorne EXCLUSIVAMENTE um JSON válido (pt-BR) com o formato:\n' +
    '{"name":"...","splitType":"ABCD","rationale":"...","days":[{"code":"A","title":"...","focus":"...","estimatedMinutes":55,"exercises":[{"exerciseId":"...","name":"...","muscleGroup":"...","targetSets":4,"targetReps":"8-10","restSeconds":90,"suggestedWeight":40,"notes":"..."}]}]}\n' +
    'Crie exatamente ' + Math.min(Math.max(Number(profile.daysPerWeek) || 4, 2), 7) + ' dias de treino (se 6 ou 7 dias, inclua ao menos 1 dia de recuperação ativa/core/mobilidade), cada um com 4 a 6 exercícios.';

  var url = GEMINI_BASE_URL + encodeURIComponent(modelId) + ':generateContent';
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': apiKey },
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    }),
  });

  var code = res.getResponseCode();
  var text = res.getContentText();
  if (code < 200 || code >= 300) {
    return jsonResponse({
      ok: false,
      error: 'Erro na API Gemini (HTTP ' + code + '): ' + text.slice(0, 300),
    });
  }

  var parsedResp = JSON.parse(text);
  var rawOutput =
    parsedResp &&
    parsedResp.candidates &&
    parsedResp.candidates[0] &&
    parsedResp.candidates[0].content &&
    parsedResp.candidates[0].content.parts &&
    parsedResp.candidates[0].content.parts[0]
      ? parsedResp.candidates[0].content.parts[0].text
      : '';

  if (!rawOutput) {
    return jsonResponse({ ok: false, error: 'Resposta vazia da API Gemini.' });
  }

  var cleaned = rawOutput
    .replace(/^```json\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  var planJson = JSON.parse(cleaned);
  planJson.modelUsed = modelId;

  return jsonResponse({
    ok: true,
    plan: planJson,
    modelUsed: modelId,
  });
}
