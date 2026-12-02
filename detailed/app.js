(() => {
  'use strict';

  const KEY = 'chord-composer-part2-library-v2';
  const LEGACY_KEY = 'chord-composer-part2-v1';
  const LETTERS = 'ABCDEFGHI'.split('');
  const STRUCTURE_GROUPS = [
    { label: 'ブロック', tokens: LETTERS },
    { label: 'ダッシュ付き', tokens: LETTERS.map(letter => letter + "'") },
    { label: '構成', tokens: ['イントロ', 'サビ', 'エンディング', 'エンド', 'ソロ', 'リフ'] },
    { label: '名前付き', tokens: ['ソロA', 'ソロB', 'ソロC'] }
  ];
  const STRUCTURE_NAMES = Array.from(new Set(STRUCTURE_GROUPS.flatMap(group => group.tokens)));
  const SHARP_ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const LETTER_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUALITY_GROUPS = [{ id: 'basic', label: '基本' }, { id: 'extended', label: '拡張' }, { id: 'altered', label: '変化' }];
  const QUALITIES = [
    { label: 'メジャー', suffix: '', group: 'basic' }, { label: 'マイナー', suffix: 'm', group: 'basic' },
    { label: '7', suffix: '7', group: 'basic' }, { label: 'maj7', suffix: 'maj7', group: 'basic' },
    { label: 'm7', suffix: 'm7', group: 'basic' }, { label: 'dim', suffix: 'dim', group: 'basic' },
    { label: 'dim7', suffix: 'dim7', group: 'basic' }, { label: 'm7♭5', suffix: 'm7♭5', group: 'basic' },
    { label: 'aug', suffix: 'aug', group: 'basic' }, { label: 'sus2', suffix: 'sus2', group: 'basic' },
    { label: 'sus4', suffix: 'sus4', group: 'basic' }, { label: '6', suffix: '6', group: 'basic' },
    { label: 'm6', suffix: 'm6', group: 'basic' }, { label: 'add9', suffix: 'add9', group: 'basic' },
    { label: '9', suffix: '9', group: 'extended' }, { label: 'm9', suffix: 'm9', group: 'extended' },
    { label: 'maj9', suffix: 'maj9', group: 'extended' }, { label: '11', suffix: '11', group: 'extended' },
    { label: 'm11', suffix: 'm11', group: 'extended' }, { label: 'maj11', suffix: 'maj11', group: 'extended' },
    { label: '13', suffix: '13', group: 'extended' }, { label: 'm13', suffix: 'm13', group: 'extended' },
    { label: 'maj13', suffix: 'maj13', group: 'extended' }, { label: '6/9', suffix: '6/9', group: 'extended' },
    { label: '7sus4', suffix: '7sus4', group: 'extended' }, { label: 'mMaj7', suffix: 'mMaj7', group: 'extended' },
    { label: '7(♭5)', suffix: '7(♭5)', group: 'altered' }, { label: '7(♯5)', suffix: '7(♯5)', group: 'altered' },
    { label: '7(♭9)', suffix: '7(♭9)', group: 'altered' }, { label: '7(♯9)', suffix: '7(♯9)', group: 'altered' },
    { label: '7(♯11)', suffix: '7(♯11)', group: 'altered' }, { label: '7(♭13)', suffix: '7(♭13)', group: 'altered' }
  ];
  const COMMON_PROGRESSIONS = [
    { id: 'jazz-1625', group: 'ジャズ', title: '1–6–2–5', description: 'Imaj7 → vi7 → ii7 → V7', degrees: [[1, 'maj7'], [6, 'm7'], [2, 'm7'], [5, '7']] },
    { id: 'jazz-251', group: 'ジャズ', title: '2–5–1', description: 'ii7 → V7 → Imaj7', degrees: [[2, 'm7'], [5, '7'], [1, 'maj7']] },
    { id: 'jazz-3625', group: 'ジャズ', title: '3–6–2–5', description: 'iii7 → vi7 → ii7 → V7', degrees: [[3, 'm7'], [6, 'm7'], [2, 'm7'], [5, '7']] },
    { id: 'pop-1564', group: 'ポップス', title: '1–5–6–4', description: 'I → V → vi → IV', degrees: [[1, ''], [5, ''], [6, 'm'], [4, '']] },
    { id: 'pop-6415', group: 'ポップス', title: '6–4–1–5', description: 'vi → IV → I → V', degrees: [[6, 'm'], [4, ''], [1, ''], [5, '']] },
    { id: 'pop-1645', group: 'ポップス', title: '1–6–4–5', description: 'I → vi → IV → V', degrees: [[1, ''], [6, 'm'], [4, ''], [5, '']] },
    { id: 'basic-1451', group: '基本', title: '1–4–5–1', description: 'I → IV → V7 → I', degrees: [[1, ''], [4, ''], [5, '7'], [1, '']] },
    { id: 'blues-12', group: 'ブルース', title: '12小節ブルース', description: 'I7・IV7・V7 の定番型', degrees: [[1, '7'], [1, '7'], [1, '7'], [1, '7'], [4, '7'], [4, '7'], [1, '7'], [1, '7'], [5, '7'], [4, '7'], [1, '7'], [5, '7']] },
    { id: 'blues-16', group: 'ブルース', title: '16小節ブルース', description: 'I7を8小節に伸ばし、最後をI7で終える型', degrees: [[1, '7'], [1, '7'], [1, '7'], [1, '7'], [1, '7'], [1, '7'], [1, '7'], [1, '7'], [4, '7'], [4, '7'], [1, '7'], [1, '7'], [5, '7'], [4, '7'], [1, '7'], [1, '7']] }
  ];
  const PROGRESSION_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SCALE_LETTERS = 'CDEFGAB';
  const MAJOR_SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11];
  const sample = {
    title: 'サンプル曲',
    artist: '', lyricist: '', composer: '',
    blocks: [
      { id: 'a', name: 'A', text: 'C | G | Am | F\nC | G | F | F', measureNotes: {}, measureTabs: {}, measureMarks: {} },
      { id: 'b', name: 'B', text: 'Dm | G | C | Am\nDm | G | F | G', measureNotes: {}, measureTabs: {}, measureMarks: {} },
      { id: 'chorus', name: 'サビ', text: 'C | G | Am | F\nC | G | F | C', measureNotes: {}, measureTabs: {}, measureMarks: {} },
      { id: 'ending', name: 'エンディング', text: 'F | G | C | C', measureNotes: {}, measureTabs: {}, measureMarks: {} }
    ],
    sequence: ['a', 'b', 'a', 'b', 'chorus', 'chorus', 'ending'],
    structureText: 'A - B - A - B - サビ - サビ - エンディング',
    structurePosition: 'bottom',
    mode: 'expanded'
  };
  const $ = selector => document.querySelector(selector);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const makeId = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clone = value => JSON.parse(JSON.stringify(value));
  let selectedRootIndex = 0;
  let selectedQualityIndex = 0;
  let selectedQualityGroup = 'basic';
  let accidentalMode = 'sharp';
  let activeCodeArea = null;
  let memoBlockId = null;
  let memoReturnFocus = null;
  let memoSelectedMeasure = '1';
  let memoTextDirty = false;
  let tabBlockId = null;
  let tabReturnFocus = null;
  let tabSelectedMeasure = '1';
  let tabSelectedString = '1';
  let tabTextDirty = false;
  let markBlockId = null;
  let markReturnFocus = null;
  let markSelectedMeasure = '1';
  let markDirty = false;
  let draggedUid = null;
  let dragDropped = false;

  function normalizeSequence(rawSequence, blocks) {
    const result = [];
    if (!Array.isArray(rawSequence)) return result;
    rawSequence.forEach(item => {
      if (typeof item === 'string') {
        if (!blocks.some(block => block.id === item)) return;
        const previous = result[result.length - 1];
        if (previous && previous.blockId === item) previous.repeat = Math.min(20, previous.repeat + 1);
        else result.push({ uid: makeId(), blockId: item, repeat: 1, overrides: [] });
        return;
      }
      if (!item || typeof item !== 'object') return;
      const blockId = String(item.blockId || item.id || '');
      if (!blocks.some(block => block.id === blockId)) return;
      const repeat = Math.max(1, Math.min(20, Number(item.repeat) || 1));
      const overrides = Array.isArray(item.overrides) ? item.overrides.filter(change => change && typeof change === 'object').map(change => ({
        iteration: Math.max(2, Number(change.iteration) || 2),
        measure: Math.max(1, Number(change.measure) || 1),
        chord: String(change.chord || change.text || '').slice(0, 80)
      })).filter(change => change.chord) : [];
      const endings = item.endings && typeof item.endings === 'object' ? {
        firstStart: Math.max(1, Number(item.endings.firstStart) || 1),
        firstEnd: Math.max(1, Number(item.endings.firstEnd) || 1),
        secondStart: Math.max(1, Number(item.endings.secondStart) || 1),
        secondEnd: Math.max(1, Number(item.endings.secondEnd) || 1)
      } : null;
      result.push({ uid: String(item.uid || makeId()), blockId, repeat, overrides, ...(endings ? { endings } : {}) });
    });
    return result;
  }

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.blocks)) return null;
    const blocks = raw.blocks.filter(block => block && typeof block.id === 'string')
      .map(block => ({
        id: block.id,
        name: String(block.name || 'A').slice(0, 30),
        text: String(block.text || ''),
        measureNotes: normalizeMeasureNotes(block.measureNotes),
        measureTabs: normalizeMeasureTabs(block.measureTabs),
        measureMarks: normalizeMeasureMarks(block.measureMarks)
      }));
    if (!blocks.length) return null;
    return {
      title: String(raw.title ?? '新しい曲').slice(0, 80),
      artist: String(raw.artist || '').slice(0, 80),
      lyricist: String(raw.lyricist || '').slice(0, 80),
      composer: String(raw.composer || '').slice(0, 80),
      blocks,
      sequence: normalizeSequence(raw.sequence, blocks),
      structureText: String(raw.structureText || ''),
      structureEnabled: raw.structureEnabled !== false,
      structurePosition: raw.structurePosition === 'top' ? 'top' : 'bottom',
      mode: raw.mode === 'compact' ? 'compact' : 'expanded'
    };
  }

  function normalizeMeasureNotes(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).reduce((notes, [key, value]) => {
      const measure = Number(key);
      const note = String(value || '').trim().slice(0, 120);
      if (Number.isInteger(measure) && measure > 0 && note) notes.push([String(measure), note]);
      return notes;
    }, []));
  }

  function normalizeMeasureTabs(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).reduce((tabs, [key, value]) => {
      const measure = Number(key);
      const tab = String(value || '').trim().replace(/\s*\r?\n\s*/g, ' / ').slice(0, 120);
      if (Number.isInteger(measure) && measure > 0 && tab) tabs.push([String(measure), tab]);
      return tabs;
    }, []));
  }

  function normalizeMeasureMarks(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const barlines = new Set(['double', 'repeat-start', 'repeat-end']);
    const directions = new Set(['segno', 'to-coda', 'ds', 'ds-al-coda', 'coda']);
    return Object.fromEntries(Object.entries(raw).reduce((marks, [key, value]) => {
      const measure = Number(key);
      if (!Number.isInteger(measure) || measure < 1 || !value || typeof value !== 'object') return marks;
      const barline = barlines.has(value.barline) ? value.barline : '';
      const direction = directions.has(value.direction) ? value.direction : '';
      if (barline || direction) marks.push([String(measure), { barline, direction }]);
      return marks;
    }, []));
  }

  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => element.classList.remove('show'), 2400);
  }
  function normalizeSong(raw) {
    const data = normalizeState(raw);
    return data ? { id: String(raw.id || makeId()), ...data, updatedAt: Number(raw.updatedAt) || Date.now() } : null;
  }
  function makeBlankSong() {
    const data = normalizeState({
      title: '', artist: '', lyricist: '', composer: '',
      blocks: [{ id: makeId(), name: 'A', text: '', measureNotes: {}, measureTabs: {}, measureMarks: {} }],
      sequence: [], structureText: '', structureEnabled: true, structurePosition: 'bottom', mode: 'expanded'
    });
    return { id: makeId(), ...data, updatedAt: Date.now() };
  }
  function loadLibrary() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && Array.isArray(saved.songs) && saved.songs.length) {
        const songs = saved.songs.map(normalizeSong).filter(Boolean);
        if (songs.length) return { currentId: songs.some(song => song.id === saved.currentId) ? saved.currentId : songs[0].id, songs };
      }
    } catch (error) {}
    try {
      const oldState = normalizeState(JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null'));
      if (oldState) {
        const song = { id: makeId(), ...oldState, updatedAt: Date.now() };
        return { currentId: song.id, songs: [song] };
      }
    } catch (error) {}
    const song = { id: makeId(), ...normalizeState(sample), updatedAt: Date.now() };
    return { currentId: song.id, songs: [song] };
  }
  let library = loadLibrary();
  let currentSongId = library.currentId;
  let state = normalizeState(library.songs.find(song => song.id === currentSongId) || library.songs[0]);
  let undoStack = [];
  let lastUndoScope = '';
  let lastUndoAt = 0;
  function updateUndoButton() { $('#undoBtn').disabled = undoStack.length === 0; }
  function clearUndo() { undoStack = []; lastUndoScope = ''; lastUndoAt = 0; updateUndoButton(); }
  function pushUndo(scope = '', coalesce = false) {
    const now = Date.now();
    if (coalesce && scope === lastUndoScope && now - lastUndoAt < 900) { lastUndoAt = now; return; }
    const previous = undoStack[undoStack.length - 1];
    const snapshot = clone(state);
    if (!previous || JSON.stringify(previous) !== JSON.stringify(snapshot)) {
      undoStack.push(snapshot);
      if (undoStack.length > 50) undoStack.shift();
    }
    lastUndoScope = coalesce ? scope : '';
    lastUndoAt = now;
    updateUndoButton();
  }
  function save() {
    library.currentId = currentSongId;
    const saved = { id: currentSongId, ...clone(state), updatedAt: Date.now() };
    const index = library.songs.findIndex(song => song.id === currentSongId);
    if (index >= 0) Object.assign(library.songs[index], saved);
    else library.songs.unshift(saved);
    library.songs.sort((a, b) => b.updatedAt - a.updatedAt);
    try { localStorage.setItem(KEY, JSON.stringify(library));  document.dispatchEvent(new CustomEvent('sam:saved',{detail:true})); document.dispatchEvent(new Event('sam:change')); }
    catch (error) { document.dispatchEvent(new CustomEvent('sam:saved',{detail:false})); toast('自動保存できませんでした。データを書き出して保存してください。'); }
    if ($('#songListModal') && $('#songListModal').classList.contains('open')) renderSongList();
  }
  function findBlock(id) { return state.blocks.find(block => block.id === id); }
  function openMeasureMemo(blockId, trigger) {
    const block = findBlock(blockId);
    if (!block) return;
    memoBlockId = blockId;
    memoReturnFocus = trigger;
    memoTextDirty = false;
    $('#memoBlockLabel').textContent = block.name + ' の小節メモ';
    const count = measureCount(block);
    $('#memoMeasure').innerHTML = count
      ? Array.from({ length: count }, (_, index) => '<option value="' + (index + 1) + '">' + (index + 1) + '小節目</option>').join('')
      : '<option value="">小節がありません</option>';
    memoSelectedMeasure = count ? '1' : '';
    $('#memoMeasure').value = memoSelectedMeasure;
    $('#memoMeasure').disabled = !count;
    $('#memoText').value = count ? (block.measureNotes && block.measureNotes[memoSelectedMeasure]) || '' : '';
    $('#memoText').disabled = !count;
    $('#saveMemo').disabled = !count;
    $('#deleteMemo').disabled = !count || !$('#memoText').value;
    $('#memoModal').classList.add('open');
    $('#memoModal').setAttribute('aria-hidden', 'false');
    if (count) $('#memoText').focus();
    else $('#closeMemo').focus();
  }
  function closeMeasureMemo(force) {
    if (memoTextDirty && !force && !confirm('入力中のメモを保存せずに閉じますか？')) return;
    $('#memoModal').classList.remove('open');
    $('#memoModal').setAttribute('aria-hidden', 'true');
    memoTextDirty = false;
    if (memoReturnFocus && memoReturnFocus.isConnected) memoReturnFocus.focus();
  }
  function latestTabString(text) {
    const matches = Array.from(String(text || '').matchAll(/([1-6])弦\s*:/g));
    return matches.length ? matches[matches.length - 1][1] : '1';
  }
  function tabFretInsertion(text, cursor, stringNumber, fret) {
    const before = String(text || '').slice(0, cursor);
    const segmentStart = Math.max(before.lastIndexOf('/'), before.lastIndexOf('\n')) + 1;
    const segment = before.slice(segmentStart);
    const label = /(?:^|\s)([1-6])弦\s*:\s*/.exec(segment);
    if (!label || label[1] !== String(stringNumber)) {
      return (segment.trim() ? ' / ' : '') + stringNumber + '弦: ' + fret;
    }
    const notesBeforeCursor = segment.slice(label.index + label[0].length).trimEnd();
    return (notesBeforeCursor && !/[-\s]$/.test(notesBeforeCursor) ? '-' : '') + fret;
  }
  function syncTabStringButtons() {
    document.querySelectorAll('.tab-string-button').forEach(button => {
      const selected = button.dataset.tabString === tabSelectedString;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  function insertTabFret(fret) {
    const area = $('#tabText');
    const start = area.selectionStart == null ? area.value.length : area.selectionStart;
    const end = area.selectionEnd == null ? start : area.selectionEnd;
    const insertion = tabFretInsertion(area.value, start, tabSelectedString, fret);
    if (area.value.length - (end - start) + insertion.length > Number(area.maxLength)) {
      toast('TAB欄の文字数上限に達しました。');
      return;
    }
    area.setRangeText(insertion, start, end, 'end');
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
  }
  function deleteTabInput() {
    const area = $('#tabText');
    let start = area.selectionStart == null ? area.value.length : area.selectionStart;
    let end = area.selectionEnd == null ? start : area.selectionEnd;
    if (start === end && start > 0) start -= 1;
    if (start === end) return;
    area.setRangeText('', start, end, 'end');
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
  }
  function openMeasureTab(blockId, trigger) {
    const block = findBlock(blockId);
    if (!block) return;
    tabBlockId = blockId;
    tabReturnFocus = trigger;
    tabTextDirty = false;
    $('#tabBlockLabel').textContent = block.name + ' のミニTAB';
    const count = measureCount(block);
    $('#tabMeasure').innerHTML = count
      ? Array.from({ length: count }, (_, index) => '<option value="' + (index + 1) + '">' + (index + 1) + '小節目</option>').join('')
      : '<option value="">小節がありません</option>';
    tabSelectedMeasure = count ? '1' : '';
    $('#tabMeasure').value = tabSelectedMeasure;
    $('#tabMeasure').disabled = !count;
    $('#tabText').value = count ? (block.measureTabs && block.measureTabs[tabSelectedMeasure]) || '' : '';
    tabSelectedString = latestTabString($('#tabText').value);
    $('#tabText').disabled = !count;
    $('#saveTab').disabled = !count;
    $('#deleteTab').disabled = !count || !$('#tabText').value;
    document.querySelectorAll('.tab-string-button, .tab-fret-button, #tabBackspace').forEach(button => { button.disabled = !count; });
    syncTabStringButtons();
    $('#tabModal').classList.add('open');
    $('#tabModal').setAttribute('aria-hidden', 'false');
    if (count) { $('#tabText').focus(); $('#tabText').setSelectionRange($('#tabText').value.length, $('#tabText').value.length); }
    else $('#closeTab').focus();
  }
  function closeMeasureTab(force) {
    if (tabTextDirty && !force && !confirm('入力中のミニTABを保存せずに閉じますか？')) return;
    $('#tabModal').classList.remove('open');
    $('#tabModal').setAttribute('aria-hidden', 'true');
    tabTextDirty = false;
    if (tabReturnFocus && tabReturnFocus.isConnected) tabReturnFocus.focus();
  }
  const BARLINE_LABELS = { double: '‖', 'repeat-start': '||:', 'repeat-end': ':||' };
  const DIRECTION_LABELS = {
    segno: '𝄋 セーニョ', 'to-coda': 'To Coda', ds: 'D.S.',
    'ds-al-coda': 'D.S. al Coda', coda: '𝄌 Coda'
  };
  function openMeasureMarks(blockId, trigger) {
    const block = findBlock(blockId);
    if (!block) return;
    markBlockId = blockId;
    markReturnFocus = trigger;
    markDirty = false;
    $('#markBlockLabel').textContent = block.name + ' の小節記号';
    const count = measureCount(block);
    $('#markMeasure').innerHTML = count
      ? Array.from({ length: count }, (_, index) => '<option value="' + (index + 1) + '">' + (index + 1) + '小節目</option>').join('')
      : '<option value="">小節がありません</option>';
    markSelectedMeasure = count ? '1' : '';
    $('#markMeasure').value = markSelectedMeasure;
    $('#markMeasure').disabled = !count;
    const mark = count && block.measureMarks && block.measureMarks[markSelectedMeasure] || {};
    $('#markBarline').value = mark.barline || '';
    $('#markDirection').value = mark.direction || '';
    $('#markBarline').disabled = !count;
    $('#markDirection').disabled = !count;
    $('#saveMark').disabled = !count;
    $('#deleteMark').disabled = !count || (!mark.barline && !mark.direction);
    $('#markModal').classList.add('open');
    $('#markModal').setAttribute('aria-hidden', 'false');
    if (count) $('#markBarline').focus();
    else $('#closeMark').focus();
  }
  function closeMeasureMarks(force) {
    if (markDirty && !force && !confirm('変更中の小節記号を保存せずに閉じますか？')) return;
    $('#markModal').classList.remove('open');
    $('#markModal').setAttribute('aria-hidden', 'true');
    markDirty = false;
    if (markReturnFocus && markReturnFocus.isConnected) markReturnFocus.focus();
  }
  function findEntry(uid) { return state.sequence.find(entry => entry.uid === uid); }
  function findEntryElement(uid) {
    return Array.from($('#sequence').querySelectorAll('.seq-item')).find(item => item.dataset.uid === uid);
  }
  function parseBars(block) {
    return block.text.split(/\r?\n/).filter(line => line.trim()).map(line => {
      const measures = line.split('|').map(part => part.trim());
      if (measures.length && measures[measures.length - 1] === '') measures.pop();
      return measures;
    }).filter(row => row.length);
  }
  function measureCount(block) {
    return parseBars(block).reduce((total, row) => total + row.length, 0);
  }
  function validEndings(entry, count) {
    if (!entry || !entry.endings || entry.repeat !== 2) return null;
    const { firstStart, firstEnd, secondStart, secondEnd } = entry.endings;
    if (![firstStart, firstEnd, secondStart, secondEnd].every(value => Number.isInteger(value) && value >= 1 && value <= count)) return null;
    if (firstStart > firstEnd || secondStart > secondEnd) return null;
    if (firstStart <= secondEnd && secondStart <= firstEnd) return null;
    return { firstStart, firstEnd, secondStart, secondEnd };
  }

  function placeStructurePanel() {
    const target = state.structurePosition === 'top' ? $('#structureTop') : $('#structureBottom');
    const content = $('#structurePanel').closest('.structure-fold') || $('#structurePanel');
    if (content.parentElement !== target) target.appendChild(content);
    $('#structurePosition').value = state.structurePosition;
    $('#structureInput').value = state.structureText;
  }

  function parseStructure(text) {
    const separators = /^[\s,，、・.．/／\\\-‐‑‒–—―→>]+/u;
    let remaining = String(text || '').trim();
    const knownNames = Array.from(new Set([
      ...STRUCTURE_NAMES,
      ...state.blocks.map(block => String(block.name || '').trim()).filter(Boolean)
    ])).sort((a, b) => b.length - a.length);
    const result = [];
    while (remaining) {
      remaining = remaining.replace(separators, '');
      if (!remaining) break;
      const lowered = remaining.toLocaleLowerCase();
      const match = knownNames.find(name => lowered.startsWith(name.toLocaleLowerCase()));
      if (match) {
        result.push(match);
        remaining = remaining.slice(match.length);
        continue;
      }
      const unknown = remaining.split(/[\s,，、・.．/／\\\-‐‑‒–—―→>]+/u)[0] || remaining;
      result.push(unknown);
      remaining = remaining.slice(unknown.length);
    }
    return result.length ? { names: result, error: '' } : { names: [], error: '構成ボタンを押して、曲の構成を作ってください。' };
  }

  function renderChordPicker() {
    const roots = accidentalMode === 'flat' ? FLAT_ROOTS : SHARP_ROOTS;
    document.querySelectorAll('.accidental-choice').forEach(button => {
      const selected = button.dataset.mode === accidentalMode;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $('#rootButtons').innerHTML = roots.map((root, index) =>
      '<button type="button" class="root-choice ' + (index === selectedRootIndex ? 'selected' : '') +
      '" data-index="' + index + '">' + escapeHtml(root.replace('#', '♯')) + '</button>'
    ).join('');
    $('#qualityCategories').innerHTML = QUALITY_GROUPS.map(group =>
      '<button type="button" class="quality-category ' + (group.id === selectedQualityGroup ? 'selected' : '') +
      '" data-group="' + group.id + '" aria-pressed="' + (group.id === selectedQualityGroup) + '">' + group.label + '</button>'
    ).join('');
    $('#qualityButtons').innerHTML = QUALITIES.map((quality, index) => ({ quality, index }))
      .filter(item => item.quality.group === selectedQualityGroup).map(({ quality, index }) =>
      '<button type="button" class="quality-choice ' + (index === selectedQualityIndex ? 'selected' : '') +
      '" data-index="' + index + '">' + escapeHtml(quality.label) + '</button>'
    ).join('');
    $('#chordPreview').textContent = roots[selectedRootIndex].replace('#', '♯').replace('b', '♭') +
      QUALITIES[selectedQualityIndex].suffix.replace('b', '♭');
  }

  function progressionKeyPitch(keyName) {
    const match = /^([A-G])([#b]?)$/.exec(keyName);
    if (!match) return null;
    return (LETTER_SEMITONES[match[1]] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0) + 12) % 12;
  }
  function progressionChordRoot(keyName, degree) {
    const match = /^([A-G])([#b]?)$/.exec(keyName);
    if (!match) return keyName;
    const keyPitch = progressionKeyPitch(keyName);
    const letterIndex = SCALE_LETTERS.indexOf(match[1]);
    const scaleIndex = degree - 1;
    const letter = SCALE_LETTERS[(letterIndex + scaleIndex) % SCALE_LETTERS.length];
    const targetPitch = (keyPitch + MAJOR_SCALE_STEPS[scaleIndex]) % 12;
    const difference = (targetPitch - LETTER_SEMITONES[letter] + 12) % 12;
    const accidental = difference === 1 ? '♯' : difference === 11 ? '♭' : '';
    return letter + accidental;
  }
  function progressionChordText(progression, keyName) {
    const chords = progression.degrees.map(([degree, suffix]) => progressionChordRoot(keyName, degree) + suffix);
    return chords.reduce((text, chord, index) => {
      if (index && index % 4 === 0) return text + '\n' + chord;
      return text + (index ? ' | ' : '') + chord;
    }, '');
  }
  function renderProgressionPicker() {
    const keyName = $('#progressionKey').value || 'C';
    const groups = Array.from(new Set(COMMON_PROGRESSIONS.map(progression => progression.group)));
    $('#progressionPresets').innerHTML = groups.map(group =>
      '<section class="progression-group"><h3>' + escapeHtml(group) + '</h3><div class="progression-cards">' +
      COMMON_PROGRESSIONS.filter(progression => progression.group === group).map(progression =>
        '<article class="progression-card"><div class="progression-card-head"><strong>' + escapeHtml(progression.title) +
        '</strong><span>' + escapeHtml(progression.description) + '</span></div><pre class="progression-preview">' +
        escapeHtml(progressionChordText(progression, keyName)) + '</pre><button type="button" class="small insert-progression" data-progression="' +
        escapeHtml(progression.id) + '">この進行を入れる</button></article>'
      ).join('') + '</div></section>'
    ).join('');
  }
  function openProgressionPicker() {
    $('#progressionKey').innerHTML = PROGRESSION_KEYS.map(keyName =>
      '<option value="' + escapeHtml(keyName) + '">' + escapeHtml(keyName.replace('#', '♯').replace('b', '♭')) + '</option>'
    ).join('');
    $('#progressionKey').value = 'C';
    renderProgressionPicker();
    $('#progressionModal').classList.add('open');
    $('#progressionModal').setAttribute('aria-hidden', 'false');
  }

  function renderBlocks() {
    $('#blockList').innerHTML = state.blocks.map(block => {
      const count = measureCount(block);
      const memoCount = Object.entries(block.measureNotes || {})
        .filter(([measure, note]) => Number(measure) <= count && Boolean(note)).length;
      const tabCount = Object.entries(block.measureTabs || {})
        .filter(([measure, tab]) => Number(measure) <= count && Boolean(tab)).length;
      const markCount = Object.entries(block.measureMarks || {})
        .filter(([measure, mark]) => Number(measure) <= count && Boolean(mark.barline || mark.direction)).length;
      const options = LETTERS.map(letter =>
        '<option value="' + letter + '"' + (block.name === letter ? ' selected' : '') + '>' + letter + '</option>'
      ).join('');
      return '<article class="block"><div class="block-head">' +
        '<input class="text-input block-name" data-id="' + escapeHtml(block.id) + '" value="' + escapeHtml(block.name) +
        '" maxlength="30" aria-label="ブロック名">' +
        '<select class="text-input block-preset" data-id="' + escapeHtml(block.id) +
        '" aria-label="ブロック名をAからIで選ぶ"><option value="">A〜Iを選ぶ</option>' + options + '</select>' +
        '<div class="actions"><button type="button" class="small secondary edit-measure-notes" data-id="' +
        escapeHtml(block.id) + '">' + (memoCount ? 'メモ ' + memoCount : '＋ メモ') + '</button>' +
        '<button type="button" class="small secondary edit-measure-tabs" data-id="' +
        escapeHtml(block.id) + '">' + (tabCount ? 'TAB ' + tabCount : '＋ TAB') + '</button>' +
        '<button type="button" class="small secondary edit-measure-marks" data-id="' +
        escapeHtml(block.id) + '">' + (markCount ? '記号 ' + markCount : '＋ 記号') + '</button>' +
        '<button type="button" class="small danger delete-block" data-id="' +
        escapeHtml(block.id) + '">削除</button></div></div>' +
        '<textarea class="text-input block-text" data-id="' + escapeHtml(block.id) + '" aria-label="' +
        escapeHtml(block.name) + 'のコード">' + escapeHtml(block.text) + '</textarea></article>';
    }).join('') || '<div class="empty">「ブロックを作る」から追加してください。</div>';
  }

  function renderSequence() {
    $('#quickAdd').innerHTML = state.blocks.map(block =>
      '<button type="button" class="small quick" data-id="' + escapeHtml(block.id) + '">＋ ' +
      escapeHtml(block.name) + '</button>'
    ).join('');
    $('#sequence').innerHTML = state.sequence.map((entry, index) => {
      const block = findBlock(entry.blockId);
      if (!block) return '';
      const count = measureCount(block);
      const passOptions = Array.from({ length: Math.max(0, entry.repeat - 1) }, (_, i) =>
        '<option value="' + (i + 2) + '">' + (i + 2) + '回目</option>'
      ).join('');
      const measureOptions = Array.from({ length: count }, (_, i) =>
        '<option value="' + (i + 1) + '">' + (i + 1) + '小節目</option>'
      ).join('');
      const changes = entry.overrides.map((change, changeIndex) =>
        '<div class="override-row"><span>' + change.iteration + '回目・' + change.measure +
        '小節目 → ' + escapeHtml(change.chord) + '</span><button type="button" class="small danger remove-override" data-uid="' +
        escapeHtml(entry.uid) + '" data-change="' + changeIndex + '">外す</button></div>'
      ).join('');
      const endings = validEndings(entry, count);
      const endingOptions = '<option value="">未指定</option>' + measureOptions;
      const endingEditor = entry.repeat > 1
        ? '<details class="ending-editor"' + (endings ? ' open' : '') +
          '><summary>1カッコ・2カッコの小節範囲</summary>' +
          (entry.repeat === 2
            ? '<div class="ending-form"><label>1カッコ <select class="ending-first-start" aria-label="1カッコ開始">' + endingOptions + '</select> 〜 <select class="ending-first-end" aria-label="1カッコ終了">' + endingOptions + '</select></label>' +
              '<label>2カッコ <select class="ending-second-start" aria-label="2カッコ開始">' + endingOptions + '</select> 〜 <select class="ending-second-end" aria-label="2カッコ終了">' + endingOptions + '</select></label>' +
              '<button type="button" class="small save-endings" data-uid="' + escapeHtml(entry.uid) + '">範囲を保存</button></div>' +
              '<p class="hint">1回目は1カッコ、2回目は2カッコを演奏します。両方の範囲を指定してください。解除する場合は4つとも「未指定」にして保存します。</p>'
            : '<p class="hint">1カッコ・2カッコは回数を2にしたときに印刷へ反映されます。</p>') +
          '</details>'
        : '';
      const editor = entry.repeat > 1
        ? '<div class="override-form"><select class="override-pass" aria-label="何回目">' + passOptions +
          '</select><select class="override-measure" aria-label="小節">' + measureOptions +
          '</select><input class="override-chord" type="text" maxlength="80" placeholder="変更後のコード（例：G）">' +
          '<button type="button" class="small save-override" data-uid="' + escapeHtml(entry.uid) + '">変更を追加</button></div>' +
          '<div class="override-list">' + (changes || '<span class="hint">変更はまだありません。</span>') + '</div>'
        : '<p class="hint">回数を2以上にすると、2回目以降の小節だけ変更できます。</p>';
      return '<div class="seq-item" draggable="true" data-uid="' + escapeHtml(entry.uid) + '">' +
        '<div class="seq-line"><span class="seq-num" title="ドラッグして並べ替え">⠿ ' + (index + 1) +
        '</span><span class="seq-name">' + escapeHtml(block.name) + '</span>' +
        '<label class="repeat-control">回数 <input class="repeat-count" type="number" min="1" max="20" value="' +
        entry.repeat + '" data-uid="' + escapeHtml(entry.uid) + '"></label>' +
        '<button type="button" class="small secondary move" data-index="' + index + '" data-d="-1" aria-label="上へ">↑</button>' +
        '<button type="button" class="small secondary move" data-index="' + index + '" data-d="1" aria-label="下へ">↓</button>' +
        '<button type="button" class="small danger remove-seq" data-uid="' + escapeHtml(entry.uid) + '">外す</button></div>' +
        '<details class="override-editor"' + (entry.overrides.length ? ' open' : '') +
        '><summary>繰り返しの小節を変更</summary>' + editor + '</details>' + endingEditor + '</div>';
    }).join('') || '<div class="empty">上のブロックボタンを押して、曲順を追加します。</div>';
    $('#sequence').querySelectorAll('.seq-item').forEach(row => {
      const entry = findEntry(row.dataset.uid);
      const endings = entry && validEndings(entry, measureCount(findBlock(entry.blockId)));
      if (!endings) return;
      Object.entries({
        '.ending-first-start': endings.firstStart,
        '.ending-first-end': endings.firstEnd,
        '.ending-second-start': endings.secondStart,
        '.ending-second-end': endings.secondEnd
      }).forEach(([selector, value]) => { row.querySelector(selector).value = String(value); });
    });
  }

  function renderPreview() {
    const lines = state.sequence.map(entry => {
      const block = findBlock(entry.blockId);
      if (!block) return '';
      const changes = entry.overrides.map(change =>
        '　' + change.iteration + '回目・' + change.measure + '小節目: ' + change.chord
      ).join('');
      const endings = validEndings(entry, measureCount(block));
      const endingText = endings
        ? '　1カッコ ' + endings.firstStart + '〜' + endings.firstEnd + '小節 / 2カッコ ' + endings.secondStart + '〜' + endings.secondEnd + '小節'
        : '';
      return escapeHtml(block.name + (entry.repeat > 1 ? ' ×' + entry.repeat : '') + endingText + changes);
    }).filter(Boolean);
    $('#preview').innerHTML = '<div class="preview-title">' + escapeHtml(state.title || '曲名未設定') +
      '</div>' + previewCreditsMarkup() + (lines.map(line => '<div class="preview-line">' + line + '</div>').join('') ||
      '<div class="empty">曲順を追加すると印刷イメージが表示されます。</div>');
  }

  function creditText() {
    return [state.artist && 'アーティスト：' + state.artist, state.lyricist && '作詞：' + state.lyricist,
      state.composer && '作曲：' + state.composer].filter(Boolean).join('　｜　');
  }
  function previewCreditsMarkup() {
    const text = creditText();
    return text ? '<div class="preview-credits">' + escapeHtml(text) + '</div>' : '';
  }
  function printCreditsMarkup() {
    const text = creditText();
    return text ? '<div class="print-credits">' + escapeHtml(text) + '</div>' : '';
  }

  function render() {
    $('#songTitle').value = state.title;
    $('#songArtist').value = state.artist || '';
    $('#songLyricist').value = state.lyricist || '';
    $('#songComposer').value = state.composer || '';
    placeStructurePanel();
    renderStructureButtons();
    renderBlocks();
    renderSequence();
    $('#printModeExpanded').checked = state.mode === 'expanded';
    $('#printModeCompact').checked = state.mode === 'compact';
    renderPreview();
  }

  function renderSongList() {
    $('#songListContent').innerHTML = [...library.songs].sort((a, b) => b.updatedAt - a.updatedAt).map(song => {
      const title = song.title.trim() || '無題の曲';
      const credits = [song.artist, song.lyricist && '作詞 ' + song.lyricist, song.composer && '作曲 ' + song.composer].filter(Boolean).join(' ・ ');
      const detail = [credits, song.blocks.length + 'ブロック', '更新 ' + new Date(song.updatedAt).toLocaleString('ja-JP')].filter(Boolean).join(' ・ ');
      return '<article class="song-row' + (song.id === currentSongId ? ' current' : '') + '"><div class="song-main"><strong>' + escapeHtml(title) +
        '</strong><span>' + escapeHtml(detail) + '</span></div><div class="song-actions"><button type="button" class="small open-song" data-id="' + escapeHtml(song.id) + '">開く</button>' +
        '<button type="button" class="small secondary duplicate-song" data-id="' + escapeHtml(song.id) + '">複製</button>' +
        '<button type="button" class="small danger delete-song" data-id="' + escapeHtml(song.id) + '">削除</button></div></article>';
    }).join('') || '<div class="manager-empty">保存した曲はありません。</div>';
  }
  function openSongList() {
    save(); renderSongList();
    $('#songListModal').classList.add('open'); $('#songListModal').setAttribute('aria-hidden', 'false');
  }
  function selectSong(song) {
    currentSongId = song.id; library.currentId = currentSongId; state = normalizeState(song);
    activeCodeArea = null; clearUndo(); render(); save();
    $('#songListModal').classList.remove('open'); $('#songListModal').setAttribute('aria-hidden', 'true');
  }
  function addSong() {
    const song = makeBlankSong(); library.songs.unshift(song); selectSong(song);
    $('#songTitle').focus(); toast('新しい曲を作りました。');
  }
  function duplicateSong(id) {
    const source = library.songs.find(song => song.id === id); if (!source) return;
    const copy = { ...clone(source), id: makeId(), title: (source.title.trim() || '無題の曲') + ' コピー', updatedAt: Date.now() };
    library.songs.unshift(copy); selectSong(copy); toast('曲を複製しました。');
  }
  function deleteSong(id) {
    const song = library.songs.find(item => item.id === id); if (!song) return;
    if (!confirm('「' + (song.title.trim() || '無題の曲') + '」を曲リストから削除しますか？')) return;
    library.songs = library.songs.filter(item => item.id !== id);
    if (!library.songs.length) library.songs.push(makeBlankSong());
    if (currentSongId === id) {
      currentSongId = library.songs[0].id; state = normalizeState(library.songs[0]);
      activeCodeArea = null; clearUndo(); render();
    }
    save(); renderSongList(); toast('曲を削除しました。');
  }
  function undo() {
    if (!undoStack.length) return;
    state = undoStack.pop(); activeCodeArea = null; lastUndoScope = ''; lastUndoAt = 0;
    save(); render(); updateUndoButton(); toast('一つ前に戻しました。');
  }
  function noteValue(note) {
    const match = String(note).match(/^([A-G])([#♯b♭]?)$/);
    if (!match) return null;
    let value = LETTER_SEMITONES[match[1]];
    if (match[2] === '#' || match[2] === '♯') value++;
    else if (match[2] === 'b' || match[2] === '♭') value--;
    return (value + 12) % 12;
  }
  function noteName(value, mode) { return (mode === 'flat' ? FLAT_ROOTS : SHARP_ROOTS)[((value % 12) + 12) % 12]; }
  function firstRootValue() {
    for (const block of state.blocks) {
      const match = block.text.match(/(?:^|[\s|])([A-G])([#♯b♭]?)/);
      if (match) { const value = noteValue(match[1] + match[2]); if (value !== null) return value; }
    }
    return 0;
  }
  function fillKeyChoices(select, selected) {
    const labels = ['C', 'C♯ / D♭', 'D', 'D♯ / E♭', 'E', 'F', 'F♯ / G♭', 'G', 'G♯ / A♭', 'A', 'A♯ / B♭', 'B'];
    select.innerHTML = labels.map((label, index) => '<option value="' + index + '"' + (index === selected ? ' selected' : '') + '>' + label + '</option>').join('');
  }
  function openTranspose() {
    const source = firstRootValue();
    fillKeyChoices($('#fromKey'), source); fillKeyChoices($('#toKey'), source);
    const prefersFlat = state.blocks.some(block => /(?:^|[\s|])[A-G](?:b|♭)/.test(block.text));
    $('#keyNotation').value = prefersFlat ? 'flat' : 'sharp';
    $('#transposeModal').classList.add('open'); $('#transposeModal').setAttribute('aria-hidden', 'false');
  }
  function transposeChordText(text, delta, mode) {
    return text.replace(/(^|[\s|])([A-G])([#♯b♭]?)([^\s|]*)/g, (whole, separator, letter, accidental, suffix) => {
      const value = noteValue(letter + accidental); if (value === null) return whole;
      const nextSuffix = suffix.replace(/\/([A-G])([#♯b♭]?)(?![A-Za-z])/g, (part, bass, bassAccidental) => {
        const bassValue = noteValue(bass + bassAccidental);
        return bassValue === null ? part : '/' + noteName(bassValue + delta, mode);
      });
      return separator + noteName(value + delta, mode) + nextSuffix;
    });
  }
  function applyTranspose() {
    const from = Number($('#fromKey').value), to = Number($('#toKey').value);
    const delta = ((to - from) % 12 + 12) % 12;
    if (!delta) { closeModal('transposeModal'); toast('元のキーと変更後のキーが同じです。'); return; }
    const mode = $('#keyNotation').value;
    state.blocks = state.blocks.map(block => ({ ...block, text: transposeChordText(block.text, delta, mode) }));
    activeCodeArea = null; save(); render(); closeModal('transposeModal'); toast('曲全体のキーを変更しました。');
  }
  function closeModal(id) { $('#' + id).classList.remove('open'); $('#' + id).setAttribute('aria-hidden', 'true'); }

  function addToSequence(blockId) {
    const last = state.sequence[state.sequence.length - 1];
    if (last && last.blockId === blockId && last.repeat < 20) last.repeat += 1;
    else state.sequence.push({ uid: makeId(), blockId, repeat: 1, overrides: [] });
    save();
    renderSequence();
    renderPreview();
  }

  function renderStructureButtons() {
    $('#structureButtons').innerHTML = STRUCTURE_GROUPS.map(group =>
      '<div class="structure-button-group"><span class="structure-button-label">' + escapeHtml(group.label) + '</span><div class="structure-token-buttons">' +
      group.tokens.map(token => '<button type="button" class="small secondary structure-token-button" data-token="' + escapeHtml(token) + '">' + escapeHtml(token.replace(/'$/, '′')) + '</button>').join('') +
      '</div></div>'
    ).join('');
  }
  $('#structureButtons').addEventListener('click', event => {
    const button = event.target.closest('[data-token]');
    if (!button) return;
    const token = button.dataset.token;
    const parsed = state.structureText.trim() ? parseStructure(state.structureText) : { names: [] };
    const names = parsed.names.slice();
    names.push(token);
    state.structureEnabled = true;
    state.structureText = names.join(' - ');
    $('#structureInput').value = state.structureText;
    save();
  });
  $('#undoStructureToken').addEventListener('click', () => {
    const parsed = parseStructure(state.structureText);
    if (!parsed.names.length) return;
    parsed.names.pop();
    state.structureEnabled = parsed.names.length > 0;
    state.structureText = parsed.names.join(' - ');
    $('#structureInput').value = state.structureText;
    save();
  });
  $('#clearStructure').addEventListener('click', () => {
    state.structureEnabled = false;
    state.structureText = '';
    $('#structureInput').value = '';
    save();
    toast('構成をなしにしました。');
  });
  $('#structurePosition').addEventListener('change', event => {
    state.structurePosition = event.target.value === 'top' ? 'top' : 'bottom';
    placeStructurePanel();
    save();
  });
  function showPage(page) {
    const composition = page === 'compose';
    $('#blocksPage').classList.toggle('active', !composition);
    $('#composePage').classList.toggle('active', composition);
    document.querySelectorAll('.step').forEach(button =>
      button.classList.toggle('active', button.dataset.page === (composition ? 'compose' : 'blocks'))
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.querySelectorAll('.step').forEach(button =>
    button.addEventListener('click', () => showPage(button.dataset.page))
  );
  $('#toComposition').addEventListener('click', () => showPage('compose'));
  $('#backToBlocks').addEventListener('click', () => showPage('blocks'));

  const mobilePickerToggle = document.createElement('button');
  mobilePickerToggle.type = 'button';
  mobilePickerToggle.className = 'secondary mobile-picker-toggle';
  mobilePickerToggle.textContent = 'コード選択ボタンを開く';
  mobilePickerToggle.setAttribute('aria-expanded', 'false');
  mobilePickerToggle.setAttribute('aria-controls', 'rootButtons qualityCategories qualityButtons');
  $('#chordTool').querySelector('.chord-tool-head').append(mobilePickerToggle);
  mobilePickerToggle.addEventListener('click', () => {
    const expanded = $('#chordTool').classList.toggle('picker-expanded');
    mobilePickerToggle.setAttribute('aria-expanded', String(expanded));
    mobilePickerToggle.textContent = expanded ? 'コード選択ボタンを閉じる' : 'コード選択ボタンを開く';
  });

  $('#chordTool').addEventListener('mousedown', event => {
    if (event.target.closest('button')) event.preventDefault();
  });
  $('#accidentalButtons').addEventListener('click', event => {
    const button = event.target.closest('.accidental-choice');
    if (!button) return;
    accidentalMode = button.dataset.mode === 'flat' ? 'flat' : 'sharp';
    renderChordPicker();
  });
  $('#rootButtons').addEventListener('click', event => {
    const button = event.target.closest('.root-choice');
    if (!button) return;
    selectedRootIndex = Number(button.dataset.index);
    renderChordPicker();
  });
  $('#qualityCategories').addEventListener('click', event => {
    const button = event.target.closest('.quality-category');
    if (!button) return;
    selectedQualityGroup = button.dataset.group;
    selectedQualityIndex = QUALITIES.findIndex(quality => quality.group === selectedQualityGroup);
    renderChordPicker();
  });
  $('#qualityButtons').addEventListener('click', event => {
    const button = event.target.closest('.quality-choice');
    if (!button) return;
    selectedQualityIndex = Number(button.dataset.index);
    renderChordPicker();
  });
  $('#blockList').addEventListener('focusin', event => {
    if (event.target.matches('.block-text')) activeCodeArea = event.target;
  });
  function insertAtCaret(token) {
    if (!activeCodeArea || !activeCodeArea.isConnected) {
      toast('先に追加先のコード欄をクリックしてください。');
      return;
    }
    const area = activeCodeArea;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const before = area.value.slice(0, start);
    const after = area.value.slice(end);
    const leftSpace = before.length && !/[\s|]$/.test(before) ? ' ' : '';
    const rightSpace = after.length && !/^[\s|]/.test(after) ? ' ' : '';
    area.setRangeText(leftSpace + token + rightSpace, start, end, 'end');
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
  }
  function insertEmptyMeasure() {
    if (!activeCodeArea || !activeCodeArea.isConnected) {
      toast('先に追加先のコード欄をクリックしてください。');
      return;
    }
    const area = activeCodeArea;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const before = area.value.slice(0, start);
    const after = area.value.slice(end);
    const beforeLine = before.slice(before.lastIndexOf('\n') + 1);
    const afterLineEnd = after.indexOf('\n');
    const afterLine = afterLineEnd < 0 ? after : after.slice(0, afterLineEnd);
    const atLineStart = beforeLine.trim().length === 0;
    const hasPipeBefore = /\|\s*$/.test(beforeLine);
    const hasPipeAfter = /^\s*\|/.test(afterLine);
    const token = atLineStart || hasPipeBefore || hasPipeAfter ? '|' : '||';
    const leftSpace = before.length && !/[\s|]$/.test(before) ? ' ' : '';
    const rightSpace = after.length && !/^[\s|]/.test(after) ? ' ' : '';
    area.setRangeText(leftSpace + token + rightSpace, start, end, 'end');
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
  }
  $('#insertChord').addEventListener('click', () => {
    const roots = accidentalMode === 'flat' ? FLAT_ROOTS : SHARP_ROOTS;
    insertAtCaret(roots[selectedRootIndex] + QUALITIES[selectedQualityIndex].suffix);
  });
  $('#openProgression').addEventListener('click', openProgressionPicker);
  $('#closeProgression').addEventListener('click', () => closeModal('progressionModal'));
  $('#progressionKey').addEventListener('change', renderProgressionPicker);
  $('#progressionPresets').addEventListener('click', event => {
    const button = event.target.closest('.insert-progression');
    if (!button) return;
    if (!activeCodeArea || !activeCodeArea.isConnected) {
      toast('先にコード欄をクリックして、進行を入れる位置を決めてください。');
      return;
    }
    const progression = COMMON_PROGRESSIONS.find(item => item.id === button.dataset.progression);
    if (!progression) return;
    insertAtCaret(progressionChordText(progression, $('#progressionKey').value || 'C'));
    closeModal('progressionModal');

  });
  $('#progressionModal').addEventListener('click', event => {
    if (event.target === $('#progressionModal')) closeModal('progressionModal');

  });
  $('#insertBar').addEventListener('click', () => insertAtCaret('|'));
  $('#insertEmptyBar').addEventListener('click', insertEmptyMeasure);

  $('#addBlock').addEventListener('click', () => {
    const used = new Set(state.blocks.map(block => block.name));
    const name = LETTERS.find(letter => !used.has(letter)) || ('ブロック' + (state.blocks.length + 1));
    const id = makeId();
    state.blocks.push({ id, name, text: '', measureNotes: {}, measureTabs: {}, measureMarks: {} });
    activeCodeArea = null;
    save();
    renderBlocks();
    renderSequence();
    const input = Array.from(document.querySelectorAll('.block-name')).find(item => item.dataset.id === id);
    if (input) { input.focus(); input.select(); }
  });
  $('#blockList').addEventListener('change', event => {
    if (!event.target.matches('.block-preset')) return;
    const block = findBlock(event.target.dataset.id);
    if (!block) return;
    if (event.target.value) block.name = event.target.value;
    const input = Array.from(document.querySelectorAll('.block-name')).find(item => item.dataset.id === block.id);
    if (input) input.value = block.name;
    save();
    renderSequence();
    renderPreview();
  });
  $('#blockList').addEventListener('input', event => {
    if (!event.target.matches('.block-name,.block-text')) return;
    const block = findBlock(event.target.dataset.id);
    if (!block) return;
    if (event.target.matches('.block-name')) {
      block.name = event.target.value;
      const select = Array.from(document.querySelectorAll('.block-preset')).find(item => item.dataset.id === block.id);
      if (select) select.value = LETTERS.includes(block.name) ? block.name : '';
      renderSequence();
      renderPreview();
    } else {
      block.text = event.target.value;
      renderSequence();
      renderPreview();
    }
    save();
  });

  $('#sequence').addEventListener('change', event => {
    if (!event.target.matches('.repeat-count')) return;
    const entry = findEntry(event.target.dataset.uid);
    if (!entry) return;
    entry.repeat = Math.max(1, Math.min(20, Number(event.target.value) || 1));
    save();
    renderSequence();
    renderPreview();
  });

  document.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.matches('.quick')) {
      addToSequence(target.dataset.id);
    } else if (target.matches('.edit-measure-notes')) {
      openMeasureMemo(target.dataset.id, target);
    } else if (target.matches('.edit-measure-tabs')) {
      openMeasureTab(target.dataset.id, target);
    } else if (target.matches('.edit-measure-marks')) {
      openMeasureMarks(target.dataset.id, target);
    } else if (target.matches('.delete-block')) {
      const block = findBlock(target.dataset.id);
      if (!block || !confirm('「' + block.name + '」を削除しますか？')) return;
      state.blocks = state.blocks.filter(item => item.id !== block.id);
      state.sequence = state.sequence.filter(entry => entry.blockId !== block.id);
      activeCodeArea = null;
      save();
      render();
    } else if (target.matches('.remove-seq')) {
      state.sequence = state.sequence.filter(entry => entry.uid !== target.dataset.uid);
      save();
      renderSequence();
      renderPreview();
    } else if (target.matches('.move')) {
      const from = Number(target.dataset.index);
      const to = from + Number(target.dataset.d);
      if (to < 0 || to >= state.sequence.length) return;
      [state.sequence[from], state.sequence[to]] = [state.sequence[to], state.sequence[from]];
      save();
      renderSequence();
      renderPreview();
    } else if (target.matches('.save-override')) {
      const entry = findEntry(target.dataset.uid);
      const row = findEntryElement(target.dataset.uid);
      if (!entry || !row) return;
      const iteration = Number(row.querySelector('.override-pass').value);
      const measure = Number(row.querySelector('.override-measure').value);
      const chord = row.querySelector('.override-chord').value.trim();
      if (!chord) { toast('変更後のコードを入力してください。'); return; }
      if (iteration < 2 || iteration > entry.repeat || measure < 1) return;
      const existing = entry.overrides.find(change => change.iteration === iteration && change.measure === measure);
      if (existing) existing.chord = chord;
      else entry.overrides.push({ iteration, measure, chord });
      entry.overrides.sort((a, b) => a.iteration - b.iteration || a.measure - b.measure);
      save();
      renderSequence();
      renderPreview();
    } else if (target.matches('.save-endings')) {
      const entry = findEntry(target.dataset.uid);
      const row = findEntryElement(target.dataset.uid);
      if (!entry || !row) return;
      const values = [
        row.querySelector('.ending-first-start').value,
        row.querySelector('.ending-first-end').value,
        row.querySelector('.ending-second-start').value,
        row.querySelector('.ending-second-end').value
      ];
      if (values.every(value => value === '')) {
        delete entry.endings;
        save();
        renderSequence();
        renderPreview();
        toast('1カッコ・2カッコを解除しました。');
        return;
      }
      if (values.some(value => value === '')) {
        toast('1カッコと2カッコの開始・終了をすべて選んでください。');
        return;
      }
      const [firstStart, firstEnd, secondStart, secondEnd] = values.map(Number);
      const count = measureCount(findBlock(entry.blockId));
      if (firstStart > firstEnd || secondStart > secondEnd) {
        toast('範囲の開始小節は終了小節以前にしてください。');
        return;
      }
      if (firstStart <= secondEnd && secondStart <= firstEnd) {
        toast('1カッコと2カッコの範囲は重ならないようにしてください。');
        return;
      }
      if ([firstStart, firstEnd, secondStart, secondEnd].some(value => value < 1 || value > count)) {
        toast('ブロックの小節数内で範囲を選んでください。');
        return;
      }
      entry.endings = { firstStart, firstEnd, secondStart, secondEnd };
      save();
      renderSequence();
      renderPreview();
      toast('1カッコ・2カッコの範囲を保存しました。');
    } else if (target.matches('.remove-override')) {
      const entry = findEntry(target.dataset.uid);
      if (!entry) return;
      entry.overrides.splice(Number(target.dataset.change), 1);
      save();
      renderSequence();
      renderPreview();
    } else if (target.matches('#clearSequence')) {
      if (!state.sequence.length || !confirm('曲順をすべて消しますか？')) return;
      state.sequence = [];
      save();
      renderSequence();
      renderPreview();
    }
  });

  const sequenceList = $('#sequence');
  sequenceList.addEventListener('dragstart', event => {
    const item = event.target.closest('.seq-item');
    if (!item) return;
    draggedUid = item.dataset.uid;
    dragDropped = false;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedUid);
    }
    requestAnimationFrame(() => item.classList.add('dragging'));
  });
  sequenceList.addEventListener('dragover', event => {
    event.preventDefault();
    const moving = draggedUid && findEntryElement(draggedUid);
    const over = event.target.closest('.seq-item');
    if (!moving || !over || over === moving) return;
    const rect = over.getBoundingClientRect();
    sequenceList.insertBefore(moving, event.clientY > rect.top + rect.height / 2 ? over.nextSibling : over);
  });
  sequenceList.addEventListener('drop', event => {
    event.preventDefault();
    if (!draggedUid) return;
    const order = Array.from(sequenceList.querySelectorAll('.seq-item')).map(item => item.dataset.uid);
    state.sequence = order.map(uid => findEntry(uid)).filter(Boolean);
    dragDropped = true;
    save();
    renderSequence();
    renderPreview();
    draggedUid = null;
  });
  sequenceList.addEventListener('dragend', () => {
    if (!dragDropped) renderSequence();
    draggedUid = null;
    dragDropped = false;
  });

  $('#songTitle').addEventListener('input', event => {
    state.title = event.target.value;
    save();
    renderPreview();
  });
  [['songArtist', 'artist'], ['songLyricist', 'lyricist'], ['songComposer', 'composer']].forEach(([id, key]) => {
    $('#' + id).addEventListener('input', event => {
      state[key] = event.target.value.slice(0, 80);
      save();
      renderPreview();
    });
  });
  document.querySelectorAll('input[name="printMode"]').forEach(input =>
    input.addEventListener('change', () => {
      state.mode = input.value;
      save();
      renderPreview();
    })
  );

  function compressRow(row) {
    const result = [];
    for (let i = 0; i < row.length;) {
      let end = i + 1;
      const marked = Boolean(row[i].barline || row[i].direction);
      while (!marked && end < row.length && !row[end].barline && !row[end].direction && row[end].chord === row[i].chord && row[end].endingMark === row[i].endingMark && row[end].memo === row[i].memo && row[end].tab === row[i].tab) end++;
      result.push({ ...row[i], count: end - i });
      i = end;
    }
    return result;
  }
  function chordMarkup(block, entry, iteration, compact) {
    const count = measureCount(block);
    const endings = validEndings(entry, count);
    let measureIndex = 0;
    const measures = [];
    parseBars(block).forEach(row => row.forEach(chord => {
        measureIndex++;
        if (!compact && endings && ((iteration === 1 && measureIndex >= endings.secondStart && measureIndex <= endings.secondEnd) ||
          (iteration === 2 && measureIndex >= endings.firstStart && measureIndex <= endings.firstEnd))) return;
        const change = entry && entry.overrides.find(item =>
          item.iteration === iteration && item.measure === measureIndex
        );
        const endingMark = endings && (measureIndex === endings.firstStart ? '1カッコ' :
          measureIndex === endings.secondStart ? '2カッコ' : '');
        const memo = block.measureNotes && block.measureNotes[String(measureIndex)] || '';
        const tab = block.measureTabs && block.measureTabs[String(measureIndex)] || '';
        const mark = block.measureMarks && block.measureMarks[String(measureIndex)] || {};
        measures.push({ chord: change ? change.chord : chord, endingMark, memo, tab, barline: mark.barline || '', direction: mark.direction || '' });
    }));
    const items = compact ? compressRow(measures) : measures.map(measure => ({ ...measure, count: 1 }));
    const phrases = [];
    for (let start = 0; start < items.length; start += 4) {
      phrases.push('<div class="print-phrase">' + items.slice(start, start + 4).map(item =>
        '<span class="measure' + (item.count > 1 ? ' repeat' : '') + (item.barline ? ' mark-' + item.barline : '') + '">' +
        (item.direction ? '<small class="measure-direction">' + escapeHtml(DIRECTION_LABELS[item.direction] || '') + '</small>' : '') +
        (item.endingMark ? '<small class="ending-mark">' + item.endingMark + '</small>' : '') +
        (item.memo ? '<small class="measure-memo">' + escapeHtml(item.memo) + '</small>' : '') +
        '<span class="measure-chord">' + (item.chord ? escapeHtml(item.chord) : '&nbsp;') +
        (item.count > 1 ? ' ×' + item.count : '') + '</span>' +
        (item.tab ? '<small class="measure-tab">' + escapeHtml(item.tab) + '</small>' : '') +
        (item.barline ? '<small class="measure-bar-mark">' + escapeHtml(BARLINE_LABELS[item.barline] || '') + '</small>' : '') +
        '</span>'
      ).join('') + '</div>');
    }
    return phrases.join('') || '<div class="print-phrase"><span class="measure">&nbsp;</span></div>';
  }
  function printMarkup() {
    const sections = [];
    state.sequence.forEach(entry => {
      const block = findBlock(entry.blockId);
      if (!block) return;
      if (state.mode === 'compact') {
        const overrides = entry.overrides.map(change =>
          '<div class="print-note">' + change.iteration + '回目・' + change.measure +
          '小節目だけ：' + escapeHtml(change.chord) + '</div>'
        ).join('');
        sections.push('<section class="print-section compact"><h2><span class="section-label">' +
          escapeHtml(block.name) + '</span>' + (entry.repeat > 1 ? ' ×' + entry.repeat : '') +
          '</h2>' + chordMarkup(block, entry, 1, true) + overrides + '</section>');
      } else {
        for (let iteration = 1; iteration <= entry.repeat; iteration++) {
          sections.push('<section class="print-section"><h2><span class="section-label">' +
            escapeHtml(block.name) + '</span>' + (entry.repeat > 1 ? ' <small>' + iteration + '回目</small>' : '') +
            '</h2>' + chordMarkup(block, entry, iteration, false) + '</section>');
        }
      }
    });
    const total = state.sequence.reduce((sum, entry) => sum + entry.repeat, 0);
    const totalMeasures = state.sequence.reduce((sum, entry) => {
      const block = findBlock(entry.blockId);
      if (!block) return sum;
      const count = measureCount(block);
      const endings = validEndings(entry, count);
      if (state.mode === 'compact' || !endings) return sum + count * (state.mode === 'compact' ? 1 : entry.repeat);
      const firstLength = endings.firstEnd - endings.firstStart + 1;
      const secondLength = endings.secondEnd - endings.secondStart + 1;
      return sum + count * 2 - firstLength - secondLength;
    }, 0);
    return '<h1 class="print-title">' + escapeHtml(state.title || '曲名未設定') + '</h1>' + printCreditsMarkup() +
      '<div class="print-meta">' + (state.mode === 'compact' ? 'リピート表示' : '全コード表示') +
      ' ・ 全' + total + '回 ・ 全' + totalMeasures + '小節</div>' +
      (sections.join('') || '<p>曲順がまだありません。</p>');
  }
  function blockListMarkup() {
    const sections = state.blocks.map(block =>
      '<section class="print-section"><h2><span class="section-label">' +
      escapeHtml(block.name || '無題') + '</span></h2>' +
      chordMarkup(block, null, 1, false) + '</section>'
    );
    const parsedStructure = state.structureEnabled && state.structureText.trim() ? parseStructure(state.structureText) : { names: [] };
    const structureTokens = parsedStructure.names;
    const structure = structureTokens.length
      ? '<div class="print-structure"><strong class="print-structure-label">構成</strong><div class="print-structure-tokens">' +
        structureTokens.map((token, index) => '<span class="print-structure-unit"><span class="print-structure-token">' +
          escapeHtml(token.replace(/'$/, '′')) + '</span>' + (index < structureTokens.length - 1 ? '<span class="print-structure-separator">-</span>' : '') + '</span>').join('') +
        '</div></div>'
      : '';
    const structureAbove = state.structurePosition === 'top' ? structure : '';
    const structureBelow = state.structurePosition === 'bottom' ? structure : '';
    return '<h1 class="print-title">' + escapeHtml(state.title || '曲名未設定') + '</h1>' + printCreditsMarkup() +
      '<div class="print-meta">コードブロック一覧 ・ 全' + state.blocks.length + 'ブロック ・ 全' +
      state.blocks.reduce((sum, block) => sum + measureCount(block), 0) + '小節</div>' +
      structureAbove + (sections.join('') || '<p>コードブロックがまだありません。</p>') + structureBelow;
  }
  function currentPrintMarkup() {
    return $('#blocksPage').classList.contains('active') ? blockListMarkup() : printMarkup();
  }
  function showPrintPreview() {
    $('#previewContent').innerHTML = '<div class="preview-paper">' + currentPrintMarkup() + '</div>';
    $('#previewModal').classList.add('open');
    $('#previewModal').setAttribute('aria-hidden', 'false');
    $('#closePreview').focus();
  }
  function closePrintPreview() {
    $('#previewModal').classList.remove('open');
    $('#previewModal').setAttribute('aria-hidden', 'true');
    $('#previewBtn').focus();
  }
  $('#previewBtn').addEventListener('click', showPrintPreview);
  $('#closePreview').addEventListener('click', closePrintPreview);
  $('#previewModal').addEventListener('click', event => {
    if (event.target === $('#previewModal')) closePrintPreview();
  });
  $('#closeMemo').addEventListener('click', () => closeMeasureMemo(false));
  $('#memoModal').addEventListener('click', event => {
    if (event.target === $('#memoModal')) closeMeasureMemo(false);
  });
  $('#memoText').addEventListener('input', () => {
    memoTextDirty = true;
    $('#deleteMemo').disabled = !$('#memoText').value.trim();
  });
  $('#memoMeasure').addEventListener('change', event => {
    const block = findBlock(memoBlockId);
    if (!block) return;
    if (memoTextDirty && !confirm('この小節のメモを保存せずに切り替えますか？')) {
      event.target.value = memoSelectedMeasure;
      return;
    }
    memoSelectedMeasure = event.target.value;
    $('#memoText').value = (block.measureNotes && block.measureNotes[memoSelectedMeasure]) || '';
    $('#deleteMemo').disabled = !$('#memoText').value;
    memoTextDirty = false;
  });
  $('#saveMemo').addEventListener('click', () => {
    const block = findBlock(memoBlockId);
    if (!block || !memoSelectedMeasure) return;
    if (!block.measureNotes) block.measureNotes = {};
    const note = $('#memoText').value.trim().slice(0, 120);
    if (note) block.measureNotes[memoSelectedMeasure] = note;
    else delete block.measureNotes[memoSelectedMeasure];
    save();
    renderBlocks();
    memoReturnFocus = Array.from(document.querySelectorAll('.edit-measure-notes'))
      .find(button => button.dataset.id === memoBlockId) || memoReturnFocus;
    memoTextDirty = false;
    closeMeasureMemo(true);
    toast(note ? '小節メモを保存しました。' : '小節メモを削除しました。');
  });
  $('#deleteMemo').addEventListener('click', () => {
    const block = findBlock(memoBlockId);
    if (!block || !memoSelectedMeasure) return;
    if (block.measureNotes) delete block.measureNotes[memoSelectedMeasure];
    $('#memoText').value = '';
    memoTextDirty = false;
    save();
    renderBlocks();
    memoReturnFocus = Array.from(document.querySelectorAll('.edit-measure-notes'))
      .find(button => button.dataset.id === memoBlockId) || memoReturnFocus;
    $('#deleteMemo').disabled = true;
    toast('小節メモを削除しました。');
  });
  $('#closeTab').addEventListener('click', () => closeMeasureTab(false));
  $('#tabModal').addEventListener('click', event => {
    if (event.target === $('#tabModal')) closeMeasureTab(false);
  });
  $('#tabText').addEventListener('input', () => {
    tabTextDirty = true;
    $('#deleteTab').disabled = !$('#tabText').value.trim();
    tabSelectedString = latestTabString($('#tabText').value.slice(0, $('#tabText').selectionStart));
    syncTabStringButtons();
  });
  $('#tabStringButtons').addEventListener('click', event => {
    const button = event.target.closest('.tab-string-button');
    if (!button) return;
    tabSelectedString = button.dataset.tabString;
    syncTabStringButtons();
    $('#tabText').focus();
  });
  $('#tabFretButtons').addEventListener('click', event => {
    const button = event.target.closest('.tab-fret-button');
    if (button) insertTabFret(button.dataset.tabFret);
  });
  $('#tabBackspace').addEventListener('click', deleteTabInput);
  $('#tabMeasure').addEventListener('change', event => {
    const block = findBlock(tabBlockId);
    if (!block) return;
    if (tabTextDirty && !confirm('この小節のミニTABを保存せずに切り替えますか？')) {
      event.target.value = tabSelectedMeasure;
      return;
    }
    tabSelectedMeasure = event.target.value;
    $('#tabText').value = (block.measureTabs && block.measureTabs[tabSelectedMeasure]) || '';
    tabSelectedString = latestTabString($('#tabText').value);
    $('#deleteTab').disabled = !$('#tabText').value;
    tabTextDirty = false;
    syncTabStringButtons();
  });
  $('#saveTab').addEventListener('click', () => {
    const block = findBlock(tabBlockId);
    if (!block || !tabSelectedMeasure) return;
    if (!block.measureTabs) block.measureTabs = {};
    const tab = $('#tabText').value.trim().replace(/\s*\r?\n\s*/g, ' / ').slice(0, 120);
    if (tab) block.measureTabs[tabSelectedMeasure] = tab;
    else delete block.measureTabs[tabSelectedMeasure];
    save();
    renderBlocks();
    tabReturnFocus = Array.from(document.querySelectorAll('.edit-measure-tabs'))
      .find(button => button.dataset.id === tabBlockId) || tabReturnFocus;
    tabTextDirty = false;
    closeMeasureTab(true);
    toast(tab ? '小節のミニTABを保存しました。' : '小節のミニTABを削除しました。');
  });
  $('#deleteTab').addEventListener('click', () => {
    const block = findBlock(tabBlockId);
    if (!block || !tabSelectedMeasure) return;
    if (block.measureTabs) delete block.measureTabs[tabSelectedMeasure];
    $('#tabText').value = '';
    tabSelectedString = '1';
    tabTextDirty = false;
    syncTabStringButtons();
    save();
    renderBlocks();
    tabReturnFocus = Array.from(document.querySelectorAll('.edit-measure-tabs'))
      .find(button => button.dataset.id === tabBlockId) || tabReturnFocus;
    $('#deleteTab').disabled = true;
    toast('小節のミニTABを削除しました。');
  });
  $('#closeMark').addEventListener('click', () => closeMeasureMarks(false));
  $('#markModal').addEventListener('click', event => {
    if (event.target === $('#markModal')) closeMeasureMarks(false);
  });
  ['markBarline', 'markDirection'].forEach(id => $('#' + id).addEventListener('change', () => {
    markDirty = true;
    $('#deleteMark').disabled = !$('#markBarline').value && !$('#markDirection').value;
  }));
  $('#markMeasure').addEventListener('change', event => {
    const block = findBlock(markBlockId);
    if (!block) return;
    if (markDirty && !confirm('この小節の記号変更を保存せずに切り替えますか？')) {
      event.target.value = markSelectedMeasure;
      return;
    }
    markSelectedMeasure = event.target.value;
    const mark = (block.measureMarks && block.measureMarks[markSelectedMeasure]) || {};
    $('#markBarline').value = mark.barline || '';
    $('#markDirection').value = mark.direction || '';
    $('#deleteMark').disabled = !mark.barline && !mark.direction;
    markDirty = false;
  });
  function storeMeasureMark(barline, direction) {
    const block = findBlock(markBlockId);
    if (!block || !markSelectedMeasure) return;
    if (!block.measureMarks) block.measureMarks = {};
    if (barline || direction) block.measureMarks[markSelectedMeasure] = { barline, direction };
    else delete block.measureMarks[markSelectedMeasure];
    save();
    renderBlocks();
    renderSequence();
    renderPreview();
    markReturnFocus = Array.from(document.querySelectorAll('.edit-measure-marks'))
      .find(button => button.dataset.id === markBlockId) || markReturnFocus;
    markDirty = false;
  }
  $('#saveMark').addEventListener('click', () => {
    if (!markSelectedMeasure) return;
    const barline = $('#markBarline').value;
    const direction = $('#markDirection').value;
    storeMeasureMark(barline, direction);
    closeMeasureMarks(true);
    toast(barline || direction ? '小節記号を保存しました。' : '小節記号を削除しました。');
  });
  $('#deleteMark').addEventListener('click', () => {
    storeMeasureMark('', '');
    $('#markBarline').value = '';
    $('#markDirection').value = '';
    $('#deleteMark').disabled = true;
    toast('小節記号を削除しました。');
  });
  const stateChangingButtons = '#insertChord,#insertBar,#insertEmptyBar,#addBlock,#clearSequence,#clearStructure,#undoStructureToken,#applyTranspose,#saveMemo,#deleteMemo,#saveTab,#deleteTab,#saveMark,#deleteMark,.structure-token-button,.quick,.delete-block,.remove-seq,.move,.save-override,.remove-override,.save-endings';
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && button.matches(stateChangingButtons)) pushUndo(button.id || button.className || button.textContent, false);
  }, true);
  document.addEventListener('beforeinput', event => {
    const target = event.target;
    if (target.closest('.measure-sheet')) return;
    if (target.matches('textarea,input[type="text"],input:not([type]),input[type="number"]')) {
      pushUndo(target.id || target.className || 'text', true);
    }
  }, true);
  document.addEventListener('change', event => {
    const target = event.target;
    if (target.closest('.measure-sheet')) return;
    if (target.matches('select,input[type="radio"],input[type="checkbox"],input[type="number"]')) {
      pushUndo(target.id || target.className || 'choice', false);
    }
  }, true);
  $('#sequence').addEventListener('dragstart', () => pushUndo('sequence-drag', false), true);
  $('#undoBtn').addEventListener('click', undo);
  $('#songListBtn').addEventListener('click', () => {
    save(); renderSongList(); $('#songListModal').classList.add('open'); $('#songListModal').setAttribute('aria-hidden', 'false');
  });
  $('#newSongBtn').addEventListener('click', () => {
    const song = makeBlankSong(); library.songs.unshift(song); selectSong(song); $('#songTitle').focus(); toast('新しい曲を作りました。');
  });
  $('#closeSongList').addEventListener('click', () => closeModal('songListModal'));
  $('#songListModal').addEventListener('click', event => { if (event.target === $('#songListModal')) closeModal('songListModal'); });
  $('#songListContent').addEventListener('click', event => {
    const button = event.target.closest('button[data-id]'); if (!button) return;
    if (button.matches('.open-song')) {
      const song = library.songs.find(item => item.id === button.dataset.id); if (song) selectSong(song);
    } else if (button.matches('.duplicate-song')) duplicateSong(button.dataset.id);
    else if (button.matches('.delete-song')) deleteSong(button.dataset.id);
  });
  $('#transposeBtn').addEventListener('click', openTranspose);
  $('#closeTranspose').addEventListener('click', () => closeModal('transposeModal'));
  $('#cancelTranspose').addEventListener('click', () => closeModal('transposeModal'));
  $('#applyTranspose').addEventListener('click', applyTranspose);
  $('#transposeModal').addEventListener('click', event => { if (event.target === $('#transposeModal')) closeModal('transposeModal'); });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) { event.preventDefault(); undo(); }
    if (event.key === 'Escape' && $('#previewModal').classList.contains('open')) closePrintPreview();
    if (event.key === 'Escape' && $('#memoModal').classList.contains('open')) closeMeasureMemo(false);
    if (event.key === 'Escape' && $('#tabModal').classList.contains('open')) closeMeasureTab(false);
    if (event.key === 'Escape' && $('#markModal').classList.contains('open')) closeMeasureMarks(false);
    if (event.key === 'Escape' && $('#songListModal').classList.contains('open')) closeModal('songListModal');
    if (event.key === 'Escape' && $('#transposeModal').classList.contains('open')) closeModal('transposeModal');
    if (event.key === 'Escape' && $('#progressionModal').classList.contains('open')) closeModal('progressionModal');
    if (event.key === 'Escape' && $('#helpModal').classList.contains('open')) closeModal('helpModal');
    if (event.key === 'Escape' && $('#exportConfirmModal').classList.contains('open')) closeModal('exportConfirmModal');

  });
    $('#helpBtn').addEventListener('click', () => { const modal = $('#helpModal'); modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); $('#closeHelp').focus(); });
  $('#closeHelp').addEventListener('click', () => closeModal('helpModal'));
  $('#closeHelpBottom').addEventListener('click', () => closeModal('helpModal'));
  $('#helpModal').addEventListener('click', event => { if (event.target === $('#helpModal')) closeModal('helpModal'); });$('#modalPrint').addEventListener('click', () => {
    $('#printRoot').innerHTML = currentPrintMarkup();
    window.print();
  });
  $('#printBtn').addEventListener('click', () => {
    $('#printRoot').innerHTML = currentPrintMarkup();
    window.print();
  });

  async function exportSongLibrary() {
    save();
    const backup = { format: 'sam-chan-song-library-v2', currentId: currentSongId, songs: library.songs };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const suggestedName = (state.title || 'サムちゃんシステム').replace(/[\\/:*?"<>|]/g, '_') + '_曲リスト.json';
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const fileHandle = await window.showSaveFilePicker({
          suggestedName,
          types: [{ description: 'JSONファイル', accept: { 'application/json': ['.json'] } }]
        });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        toast('曲リストを選んだ場所に保存しました。');
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        console.error('曲リストの保存に失敗しました。', error);
        toast('保存できませんでした。別のブラウザーかダウンロード設定を確認してください。');
      }
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = suggestedName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    toast('ブラウザーのダウンロード先へ書き出しました。保存場所はブラウザーの設定で選べます。');
  }
  $('#exportBtn').addEventListener('click', () => {
    $('#exportConfirmModal').classList.add('open');
    $('#exportConfirmModal').setAttribute('aria-hidden', 'false');
  });
  $('#closeExport').addEventListener('click', () => closeModal('exportConfirmModal'));
  $('#cancelExport').addEventListener('click', () => closeModal('exportConfirmModal'));
  $('#exportConfirmModal').addEventListener('click', event => {
    if (event.target === $('#exportConfirmModal')) closeModal('exportConfirmModal');
  });
  $('#confirmExport').addEventListener('click', () => {
    closeModal('exportConfirmModal');
    void exportSongLibrary();
  });
  $('#importBtn').addEventListener('click', () => $('#fileInput').click());
  $('#fileInput').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (raw && Array.isArray(raw.songs)) {
        const songs = raw.songs.map(normalizeSong).filter(Boolean);
        if (!songs.length) throw new Error('invalid library');
        if (!confirm('読み込んだ曲リストで、現在の曲リストを置き換えますか？')) return;
        const preferredId = songs.some(song => song.id === raw.currentId) ? raw.currentId : songs[0].id;
        library = { currentId: preferredId, songs };
        currentSongId = preferredId;
        state = normalizeState(songs.find(song => song.id === preferredId));
        clearUndo();
      } else {
        const imported = normalizeState(raw);
        if (!imported) throw new Error('invalid data');
        state = imported;
      }
      save();
      render();
      toast('曲データを読み込みました。');
    } catch (error) {
      alert('このファイルは曲構成データとして読み込めませんでした。');
    } finally {
      event.target.value = '';
    }
  });

  renderChordPicker();
  render();
  save();
  updateUndoButton();

  window.samWorkspace = {
    edition: 'desktop',
    qualities: QUALITIES, sharpRoots: SHARP_ROOTS, flatRoots: FLAT_ROOTS,
    getState: () => clone(state), print: () => currentPrintMarkup(),
    setBlock(id, text) {
      const block = state.blocks.find(b => b.id === id); if (!block || block.text === text) return;
      pushUndo('measure-edit'); block.text = text; save(); render(); updateUndoButton();
      document.dispatchEvent(new Event('sam:change'));
    },
    duplicateBlock(id) {
      const source = state.blocks.find(b => b.id === id); if (!source) return;
      pushUndo('duplicate-block'); const copy = {...clone(source), id:makeId(), name:source.name + '′'};
      state.blocks.splice(state.blocks.indexOf(source)+1, 0, copy); save(); render(); updateUndoButton();
      document.dispatchEvent(new Event('sam:change'));
    },
    addBlock(text) {
      const used = new Set(state.blocks.map(b => b.name));
      const name = LETTERS.find(letter => !used.has(letter)) || ('ブロック' + (state.blocks.length + 1));
      pushUndo('add-block');
      state.blocks.push({ id: makeId(), name, text: String(text || ''), measureNotes: {}, measureTabs: {}, measureMarks: {} });
      save(); render(); updateUndoButton();
      document.dispatchEvent(new Event('sam:change'));
    }
  };
})();
