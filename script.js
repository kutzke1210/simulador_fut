// ===== Estado =====
let state = {
  globalTeams: [],
  championships: [],
  currentId: null
};

const STORAGE_KEY = 'futebol_campeonatos_v2';

function current() {
  return state.championships.find(c => c.id === state.currentId) || null;
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.championships) {
        state = parsed;
        if (!state.globalTeams) state.globalTeams = [];
        return true;
      }
    }
  } catch (e) {}
  return false;
}

// ===== DOM =====
const $ = id => document.getElementById(id);
const champSelect = $('champSelect');
const newChampBtn = $('newChampBtn');
const renameChampBtn = $('renameChampBtn');
const deleteChampBtn = $('deleteChampBtn');
const formatSelect = $('formatSelect');
const returnMatchesCheck = $('returnMatches');
const thirdPlaceCheck = $('thirdPlaceMatch');
const generateBtn = $('generateBtn');
const configInfo = $('configInfo');
const matchesContainer = $('matchesContainer');
const simulateRoundBtn = $('simulateRoundBtn');
const simulateAllBtn = $('simulateAllBtn');
const standingsContainer = $('standingsContainer');
const resultModal = $('resultModal');
const modalTitle = $('modalTitle');
const modalBody = $('modalBody');

// ===== Equipes (global) =====
const eqName = $('eqName');
const eqCountry = $('eqCountry');
const eqType = $('eqType');
const plName = $('plName');
const plOverall = $('plOverall');
const plPosition = $('plPosition');
const plNumber = $('plNumber');
const addPlayerBtn = $('addPlayerBtn');
const fillPlayersBtn = $('fillPlayersBtn');
const eqPlayerList = $('eqPlayerList');
const eqPlayerCount = $('eqPlayerCount');
const saveTeamBtn = $('saveTeamBtn');
const clearTeamBtn = $('clearTeamBtn');
const registeredTeams = $('registeredTeams');
const equipeFormTitle = $('equipeFormTitle');

let editingTeamId = null;
let tempPlayers = [];

function resetTeamForm() {
  eqName.value = '';
  eqCountry.value = '';
  eqType.value = 'club';
  plName.value = '';
  plOverall.value = '';
  plPosition.value = 'Goleiro';
  plNumber.value = '';
  tempPlayers = [];
  editingTeamId = null;
  equipeFormTitle.textContent = 'Nova Equipe';
  renderTempPlayers();
}

function teamOverall() {
  if (tempPlayers.length === 0) return '--';
  const avg = tempPlayers.reduce((s, p) => s + p.overall, 0) / tempPlayers.length;
  return avg.toFixed(1);
}

function teamTotalPrice() {
  if (tempPlayers.length === 0) return 0;
  return tempPlayers.reduce((s, p) => s + calcPrice(p.overall), 0);
}

function updateTeamOverallDisplay() {
  const el = $('teamOverallDisplay');
  if (el) {
    const avg = teamOverall();
    const total = formatPrice(teamTotalPrice());
    el.textContent = avg === '--' ? 'Overall: --' : `Overall: ${avg} · Valor: ${total}`;
  }
}

function renderTempPlayers() {
  if (tempPlayers.length === 0) {
    eqPlayerList.innerHTML = '<p class="info-text" style="padding:8px 0">Nenhum jogador adicionado.</p>';
  } else {
    eqPlayerList.innerHTML = tempPlayers.map((p, i) =>
      `<div class="player-entry">
        <span class="p-number">${p.number}</span>
        <span class="p-pos-badge">${posAbbr(p.position || 'Meio-Campista')}</span>
        <input type="text" class="p-name-input" value="${escapeHtml(p.name)}" maxlength="30" data-idx="${i}">
        <input type="number" class="p-overall-input" value="${p.overall}" min="1" max="99" data-idx="${i}">
        <span class="p-price">${formatPrice(calcPrice(p.overall))}</span>
        <span class="p-remove" data-idx="${i}">&times;</span>
      </div>`
    ).join('');
    document.querySelectorAll('#eqPlayerList .p-remove').forEach(el => {
      el.addEventListener('click', () => {
        tempPlayers.splice(Number(el.dataset.idx), 1);
        renderTempPlayers();
      });
    });
    document.querySelectorAll('#eqPlayerList .p-name-input').forEach(el => {
      el.addEventListener('change', function () {
        const idx = Number(this.dataset.idx);
        const val = this.value.trim();
        if (val) {
          tempPlayers[idx].name = val;
        } else {
          this.value = tempPlayers[idx].name;
        }
      });
    });
    document.querySelectorAll('#eqPlayerList .p-overall-input').forEach(el => {
      el.addEventListener('change', function () {
        const idx = Number(this.dataset.idx);
        const val = parseInt(this.value);
        if (!isNaN(val) && val >= 1 && val <= 99) {
          tempPlayers[idx].overall = val;
        } else {
          this.value = tempPlayers[idx].overall;
        }
        updateTeamOverallDisplay();
        this.closest('.player-entry').querySelector('.p-price').textContent = formatPrice(calcPrice(val));
      });
    });
  }
  eqPlayerCount.textContent = `${tempPlayers.length} jogador(es)`;
  updateTeamOverallDisplay();
}

addPlayerBtn.addEventListener('click', () => {
  const name = plName.value.trim();
  const overall = parseInt(plOverall.value);
  const position = plPosition.value;
  const number = parseInt(plNumber.value);
  if (!name) return alert('Digite o nome do jogador.');
  if (isNaN(overall) || overall < 1 || overall > 99) return alert('Overall deve ser entre 1 e 99.');
  if (isNaN(number) || number < 1 || number > 99) return alert('Número da camisa deve ser entre 1 e 99.');
  if (tempPlayers.some(p => p.number === number)) return alert(`Camisa ${number} já usada.`);
  if (tempPlayers.length >= 26) return alert('Máximo de 26 jogadores por equipe.');

  tempPlayers.push({ name, overall, position, number, id: Date.now() + Math.random() });
  plName.value = '';
  plOverall.value = '';
  plPosition.value = 'Goleiro';
  plNumber.value = '';
  plName.focus();
  renderTempPlayers();
});

const DEFAULT_PLAYER_NAMES = [
  'João Paulo', 'Rafael', 'Matheus', 'Carlos Eduardo',
  'Marcelo', 'Thiago', 'Alex', 'Bruno', 'Felipe', 'Diego',
  'Lucas', 'Gabriel', 'Pedro', 'Fernando', 'Gustavo',
  'Ricardo', 'André', 'Vinícius', 'Arthur', 'Igor',
  'Mateus', 'Fábio', 'Leandro', 'Rodrigo', 'Eduardo',
  'Ramon', 'Cristiano', 'Daniel', 'Henrique', 'Jorge'
];

