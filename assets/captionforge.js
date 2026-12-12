/* CaptionForge Core Engine — 100% Browser-Local Zero-Watermark Short-Form Subtitle & Kinetic Caption Studio
 * Zero uploads, zero external dependencies. Parses/edits SRT & VTT, auto-times plain scripts,
 * renders live 9:16 kinetic active-word captions on HTML5 Canvas, and exports SRT / VTT / styled ASS / burned WebM locally.
 */
(function (global) {
  "use strict";

  const PRO_PREUNLOCKED = Boolean(global.__CAPTIONFORGE_PRO_OFFLINE__);

  function isProUnlocked() {
    if (PRO_PREUNLOCKED) return true;
    try {
      return localStorage.getItem("captionforge_pro_unlocked") === "pro";
    } catch (_) {
      return false;
    }
  }

  const PRESETS = {
    hormozi: {
      name: "Hormozi Bold Pop",
      free: true,
      font: "900 34px -apple-system, BlinkMacSystemFont, 'Impact', 'Arial Black', sans-serif",
      uppercase: true,
      textColor: "#FFFFFF",
      activeColor: "#FACC15",
      activeBg: "rgba(0,0,0,0)",
      strokeColor: "#000000",
      strokeWidth: 7,
      boxBg: "rgba(0,0,0,0)",
      assPrimary: "&H00FFFFFF",
      assActive: "&H0015CCFA",
    },
    glass: {
      name: "Minimalist Glass",
      free: false,
      font: "800 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      uppercase: false,
      textColor: "#F8FAFC",
      activeColor: "#34D399",
      activeBg: "rgba(16,185,129,0.22)",
      strokeColor: "rgba(0,0,0,0)",
      strokeWidth: 0,
      boxBg: "rgba(15,23,42,0.78)",
      assPrimary: "&H00FCF8F8",
      assActive: "&H0099D334",
    },
    highlighter: {
      name: "Creator Highlighter",
      free: false,
      font: "900 31px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      uppercase: true,
      textColor: "#FFFFFF",
      activeColor: "#111827",
      activeBg: "#FDE047",
      strokeColor: "#000000",
      strokeWidth: 5,
      boxBg: "rgba(0,0,0,0)",
      assPrimary: "&H00FFFFFF",
      assActive: "&H0047E0FD",
    },
    doc: {
      name: "Documentary Clean",
      free: false,
      font: "700 26px Georgia, 'Times New Roman', serif",
      uppercase: false,
      textColor: "#F5F5F4",
      activeColor: "#FDBA74",
      activeBg: "rgba(0,0,0,0)",
      strokeColor: "rgba(0,0,0,0.9)",
      strokeWidth: 3,
      boxBg: "rgba(12,10,9,0.72)",
      assPrimary: "&H00F4F5F5",
      assActive: "&H0074BAFD",
    },
  };

  const SAMPLE_SRT = `1
00:00:00,200 --> 00:00:02,600
STOP paying twenty dollars a month

2
00:00:02,650 --> 00:00:05,200
just to add clean captions to shorts

3
00:00:05,300 --> 00:00:08,100
CapCut paywalled captions behind Pro

4
00:00:08,150 --> 00:00:11,000
and cloud editors slap watermarks on exports

5
00:00:11,100 --> 00:00:14,200
CaptionForge runs 100% locally in your browser

6
00:00:14,300 --> 00:00:17,500
Zero uploads, zero watermark, nineteen dollars once`;

  // --- Timecode Helpers ---
  function parseTimeSec(raw) {
    const m = String(raw || "").trim().match(/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/);
    if (!m) return 0;
    const ms = Number(m[4].padEnd(3, "0"));
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + ms / 1000;
  }

  function formatSrtTime(sec) {
    const s = Math.max(0, sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const ms = Math.round((s - Math.floor(s)) * 1000);
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  }

  function formatVttTime(sec) {
    return formatSrtTime(sec).replace(",", ".");
  }

  function formatAssTime(sec) {
    const s = Math.max(0, sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const cs = Math.floor((s - Math.floor(s)) * 100);
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  }

  // --- SRT / VTT / Auto-Timed Plain Script Parser ---
  function parseSubtitles(rawText, wpm = 155) {
    const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
    if (!text) return [];

    // Check if SRT/VTT timestamp arrows exist
    if (text.includes("-->")) {
      const blocks = text.replace(/^WEBVTT[^\n]*\n*/i, "").split(/\n\s*\n/);
      const cues = [];
      for (const block of blocks) {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const arrowIdx = lines.findIndex((l) => l.includes("-->"));
        if (arrowIdx === -1) continue;
        const [startStr, endStr] = lines[arrowIdx].split("-->").map((p) => p.trim().split(/\s+/)[0]);
        const body = lines.slice(arrowIdx + 1).join(" ").replace(/<[^>]+>/g, "").trim();
        if (!body) continue;
        cues.push({
          start: parseTimeSec(startStr),
          end: Math.max(parseTimeSec(endStr), parseTimeSec(startStr) + 0.4),
          text: body,
        });
      }
      return cues;
    }

    // Plain script -> auto-chunk into viral 4-5 word cues!
    const words = text.split(/\s+/).filter(Boolean);
    const secPerWord = 60 / Math.max(90, Math.min(260, wpm));
    const cues = [];
    let t = 0.2;
    for (let i = 0; i < words.length; i += 5) {
      const chunk = words.slice(i, i + 5);
      const dur = Math.max(1.2, chunk.length * secPerWord);
      cues.push({ start: +t.toFixed(2), end: +(t + dur).toFixed(2), text: chunk.join(" ") });
      t += dur + 0.08;
    }
    return cues;
  }

  function exportSrt(cues) {
    return cues.map((c, i) => `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.text}`).join("\n\n") + "\n";
  }

  function exportVtt(cues) {
    return "WEBVTT\n\n" + cues.map((c) => `${formatVttTime(c.start)} --> ${formatVttTime(c.end)}\n${c.text}`).join("\n\n") + "\n";
  }

  function exportAss(cues, presetKey) {
    const p = PRESETS[presetKey] || PRESETS.hormozi;
    const header = `[Script Info]
Title: CaptionForge Styled Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,74,${p.assPrimary},${p.assActive},&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,2,2,60,60,340,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`;

    const events = cues.map((c) => {
      const txt = (p.uppercase ? c.text.toUpperCase() : c.text).replace(/\n/g, "\\N");
      return `Dialogue: 0,${formatAssTime(c.start)},${formatAssTime(c.end)},Default,,0,0,0,,${txt}`;
    });
    return header + "\n" + events.join("\n") + "\n";
  }

  function triggerDownload(contentOrBlob, mime, filename) {
    const blob = contentOrBlob instanceof Blob ? contentOrBlob : new Blob([contentOrBlob], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // --- Kinetic Canvas Renderer (9:16 Vertical Preview & Local Video Burner) ---
  function drawDemoBackdrop(ctx, w, h, t) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#111827");
    grad.addColorStop(0.5, "#1e1b4b");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle animated studio glow & audio waveform visualizer
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#8b5cf6";
    ctx.beginPath();
    ctx.arc(w * 0.5 + Math.sin(t * 1.1) * 40, h * 0.32, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Creator studio card mockup in upper frame
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(34, 62, w - 68, 220, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 13px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("9:16 SHORT-FORM STUDIO PREVIEW · 0 KB UPLOADED", w / 2, 98);

    // Animated waveform bars
    const bars = 24;
    const barW = 8;
    const gap = 5;
    const totalW = bars * (barW + gap) - gap;
    const startX = (w - totalW) / 2;
    for (let i = 0; i < bars; i++) {
      const amp = 18 + Math.abs(Math.sin(t * 5.2 + i * 0.55)) * 68;
      ctx.fillStyle = i % 3 === 0 ? "#facc15" : "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(startX + i * (barW + gap), 185 - amp / 2, barW, amp, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 14px ui-monospace, monospace";
    ctx.fillText(`TIMECODE  ${formatVttTime(t)}`, w / 2, 254);
  }

  function drawKineticCaption(ctx, w, h, cue, t, presetKey, yPercent) {
    if (!cue) return;
    const p = PRESETS[presetKey] || PRESETS.hormozi;
    const rawWords = (p.uppercase ? cue.text.toUpperCase() : cue.text).split(/\s+/).filter(Boolean);
    if (!rawWords.length) return;

    const progress = Math.max(0, Math.min(0.999, (t - cue.start) / Math.max(0.1, cue.end - cue.start)));
    const activeIdx = Math.floor(progress * rawWords.length);

    ctx.save();
    ctx.font = p.font;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    // Wrap into max 2 lines fitting 86% width
    const maxLineW = w * 0.86;
    const spaceW = ctx.measureText(" ").width;
    const lines = [];
    let curr = [];
    let currW = 0;

    rawWords.forEach((word, idx) => {
      const ww = ctx.measureText(word).width;
      if (curr.length && currW + spaceW + ww > maxLineW) {
        lines.push({ words: curr, width: currW });
        curr = [{ word, idx, ww }];
        currW = ww;
      } else {
        curr.push({ word, idx, ww });
        currW += (curr.length > 1 ? spaceW : 0) + ww;
      }
    });
    if (curr.length) lines.push({ words: curr, width: currW });

    const lineH = 44;
    const blockH = lines.length * lineH;
    const centerY = (h * (yPercent || 68)) / 100;
    const topY = centerY - blockH / 2;

    // Optional frosted box background
    if (p.boxBg !== "rgba(0,0,0,0)") {
      const maxW = Math.max(...lines.map((l) => l.width));
      ctx.fillStyle = p.boxBg;
      ctx.beginPath();
      ctx.roundRect((w - maxW) / 2 - 18, topY - 12, maxW + 36, blockH + 24, 14);
      ctx.fill();
    }

    lines.forEach((ln, li) => {
      let x = (w - ln.width) / 2;
      const y = topY + li * lineH + lineH / 2;
      ln.words.forEach((item) => {
        const isActive = item.idx === activeIdx;
        if (isActive && p.activeBg !== "rgba(0,0,0,0)") {
          ctx.fillStyle = p.activeBg;
          ctx.beginPath();
          ctx.roundRect(x - 6, y - 19, item.ww + 12, 38, 8);
          ctx.fill();
        }
        if (p.strokeWidth > 0 && !(isActive && p.activeBg === "#FDE047")) {
          ctx.lineJoin = "round";
          ctx.strokeStyle = p.strokeColor;
          ctx.lineWidth = p.strokeWidth;
          ctx.strokeText(item.word, x, y);
        }
        ctx.fillStyle = isActive ? p.activeColor : p.textColor;
        ctx.fillText(item.word, x, y);
        x += item.ww + spaceW;
      });
    });

    ctx.restore();
  }

  function initApp() {
    const canvas = document.getElementById("cf-canvas");
    const srtArea = document.getElementById("cf-srt-input");
    const presetSel = document.getElementById("cf-preset");
    const posSlider = document.getElementById("cf-pos-y");
    const scrubSlider = document.getElementById("cf-scrubber");
    const timeLabel = document.getElementById("cf-time-label");
    const statusEl = document.getElementById("cf-status");
    const proBadge = document.getElementById("cf-pro-badge");
    const btnPlay = document.getElementById("cf-btn-play");
    const btnSample = document.getElementById("cf-btn-sample");
    const btnShiftMinus = document.getElementById("cf-shift-minus");
    const btnShiftPlus = document.getElementById("cf-shift-plus");
    const btnSrt = document.getElementById("cf-btn-srt");
    const btnVtt = document.getElementById("cf-btn-vtt");
    const btnAss = document.getElementById("cf-btn-ass");
    const btnBurn = document.getElementById("cf-btn-burn");
    const vidInput = document.getElementById("cf-video-input");
    const srtInput = document.getElementById("cf-srt-file");

    if (!canvas || !srtArea) return;
    const ctx = canvas.getContext("2d");

    let cues = parseSubtitles(SAMPLE_SRT);
    let playing = true;
    let currentTime = 0.4;
    let lastTick = performance.now();
    let userVideo = null;

    function totalDuration() {
      if (userVideo && Number.isFinite(userVideo.duration) && userVideo.duration > 0) return userVideo.duration;
      return cues.length ? Math.max(10, cues[cues.length - 1].end + 0.5) : 18;
    }

    function setStatus(msg, tone) {
      statusEl.textContent = msg;
      statusEl.className = "cf-status " + (tone || "info");
    }

    function syncProUi() {
      const unlocked = isProUnlocked();
      if (proBadge) {
        proBadge.textContent = unlocked
          ? "✓ Pro Unlocked · Watermark-Free Video Burn + All 4 Viral Presets + Styled .ASS"
          : "Free Preview (SRT/VTT Export Free · Pro unlocks Zero-Watermark Video Burn & All Presets)";
        proBadge.classList.toggle("is-pro", unlocked);
      }
    }

    function refreshCuesFromText() {
      cues = parseSubtitles(srtArea.value);
      scrubSlider.max = String(totalDuration().toFixed(1));
    }

    function renderFrame(now) {
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;
      const dur = totalDuration();

      if (playing) {
        if (userVideo && !userVideo.paused) {
          currentTime = userVideo.currentTime;
        } else {
          currentTime = (currentTime + dt) % dur;
        }
        scrubSlider.value = currentTime.toFixed(1);
      }

      if (userVideo && userVideo.readyState >= 2) {
        // Fit user video cleanly into 9:16 cover
        const vw = userVideo.videoWidth || 1080;
        const vh = userVideo.videoHeight || 1920;
        const scale = Math.max(canvas.width / vw, canvas.height / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(userVideo, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      } else {
        drawDemoBackdrop(ctx, canvas.width, canvas.height, currentTime);
      }

      const activeCue = cues.find((c) => currentTime >= c.start && currentTime <= c.end);
      drawKineticCaption(ctx, canvas.width, canvas.height, activeCue, currentTime, presetSel.value, Number(posSlider.value));

      if (timeLabel) {
        timeLabel.textContent = `${currentTime.toFixed(1)}s / ${dur.toFixed(1)}s · ${cues.length} cues`;
      }
      requestAnimationFrame(renderFrame);
    }

    function promptPro(featureName) {
      const p = document.getElementById("pricing");
      if (p) p.scrollIntoView({ behavior: "smooth" });
      setStatus(`${featureName} is included in CaptionForge Pro ($19 one-time — no $19.99/mo CapCut or VEED subscription!).`, "info");
    }

    srtArea.value = SAMPLE_SRT;
    refreshCuesFromText();

    srtArea.addEventListener("input", () => {
      refreshCuesFromText();
      setStatus(`✓ Live synced ${cues.length} caption cues locally (0 KB uploaded).`, "ok");
    });

    btnSample.addEventListener("click", () => {
      srtArea.value = SAMPLE_SRT;
      currentTime = 0.2;
      refreshCuesFromText();
      setStatus("✓ Loaded 6-cue viral short-form sample script — switch presets to preview live kinetic captions!", "ok");
    });

    btnPlay.addEventListener("click", () => {
      playing = !playing;
      if (userVideo) {
        if (playing) userVideo.play().catch(() => {});
        else userVideo.pause();
      }
      btnPlay.textContent = playing ? "⏸ Pause Preview" : "▶ Play Preview";
    });

    scrubSlider.addEventListener("input", () => {
      currentTime = parseFloat(scrubSlider.value) || 0;
      if (userVideo) userVideo.currentTime = currentTime;
    });

    function shiftAll(deltaSec) {
      cues = cues.map((c) => ({
        start: Math.max(0, +(c.start + deltaSec).toFixed(3)),
        end: Math.max(0.2, +(c.end + deltaSec).toFixed(3)),
        text: c.text,
      }));
      srtArea.value = exportSrt(cues).trim();
      setStatus(`✓ Shifted all ${cues.length} captions by ${deltaSec > 0 ? "+" : ""}${deltaSec}s.`, "ok");
    }
    btnShiftMinus.addEventListener("click", () => shiftAll(-0.25));
    btnShiftPlus.addEventListener("click", () => shiftAll(0.25));

    presetSel.addEventListener("change", () => {
      const p = PRESETS[presetSel.value];
      if (p && !p.free && !isProUnlocked()) {
        setStatus(`Previewing "${p.name}" live — unlock Pro ($19 once) to export burned video & styled .ASS with all 4 presets.`, "info");
      } else {
        setStatus(`✓ Switched kinetic caption style to "${p.name}".`, "ok");
      }
    });

    if (vidInput) {
      vidInput.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const v = document.createElement("video");
        v.src = URL.createObjectURL(f);
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.onloadedmetadata = () => {
          userVideo = v;
          currentTime = 0;
          v.play().catch(() => {});
          scrubSlider.max = String(v.duration.toFixed(1));
          setStatus(`✓ Loaded local video "${f.name}" (${v.duration.toFixed(1)}s) — 0 KB uploaded!`, "ok");
        };
      });
    }

    if (srtInput) {
      srtInput.addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        srtArea.value = await f.text();
        refreshCuesFromText();
        setStatus(`✓ Imported "${f.name}" (${cues.length} cues) locally.`, "ok");
      });
    }

    btnSrt.addEventListener("click", () => {
      if (!cues.length) return setStatus("Add subtitles first.", "warn");
      triggerDownload(exportSrt(cues), "text/plain;charset=utf-8", "CaptionForge-Subtitles.srt");
      setStatus(`✓ Exported clean SubRip (.srt) with ${cues.length} cues (100% free, zero watermark).`, "ok");
    });

    btnVtt.addEventListener("click", () => {
      if (!cues.length) return setStatus("Add subtitles first.", "warn");
      triggerDownload(exportVtt(cues), "text/vtt;charset=utf-8", "CaptionForge-Subtitles.vtt");
      setStatus(`✓ Exported WebVTT (.vtt) with ${cues.length} cues locally.`, "ok");
    });

    btnAss.addEventListener("click", () => {
      if (!cues.length) return setStatus("Add subtitles first.", "warn");
      if (!isProUnlocked()) return promptPro("Styled .ASS (Premiere / DaVinci / FFmpeg) Export");
      triggerDownload(exportAss(cues, presetSel.value), "text/plain;charset=utf-8", `CaptionForge-${presetSel.value}.ass`);
      setStatus(`✓ Exported styled Advanced SubStation (.ass) ready for FFmpeg / DaVinci / Premiere!`, "ok");
    });

    btnBurn.addEventListener("click", () => {
      if (!isProUnlocked()) return promptPro("Zero-Watermark Local Video Burn (.webm)");
      if (typeof MediaRecorder === "undefined") {
        setStatus("Your browser does not support Canvas MediaRecorder. Export styled .ASS and burn via FFmpeg.", "warn");
        return;
      }
      const stream = canvas.captureStream(30);
      const chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        triggerDownload(blob, "video/webm", "CaptionForge-Burned-NoWatermark.webm");
        setStatus(`✓ Burned watermark-free video locally (${(blob.size / 1024).toFixed(0)} KB · 0 KB uploaded)!`, "ok");
      };
      currentTime = 0;
      if (userVideo) { userVideo.currentTime = 0; userVideo.play().catch(() => {}); }
      playing = true;
      rec.start();
      const burnMs = Math.min(totalDuration(), 30) * 1000;
      setStatus(`Recording watermark-free kinetic captions locally (${(burnMs / 1000).toFixed(1)}s)...`, "info");
      setTimeout(() => rec.stop(), burnMs);
    });

    syncProUi();
    requestAnimationFrame(renderFrame);
  }

  global.CaptionForge = { parseSubtitles, exportSrt, exportVtt, exportAss, PRESETS, initApp };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(window);
