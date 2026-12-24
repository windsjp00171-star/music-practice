/* shared/listen.js — 「彈一下，聽到什麼」
   麥克風 → 起音 → 三個時間點取頻譜 → 交給呼叫端比對（MP.chroma）。
   取樣時間點與 mic-test.html 相同。mic-test.html 自己那份之後可改用這裡。
   樣板：有做過麥克風測試頁的校正就用個人樣板，沒有就用理論樣板。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  function notes(inst, name, voicing){
    if(inst === "piano") return MP.chords.PIANO_PRACTICE[voicing || "inversion"][name];
    var out = [];
    MP.chords.GUITAR_SHAPES[name].frets.forEach(function(f, i){
      if(f !== null) out.push(MP.chords.GUITAR_TUNING[i] + f);
    });
    return out;
  }

  function templates(inst, voicing){
    var group = inst !== "piano" ? "guitar" : voicing === "root" ? "pianoRoot" : "pianoInv";
    return MP.store.get("mic-test-v1").catch(function(){ return null; }).then(function(saved){
      var out = {};
      MP.drill.CHORDS.forEach(function(n){
        var cal = saved && saved[group] && saved[group].cal && saved[group].cal[n];
        out[n] = cal && cal.length
          ? MP.chroma.average(cal.map(function(s){ return MP.chroma.chroma(s.semi); }))
          : MP.chroma.templateFromNotes(notes(inst, n, voicing));
      });
      return out;
    });
  }

  /* onStrum(vec, pc)：聽到一下像和弦的聲音。opts.single＝只彈一個音，pc 是音名 0~11。
     回傳 Promise<{ stop }>；失敗 reject 中文訊息 */
  function start(onStrum, opts){
    return MP.pitch.requestMic({ fftSize: 16384 }).then(function(mic){
      var freq = new Float32Array(mic.analyser.frequencyBinCount);
      var onset = MP.timing.createOnsetDetector({ minRms: 0.01, rise: 1.7, guard: 0.3 });
      var pending = null, dead = 0, raf = null;
      mic.analyser.smoothingTimeConstant = 0;
      mic.ctx.resume();
      (function loop(){
        raf = requestAnimationFrame(loop);
        var now = mic.ctx.currentTime, s = 0, i;
        mic.analyser.getFloatTimeDomainData(mic.buf);
        for(i = mic.buf.length - 2048; i < mic.buf.length; i++) s += mic.buf[i] * mic.buf[i];
        if(!pending){
          if(onset.feed(Math.sqrt(s / 2048), now) && now > dead)
            pending = { at: [now + 0.42, now + 0.48, now + 0.54], frames: [], pc: null };
          return;
        }
        if(now < pending.at[pending.frames.length]) return;
        mic.analyser.getFloatFrequencyData(freq);
        pending.frames.push(MP.chroma.semitones(freq, mic.ctx.sampleRate, null));
        if(opts && opts.single && pending.pc === null){
          var d = MP.pitch.detect(mic.buf.subarray(mic.buf.length - 4096), mic.ctx.sampleRate, { minRms: 0.005 });
          if(d.freq) pending.pc = ((Math.round(MP.pitch.ftom(d.freq)) % 12) + 12) % 12;
        }
        if(pending.frames.length < 3) return;
        var f = pending.frames;
        var semi = f[0].map(function(_, k){ return (f[0][k] + f[1][k] + f[2][k]) / 3; });
        var pc = pending.pc;
        pending = null; dead = now + 0.35;
        if(opts && opts.single ? pc !== null : MP.chroma.hasChord(semi)) onStrum(MP.chroma.chroma(semi), pc);
      })();
      return { mic: mic, stop: function(){ cancelAnimationFrame(raf); MP.pitch.releaseMic(mic); } };
    }).catch(function(e){ throw micError(e); });
  }

  function micError(e){
      return new Error(e && e.code === "insecure" ? "這個網址拿不到麥克風，請用 https 的網址。先用手動計數。"
        : e && e.code === "unsupported" ? "這個瀏覽器不支援麥克風。先用手動計數。"
        : "麥克風沒有打開。到網址列左邊的權限允許麥克風，或先用手動計數。");
  }

  MP.listen = { notes: notes, templates: templates, start: start, micError: micError };
})(window);
