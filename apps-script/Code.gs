/**
 * Apollo — Back-end em Google Apps Script
 * -------------------------------------------------------------------------
 * Funções:
 *  1) Proteger sua GEMINI_API_KEY nas Propriedades do Script (lado servidor)
 *  2) Gerar treinos via API Gemini (gemini-helium / gemini-4-neon / gemini-3.5-flash-lite)
 *  3) Sincronizar seu perfil, treinos, check-ins e sessões em uma Planilha Google Sheets
 *
 * Configuração (Propriedades do Script):
 *  - GEMINI_API_KEY : sua chave da API Gemini (obrigatória para gerar treinos com IA)
 *  - APP_TOKEN      : senha/token opcional para restringir o acesso ao Web App
 *  - SPREADSHEET_ID : opcional (se vazio e o script estiver vinculado a uma planilha, usa ela)
 *
 * Implantação:
 *  Implantar -> Nova implantação -> App da Web
 *   - Executar como: Eu
 *   - Quem pode acessar: Qualquer pessoa
 *  Copie a URL terminada em /exec e cole na aba "Admin" do Apollo.
 */

var GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';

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

function isAuthorized(bodyToken) {
  var expected = (getProps().getProperty('APP_TOKEN') || '').trim();
  if (!expected) return true;
  return String(bodyToken || '').trim() === expected;
}

function doGet() {
  var props = getProps();
  return jsonResponse({
    ok: true,
    service: 'Apollo Apps Script API',
    hasGeminiKey: Boolean((props.getProperty('GEMINI_API_KEY') || '').trim()),
    tokenProtected: Boolean((props.getProperty('APP_TOKEN') || '').trim()),
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';

    if (!isAuthorized(body.token)) {
      return jsonResponse({
        ok: false,
        error: 'Token de acesso inválido. Verifique o campo Token no Admin do Apollo.',
      });
    }

    if (action === 'ping') {
      var props = getProps();
      return jsonResponse({
        ok: true,
        hasGeminiKey: Boolean((props.getProperty('GEMINI_API_KEY') || '').trim()),
        tokenProtected: Boolean((props.getProperty('APP_TOKEN') || '').trim()),
        message: 'Conexão estabelecida com o Google Apps Script!',
      });
    }

    if (action === 'save_state') {
      return handleSaveState(body.state);
    }

    if (action === 'load_state') {
      return handleLoadState();
    }

    if (action === 'generate_workout') {
      return handleGenerateWorkout(body.profile, body.modelId, body.catalog);
    }

    return jsonResponse({
      ok: false,
      error: 'Ação desconhecida: ' + action,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function handleSaveState(state) {
  if (!state || typeof state !== 'object') {
    return jsonResponse({ ok: false, error: 'Estado inválido para salvar.' });
  }

  var ss = getSpreadsheet();
  var nowIso = new Date().toISOString();

  // Sanitiza credenciais locais antes de gravar na planilha
  var safeState = JSON.parse(JSON.stringify(state));
  if (safeState.admin) {
    safeState.admin.apiKey = '';
    safeState.admin.appsScriptToken = '';
  }

  var stateSheet = ensureSheet(ss, 'Estado', ['AtualizadoEm', 'EstadoJSON']);
  var serialized = JSON.stringify(safeState);
  var chunkSize = 45000;
  var chunks = [];
  for (var i = 0; i < serialized.length; i += chunkSize) {
    chunks.push(serialized.slice(i, i + chunkSize));
  }
  var maxCols = Math.max(stateSheet.getLastColumn(), chunks.length + 1);
  if (maxCols > 1) {
    stateSheet.getRange(2, 1, 1, maxCols).clearContent();
  }
  stateSheet.getRange(2, 1, 1, chunks.length + 1).setValues([[nowIso].concat(chunks)]);

  // Aba legível de Check-ins
  if (Array.isArray(safeState.checkIns)) {
    var ciSheet = ensureSheet(ss, 'CheckIns', [
      'ID',
      'Data',
      'PesoKg',
      'GorduraPct',
      'MusculoPct',
      'Nota',
    ]);
    if (ciSheet.getLastRow() > 1) {
      ciSheet.getRange(2, 1, ciSheet.getLastRow() - 1, 6).clearContent();
    }
    if (safeState.checkIns.length > 0) {
      var ciRows = safeState.checkIns.map(function (c) {
        return [
          c.id || '',
          c.date || '',
          c.weightKg || 0,
          c.bodyFatPct || 0,
          c.musclePct || 0,
          c.note || '',
        ];
      });
      ciSheet.getRange(2, 1, ciRows.length, 6).setValues(ciRows);
    }
  }

  // Aba legível de Sessões de Treino
  if (Array.isArray(safeState.sessions)) {
    var sSheet = ensureSheet(ss, 'Sessoes', [
      'ID',
      'Data',
      'Codigo',
      'Titulo',
      'DuracaoMin',
      'VolumeTotalKg',
    ]);
    if (sSheet.getLastRow() > 1) {
      sSheet.getRange(2, 1, sSheet.getLastRow() - 1, 6).clearContent();
    }
    if (safeState.sessions.length > 0) {
      var sRows = safeState.sessions.map(function (s) {
        return [
          s.id || '',
          s.date || '',
          s.dayCode || '',
          s.dayTitle || '',
          s.durationMinutes || 0,
          s.totalVolume || 0,
        ];
      });
      sSheet.getRange(2, 1, sRows.length, 6).setValues(sRows);
    }
  }

  return jsonResponse({
    ok: true,
    updatedAt: nowIso,
    spreadsheetUrl: ss.getUrl(),
  });
}

function handleLoadState() {
  var ss = getSpreadsheet();
  var stateSheet = ensureSheet(ss, 'Estado', ['AtualizadoEm', 'EstadoJSON']);
  if (stateSheet.getLastRow() < 2) {
    return jsonResponse({
      ok: true,
      state: null,
      message: 'Nenhum dado salvo ainda na planilha.',
    });
  }

  var lastCol = Math.max(stateSheet.getLastColumn(), 2);
  var row = stateSheet.getRange(2, 1, 1, lastCol).getValues()[0];
  var updatedRaw = row[0];
  var updatedAt = updatedRaw instanceof Date ? updatedRaw.toISOString() : String(updatedRaw || '');
  var combined = row.slice(1).join('');
  if (!combined) {
    return jsonResponse({ ok: true, state: null });
  }

  return jsonResponse({
    ok: true,
    updatedAt: updatedAt,
    state: JSON.parse(combined),
  });
}

function handleGenerateWorkout(profile, requestedModel, catalog) {
  var apiKey = (getProps().getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    return jsonResponse({
      ok: false,
      error:
        'Configure a propriedade GEMINI_API_KEY nas Configurações do Projeto do Google Apps Script.',
    });
  }

  var modelId =
    ALLOWED_MODELS.indexOf(requestedModel) !== -1
      ? requestedModel
      : 'gemini-helium';

  var goalLabels = {
    hipertrofia: 'Hipertrofia (ganho de massa muscular)',
    emagrecimento: 'Emagrecimento e preservação muscular',
    forca: 'Ganho de força máxima',
    resistencia: 'Resistência muscular e condicionamento',
  };

  var selectedGoals = Array.isArray(profile.goals) && profile.goals.length > 0
    ? profile.goals
    : [profile.goal];
  var goalsText = selectedGoals
    .map(function (g) { return goalLabels[g] || g; })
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
