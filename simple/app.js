(() => {
  'use strict';

  const KEY = 'sam-chan-simple-library-v2';
  const LEGACY_KEY = 'sam-chan-simple-v1';
  const SHARP_ROOTS = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const FLAT_ROOTS = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  const KEY_LABELS = ['C','C♯ / D♭','D','D♯ / E♭','E','F','F♯ / G♭','G','G♯ / A♭','A','A♯ / B♭','B'];
  const LETTER_SEMITONES = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const QUALITY_GROUPS = [{id:'basic',label:'基本'},{id:'extended',label:'拡張'},{id:'altered',label:'変化'}];
  const QUALITIES = [
    {label:'メジャー',suffix:'',group:'basic'},{label:'マイナー',suffix:'m',group:'basic'},
    {label:'7',suffix:'7',group:'basic'},{label:'maj7',suffix:'maj7',group:'basic'},{label:'m7',suffix:'m7',group:'basic'},
    {label:'dim',suffix:'dim',group:'basic'},{label:'dim7',suffix:'dim7',group:'basic'},{label:'m7♭5',suffix:'m7♭5',group:'basic'},
    {label:'aug',suffix:'aug',group:'basic'},{label:'sus2',suffix:'sus2',group:'basic'},{label:'sus4',suffix:'sus4',group:'basic'},
    {label:'6',suffix:'6',group:'basic'},{label:'m6',suffix:'m6',group:'basic'},{label:'add9',suffix:'add9',group:'basic'},
    {label:'9',suffix:'9',group:'extended'},{label:'m9',suffix:'m9',group:'extended'},{label:'maj9',suffix:'maj9',group:'extended'},
    {label:'11',suffix:'11',group:'extended'},{label:'m11',suffix:'m11',group:'extended'},{label:'maj11',suffix:'maj11',group:'extended'},
    {label:'13',suffix:'13',group:'extended'},{label:'m13',suffix:'m13',group:'extended'},{label:'maj13',suffix:'maj13',group:'extended'},
    {label:'6/9',suffix:'6/9',group:'extended'},{label:'7sus4',suffix:'7sus4',group:'extended'},{label:'mMaj7',suffix:'mMaj7',group:'extended'},
    {label:'7(♭5)',suffix:'7(♭5)',group:'altered'},{label:'7(♯5)',suffix:'7(♯5)',group:'altered'},
    {label:'7(♭9)',suffix:'7(♭9)',group:'altered'},{label:'7(♯9)',suffix:'7(♯9)',group:'altered'},
    {label:'7(♯11)',suffix:'7(♯11)',group:'altered'},{label:'7(♭13)',suffix:'7(♭13)',group:'altered'}
  ];
  const $ = selector => document.querySelector(selector);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const makeId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  const clone = value => JSON.parse(JSON.stringify(value));

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.blocks)) return {title:'',blocks:[{id:makeId(),name:'A',text:''}]};
    const blocks = raw.blocks.filter(item => item && typeof item === 'object').map(item => ({
      id:String(item.id || makeId()), name:String(item.name || 'A').slice(0,24), text:String(item.text || '')
    }));
    return {title:String(raw.title || '').slice(0,80),artist:String(raw.artist || '').slice(0,80),blocks:blocks.length ? blocks : [{id:makeId(),name:'A',text:''}]};
  }
  function normalizeSong(raw) {
    const data=normalizeState(raw);
    return {id:String(raw.id || makeId()),...data,updatedAt:Number(raw.updatedAt)||Date.now()};
  }
  function makeSong(title='') {
    return {id:makeId(),title,blocks:[{id:makeId(),name:'A',text:''}],updatedAt:Date.now()};
  }
  function loadLibrary() {
    try {
      const saved=JSON.parse(localStorage.getItem(KEY)||'null');
      if(saved&&Array.isArray(saved.songs)&&saved.songs.length){
        const songs=saved.songs.filter(item=>item&&typeof item==='object').map(normalizeSong);
        if(songs.length){const currentId=songs.some(song=>song.id===saved.currentId)?saved.currentId:songs[0].id;return {currentId,songs};}
      }
    } catch (_) {}
    try {
      const legacy=JSON.parse(localStorage.getItem(LEGACY_KEY)||'null');
      if(legacy&&Array.isArray(legacy.blocks)){
        const song=normalizeSong({...legacy,id:makeId(),updatedAt:Date.now()});
        return {currentId:song.id,songs:[song]};
      }
    } catch (_) {}
    const song=makeSong();
    return {currentId:song.id,songs:[song]};
  }

  let library=loadLibrary();
  let currentId=library.currentId;
  let state=clone(library.songs.find(song=>song.id===currentId)||library.songs[0]);
  let rootIndex=0,qualityIndex=0,qualityGroup='basic',accidental='sharp',activeArea=null;
  let undoStack=[],lastUndoScope='',lastUndoAt=0;

  function toast(message) { const node=$('#toast');node.textContent=message;node.classList.add('show');setTimeout(()=>node.classList.remove('show'),2200); }
  function updateUndoButton() { $('#undoBtn').disabled=undoStack.length===0; }
  function clearUndo() { undoStack=[];lastUndoScope='';lastUndoAt=0;updateUndoButton(); }
  function pushUndo(scope='',coalesce=false) {
    const now=Date.now();
    if(coalesce&&scope===lastUndoScope&&now-lastUndoAt<900){lastUndoAt=now;return;}
    const snap=clone(state),previous=undoStack[undoStack.length-1];
    if(!previous||JSON.stringify(previous)!==JSON.stringify(snap)){
      undoStack.push(snap);
      if(undoStack.length>50)undoStack.shift();
    }
    lastUndoScope=coalesce?scope:'';lastUndoAt=now;updateUndoButton();
  }
  function save() {
    library.currentId=currentId;
    const record=library.songs.find(song=>song.id===currentId);
    const updated={id:currentId,title:state.title,artist:state.artist||'',blocks:clone(state.blocks),updatedAt:Date.now()};
    if(record)Object.assign(record,updated);else library.songs.unshift(updated);
    library.songs.sort((a,b)=>b.updatedAt-a.updatedAt);
    try { localStorage.setItem(KEY,JSON.stringify(library));  document.dispatchEvent(new CustomEvent('sam:saved',{detail:true})); document.dispatchEvent(new Event('sam:change')); }
    catch (_) { document.dispatchEvent(new CustomEvent('sam:saved',{detail:false})); toast('このブラウザーに保存できませんでした。'); }
    if($('#songListModal').classList.contains('open'))renderSongList();
  }
  function selectedRoot() { return (accidental==='flat'?FLAT_ROOTS:SHARP_ROOTS)[rootIndex]; }
  function chordText() { return selectedRoot().replace('#','♯').replace('b','♭')+QUALITIES[qualityIndex].suffix; }
  function renderPicker() {
    const roots=accidental==='flat'?FLAT_ROOTS:SHARP_ROOTS;
    $('#rootButtons').innerHTML=roots.map((root,index)=>'<button type="button" class="root-choice '+(index===rootIndex?'selected':'')+'" data-index="'+index+'">'+escapeHtml(root.replace('#','♯').replace('b','♭'))+'</button>').join('');
    $('#qualityCategories').innerHTML=QUALITY_GROUPS.map(group=>'<button type="button" class="quality-category '+(group.id===qualityGroup?'selected':'')+'" data-group="'+group.id+'" aria-pressed="'+(group.id===qualityGroup)+'">'+group.label+'</button>').join('');
    $('#qualityButtons').innerHTML=QUALITIES.map((quality,index)=>({quality,index})).filter(item=>item.quality.group===qualityGroup).map(({quality,index})=>'<button type="button" class="quality-choice '+(index===qualityIndex?'selected':'')+'" data-index="'+index+'">'+escapeHtml(quality.label)+'</button>').join('');
    $('#chordPreview').textContent=chordText();
    $('#sharpMode').classList.toggle('selected',accidental==='sharp');$('#flatMode').classList.toggle('selected',accidental==='flat');
  }
  function renderBlocks() {
    $('#blockList').innerHTML=state.blocks.map(block=>{
      const options='ABCDEFGHI'.split('').map(letter=>'<option value="'+letter+'"'+(block.name===letter?' selected':'')+'>'+letter+'</option>').join('');
      return '<article class="block"><div class="block-head"><input class="text-input block-name" data-id="'+escapeHtml(block.id)+'" maxlength="24" value="'+escapeHtml(block.name)+'" aria-label="ブロック名"><select class="text-input preset" data-id="'+escapeHtml(block.id)+'" aria-label="AからIを選ぶ"><option value="">A〜Iを選ぶ</option>'+options+'</select><div class="actions"><button type="button" class="small danger delete-block" data-id="'+escapeHtml(block.id)+'">削除</button></div></div><textarea class="text-input block-text" data-id="'+escapeHtml(block.id)+'" aria-label="'+escapeHtml(block.name)+'のコード" placeholder="例：C | G | Am | F"></textarea></article>';
    }).join('');
    state.blocks.forEach(block=>{const area=Array.from(document.querySelectorAll('.block-text')).find(node=>node.dataset.id===block.id);if(area)area.value=block.text;});
  }
  function parseRows(block) {
    return block.text.split(/\r?\n/).filter(line=>line.trim()).map(line=>{
      const cells=line.split('|').map(cell=>cell.trim());
      if(cells.length>1&&cells[cells.length-1]==='')cells.pop();
      return cells;
    }).filter(row=>row.length);
  }
  function printMarkup() {
    const sections=state.blocks.map(block=>{
      const rows=parseRows(block).map(row=>{
        const phrases=[];
        for(let start=0;start<row.length;start+=4){
          phrases.push('<div class="print-phrase">'+row.slice(start,start+4).map((raw,index)=>{const rs=/^\[:(\s|$)/.test(raw),re=/(^|\s):\]$/.test(raw);const chord=raw.replace(/^\[:\s*/,'').replace(/\s*:\]$/,'').trim();return '<span class="measure'+(index===3?' last':'')+(rs?' mark-repeat-start':'')+(re?' mark-repeat-end':'')+'">'+(chord?escapeHtml(chord):'&nbsp;')+'</span>';}).join('')+'</div>');
        }
        return phrases.join('');
      }).join('');
      return '<section class="print-section"><h2><span class="section-label">'+escapeHtml(block.name||'無題')+'</span></h2>'+(rows||'<div class="print-phrase"><span class="measure">&nbsp;</span></div>')+'</section>';
    }).join('');
    const measures=state.blocks.reduce((sum,block)=>sum+parseRows(block).reduce((total,row)=>total+row.length,0),0);
    return '<h1 class="print-title">'+escapeHtml(state.title||'曲名未設定')+'</h1>'+(state.artist?'<div class="print-credits">'+escapeHtml(state.artist)+'</div>':'')+'<div class="print-meta">コードブロック ・ '+state.blocks.length+'ブロック ・ 約'+measures+'小節</div>'+(sections||'<p>コードブロックがありません。</p>');
  }
  function showPreview() { $('#previewContent').innerHTML='<div class="preview-paper">'+printMarkup()+'</div>';$('#previewModal').classList.add('open');$('#previewModal').setAttribute('aria-hidden','false'); }
  function closePreview() { $('#previewModal').classList.remove('open');$('#previewModal').setAttribute('aria-hidden','true');$('#previewBtn').focus(); }
  function refreshPrint() { const html=printMarkup();$('#printRoot').innerHTML=html;if($('#previewModal').classList.contains('open'))$('#previewContent').innerHTML='<div class="preview-paper">'+html+'</div>'; }
  function render() { $('#songTitle').value=state.title;$('#songArtist').value=state.artist||'';renderBlocks();renderPicker();refreshPrint(); }
  function closeModal(id) { const modal=$('#'+id);modal.classList.remove('open');modal.setAttribute('aria-hidden','true'); }

  function renderSongList() {
    const songs=[...library.songs].sort((a,b)=>b.updatedAt-a.updatedAt);
    $('#songListContent').innerHTML=songs.map(song=>{
      const title=song.title.trim()||'無題の曲';
      const detail=song.blocks.length+'ブロック ・ 更新 '+new Date(song.updatedAt).toLocaleString('ja-JP');
      return '<article class="song-row'+(song.id===currentId?' current':'')+'" data-id="'+escapeHtml(song.id)+'"><div class="song-main"><strong>'+escapeHtml(title)+'</strong><span>'+escapeHtml(detail)+'</span></div><div class="song-actions"><button type="button" class="small open-song" data-id="'+escapeHtml(song.id)+'">開く</button><button type="button" class="small secondary duplicate-song" data-id="'+escapeHtml(song.id)+'">複製</button><button type="button" class="small danger delete-song" data-id="'+escapeHtml(song.id)+'">削除</button></div></article>';
    }).join('')||'<div class="manager-empty">保存した曲はありません。</div>';
  }
  function openSongList() { save();renderSongList();$('#songListModal').classList.add('open');$('#songListModal').setAttribute('aria-hidden','false'); }
  function selectSong(song) {
    currentId=song.id;library.currentId=currentId;state=clone(song);activeArea=null;clearUndo();save();render();closeModal('songListModal');$('#songTitle').focus();
  }
  function addSong() { const song=makeSong();library.songs.unshift(song);selectSong(song);toast('新しい曲を作りました。'); }
  function duplicateSong(id) {
    const source=library.songs.find(song=>song.id===id);if(!source)return;
    const copy={...clone(source),id:makeId(),title:(source.title.trim()||'無題の曲')+' コピー',blocks:source.blocks.map(block=>({...block,id:makeId()})),updatedAt:Date.now()};
    library.songs.unshift(copy);selectSong(copy);toast('曲を複製しました。');
  }
  function deleteSong(id) {
    const song=library.songs.find(item=>item.id===id);if(!song)return;
    if(!confirm('「'+(song.title.trim()||'無題の曲')+'」を曲リストから削除しますか？'))return;
    library.songs=library.songs.filter(item=>item.id!==id);
    if(!library.songs.length)library.songs.push(makeSong());
    if(currentId===id){const next=library.songs[0];currentId=next.id;state=clone(next);activeArea=null;clearUndo();render();}
    save();renderSongList();toast('曲を削除しました。');
  }
  function undo() {
    if(!undoStack.length)return;
    state=undoStack.pop();activeArea=null;lastUndoScope='';lastUndoAt=0;save();render();updateUndoButton();toast('一つ前に戻しました。');
  }
  function noteValue(note) {
    const match=String(note).match(/^([A-G])([#♯b♭]?)$/);if(!match)return null;
    let value=LETTER_SEMITONES[match[1]];
    if(match[2]==='#'||match[2]==='♯')value++;else if(match[2]==='b'||match[2]==='♭')value--;
    return (value+12)%12;
  }
  function noteName(value,mode) { return (mode==='flat'?FLAT_ROOTS:SHARP_ROOTS)[((value%12)+12)%12]; }
  function firstRootValue() {
    for(const block of state.blocks){const match=block.text.match(/(?:^|[\s|])([A-G])([#♯b♭]?)/);if(match){const value=noteValue(match[1]+match[2]);if(value!==null)return value;}}
    return 0;
  }
  function fillKeyChoices(select,selected) { select.innerHTML=KEY_LABELS.map((label,index)=>'<option value="'+index+'"'+(index===selected?' selected':'')+'>'+label+'</option>').join(''); }
  function openTranspose() {
    const source=firstRootValue();fillKeyChoices($('#fromKey'),source);fillKeyChoices($('#toKey'),source);
    const prefersFlat=state.blocks.some(block=>/(^|[\s|])[A-G](?:b|♭)/.test(block.text));$('#keyNotation').value=prefersFlat?'flat':'sharp';
    $('#transposeModal').classList.add('open');$('#transposeModal').setAttribute('aria-hidden','false');
  }
  function transposeText(text,delta,mode) {
    return text.replace(/(^|[\s|])([A-G])([#♯b♭]?)([^\s|]*)/g,(whole,separator,letter,accidental,suffix)=>{
      const value=noteValue(letter+accidental);if(value===null)return whole;
      const changedSuffix=suffix.replace(/\/([A-G])([#♯b♭]?)(?![A-Za-z])/g,(part,bass,bassAccidental)=>{
        const bassValue=noteValue(bass+bassAccidental);return bassValue===null?part:'/'+noteName(bassValue+delta,mode);
      });
      return separator+noteName(value+delta,mode)+changedSuffix;
    });
  }
  function applyTranspose() {
    const from=Number($('#fromKey').value),to=Number($('#toKey').value),delta=((to-from)%12+12)%12;
    if(delta===0){closeModal('transposeModal');toast('元のキーと変更後のキーが同じです。');return;}
    pushUndo('transpose');const mode=$('#keyNotation').value;
    state.blocks=state.blocks.map(block=>({...block,text:transposeText(block.text,delta,mode)}));
    save();render();closeModal('transposeModal');toast('曲全体のキーを変更しました。');
  }
  function insert(token) {
    if(!activeArea||!activeArea.isConnected){toast('先にコード欄を選んでください。');return;}
    pushUndo('insert');
    const start=activeArea.selectionStart,end=activeArea.selectionEnd,before=activeArea.value.slice(0,start),after=activeArea.value.slice(end);
    const left=before.length&&!/[\s|]$/.test(before)?' ':'';const right=after.length&&!/^[\s|]/.test(after)?' ':'';
    activeArea.setRangeText(left+token+right,start,end,'end');activeArea.dispatchEvent(new Event('input',{bubbles:true}));activeArea.focus();
  }
  function prepareUndoForText(event) {
    const target=event.target;if(!target)return;
    if(target.id==='songTitle'||target.id==='songArtist')pushUndo(target.id,true);
    else if(target.matches&&target.matches('.block-text,.block-name'))pushUndo(target.className+'-'+(target.dataset.id||''),true);
  }

  const mobilePickerToggle = document.createElement('button');
  mobilePickerToggle.type = 'button';
  mobilePickerToggle.className = 'secondary mobile-picker-toggle';
  mobilePickerToggle.textContent = 'コード選択ボタンを開く';
  mobilePickerToggle.setAttribute('aria-expanded', 'false');
  mobilePickerToggle.setAttribute('aria-controls', 'rootButtons qualityCategories qualityButtons');
  $('#chordTool').querySelector('.tool-head').append(mobilePickerToggle);
  mobilePickerToggle.addEventListener('click', () => {
    const expanded = $('#chordTool').classList.toggle('picker-expanded');
    mobilePickerToggle.setAttribute('aria-expanded', String(expanded));
    mobilePickerToggle.textContent = expanded ? 'コード選択ボタンを閉じる' : 'コード選択ボタンを開く';
  });

  $('#rootButtons').addEventListener('click',event=>{const button=event.target.closest('.root-choice');if(!button)return;rootIndex=Number(button.dataset.index);renderPicker();});
  $('#qualityCategories').addEventListener('click',event=>{const button=event.target.closest('.quality-category');if(!button)return;qualityGroup=button.dataset.group;qualityIndex=QUALITIES.findIndex(quality=>quality.group===qualityGroup);renderPicker();});
  $('#qualityButtons').addEventListener('click',event=>{const button=event.target.closest('.quality-choice');if(!button)return;qualityIndex=Number(button.dataset.index);renderPicker();});
  $('#sharpMode').addEventListener('click',()=>{accidental='sharp';renderPicker();});$('#flatMode').addEventListener('click',()=>{accidental='flat';renderPicker();});
  $('#insertChord').addEventListener('click',()=>insert(selectedRoot()+QUALITIES[qualityIndex].suffix));$('#insertBar').addEventListener('click',()=>insert('|'));$('#insertEmptyBar').addEventListener('click',()=>insert('||'));
  $('#blockList').addEventListener('focusin',event=>{if(event.target.matches('.block-text'))activeArea=event.target;});
  $('#blockList').addEventListener('beforeinput',prepareUndoForText);
  $('#songTitle').addEventListener('beforeinput',prepareUndoForText);
  $('#songArtist').addEventListener('beforeinput',prepareUndoForText);
  $('#songArtist').addEventListener('input',e=>{state.artist=e.target.value;save();refreshPrint();});
  $('#blockList').addEventListener('input',event=>{const id=event.target.dataset.id;const block=state.blocks.find(item=>item.id===id);if(!block)return;if(event.target.matches('.block-text'))block.text=event.target.value;else if(event.target.matches('.block-name')){block.name=event.target.value;const preset=Array.from(document.querySelectorAll('.preset')).find(item=>item.dataset.id===id);if(preset)preset.value='ABCDEFGHI'.includes(block.name)&&block.name.length===1?block.name:'';}save();refreshPrint();});
  $('#blockList').addEventListener('change',event=>{if(!event.target.matches('.preset'))return;const block=state.blocks.find(item=>item.id===event.target.dataset.id);if(!block||!event.target.value)return;pushUndo('preset');block.name=event.target.value;const input=Array.from(document.querySelectorAll('.block-name')).find(item=>item.dataset.id===block.id);if(input)input.value=block.name;save();refreshPrint();});
  $('#blockList').addEventListener('click',event=>{const button=event.target.closest('.delete-block');if(!button)return;const block=state.blocks.find(item=>item.id===button.dataset.id);if(!block)return;pushUndo('delete-block');if(state.blocks.length===1){block.text='';render();save();toast('最後のブロックは残して入力を消しました。');return;}state.blocks=state.blocks.filter(item=>item.id!==block.id);activeArea=null;save();render();});
  $('#songTitle').addEventListener('input',event=>{state.title=event.target.value;save();refreshPrint();});
  $('#addBlock').addEventListener('click',()=>{pushUndo('add-block');const used=new Set(state.blocks.map(block=>block.name));const name='ABCDEFGHI'.split('').find(letter=>!used.has(letter))||('ブロック'+(state.blocks.length+1));state.blocks.push({id:makeId(),name,text:''});save();renderBlocks();const input=Array.from(document.querySelectorAll('.block-name')).find(node=>node.dataset.id===state.blocks[state.blocks.length-1].id);if(input){input.focus();input.select();}refreshPrint();});
  $('#clearAll').addEventListener('click',()=>{if(!confirm('曲名とすべてのコードブロックを消しますか？'))return;pushUndo('clear');state={title:'',blocks:[{id:makeId(),name:'A',text:''}]};save();render();toast('入力を消しました。');});

    $('#helpBtn').addEventListener('click',()=>{const modal=$('#helpModal');modal.classList.add('open');modal.setAttribute('aria-hidden','false');$('#closeHelp').focus();});
  $('#closeHelp').addEventListener('click',()=>closeModal('helpModal'));
  $('#closeHelpBottom').addEventListener('click',()=>closeModal('helpModal'));
  $('#helpModal').addEventListener('click',event=>{if(event.target===$('#helpModal'))closeModal('helpModal');});$('#undoBtn').addEventListener('click',undo);
  $('#songListBtn').addEventListener('click',openSongList);
  $('#newSongBtn').addEventListener('click',addSong);
  $('#closeSongList').addEventListener('click',()=>closeModal('songListModal'));
  $('#songListContent').addEventListener('click',event=>{
    const button=event.target.closest('button[data-id]');if(!button)return;
    if(button.classList.contains('open-song')){const song=library.songs.find(item=>item.id===button.dataset.id);if(song)selectSong(song);}
    else if(button.classList.contains('duplicate-song'))duplicateSong(button.dataset.id);
    else if(button.classList.contains('delete-song'))deleteSong(button.dataset.id);
  });
  $('#songListModal').addEventListener('click',event=>{if(event.target===$('#songListModal'))closeModal('songListModal');});
  $('#transposeBtn').addEventListener('click',openTranspose);
  $('#closeTranspose').addEventListener('click',()=>closeModal('transposeModal'));
  $('#cancelTranspose').addEventListener('click',()=>closeModal('transposeModal'));
  $('#applyTranspose').addEventListener('click',applyTranspose);
  $('#transposeModal').addEventListener('click',event=>{if(event.target===$('#transposeModal'))closeModal('transposeModal');});

  $('#previewBtn').addEventListener('click',showPreview);$('#closePreview').addEventListener('click',closePreview);$('#previewModal').addEventListener('click',event=>{if(event.target===$('#previewModal'))closePreview();});
  $('#printBtn').addEventListener('click',()=>{refreshPrint();window.print();});$('#modalPrint').addEventListener('click',()=>{refreshPrint();window.print();});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){if($('#previewModal').classList.contains('open'))closePreview();else if($('#songListModal').classList.contains('open'))closeModal('songListModal');else if($('#transposeModal').classList.contains('open'))closeModal('transposeModal');else if($('#helpModal').classList.contains('open'))closeModal('helpModal');}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey){event.preventDefault();undo();}
  });

  render();save();updateUndoButton();

  window.samWorkspace = {
    edition: 'mobile',
    qualities: QUALITIES, sharpRoots: SHARP_ROOTS, flatRoots: FLAT_ROOTS,
    getState: () => clone(state), print: () => printMarkup(),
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
    }
  };
})();