const DEFAULT_PLAYER_POSITIONS = [
  'Goleiro', 'Goleiro', 'Goleiro',
  'Zagueiro', 'Zagueiro', 'Zagueiro', 'Zagueiro',
  'Lateral', 'Lateral', 'Lateral',
  'Meio-Campista', 'Meio-Campista', 'Meio-Campista', 'Meio-Campista', 'Meio-Campista', 'Meio-Campista',
  'Ponta', 'Ponta', 'Ponta',
  'Atacante', 'Atacante', 'Atacante', 'Atacante', 'Atacante',
  'Zagueiro', 'Meio-Campista', 'Ponta', 'Atacante', 'Lateral', 'Atacante'
];

fillPlayersBtn.addEventListener('click', () => {
  if (tempPlayers.length >= 26) return alert('Máximo de 26 jogadores atingido.');
  const usedNumbers = new Set(tempPlayers.map(p => p.number));
  let nextNum = 1;
  for (let i = 0; i < DEFAULT_PLAYER_NAMES.length; i++) {
    if (tempPlayers.length >= 26) break;
    while (usedNumbers.has(nextNum)) nextNum++;
    if (nextNum > 99) break;
    const overall = 70 + Math.floor(Math.random() * 16);
    tempPlayers.push({
      name: DEFAULT_PLAYER_NAMES[i],
      overall,
      position: DEFAULT_PLAYER_POSITIONS[i] || 'Meio-Campista',
      number: nextNum,
      id: Date.now() + Math.random() + tempPlayers.length
    });
    usedNumbers.add(nextNum);
    nextNum++;
  }
  renderTempPlayers();
});

plName.addEventListener('keydown', e => { if (e.key === 'Enter') plOverall.focus(); });
plOverall.addEventListener('keydown', e => { if (e.key === 'Enter') plPosition.focus(); });
plPosition.addEventListener('keydown', e => { if (e.key === 'Enter') plNumber.focus(); });
plNumber.addEventListener('keydown', e => { if (e.key === 'Enter') addPlayerBtn.click(); });

saveTeamBtn.addEventListener('click', () => {
  const name = eqName.value.trim();
  const country = eqCountry.value.trim();
  const type = eqType.value;

  if (!name) return alert('Digite o nome da equipe.');
  if (!country) return alert('Digite o país.');
  if (tempPlayers.length < 11) return alert(`Mínimo de 11 jogadores. Atualmente: ${tempPlayers.length}`);

  if (editingTeamId) {
    const team = state.globalTeams.find(t => t.id === editingTeamId);
    if (team) {
      team.name = name;
      team.country = country;
      team.type = type;
      team.players = tempPlayers.map(p => ({ ...p }));
    }
  } else {
    state.globalTeams.push({
      id: Date.now(),
      name,
      country,
      type,
      players: tempPlayers.map(p => ({ ...p }))
    });
  }

  saveState();
  resetTeamForm();
  renderRegisteredTeams();
});

clearTeamBtn.addEventListener('click', resetTeamForm);

