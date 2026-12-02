(() => {
  'use strict';
  const api = window.samWorkspace;
  if (!api) return;
  const mobile = api.edition === 'mobile';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el = (tag, cls, html='') => {const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
  document.body.classList.add('sam-workspace', mobile?'mobile-edition':'desktop-edition');
  const shell=$('main.wrap');
  const bar=el('div','edition-bar',`<a href="../" class="home-link">SAM’S / CHORD WORKSHOP</a><span>${mobile?'スマホ版 · ポケットノート':'パソコン版 · 制作デスク'}</span><a href="../${mobile?'detailed':'simple'}/">${mobile?'パソコン版':'スマホ版'}へ ↗</a>`);
  shell.prepend(bar);
  $('.top .sub').textContent=mobile?'浮かんだコードを、ひと小節ずつ。':'コードを組み立てて、演奏できる一枚へ。';
  document.title=`サムちゃんコード譜製作所｜${mobile?'スマホ版':'パソコン版'}`;
  const status=el('span','save-status','このブラウザーに保存');status.setAttribute('role','status');$('.brand-heading').after(status);
  const songInfo=mobile?$('.title-field').parentElement:$('.song-info');
  if(!mobile){$('.steps').before(songInfo);const writers=el('details','writer-details','<summary>作詞・作曲者を追加</summary>');const grid=$('.song-credit-grid');Array.from(grid.querySelectorAll('label')).slice(1).forEach(n=>writers.append(n));grid.append(writers);}
  const intro=el('div','editor-intro',`<div><span class="eyebrow">${mobile?'MY CHORD NOTE':'01 / WRITE'}</span><h2>${mobile?'コードを書く':'コードブロック'}</h2><p>小節をタップして入力。1小節に複数のコードを並べられます。</p></div><button type="button" class="secondary" id="stageOpen">演奏表示 ↗</button>`);
  $('#blockList').before(intro);
  const tool=$('#chordTool');
  if(mobile){tool.hidden=true;const key=$('#transposeBtn');$('.top-actions').append(key);$('#printBtn').textContent='印刷 / PDF';$('#clearAll').hidden=true;const artistFold=el('details','artist-fold','<summary>アーティスト名（任意）</summary>');$('.artist-field').before(artistFold);artistFold.append($('.artist-field'));artistFold.open=Boolean(api.getState().artist);}
  else {
    $('.top-actions').append($('#openProgression'),$('#transposeBtn'));
    const desk=el('div','desk-layout');$('#blocksPage').before(desk);
    const rail=el('aside','tool-rail','<span class="eyebrow">TOOLBOX</span><h2>コードの道具箱</h2><p class="rail-caption">下の「文字で編集」を開くと、カーソルの位置に入力できます。</p>');rail.append(tool);
    const center=el('div','desk-center');center.append($('#blocksPage'),$('#composePage'));
    const preview=el('aside','live-preview','<div class="live-head"><span class="eyebrow">SCORE VIEW</span><strong>譜面を見ながら</strong><button type="button" class="small secondary" id="enlargePreview">拡大</button></div><div class="live-paper preview-paper" id="livePaper"></div><p class="hint">印刷前は「プレビュー」で全体を確認できます。</p>');
    desk.append(rail,center,preview);$('#enlargePreview').onclick=()=>$('#previewBtn').click();
    const structure=$('#structurePanel');const fold=el('details','structure-fold','<summary>曲の構成を印刷に添える</summary>');structure.parentElement.insertBefore(fold,structure);fold.append(structure);
  }
  const dock=el('nav','mobile-dock','<button type="button" data-click="songListBtn">曲リスト</button><button type="button" data-click="undoBtn">↶ 一つ戻す</button><button type="button" id="dockStage">演奏表示</button>');
  if(mobile)document.body.append(dock);
  dock.onclick=e=>{const b=e.target.closest('[data-click]');if(b)$('#'+b.dataset.click).click();if(e.target.id==='dockStage')openStage();};
  const footer=el('p','storage-note','曲はこの端末のブラウザーに保存されます。大切な曲は印刷・PDF保存'+(mobile?'':'・データ書き出し')+'でも残してください。');shell.append(footer);

  // Retain exact character ranges, including intentional empty measures and line breaks.
  function cells(text) {
    const out=[];let offset=0;
    for(const line of text.split('\n')){
      const parts=line.split('|');if(parts.length>1&&!parts[parts.length-1].trim())parts.pop();
      if(line.trim()) {let at=offset;for(const part of parts){out.push({start:at,end:at+part.length,text:part.trim()});at+=part.length+1;}}
      offset+=line.length+1;
    }
    return out;
  }
  function block(id){return api.getState().blocks.find(b=>b.id===id);}
  function available(b){const list=cells(b.text);return list.length?list:Array.from({length:4},()=>({text:'',virtual:true}));}
  let activeId=null,activeIndex=0,original='',root=0,quality=0,group='basic',flat=false,selectedChip=-1,bass='';
  const sheet=el('dialog','measure-sheet',`<header class="sheet-head"><div><span class="eyebrow">MEASURE EDITOR</span><h2 id="measureHeading"></h2></div><button type="button" id="cancelMeasure" class="secondary">やめる</button></header><div class="sheet-scroll"><div id="draftChips" class="draft-chips"></div><label class="draft-label">この小節のコード<input id="measureDraft" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="例：C E7 Am G7"></label><div class="picker-caption"><strong id="pickedChord">C</strong><span>音名 → 種類 → 追加</span><button type="button" id="notation" class="secondary">♯ → ♭</button></div><div id="sheetRoots" class="sheet-roots"></div><div id="sheetGroups" class="sheet-groups"></div><div id="sheetQualities" class="sheet-qualities"></div><details class="bass-details"><summary>分数コード（ベース音）</summary><select id="sheetBass" aria-label="ベース音"></select></details><div class="sheet-insert"><button type="button" id="addDraftChord">＋ コードを追加</button><button type="button" id="removeDraftChord" class="secondary">1つ消す</button></div>${mobile?'<div class="sheet-marks"><button type="button" id="markStart" class="secondary">‖: リピート開始</button><button type="button" id="markEnd" class="secondary">リピート終了 :‖</button></div>':''}<div class="sheet-utilities"><button type="button" id="copyPrevious" class="secondary">前の小節をコピー</button><button type="button" id="emptyMeasure" class="secondary">空小節にする</button></div><p class="hint">コードをタップして選ぶと、そのコードだけ入れ替えられます。「完了」で保存します。</p></div><footer class="sheet-footer"><button type="button" id="previousMeasure" class="secondary">← 前</button><button type="button" id="nextMeasure" class="secondary">保存して次 →</button><button type="button" id="doneMeasure">完了</button></footer>`);
  sheet.setAttribute('aria-labelledby','measureHeading');document.body.append(sheet);
  sheet.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z')e.stopPropagation();});
  const stage=el('dialog','stage-dialog','<header><strong>演奏表示</strong><div><button type="button" id="stageSmaller" class="secondary" aria-label="文字を小さく">A−</button><button type="button" id="stageBigger" class="secondary" aria-label="文字を大きく">A＋</button><button type="button" id="stageClose">編集に戻る</button></div></header><div class="stage-scroll"><div class="stage-paper preview-paper" id="stagePaper"></div></div>');
  stage.setAttribute('aria-label','演奏用のコード譜');document.body.append(stage);let stageSize=25;
  function openStage(){ $('#stagePaper').innerHTML=api.print();stage.showModal();$('#stageClose').focus();}
  $('#stageOpen').onclick=openStage;$('#stageClose').onclick=()=>stage.close();
  $('#stageSmaller').onclick=()=>{stageSize=Math.max(16,stageSize-3);stage.style.setProperty('--stage-size',stageSize+'px');};
  $('#stageBigger').onclick=()=>{stageSize=Math.min(52,stageSize+3);stage.style.setProperty('--stage-size',stageSize+'px');};
  const roots=()=>flat?api.flatRoots:api.sharpRoots;
  const pretty=s=>s.replace(/#/g,'♯').replace(/b/g,'♭').replace(/\[:/g,'‖:').replace(/:\]/g,':‖');
  function chord(){return roots()[root]+api.qualities[quality].suffix+(bass?'/'+bass:'');}
  function picker(){
    $('#sheetRoots').innerHTML=roots().map((r,i)=>`<button type="button" data-root="${i}" class="${i===root?'selected':''}" aria-pressed="${i===root}">${pretty(r)}</button>`).join('');
    $('#sheetGroups').innerHTML=[['basic','よく使う'],['extended','拡張'],['altered','変化']].map(([id,label])=>`<button type="button" data-group="${id}" class="${id===group?'selected':''}" aria-pressed="${id===group}">${label}</button>`).join('');
    $('#sheetQualities').innerHTML=api.qualities.map((q,i)=>({q,i})).filter(v=>v.q.group===group).map(({q,i})=>`<button type="button" data-quality="${i}" class="${i===quality?'selected':''}" aria-pressed="${i===quality}">${esc(q.label)}</button>`).join('');
    $('#sheetBass').innerHTML='<option value="">なし</option>'+roots().map(r=>`<option value="${r}">${pretty(r)}</option>`).join('');$('#sheetBass').value=bass;
    $('#pickedChord').textContent=pretty(chord());$('#notation').textContent=flat?'♭ → ♯':'♯ → ♭';
  }
  function draftTokens(){return $('#measureDraft').value.trim().split(/\s+/).filter(Boolean);}
  function chips(){const tokens=draftTokens();if(selectedChip>=tokens.length)selectedChip=-1;$('#draftChips').innerHTML=tokens.length?tokens.map((t,i)=>`<button type="button" data-chip="${i}" class="${selectedChip===i?'selected':''}" aria-label="${esc(t)}を入れ替える">${esc(pretty(t))}</button>`).join(''):'<span>まだコードがありません</span>';$('#addDraftChord').textContent=selectedChip<0?'＋ コードを追加':'選んだコードを入れ替え';}
  function openMeasure(id,index,trigger){activeId=id;activeIndex=index;const b=block(id);if(!b)return;const list=available(b);original=list[index]?.text||'';$('#measureDraft').value=original;selectedChip=-1;$('#measureHeading').textContent=b.name+' / '+(index+1)+'小節目';$('#previousMeasure').disabled=index===0;$('#copyPrevious').disabled=index===0;picker();chips();if(!sheet.open)sheet.showModal();$('#cancelMeasure').focus();}
  function commit(){const b=block(activeId);if(!b)return;const value=$('#measureDraft').value.replace(/[|\r\n]/g,' ').trim();const list=cells(b.text);if(!list.length){const values=Array(4).fill('');values[activeIndex]=value;api.setBlock(activeId,values.join(' | ')+' |');}
    else if(list[activeIndex]){const c=list[activeIndex];if(c.text!==value)api.setBlock(activeId,b.text.slice(0,c.start)+' '+value+' '+b.text.slice(c.end));}original=value;}
  $('#cancelMeasure').onclick=()=>sheet.close();$('#doneMeasure').onclick=()=>{commit();sheet.close();};
  $('#measureDraft').oninput=()=>{selectedChip=-1;chips();};
  $('#draftChips').onclick=e=>{const b=e.target.closest('[data-chip]');if(!b)return;const i=Number(b.dataset.chip);selectedChip=selectedChip===i?-1:i;chips();};
  $('#sheetRoots').onclick=e=>{const b=e.target.closest('[data-root]');if(b){root=Number(b.dataset.root);picker();}};
  $('#sheetGroups').onclick=e=>{const b=e.target.closest('[data-group]');if(b){group=b.dataset.group;quality=api.qualities.findIndex(q=>q.group===group);picker();}};
  $('#sheetQualities').onclick=e=>{const b=e.target.closest('[data-quality]');if(b){quality=Number(b.dataset.quality);picker();}};
  $('#notation').onclick=()=>{const previous=roots().indexOf(bass);flat=!flat;if(previous>=0)bass=roots()[previous];picker();};
  $('#sheetBass').onchange=e=>{bass=e.target.value;$('#pickedChord').textContent=pretty(chord());};
  $('#addDraftChord').onclick=()=>{const t=draftTokens();if(selectedChip>=0)t[selectedChip]=chord();else t.push(chord());$('#measureDraft').value=t.join(' ');selectedChip=-1;chips();};
  $('#removeDraftChord').onclick=()=>{const t=draftTokens();t.splice(selectedChip>=0?selectedChip:t.length-1,1);$('#measureDraft').value=t.join(' ');selectedChip=-1;chips();};
  $('#copyPrevious').onclick=()=>{const b=block(activeId);$('#measureDraft').value=available(b)[activeIndex-1]?.text||'';selectedChip=-1;chips();};
  if(mobile){$('#markStart').onclick=()=>{const t=draftTokens();if(t[0]==='[:')t.shift();else t.unshift('[:');$('#measureDraft').value=t.join(' ');selectedChip=-1;chips();};$('#markEnd').onclick=()=>{const t=draftTokens();if(t[t.length-1]===':]')t.pop();else t.push(':]');$('#measureDraft').value=t.join(' ');selectedChip=-1;chips();};}
  $('#emptyMeasure').onclick=()=>{$('#measureDraft').value='';selectedChip=-1;chips();};
  function appendBars(id,count){const b=block(id);const list=cells(b.text);api.setBlock(id,!list.length?Array(Math.max(4,count)).fill(' ').join('|')+'|':b.text.trimEnd()+(/\|\s*$/.test(b.text)?'':' |')+' |'.repeat(count));}
  $('#nextMeasure').onclick=()=>{commit();if(activeIndex+1>=available(block(activeId)).length)appendBars(activeId,1);openMeasure(activeId,activeIndex+1);};
  $('#previousMeasure').onclick=()=>{commit();openMeasure(activeId,activeIndex-1);};
  sheet.addEventListener('close',()=>{const button=Array.from(document.querySelectorAll('.measure-card')).find(b=>b.dataset.block===activeId&&Number(b.dataset.measure)===activeIndex);button?.focus({preventScroll:true});});
  window.addEventListener('beforeunload',e=>{if(sheet.open&&$('#measureDraft').value.trim()!==original){e.preventDefault();e.returnValue='';}});
  function drawBlock(article,b){
    let view=article.querySelector('.bar-editor');if(!view){view=el('div','bar-editor');article.querySelector('.block-head').after(view);const raw=el('details','raw-editor','<summary>文字で編集</summary>');article.append(raw);raw.append(article.querySelector('.block-text'));}
    const list=available(b);
    view.innerHTML=`<div class="measure-grid">${list.map((c,i)=>`<button type="button" class="measure-card ${c.text?'':'empty-measure'}" data-block="${esc(b.id)}" data-measure="${i}" aria-label="${esc(b.name)} ${i+1}小節目 ${esc(c.text||'空小節')}"><span class="bar-number">${String(i+1).padStart(2,'0')}</span><strong>${esc(pretty(c.text))||'＋'}</strong>${!mobile&&(b.measureNotes?.[i+1]||b.measureTabs?.[i+1]||b.measureMarks?.[i+1])?'<small>メモ・TAB・記号あり</small>':''}</button>`).join('')}</div><div class="bar-actions"><span>${list.length}小節</span><button type="button" class="secondary small" data-append="${esc(b.id)}">＋ 4小節</button><button type="button" class="secondary small" data-copy-block="${esc(b.id)}">ブロックを複製</button></div>`;
  }
  let scheduled=false;
  function refresh(){scheduled=false;const data=api.getState();for(const article of $('#blockList').querySelectorAll('.block')){const id=article.querySelector('.block-text')?.dataset.id;const b=data.blocks.find(b=>b.id===id);if(b)drawBlock(article,b);}if($('#livePaper'))$('#livePaper').innerHTML=api.print();dock.querySelector('[data-click="undoBtn"]').disabled=$('#undoBtn').disabled;}
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(refresh);}}
  new MutationObserver(schedule).observe($('#blockList'),{childList:true});
  document.addEventListener('sam:change',schedule);document.addEventListener('input',e=>{if(!sheet.contains(e.target))schedule();});document.addEventListener('change',e=>{if(!sheet.contains(e.target))schedule();});
  document.addEventListener('sam:saved',e=>{status.textContent=e.detail?'✓ このブラウザーに保存済み':'保存できませんでした';status.classList.toggle('save-failed',!e.detail);});
  document.querySelectorAll('.step,#toComposition,#backToBlocks').forEach(b=>b.addEventListener('click',()=>{schedule();document.body.classList.toggle('composing',$('#composePage')?.classList.contains('active'));}));
  $('#blockList').addEventListener('click',e=>{const m=e.target.closest('[data-measure]');if(m)openMeasure(m.dataset.block,Number(m.dataset.measure),m);const a=e.target.closest('[data-append]');if(a)appendBars(a.dataset.append,4);const c=e.target.closest('[data-copy-block]');if(c)api.duplicateBlock(c.dataset.copyBlock);});
  // Preserve the existing full-text editor and all detailed musical annotations.
  const help=el('details','help-topic','<summary>新しい小節入力・演奏表示</summary><div class="help-topic-body"><p>小節をタップすると入力パネルが開きます。音名と種類を選んで「コードを追加」。同じ小節にいくつでも追加できます。コードをタップすると入れ替え、1つ消すで削除できます。分数コードはベース音を選びます。</p><p>「完了」または「保存して次」で確定。「やめる」はその小節の変更を取り消します。ブロック下の「文字で編集」ではまとめて貼り付けもできます。「演奏表示」は編集ボタンのない譜面です。</p></div>');$('.help-content')?.prepend(help);
  refresh();
})();
