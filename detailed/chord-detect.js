// ================================================================
// サムちゃんコード自動検出モジュール v1.0 (2026-11-15)
// Web Audio API + クロマグラム法 + コードテンプレートマッチング
// 外部ライブラリ不要・オフライン動作・iPhone Safari 対応
// ================================================================

(function () {
  'use strict';

  // ============================================================
  // 定数
  // ============================================================
  var ROOTS_SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  var ROOTS_FLAT  = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  var DETECT_SR   = 8000;   // 解析用サンプルレート (Hz)
  var FFT_SIZE    = 4096;   // FFTサイズ（2 のべき乗）
  var HOP_SIZE    = 2048;   // ホップサイズ（隣接フレームの重なり）
  var FREQ_MIN    = 60;     // 解析下限 Hz (C2 付近)
  var FREQ_MAX    = 2500;   // 解析上限 Hz

  // コードテンプレート定義（ルートからの半音オフセット）
  var TEMPLATES = [
    { s: '',      t: [0,4,7]      },   // メジャー
    { s: 'm',     t: [0,3,7]      },   // マイナー
    { s: '7',     t: [0,4,7,10]   },   // 7th
    { s: 'm7',    t: [0,3,7,10]   },   // m7
    { s: 'maj7',  t: [0,4,7,11]   },   // maj7
    { s: 'dim',   t: [0,3,6]      },   // dim
    { s: 'm7♭5',  t: [0,3,6,10]   },   // m7♭5
    { s: 'sus4',  t: [0,5,7]      },   // sus4
    { s: '6',     t: [0,4,7,9]    },   // 6th
    { s: 'm6',    t: [0,3,7,9]    },   // m6
    { s: 'add9',  t: [0,2,4,7]    },   // add9
    { s: 'aug',   t: [0,4,8]      },   // aug
  ];

  // 各テンプレートをクロマベクトル化して L2 正規化
  var TEMPLATE_VECTORS = TEMPLATES.map(function(tpl) {
    var v = new Float32Array(12);
    tpl.t.forEach(function(i) { v[i] = 1; });
    var mag = Math.sqrt(v.reduce(function(s, x) { return s + x * x; }, 0));
    return { s: tpl.s, v: v.map(function(x) { return x / mag; }) };
  });

  // ============================================================
  // FFT：Cooley-Tukey（2 のべき乗サイズ、実数入力）
  // ============================================================
  function fftPowerSpectrum(signal) {
    var N  = FFT_SIZE;
    var re = new Float32Array(N);
    var im = new Float32Array(N);
    var i, j, len, bit, ang, wr, wi, cr, ci, nr;
    var half, ur, ui, vr, vi, tr, ti;

    // Hann 窓を適用してコピー
    for (i = 0; i < N && i < signal.length; i++) {
      var w = 0.5 * (1 - Math.cos(2 * Math.PI * i / (N - 1)));
      re[i] = signal[i] * w;
    }

    // ビット反転置換
    for (i = 1, j = 0; i < N; i++) {
      bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        var tmp = re[i]; re[i] = re[j]; re[j] = tmp;
        tmp = im[i]; im[i] = im[j]; im[j] = tmp;
      }
    }

    // バタフライ演算
    for (len = 2; len <= N; len <<= 1) {
      ang = -2 * Math.PI / len;
      wr = Math.cos(ang); wi = Math.sin(ang);
      for (i = 0; i < N; i += len) {
        cr = 1; ci = 0;
        half = len >> 1;
        for (j = 0; j < half; j++) {
          ur = re[i+j];      ui = im[i+j];
          vr = re[i+j+half]; vi = im[i+j+half];
          tr = cr*vr - ci*vi; ti = cr*vi + ci*vr;
          re[i+j]      = ur + tr;  im[i+j]      = ui + ti;
          re[i+j+half] = ur - tr;  im[i+j+half] = ui - ti;
          nr = cr*wr - ci*wi;
          ci = cr*wi + ci*wr;
          cr = nr;
        }
      }
    }

    // パワースペクトル
    var power = new Float32Array(N / 2 + 1);
    for (i = 0; i <= N / 2; i++) {
      power[i] = re[i]*re[i] + im[i]*im[i];
    }
    return power;
  }

  // ============================================================
  // パワースペクトル → クロマグラム（12 ピッチクラス）
  // ============================================================
  function powerToChroma(power) {
    var chroma = new Float32Array(12);
    var binHz  = DETECT_SR / FFT_SIZE;
    for (var i = 1; i < power.length; i++) {
      var freq = i * binHz;
      if (freq < FREQ_MIN || freq > FREQ_MAX) continue;
      var midi = 12 * Math.log2(freq / 440.0) + 69;
      var cls  = ((Math.round(midi) % 12) + 12) % 12;
      chroma[cls] += power[i];
    }
    return chroma;
  }

  // ============================================================
  // コード検出（L2 正規化後のコサイン類似度）
  // ============================================================
  function detectChord(chroma, useFlat) {
    var energy = chroma.reduce(function(s, v) { return s + v; }, 0);
    if (energy < 1e-10) return null;

    // L2 正規化
    var mag  = Math.sqrt(chroma.reduce(function(s, v) { return s + v*v; }, 0));
    var norm = chroma.map(function(v) { return v / mag; });

    var bestScore = -Infinity, bestRoot = 0, bestSuffix = '';
    for (var root = 0; root < 12; root++) {
      // クロマをルートだけシフト
      var shifted = new Float32Array(12);
      for (var i = 0; i < 12; i++) shifted[i] = norm[(i + root) % 12];

      for (var ti = 0; ti < TEMPLATE_VECTORS.length; ti++) {
        var tv  = TEMPLATE_VECTORS[ti];
        var dot = 0;
        for (var k = 0; k < 12; k++) dot += shifted[k] * tv.v[k];
        if (dot > bestScore) { bestScore = dot; bestRoot = root; bestSuffix = tv.s; }
      }
    }

    // 信頼度が低い小節はスキップ
    if (bestScore < 0.45) return null;
    var roots = useFlat ? ROOTS_FLAT : ROOTS_SHARP;
    return roots[bestRoot] + bestSuffix;
  }

  // ============================================================
  // 音声解析メイン
  // ============================================================
  function analyzeAudio(audioCtx, file, opts) {
    var bpm            = opts.bpm            || 120;
    var beatsPerMeasure = opts.beatsPerMeasure || 4;
    var useFlat        = opts.useFlat        || false;
    var onProgress     = opts.onProgress     || function() {};

    return Promise.resolve()
      .then(function() {
        onProgress(10, 'ファイルを読み込み中…');
        return file.arrayBuffer();
      })
      .then(function(arrayBuffer) {
        onProgress(20, 'デコード中…');
        return new Promise(function(resolve, reject) {
          audioCtx.decodeAudioData(
            arrayBuffer,
            function(decoded) { resolve(decoded); },
            function()        { reject(new Error('音声ファイルを読み込めませんでした（対応形式: MP3・WAV・M4A・AAC）')); }
          );
        });
      })
      .then(function(decoded) {
        onProgress(35, 'リサンプリング中…');
        var duration  = decoded.duration;
        var targetLen = Math.ceil(duration * DETECT_SR);
        var offCtx    = new OfflineAudioContext(1, targetLen, DETECT_SR);
        var src       = offCtx.createBufferSource();
        src.buffer = decoded;
        src.connect(offCtx.destination);
        src.start(0);
        return offCtx.startRendering();
      })
      .then(function(rendered) {
        var mono   = rendered.getChannelData(0);
        var frames = [];
        var pos    = 0;
        var total  = mono.length;

        onProgress(50, 'クロマグラムを計算中…');

        // チャンクに分けて非同期処理（UIスレッドをブロックしない）
        function processChunk() {
          var chunkEnd = Math.min(pos + 100 * HOP_SIZE, total - FFT_SIZE + 1);
          while (pos + FFT_SIZE <= chunkEnd) {
            frames.push(powerToChroma(fftPowerSpectrum(mono.subarray(pos, pos + FFT_SIZE))));
            pos += HOP_SIZE;
          }
          var pct = 50 + Math.round(30 * pos / (total - FFT_SIZE + 1));
          onProgress(Math.min(pct, 79), 'クロマグラムを計算中…');

          if (pos + FFT_SIZE > total) return Promise.resolve(frames);
          return new Promise(function(r) { setTimeout(r, 0); }).then(processChunk);
        }

        return processChunk();
      })
      .then(function(frames) {
        if (frames.length === 0) {
          throw new Error('音声が短すぎます（0.5秒以上の楽曲を使ってください）');
        }

        onProgress(80, 'コードを識別中…');
        var secPerMeasure   = (60.0 / bpm) * beatsPerMeasure;
        var hopsPerMeasure  = Math.max(1, Math.round(secPerMeasure * DETECT_SR / HOP_SIZE));
        var chords          = [];

        for (var fi = 0; fi < frames.length; fi += hopsPerMeasure) {
          // 1小節分のクロマを平均
          var bucket = frames.slice(fi, fi + hopsPerMeasure);
          var avg    = new Float32Array(12);
          for (var bi = 0; bi < bucket.length; bi++) {
            for (var k = 0; k < 12; k++) avg[k] += bucket[bi][k] / bucket.length;
          }
          chords.push(detectChord(avg, useFlat) || '—');
        }

        onProgress(93, '整形中…');

        // 4コードずつ行に分割して ' | ' で結合
        var rows = [];
        for (var i = 0; i < chords.length; i += 4) {
          rows.push(chords.slice(i, i + 4).join(' | '));
        }

        onProgress(100, '完了！');
        return { text: rows.join('\n'), measureCount: chords.length };
      });
  }

  // ============================================================
  // DOM / UI 初期化
  // ============================================================
  function init() {
    var modal = document.getElementById('chordDetectModal');
    if (!modal) return;

    var fileInput   = document.getElementById('cdFileInput');
    var fileBtn     = document.getElementById('cdFileBtn');
    var fileNameEl  = document.getElementById('cdFileName');
    var startBtn    = document.getElementById('cdStartBtn');
    var bpmInput    = document.getElementById('cdBpm');
    var beatsSelect = document.getElementById('cdBeats');
    var flatCb      = document.getElementById('cdFlat');
    var tapBtn      = document.getElementById('cdTapBtn');
    var progressBox = document.getElementById('cdProgress');
    var progressBar = document.getElementById('cdProgressBar');
    var progressLbl = document.getElementById('cdProgressLbl');
    var resultBox   = document.getElementById('cdResult');
    var resultText  = document.getElementById('cdResultText');
    var measureCount = document.getElementById('cdMeasureCount');
    var targetBlock = document.getElementById('cdTargetBlock');
    var importBtn   = document.getElementById('cdImportBtn');
    var replaceBtn  = document.getElementById('cdReplaceBtn');
    var closeBtn    = document.getElementById('cdCloseBtn');
    var openBtn     = document.getElementById('chordDetectOpenBtn');

    var selectedFile = null;
    var tapTimes     = [];
    var tapTimer     = null;

    // ---- タップテンポ ----
    if (tapBtn) {
      tapBtn.addEventListener('click', function() {
        var now = Date.now();
        tapTimes.push(now);
        clearTimeout(tapTimer);
        tapTimer = setTimeout(function() { tapTimes = []; }, 2500);
        if (tapTimes.length >= 2) {
          var intervals = [];
          for (var i = 1; i < tapTimes.length; i++) {
            intervals.push(tapTimes[i] - tapTimes[i-1]);
          }
          var avg = intervals.reduce(function(a, b) { return a + b; }, 0) / intervals.length;
          var bpm = Math.round(60000 / avg);
          if (bpm >= 40 && bpm <= 300) bpmInput.value = bpm;
        }
      });
    }

    // ---- モーダルを開く ----
    function openModal() {
      var ws = window.samWorkspace;
      if (ws) {
        var st = ws.getState();
        targetBlock.innerHTML = st.blocks.map(function(b) {
          return '<option value="' + b.id + '">' + b.name + '</option>';
        }).join('');
      }
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    if (openBtn) openBtn.addEventListener('click', openModal);

    // ---- モーダルを閉じる ----
    function closeModal() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function(e) {
      if (e.target === modal) closeModal();
    });

    // ---- ファイル選択 ----
    fileBtn.addEventListener('click', function() { fileInput.click(); });
    fileInput.addEventListener('change', function(e) {
      selectedFile = e.target.files[0] || null;
      fileNameEl.textContent = selectedFile ? selectedFile.name : '（未選択）';
      startBtn.disabled = !selectedFile;
      resultBox.style.display = 'none';
      progressBox.style.display = 'none';
      e.target.value = '';
    });

    // ---- 解析スタート ----
    startBtn.addEventListener('click', function() {
      if (!selectedFile) return;

      // AudioContext を同期スコープで作成（iOS のユーザージェスチャ制限対応）
      var AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      var audioCtx = new AudioCtxClass();

      startBtn.disabled = true;
      resultBox.style.display = 'none';
      progressBox.style.display = '';

      function onProgress(pct, msg) {
        progressBar.value = pct;
        progressLbl.textContent = msg;
      }

      var file = selectedFile;
      var opts = {
        bpm:            Math.max(40, Math.min(300, Number(bpmInput.value) || 120)),
        beatsPerMeasure: Number(beatsSelect.value) || 4,
        useFlat:        flatCb.checked,
        onProgress:     onProgress
      };

      analyzeAudio(audioCtx, file, opts)
        .then(function(result) {
          resultText.value = result.text;
          measureCount.textContent = '（' + result.measureCount + '小節）';
          resultBox.style.display = '';
        })
        .catch(function(err) {
          alert('エラー: ' + err.message);
          onProgress(0, '');
          progressBox.style.display = 'none';
        })
        .then(function() {
          if (audioCtx.state !== 'closed') audioCtx.close();
          startBtn.disabled = false;
        });
    });

    // ---- 新しいブロックとして追加 ----
    importBtn.addEventListener('click', function() {
      var ws   = window.samWorkspace;
      var text = resultText.value.trim();
      if (!ws || !text) return;
      if (typeof ws.addBlock === 'function') {
        ws.addBlock(text);
        closeModal();
      } else {
        alert('addBlock が利用できません。app.js が最新版かご確認ください。');
      }
    });

    // ---- 選択ブロックに上書き ----
    replaceBtn.addEventListener('click', function() {
      var ws   = window.samWorkspace;
      var text = resultText.value.trim();
      if (!ws || !targetBlock.value || !text) return;
      ws.setBlock(targetBlock.value, text);
      closeModal();
    });
  }

  // DOMContentLoaded 後に初期化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 外部公開（テスト用）
  window.samChordDetect = { analyzeAudio: analyzeAudio };
})();