function editTeam(id) {
  const team = state.globalTeams.find(t => t.id === id);
  if (!team) return;
  editingTeamId = id;
  equipeFormTitle.textContent = 'Editar Equipe';
  eqName.value = team.name;
  eqCountry.value = team.country;
  eqType.value = team.type;
  tempPlayers = team.players.map(p => ({ ...p, position: p.position || 'Meio-Campista' }));
  renderTempPlayers();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteTeam(id) {
  if (!confirm('Excluir esta equipe?')) return;
  state.globalTeams = state.globalTeams.filter(t => t.id !== id);
  saveState();
  if (editingTeamId === id) resetTeamForm();
  renderRegisteredTeams();
}

function renderRegisteredTeams() {
  if (state.globalTeams.length === 0) {
    registeredTeams.innerHTML = '<p class="info-text">Nenhuma equipe cadastrada.</p>';
    return;
  }

  // Sort: seleções primeiro, depois clubes
  const sorted = [...state.globalTeams].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'national' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  registeredTeams.innerHTML = sorted.map(t => {
    const label = t.type === 'national' ? '🇧🇷 Seleção' : '🏟️ Clube';
    const badgeClass = t.type === 'national' ? 'national' : 'club';
    return `
      <div class="registered-team-card">
        <div class="rt-info">
          <div class="rt-name">${escapeHtml(t.name)}</div>
          <div class="rt-detail"><span class="team-type-badge ${badgeClass}">${label}</span> &middot; ${escapeHtml(t.country)}</div>
        </div>
        <div class="rt-players">${t.players.length} jog.${t.players.length > 0 ? ' &middot; ' + (t.players.reduce((s,p) => s + p.overall, 0) / t.players.length).toFixed(1) + ' &middot; ' + formatPrice(t.players.reduce((s,p) => s + calcPrice(p.overall), 0)) : ''}</div>
        <div class="rt-actions">
          <button class="btn btn-primary btn-sm edit-team-btn" data-id="${t.id}">Editar</button>
          <button class="btn btn-danger btn-sm delete-team-btn" data-id="${t.id}">Excluir</button>
        </div>
      </div>`;
  }).join('');

  document.querySelectorAll('.edit-team-btn').forEach(el => {
    el.addEventListener('click', () => editTeam(Number(el.dataset.id)));
  });
  document.querySelectorAll('.delete-team-btn').forEach(el => {
    el.addEventListener('click', () => deleteTeam(Number(el.dataset.id)));
  });
}

// ===== Modal Novo Campeonato =====
const newChampModal = $('newChampModal');
const newChampName = $('newChampName');
const newChampTeamPicker = $('newChampTeamPicker');
const newChampTeamCount = $('newChampTeamCount');
const newChampSaveBtn = $('newChampSaveBtn');
const configTeamPicker = $('configTeamPicker');
const configTeamCount = $('configTeamCount');
const updateTeamsBtn = $('updateTeamsBtn');

function openNewChampModal() {
  newChampName.value = '';
  renderTeamPicker();
  newChampModal.style.display = 'block';
  newChampName.focus();
}

function renderTeamPicker() {
  if (state.globalTeams.length === 0) {
    newChampTeamPicker.innerHTML = '<p class="info-text">Nenhuma equipe cadastrada. Vá em Equipes primeiro.</p>';
    newChampTeamCount.textContent = '0 time(s) selecionado(s)';
    return;
  }

  const sorted = [...state.globalTeams].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'national' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  newChampTeamPicker.innerHTML = sorted.map(t => {
    const label = t.type === 'national' ? '🇧🇷' : '🏟️';
    return `
      <label>
        <input type="checkbox" class="team-pick-cb" value="${t.id}">
        <span class="tp-info">${label} ${escapeHtml(t.name)}</span>
        <span class="tp-country">${escapeHtml(t.country)} &middot; ${t.players.length} jog.</span>
      </label>`;
  }).join('');

  document.querySelectorAll('.team-pick-cb').forEach(cb => {
    cb.addEventListener('change', updateTeamPickerCount);
  });
  updateTeamPickerCount();
}

function updateTeamPickerCount() {
  const checked = document.querySelectorAll('.team-pick-cb:checked').length;
  newChampTeamCount.textContent = `${checked} time(s) selecionado(s)`;
}

newChampBtn.addEventListener('click', openNewChampModal);

function renderConfigTeamPicker() {
  if (state.globalTeams.length === 0) {
    configTeamPicker.innerHTML = '<p class="info-text">Nenhuma equipe cadastrada.</p>';
    configTeamCount.textContent = '0 time(s) selecionado(s)';
    return;
  }
  const c = current();
  const selectedIds = c ? new Set(c.teams.map(t => t.id)) : new Set();
  const sorted = [...state.globalTeams].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'national' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  configTeamPicker.innerHTML = sorted.map(t => {
    const label = t.type === 'national' ? '🇧🇷' : '🏟️';
    return `<label><input type="checkbox" class="config-team-cb" value="${t.id}"${selectedIds.has(t.id) ? ' checked' : ''}><span class="tp-info">${label} ${escapeHtml(t.name)}</span><span class="tp-country">${escapeHtml(t.country)} &middot; ${t.players.length} jog.</span></label>`;
  }).join('');
  document.querySelectorAll('.config-team-cb').forEach(cb => cb.addEventListener('change', updateConfigTeamCount));
  updateConfigTeamCount();
}

function updateConfigTeamCount() {
  const checked = document.querySelectorAll('.config-team-cb:checked').length;
  configTeamCount.textContent = `${checked} time(s) selecionado(s)`;
}

updateTeamsBtn.addEventListener('click', () => {
  const c = current();
  if (!c) return alert('Selecione um campeonato primeiro.');
  const checked = document.querySelectorAll('.config-team-cb:checked');
  if (checked.length < 2) return alert('Selecione pelo menos 2 times.');
  const teams = [];
  checked.forEach(cb => {
    const gt = state.globalTeams.find(t => t.id === Number(cb.value));
    if (gt) teams.push({ id: gt.id, name: gt.name });
  });
  c.teams = teams;
  if (c.generated) {
    c.matches = []; c.rounds = []; c.champion = null; c.thirdPlace = null; c.generated = false;
  }
  saveState();
  updateConfigInfo();
  renderMatches();
  renderStandings();
  renderConfigTeamPicker();
  alert('Times atualizados!')
});

newChampSaveBtn.addEventListener('click', () => {
  const name = newChampName.value.trim();
  if (!name) return alert('Digite o nome/temporada do campeonato.');

  const checked = document.querySelectorAll('.team-pick-cb:checked');
  if (checked.length < 2) return alert('Selecione pelo menos 2 equipes.');

  const teams = [];
  checked.forEach(cb => {
    const gt = state.globalTeams.find(t => t.id === Number(cb.value));
    if (gt) teams.push({ id: gt.id, name: gt.name });
  });

  const champ = {
    id: Date.now(),
    name,
    teams,
    format: 'pontos',
    returnMatches: true,
    thirdPlace: true,
    matches: [],
    rounds: [],
    champion: null,
    thirdPlace: null,
    generated: false
  };

  state.championships.push(champ);
  state.currentId = champ.id;
  saveState();
  newChampModal.style.display = 'none';
  renderChampSelect();
  loadChamp();
  switchTab('config');
});

// ===== Modais - close =====
document.querySelectorAll('.modal > .modal-content > .close').forEach(el => {
  el.addEventListener('click', () => {
    const modal = el.closest('.modal');
    modal.style.display = 'none';
    if (modal.id === 'resultModal') {
      modalBody.innerHTML = '';
      state._editingMatchId = null;
    }
  });
});

window.addEventListener('click', e => {
  if (e.target.classList.contains('modal')) {
    e.target.style.display = 'none';
    if (e.target.id === 'resultModal') {
      modalBody.innerHTML = '';
      state._editingMatchId = null;
    }
  }
});

// ===== Gerenciar Campeonatos =====
function renderChampSelect() {
  const currentId = state.currentId;
  champSelect.innerHTML = state.championships.map(c =>
    `<option value="${c.id}" ${c.id === currentId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
  ).join('');
  deleteChampBtn.style.display = state.championships.length > 0 ? '' : 'none';
}

champSelect.addEventListener('change', () => {
  state.currentId = Number(champSelect.value);
  saveState();
  loadChamp();
});

renameChampBtn.addEventListener('click', () => {
  const c = current();
  if (!c) return;
  const newName = prompt('Novo nome do campeonato:', c.name);
  if (newName && newName.trim() && newName.trim() !== c.name) {
    c.name = newName.trim();
    saveState();
    renderChampSelect();
  }
});

deleteChampBtn.addEventListener('click', () => {
  const c = current();
  if (!c) return;
  if (!confirm(`Excluir "${c.name}"? Todos os dados serão perdidos.`)) return;
  state.championships = state.championships.filter(x => x.id !== c.id);
  if (state.championships.length > 0) {
    state.currentId = state.championships[0].id;
  } else {
    state.currentId = null;
  }
  saveState();
  renderChampSelect();
  loadChamp();
});

function loadChamp() {
  renderChampSelect();
  const c = current();
  if (!c) {
    document.querySelectorAll('.tab-content').forEach(t => {
      if (t.id !== 'tab-equipes') {
        t.innerHTML = '<div class="card"><p class="info-text">Crie ou selecione um campeonato.</p></div>';
      }
    });
    configInfo.textContent = '';
    return;
  }
  formatSelect.value = c.format;
  returnMatchesCheck.checked = c.returnMatches;
  thirdPlaceCheck.checked = c.thirdPlace;
  $('returnMatchesRow').style.display = c.format === 'pontos' ? '' : 'none';
  $('thirdPlaceRow').style.display = c.format === 'mata' ? '' : 'none';

  updateConfigInfo();
  renderMatches();
  renderStandings();
  renderConfigTeamPicker();
}

// ===== Abas =====
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    $(`tab-${tab.dataset.tab}`).classList.add('active');
    if (tab.dataset.tab === 'equipes') renderRegisteredTeams();
    if (tab.dataset.tab === 'matches') renderMatches();
    if (tab.dataset.tab === 'standings') renderStandings();
  });
});

function switchTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab[data-tab="${name}"]`).classList.add('active');
  $(`tab-${name}`).classList.add('active');
}

// ===== Format toggle =====
formatSelect.addEventListener('change', () => {
  const fmt = formatSelect.value;
  $('returnMatchesRow').style.display = fmt === 'pontos' ? '' : 'none';
  $('thirdPlaceRow').style.display = fmt === 'mata' ? '' : 'none';
});

// ===== Gerar Campeonato =====
generateBtn.addEventListener('click', generate);

function generate() {
  const c = current();
  if (!c) return alert('Crie ou selecione um campeonato.');
  if (c.teams.length < 2) return alert('Cadastre pelo menos 2 times.');

  c.format = formatSelect.value;
  c.returnMatches = returnMatchesCheck.checked;
  c.thirdPlace = thirdPlaceCheck.checked;

  if (c.format === 'mata') {
    const n = c.teams.length;
    if (n < 2 || (n & (n - 1)) !== 0)
      return alert(`Mata-Mata requer número de times que seja potência de 2 (2, 4, 8, 16...). Atualmente: ${n}`);
  }

  c.matches = [];
  c.rounds = [];
  c.champion = null;
  c.thirdPlace = null;
  c.generated = true;

  if (c.format === 'pontos') generatePontos();
  else generateMata();

  saveState();
  updateConfigInfo();
  renderMatches();
  renderStandings();
  switchTab('matches');
}

function updateConfigInfo() {
  const c = current();
  if (!c || !c.generated) { configInfo.textContent = ''; return; }
  configInfo.textContent = `${c.teams.length} times • ${c.format === 'pontos' ? 'Pontos Corridos' : 'Mata-Mata'}${c.format === 'pontos' && c.returnMatches ? ' (Turno e Returno)' : ''}`;
}

// ===== Pontos Corridos =====
function generatePontos() {
  const c = current();
  const teams = c.teams.map(t => t.id);
  const n = teams.length;
  c.rounds = [];
  c.matches = [];

  let roundTeams = [...teams];
  const numRounds = n - 1;
  const matchesPerRound = n / 2;

  for (let r = 0; r < numRounds; r++) {
    const round = { id: r + 1, name: `Rodada ${r + 1}`, matches: [] };
    for (let m = 0; m < matchesPerRound; m++) {
      const t1 = roundTeams[m];
      const t2 = roundTeams[n - 1 - m];
      const match = {
        id: Date.now() + r * 100 + m,
        round: r + 1, roundName: `Rodada ${r + 1}`,
        team1: t1, team2: t2,
        goals1: null, goals2: null, played: false
      };
      c.matches.push(match);
      round.matches.push(match.id);
    }
    c.rounds.push(round);
    const last = roundTeams.pop();
    roundTeams.splice(1, 0, last);
  }

  if (c.returnMatches) {
    const mpRound = matchesPerRound;
    for (let r = 0; r < numRounds; r++) {
      const round = { id: numRounds + r + 1, name: `Rodada ${numRounds + r + 1} (Returno)`, matches: [] };
      for (let m = 0; m < mpRound; m++) {
        const original = c.matches[r * mpRound + m];
        if (!original) continue;
        const match = {
          id: Date.now() + 10000 + r * 100 + m,
          round: numRounds + r + 1, roundName: `Rodada ${numRounds + r + 1} (Returno)`,
          team1: original.team2, team2: original.team1,
          goals1: null, goals2: null, played: false
        };
        c.matches.push(match);
        round.matches.push(match.id);
      }
      c.rounds.push(round);
    }
  }
}

// ===== Mata-Mata =====
function generateMata() {
  const c = current();
  c.matches = []; c.rounds = [];
  c.champion = null; c.thirdPlace = null;

  const teams = c.teams.map(t => t.id);
  const n = teams.length;
  const numRounds = Math.log2(n);
  let currentTeams = [...teams];
  let matchId = 1;

  for (let r = 0; r < numRounds; r++) {
    const roundNum = r + 1;
    const numMatches = currentTeams.length / 2;
    const roundNames = ['Final', 'Semifinal', 'Quartas', 'Oitavas', '16 avos', '32 avos'];
    const roundName = numRounds - r <= roundNames.length
      ? roundNames[numRounds - r - 1]
      : `${Math.pow(2, numRounds - r)} avos`;

    const round = { id: roundNum, name: roundName, matches: [] };

    for (let m = 0; m < numMatches; m++) {
      const t1 = currentTeams[m];
      const t2 = currentTeams[currentTeams.length - 1 - m];
      const match = {
        id: matchId++, round: roundNum, roundName,
        team1: t1, team2: t2,
        goals1: null, goals2: null, played: false,
        winner: null, isBye: false
      };
      c.matches.push(match);
      round.matches.push(match.id);
    }
    c.rounds.push(round);
    currentTeams = Array.from({ length: numMatches }, () => null);
  }
}

// ===== Propagação Mata-Mata =====
function propagateWinners() {
  const c = current();
  const rounds = c.rounds;
  for (let ri = 0; ri < rounds.length - 1; ri++) {
    const currentRound = rounds[ri];
    const nextRound = rounds[ri + 1];
    currentRound.matches.forEach((mId, idx) => {
      const m = c.matches.find(x => x.id === mId);
      if (!m || !m.winner) return;
      const nextMatchIdx = Math.floor(idx / 2);
      const nextMatchId = nextRound.matches[nextMatchIdx];
      const nextMatch = c.matches.find(x => x.id === nextMatchId);
      if (!nextMatch) return;
      if (idx % 2 === 0) nextMatch.team1 = m.winner;
      else nextMatch.team2 = m.winner;
    });
  }
}

function findDownstreamMatches(matchId) {
  const c = current();
  const m = c.matches.find(x => x.id === matchId);
  if (!m) return [];
  const downstream = [];
  const rounds = c.rounds;
  function findInRound(roundIdx, matchIdx) {
    if (roundIdx >= rounds.length - 1) return;
    const nextRound = rounds[roundIdx + 1];
    const nextMatchIdx = Math.floor(matchIdx / 2);
    const nextMatchId = nextRound.matches[nextMatchIdx];
    const nextMatch = c.matches.find(x => x.id === nextMatchId);
    if (nextMatch) {
      downstream.push(nextMatch.id);
      const idxInNext = nextRound.matches.indexOf(nextMatchId);
      if (idxInNext >= 0) findInRound(roundIdx + 1, idxInNext);
    }
  }
  for (let ri = 0; ri < rounds.length; ri++) {
    const idx = rounds[ri].matches.indexOf(matchId);
    if (idx >= 0) { findInRound(ri, idx); break; }
  }
  return downstream;
}

function cascadeClear(matchId) {
  const c = current();
  findDownstreamMatches(matchId).forEach(id => {
    const dm = c.matches.find(x => x.id === id);
    if (dm) { dm.team1 = null; dm.team2 = null; dm.goals1 = null; dm.goals2 = null; dm.played = false; dm.winner = null; }
  });
  c.champion = null; c.thirdPlace = null;
  const thirdMatch = c.matches.find(m => m.roundName === '3º Lugar');
  if (thirdMatch) { thirdMatch.team1 = null; thirdMatch.team2 = null; thirdMatch.goals1 = null; thirdMatch.goals2 = null; thirdMatch.played = false; thirdMatch.winner = null; }
}

// ===== Renderizar Jogos =====
function renderMatches() {
  const c = current();
  if (!c || !c.generated || c.matches.length === 0) {
    matchesContainer.innerHTML = '<p class="info-text">Configure e gere o campeonato primeiro.</p>';
    return;
  }
  if (c.format === 'mata') renderBracket();
  else renderPontosMatches();
}

function renderPontosMatches() {
  const c = current();
  const groups = {};
  c.matches.forEach(m => {
    if (!groups[m.roundName]) groups[m.roundName] = [];
    groups[m.roundName].push(m);
  });

  let html = '';
  for (const [name, ms] of Object.entries(groups)) {
    html += `<div class="round-group"><div class="round-title">${escapeHtml(name)}</div>`;
    ms.forEach(m => {
      const t1 = getTeamName(m.team1) || '???';
      const t2 = getTeamName(m.team2) || '???';
      const played = m.played;
      const score = played ? `<span class="result">${m.goals1} &times; ${m.goals2}</span>` : `<span class="vs">vs</span>`;
      const status = played ? '✅ Realizado' : '⏳ Pendente';
      html += `<div class="match-card" data-id="${m.id}"><div class="teams"><span class="team${played && m.goals1 > m.goals2 ? ' winner' : ''}">${escapeHtml(t1)}</span><span class="score">${score}</span><span class="team${played && m.goals2 > m.goals1 ? ' winner' : ''}">${escapeHtml(t2)}</span></div><span class="match-status">${status}${m.stats ? ' 📊' : ''}</span></div>`;
    });
    html += '</div>';
  }

  matchesContainer.innerHTML = html;
  document.querySelectorAll('.match-card').forEach(el => {
    el.addEventListener('click', () => openMatchModal(Number(el.dataset.id)));
  });
}

function renderBracket() {
  const c = current();
  let html = '';

  if (c.champion) {
    html += `<div class="champion-box"><div class="trophy">🏆</div><h3>${escapeHtml(getTeamName(c.champion))}</h3><p>Campeão!</p></div>`;
    const t3 = c.matches.find(m => m.roundName === '3º Lugar');
    if (t3 && t3.played && t3.winner) html += `<p style="text-align:center;margin:8px 0 16px;color:var(--text-muted)">3º lugar: ${escapeHtml(getTeamName(t3.winner))}</p>`;
  }

  html += '<div class="bracket">';
  const allRoundGroups = [...c.rounds];
  const thirdRound = allRoundGroups.find(r => r.name === '3º Lugar');
  const normalRounds = allRoundGroups.filter(r => r.name !== '3º Lugar');

  normalRounds.forEach(round => {
    html += `<div class="bracket-round"><div class="round-label">${escapeHtml(round.name)}</div>`;
    round.matches.forEach(mId => {
      const m = c.matches.find(x => x.id === mId);
      if (!m) return;
      html += '<div class="bracket-match" data-id="' + m.id + '"><div class="bm-teams">';
      if (!m.team1 && !m.team2) {
        html += '<div class="bm-team bye" style="text-align:center">A definir</div>';
      } else if (m.team1 && !m.team2 && !m.played) {
        html += `<div class="bm-team bye">${escapeHtml(getTeamName(m.team1))} (aguarda)</div>`;
      } else {
        html += `<div class="bm-team${m.winner === m.team1 ? ' winner' : ''}"><span>${escapeHtml(getTeamName(m.team1) || 'A definir')}</span><span class="bm-score">${m.played ? m.goals1 : '-'}</span></div>`;
        html += `<div class="bm-team${m.winner === m.team2 ? ' winner' : ''}"><span>${escapeHtml(getTeamName(m.team2) || 'A definir')}</span><span class="bm-score">${m.played ? m.goals2 : '-'}</span></div>`;
      }
      html += '</div></div>';
    });
    html += '</div>';
  });

  if (thirdRound) {
    html += '<div class="bracket-round"><div class="round-label">3º Lugar</div>';
    thirdRound.matches.forEach(mId => {
      const m = c.matches.find(x => x.id === mId);
      if (!m) return;
      html += '<div class="bracket-match" data-id="' + m.id + '"><div class="bm-teams">';
      if (m.team1 && m.team2) {
        html += `<div class="bm-team${m.winner === m.team1 ? ' winner' : ''}"><span>${escapeHtml(getTeamName(m.team1) || 'A definir')}</span><span class="bm-score">${m.played ? m.goals1 : '-'}</span></div>`;
        html += `<div class="bm-team${m.winner === m.team2 ? ' winner' : ''}"><span>${escapeHtml(getTeamName(m.team2) || 'A definir')}</span><span class="bm-score">${m.played ? m.goals2 : '-'}</span></div>`;
      } else {
        html += '<div class="bm-team bye" style="text-align:center">A definir</div>';
      }
      html += '</div></div>';
    });
    html += '</div>';
  }

  html += '</div>';
  matchesContainer.innerHTML = html;
  document.querySelectorAll('.bracket-match').forEach(el => {
    el.addEventListener('click', () => openMatchModal(Number(el.dataset.id)));
  });
}

// ===== Classificação =====
function renderStandings() {
  const c = current();
  if (!c || !c.generated) {
    standingsContainer.innerHTML = '<p class="info-text">Configure e gere o campeonato primeiro.</p>';
    return;
  }
  if (c.format === 'mata') renderMataStandings();
  else renderPontosStandings();
}

function renderPontosStandings() {
  const c = current();
  const stats = {};
  c.teams.forEach(t => { stats[t.id] = { pts: 0, pj: 0, v: 0, e: 0, d: 0, gf: 0, ga: 0, sg: 0 }; });
  c.matches.forEach(m => {
    if (!m.played) return;
    const t1 = stats[m.team1], t2 = stats[m.team2];
    if (!t1 || !t2) return;
    t1.pj++; t2.pj++;
    t1.gf += m.goals1; t1.ga += m.goals2;
    t2.gf += m.goals2; t2.ga += m.goals1;
    if (m.goals1 > m.goals2) { t1.v++; t2.d++; t1.pts += 3; }
    else if (m.goals2 > m.goals1) { t2.v++; t1.d++; t2.pts += 3; }
    else { t1.e++; t2.e++; t1.pts++; t2.pts++; }
  });
  Object.values(stats).forEach(s => { s.sg = s.gf - s.ga; });

  const sorted = c.teams.map(t => ({ ...t, ...stats[t.id] })).sort((a, b) => b.pts - a.pts || b.sg - a.sg || b.gf - a.gf);
  let html = '<table><thead><tr><th>#</th><th class="team-name">Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>';
  sorted.forEach((t, i) => {
    const cls = i < 4 ? 'style="color:var(--primary);font-weight:700;"' : '';
    html += `<tr><td class="pos">${i + 1}</td><td class="team-name">${escapeHtml(t.name)}</td><td ${cls}>${t.pts}</td><td>${t.pj}</td><td>${t.v}</td><td>${t.e}</td><td>${t.d}</td><td>${t.gf}</td><td>${t.ga}</td><td>${t.sg > 0 ? '+' : ''}${t.sg}</td></tr>`;
  });
  html += '</tbody></table>';
  html += `<p class="info-text">${c.matches.filter(m => m.played).length} de ${c.matches.length} jogo(s) realizado(s)</p>`;
  standingsContainer.innerHTML = html;
}

function renderMataStandings() {
  const c = current();
  const stats = {};
  c.teams.forEach(t => { stats[t.id] = { pj: 0, v: 0, e: 0, d: 0, gf: 0, ga: 0 }; });
  c.matches.forEach(m => {
    if (!m.played || m.isBye) return;
    if (stats[m.team1]) {
      stats[m.team1].pj++; stats[m.team1].gf += m.goals1; stats[m.team1].ga += m.goals2;
      if (m.goals1 > m.goals2) stats[m.team1].v++;
      else if (m.goals1 === m.goals2) stats[m.team1].e++;
      else stats[m.team1].d++;
    }
    if (stats[m.team2]) {
      stats[m.team2].pj++; stats[m.team2].gf += m.goals2; stats[m.team2].ga += m.goals1;
      if (m.goals2 > m.goals1) stats[m.team2].v++;
      else if (m.goals1 === m.goals2) stats[m.team2].e++;
      else stats[m.team2].d++;
    }
  });

  const sorted = c.teams.map(t => ({ ...t, ...stats[t.id] })).sort((a, b) => b.v - a.v || b.gf - a.gf);
  let html = '<table><thead><tr><th>#</th><th class="team-name">Time</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th></tr></thead><tbody>';
  sorted.forEach((t, i) => {
    html += `<tr><td class="pos">${i + 1}</td><td class="team-name">${t.id === c.champion ? '🏆 ' : ''}${escapeHtml(t.name)}</td><td>${t.pj}</td><td>${t.v}</td><td>${t.e}</td><td>${t.d}</td><td>${t.gf}</td><td>${t.ga}</td></tr>`;
  });
  html += '</tbody></table>';

  if (c.champion) {
    html = `<div class="champion-box"><div class="trophy">🏆</div><h3>${escapeHtml(getTeamName(c.champion))}</h3><p>Campeão!</p></div>` + html;
    const t3 = c.matches.find(m => m.roundName === '3º Lugar');
    if (t3 && t3.played && t3.winner) html += `<p style="text-align:center;margin-top:8px;color:var(--text-muted)">🥉 3º lugar: ${escapeHtml(getTeamName(t3.winner))}</p>`;
  }

  html += `<p class="info-text">${c.matches.filter(m => m.played && !m.isBye).length} jogo(s) realizado(s)</p>`;
  standingsContainer.innerHTML = html;
}

// ===== Modal de Resultado =====
function openMatchModal(matchId) {
  const c = current();
  const m = c.matches.find(x => x.id === matchId);
  if (!m || !m.team1 || !m.team2) return;

  const t1 = getTeamName(m.team1) || 'A definir';
  const t2 = getTeamName(m.team2) || 'A definir';

  state._editingMatchId = matchId;
  modalTitle.textContent = `${t1} vs ${t2}  |  ${m.roundName}`;

  function statsHtml(s) {
    if (!s) return '';
    const rows = [
      ['Posse de bola', `${s.possession[0]}% - ${s.possession[1]}%`],
      ['Finalizações', `${s.shots[0]} - ${s.shots[1]}`],
      ['No gol', `${s.shotsOnTarget[0]} - ${s.shotsOnTarget[1]}`],
      ['Escanteios', `${s.corners[0]} - ${s.corners[1]}`],
      ['Impedimentos', `${s.offsides[0]} - ${s.offsides[1]}`],
      ['Faltas', `${s.fouls[0]} - ${s.fouls[1]}`],
      ['Cartões amarelos', `${s.yellowCards[0]} - ${s.yellowCards[1]}`],
      ['Cartões vermelhos', `${s.redCards[0]} - ${s.redCards[1]}`]
    ];
    return `<div class="match-stats"><div class="stats-title">📊 Estatísticas da Partida</div>${rows.map(r => `<div class="stats-row"><span class="stats-label">${r[0]}</span><span class="stats-values">${r[1]}</span></div>`).join('')}</div>`;
  }

  modalBody.innerHTML = `
    <div class="form-row"><label style="min-width:80px">${escapeHtml(t1)}</label><input type="number" id="modalGoals1" min="0" value="${m.goals1 !== null ? m.goals1 : ''}" placeholder="0" style="width:80px"></div>
    <div class="form-row"><label style="min-width:80px">${escapeHtml(t2)}</label><input type="number" id="modalGoals2" min="0" value="${m.goals2 !== null ? m.goals2 : ''}" placeholder="0" style="width:80px"></div>
    ${c.format === 'mata' ? `<div id="penaltRow" class="form-row" style="display:none"><label style="min-width:80px">Vencedor (pênaltis)</label><select id="modalPenalt"><option value="">-- Selecione --</option><option value="1">${escapeHtml(t1)}</option><option value="2">${escapeHtml(t2)}</option></select></div><p id="penaltHint" class="info-text" style="display:none">Empate: selecione o vencedor nos pênaltis</p>` : ''}
    <div id="modalStatsArea">${m.stats ? statsHtml(m.stats) : ''}</div>
    <div style="display:flex;gap:8px;margin-top:16px">${!m.played ? '<button id="modalSimularBtn" class="btn btn-primary">Simular</button>' : ''}<button id="modalSaveBtn" class="btn btn-success" style="flex:1">Salvar</button>${m.played ? '<button id="modalClearBtn" class="btn btn-warning">Limpar</button>' : ''}</div>
  `;

  resultModal.style.display = 'block';

  const g1 = $('modalGoals1'), g2 = $('modalGoals2');
  const penaltRow = $('penaltRow'), penaltHint = $('penaltHint');

  function checkTie() {
    const v1 = parseInt(g1.value), v2 = parseInt(g2.value);
    if (!isNaN(v1) && !isNaN(v2) && v1 === v2 && c.format === 'mata') {
      if (penaltRow) penaltRow.style.display = '';
      if (penaltHint) penaltHint.style.display = '';
    } else {
      if (penaltRow) penaltRow.style.display = 'none';
      if (penaltHint) penaltHint.style.display = 'none';
    }
  }

  g1.addEventListener('input', checkTie);
  g2.addEventListener('input', checkTie);

  $('modalSaveBtn').addEventListener('click', saveCurrentMatch);
  const clearBtn = $('modalClearBtn');
  if (clearBtn) clearBtn.addEventListener('click', clearCurrentMatch);

  const simularBtn = $('modalSimularBtn');
  if (simularBtn) {
    simularBtn.addEventListener('click', () => {
      const ov1 = getTeamOverall(m.team1);
      const ov2 = getTeamOverall(m.team2);
      const result = simulateMatchResult(ov1, ov2);
      g1.value = result.goals1;
      g2.value = result.goals2;
      g1.dispatchEvent(new Event('input'));
      g2.dispatchEvent(new Event('input'));
      if (c.format === 'mata' && result.goals1 === result.goals2) {
        const penalt = $('modalPenalt');
        if (penalt) penalt.value = Math.random() < 0.5 ? '1' : '2';
      }
      const statsArea = $('modalStatsArea');
      if (statsArea) statsArea.innerHTML = statsHtml(generateMatchStats(ov1, ov2, result.goals1, result.goals2));
      g1.focus();
    });
  }

  g1.focus();
  g1.addEventListener('keydown', e => { if (e.key === 'Enter') g2.focus(); });
  g2.addEventListener('keydown', e => { if (e.key === 'Enter') saveCurrentMatch(); });
  g1.addEventListener('focus', () => g1.select());
  g2.addEventListener('focus', () => g2.select());
}

function saveCurrentMatch() {
  const c = current();
  const mId = state._editingMatchId;
  const m = c.matches.find(x => x.id === mId);
  if (!m) return;

  const g1 = parseInt($('modalGoals1').value);
  const g2 = parseInt($('modalGoals2').value);
  if (isNaN(g1) || isNaN(g2)) return alert('Preencha os dois placares.');
  if (g1 < 0 || g2 < 0) return alert('Placar não pode ser negativo.');

  m.goals1 = g1; m.goals2 = g2; m.played = true;

  if (!m.stats) m.stats = generateMatchStats(getTeamOverall(m.team1), getTeamOverall(m.team2), g1, g2);

  if (g1 > g2) m.winner = m.team1;
  else if (g2 > g1) m.winner = m.team2;
  else {
    if (c.format === 'mata') {
      const penalt = $('modalPenalt');
      if (!penalt || !penalt.value) return alert('Empate! Selecione o vencedor nos pênaltis.');
      m.winner = penalt.value === '1' ? m.team1 : m.team2;
    } else { m.winner = null; }
  }

  closeModal();
  saveState();

  if (c.format === 'mata') { propagateWinners(); checkChampion(); saveState(); }
  renderMatches(); renderStandings();
}

function clearCurrentMatch() {
  const c = current();
  const mId = state._editingMatchId;
  const m = c.matches.find(x => x.id === mId);
  if (!m) return;
  if (!confirm('Limpar resultado? Partidas seguintes também serão resetadas.')) return;

  if (c.format === 'mata') cascadeClear(mId);
  m.goals1 = null; m.goals2 = null; m.played = false; m.winner = null;

  closeModal();
  saveState();
  if (c.format === 'mata') propagateWinners();
  renderMatches(); renderStandings();
}

function closeModal() {
  resultModal.style.display = 'none';
  modalBody.innerHTML = '';
  state._editingMatchId = null;
}

function checkChampion() {
  const c = current();
  const finalRound = c.rounds[c.rounds.length - 1];
  if (!finalRound) return;

  const finalMatchId = finalRound.matches[0];
  const finalMatch = c.matches.find(m => m.id === finalMatchId);

  if (finalMatch && finalMatch.played && finalMatch.winner) {
    c.champion = finalMatch.winner;

    if (c.thirdPlace && c.rounds.length >= 2) {
      const semiRound = c.rounds[c.rounds.length - 2];
      const losers = [];
      semiRound.matches.forEach(smId => {
        const sm = c.matches.find(x => x.id === smId);
        if (sm && sm.played && sm.winner) {
          const loser = sm.winner === sm.team1 ? sm.team2 : sm.team1;
          if (loser) losers.push(loser);
        }
      });

      if (losers.length === 2) {
        let thirdMatch = c.matches.find(m => m.roundName === '3º Lugar');
        if (!thirdMatch) {
          thirdMatch = {
            id: Date.now() + 9999, round: c.rounds.length + 1, roundName: '3º Lugar',
            team1: losers[0], team2: losers[1],
            goals1: null, goals2: null, played: false, winner: null, isBye: false
          };
          c.matches.push(thirdMatch);
          c.rounds.push({ id: c.rounds.length + 1, name: '3º Lugar', matches: [thirdMatch.id] });
        } else {
          thirdMatch.team1 = losers[0]; thirdMatch.team2 = losers[1];
          if (!thirdMatch.played) { thirdMatch.winner = null; thirdMatch.goals1 = null; thirdMatch.goals2 = null; }
        }
      }

      const t3 = c.matches.find(m => m.roundName === '3º Lugar');
      if (t3 && t3.played && t3.winner) c.thirdPlace = t3.winner;
    }
  }
}

// ===== Utilitários =====
function getTeamName(id) {
  const c = current();
  if (!c || id === null || id === undefined) return null;
  const t = c.teams.find(x => x.id === id);
  if (t) return t.name;
  const gt = state.globalTeams.find(x => x.id === id);
  return gt ? gt.name : null;
}

function posAbbr(pos) {
  const map = { 'Goleiro': 'GOL', 'Zagueiro': 'ZAG', 'Lateral': 'LAT', 'Meio-Campista': 'MEI', 'Atacante': 'ATA', 'Ponta': 'PON' };
  return map[pos] || pos;
}

function calcPrice(overall) {
  return Math.round(Math.pow(overall / 50, 8) * 100000);
}

function formatPrice(price) {
  if (price >= 1000000000) return '€' + (price / 1000000000).toFixed(1) + 'B';
  if (price >= 1000000) return '€' + (price / 1000000).toFixed(1) + 'M';
  if (price >= 1000) return '€' + (price / 1000).toFixed(0) + 'K';
  return '€' + price;
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Simulação =====
function generateMatchStats(ov1, ov2, g1, g2) {
  const ratio = ov1 / ov2;
  const pos = [Math.round((ratio / (ratio + 1)) * 100), Math.round((1 / (ratio + 1)) * 100)];
  const shots = [g1 + 3 + Math.floor(Math.random() * 8), g2 + 3 + Math.floor(Math.random() * 8)];
  const sot = [Math.min(shots[0], Math.round(shots[0] * (0.35 + Math.random() * 0.25))), Math.min(shots[1], Math.round(shots[1] * (0.35 + Math.random() * 0.25)))];
  const fouls = [5 + Math.floor(Math.random() * 10), 5 + Math.floor(Math.random() * 10)];
  return {
    possession: pos,
    shots, shotsOnTarget: sot, fouls,
    yellowCards: [Math.min(5, Math.floor(Math.random() * 3) + (g1 > 2 ? 1 : 0)), Math.min(5, Math.floor(Math.random() * 3) + (g2 > 2 ? 1 : 0))],
    redCards: [Math.random() < 0.08 ? 1 : 0, Math.random() < 0.08 ? 1 : 0],
    corners: [Math.floor(shots[0] * 0.2 + Math.random() * 2), Math.floor(shots[1] * 0.2 + Math.random() * 2)],
    offsides: [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)]
  };
}

function getTeamOverall(teamId) {
  const gt = state.globalTeams.find(t => t.id === teamId);
  if (!gt || !gt.players || gt.players.length === 0) return 75;
  return gt.players.reduce((s, p) => s + p.overall, 0) / gt.players.length;
}

function poissonRandom(lambda) {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
}

function simulateMatchResult(ov1, ov2) {
  const ratio = ov1 / ov2;
  const base = 0.8 + Math.random() * 0.7;
  const exp1 = base * ratio;
  const exp2 = base / ratio;
  return { goals1: Math.min(poissonRandom(exp1), 15), goals2: Math.min(poissonRandom(exp2), 15) };
}

function simulateMatch(matchId) {
  const c = current();
  const m = c.matches.find(x => x.id === matchId);
  if (!m || !m.team1 || !m.team2 || m.played) return null;

  const ov1 = getTeamOverall(m.team1);
  const ov2 = getTeamOverall(m.team2);
  const result = simulateMatchResult(ov1, ov2);

  m.goals1 = result.goals1;
  m.goals2 = result.goals2;
  m.played = true;
  m.winner = result.goals1 > result.goals2 ? m.team1
    : result.goals2 > result.goals1 ? m.team2
    : c.format === 'mata' ? (Math.random() < 0.5 ? m.team1 : m.team2) : null;
  m.stats = generateMatchStats(ov1, ov2, result.goals1, result.goals2);

  return m;
}

function getNextRound() {
  const c = current();
  if (!c || !c.rounds) return null;
  for (const round of c.rounds) {
    const allDone = round.matches.every(mId => {
      const m = c.matches.find(x => x.id === mId);
      return !m || m.played || !m.team1 || !m.team2;
    });
    if (!allDone) return round;
  }
  return null;
}

function simulateRound() {
  const c = current();
  const round = getNextRound();
  if (!round) return alert('Todos os jogos já foram realizados.');
  let count = 0;
  round.matches.forEach(mId => {
    const m = c.matches.find(x => x.id === mId);
    if (m && !m.played && m.team1 && m.team2) { simulateMatch(m.id); count++; }
  });
  if (count === 0) return alert('Nenhum jogo pendente nesta rodada.');
  if (c.format === 'mata') { propagateWinners(); checkChampion(); }
  saveState();
  renderMatches();
  renderStandings();
  alert(`Rodada "${round.name}" simulada (${count} jogo(s)).`);
}

function simulateAll() {
  const c = current();
  const unplayed = c.matches.filter(m => !m.played && m.team1 && m.team2);
  if (unplayed.length === 0) return alert('Todos os jogos já foram realizados.');
  unplayed.forEach(m => simulateMatch(m.id));
  if (c.format === 'mata') { propagateWinners(); checkChampion(); }
  saveState();
  renderMatches();
  renderStandings();
  alert(`${unplayed.length} jogo(s) simulados.`);
}

// ===== Inicialização =====
if (!loadState()) {
  const defaultTeams = [
    { id: Date.now() + 1, name: 'Flamengo', country: 'Brasil', type: 'club', players: [] },
    { id: Date.now() + 2, name: 'Palmeiras', country: 'Brasil', type: 'club', players: [] },
    { id: Date.now() + 3, name: 'São Paulo', country: 'Brasil', type: 'club', players: [] },
    { id: Date.now() + 4, name: 'Corinthians', country: 'Brasil', type: 'club', players: [] }
  ];
  const defaultChamp = {
    id: Date.now(), name: 'Meu Campeonato',
    teams: defaultTeams.map(t => ({ id: t.id, name: t.name })),
    format: 'pontos', returnMatches: true, thirdPlace: true,
    matches: [], rounds: [], champion: null, thirdPlace: null, generated: false
  };
  state.globalTeams = defaultTeams;
  state.championships = [defaultChamp];
  state.currentId = defaultChamp.id;
  saveState();
}

simulateRoundBtn.addEventListener('click', simulateRound);
simulateAllBtn.addEventListener('click', simulateAll);

renderChampSelect();
loadChamp();
renderRegisteredTeams();
