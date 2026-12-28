"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, AlertCircle } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleContext";

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function VoiceControls({
  guestQuote,
  onTranscript,
  sessionId,
}: {
  guestQuote: string;
  onTranscript: (text: string) => void;
  sessionId?: string;
}) {
  const { locale } = useLocale();
  const [micSupported, setMicSupported] = useState<boolean>(false);
  const [listening, setListening] = useState<boolean>(false);
  const [speaking, setSpeaking] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [micConsent, setMicConsent] = useState<boolean>(false);
  const [recordingConsent, setRecordingConsent] = useState<boolean>(false);
  const [showConsentPanel, setShowConsentPanel] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [hasLocaleVoice, setHasLocaleVoice] = useState<boolean>(true);
  const [editableTranscript, setEditableTranscript] = useState<string>("");

  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setMicSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));

    if ("speechSynthesis" in window) {
      const checkVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        const target = locale === "vi" ? "vi" : "en";
        setHasLocaleVoice(voices.length === 0 || voices.some((v) => v.lang.toLowerCase().startsWith(target)));
      };
      checkVoices();
      window.speechSynthesis.onvoiceschanged = checkVoices;
    }

    return () => {
      stopAllMedia();
    };
  }, [locale]);

  const stopAllMedia = () => {
    try {
      recRef.current?.abort();
    } catch {
      // ignore
    }
    recRef.current = null;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    setAudioLevel(0);
    setListening(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const recordConsent = async (consentType: "microphone" | "recording", granted: boolean) => {
    try {
      await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentType, granted, sessionId }),
      });
    } catch {
      // non-fatal locally
    }
  };

  const startListening = async () => {
    setVoiceError(null);
    if (!micConsent) {
      setShowConsentPanel(true);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setVoiceError(
        locale === "vi"
          ? "Trình duyệt chưa hỗ trợ nhận diện giọng nói. Hãy sử dụng ô nhập văn bản bên trên."
          : "Speech recognition is unavailable in this browser. Use text input or numbered choices."
      );
      return;
    }

    try {
      // Real microphone stream for accurate AnalyserNode level metering (no fake waveform!)
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const pump = () => {
          analyser.getByteTimeDomainData(data);
          let peak = 0;
          for (let i = 0; i < data.length; i++) {
            const dev = Math.abs((data[i] ?? 128) - 128) / 128;
            if (dev > peak) peak = dev;
          }
          setAudioLevel(Math.min(1, peak * 3));
          rafRef.current = requestAnimationFrame(pump);
        };
        rafRef.current = requestAnimationFrame(pump);
      }

      const rec = new RecCtor();
      rec.lang = locale === "vi" ? "vi-VN" : "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recRef.current = rec;

      rec.onresult = (ev) => {
        const transcript = ev.results[0]?.[0]?.transcript ?? "";
        if (transcript) {
          setEditableTranscript(transcript);
        }
      };
      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setVoiceError(
            locale === "vi"
              ? "Quyền micro bị từ chối. Chế độ văn bản vẫn hoạt động bình thường."
              : "Microphone permission denied. Text fallback remains fully active."
          );
        } else {
          setVoiceError(
            locale === "vi"
              ? `Lỗi thiết bị giọng nói (${ev.error}). Bạn có thể nhập chữ trực tiếp.`
              : `Voice capture error (${ev.error}). Continue with text input.`
          );
        }
        stopAllMedia();
      };
      rec.onend = () => stopAllMedia();
      setListening(true);
      rec.start();
    } catch {
      setVoiceError(
        locale === "vi"
          ? "Không thể truy cập micro. Tiếp tục bằng bàn phím hoặc chuột."
          : "Microphone access denied or unavailable. Text mode remains active."
      );
      stopAllMedia();
    }
  };

  const speakGuestLine = () => {
    setVoiceError(null);
    if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceError(
        locale === "vi"
          ? "Thiết bị không hỗ trợ phát giọng nói. Phụ đề đang hiển thị trực tiếp."
          : "Speech synthesis is unavailable or muted. Live caption text is shown above."
      );
      return;
    }
    if (!hasLocaleVoice) {
      setVoiceError(
        locale === "vi"
          ? "Chưa cài đặt giọng đọc tiếng Việt trên trình duyệt này. Chúng tôi không tự động thay bằng giọng tiếng Anh."
          : "No English voice pack installed in this browser. Read captions directly."
      );
      return;
    }
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(guestQuote);
    utt.lang = locale === "vi" ? "vi-VN" : "en-US";
    utt.rate = 0.96;
    utt.onstart = () => setSpeaking(true);
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <button
          type="button"
          className="sr-btn-secondary"
          style={{ minHeight: 38, padding: "6px 12px", fontSize: 12.5 }}
          onClick={listening ? stopAllMedia : startListening}
          data-testid="ptt-btn"
          aria-pressed={listening}
        >
          {listening ? <MicOff size={14} aria-hidden="true" /> : <Mic size={14} aria-hidden="true" />}
          <span>
            {listening
              ? locale === "vi" ? "Dừng nói" : "Stop mic"
              : locale === "vi" ? "Nhấn để nói" : "Push to talk"}
          </span>
        </button>

        <button
          type="button"
          className="sr-btn-secondary"
          style={{ minHeight: 38, padding: "6px 12px", fontSize: 12.5 }}
          onClick={speaking ? stopAllMedia : speakGuestLine}
          aria-pressed={speaking}
        >
          <Volume2 size={14} aria-hidden="true" />
          <span>{speaking ? (locale === "vi" ? "Dừng đọc" : "Stop voice") : locale === "vi" ? "Nghe khách" : "Hear guest"}</span>
        </button>

        <button
          type="button"
          className="sr-btn-secondary"
          style={{ minHeight: 38, padding: "6px 10px", fontSize: 12.5 }}
          onClick={() => {
            setMuted((m) => !m);
            if (!muted) window.speechSynthesis?.cancel();
          }}
          aria-label={muted ? "Unmute audio" : "Mute audio"}
        >
          {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
        </button>

        {listening && (
          <div
            aria-label="Live microphone level"
            style={{
              width: 68,
              height: 6,
              borderRadius: 4,
              background: "rgba(255,255,255,0.16)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.round(audioLevel * 100)}%`,
                height: "100%",
                background: "var(--sr-ok)",
                transition: "width 60ms linear",
              }}
            />
          </div>
        )}

        <span className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>
          {micSupported
            ? locale === "vi" ? "Không lưu âm thanh gốc" : "No raw audio saved"
            : locale === "vi" ? "Chỉ dùng văn bản trên trình duyệt này" : "Text mode (no Speech API)"}
        </span>
      </div>

      {showConsentPanel && (
        <div className="sr-record-slip" style={{ gap: 10 }}>
          <strong style={{ fontSize: 13 }}>
            {locale === "vi" ? "Xác nhận quyền micro & bảo mật" : "Microphone & privacy consent"}
          </strong>
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12.5, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={micConsent}
              onChange={(e) => {
                setMicConsent(e.target.checked);
                recordConsent("microphone", e.target.checked);
              }}
            />
            <span>
              {locale === "vi"
                ? "Cho phép sử dụng micro cho chuyển giọng nói thành văn bản trong trình duyệt (không lưu tệp ghi âm)."
                : "Allow microphone access for browser push-to-talk transcription. Raw audio is never saved by default."}
            </span>
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12.5, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={recordingConsent}
              onChange={(e) => {
                setRecordingConsent(e.target.checked);
                recordConsent("recording", e.target.checked);
              }}
            />
            <span>
              {locale === "vi"
                ? "Tùy chọn: đồng ý lưu bản chép lời phục vụ phản hồi của quản lý."
                : "Optional separate consent: save text transcript for trainer coaching review."}
            </span>
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="sr-btn-primary"
              style={{ minHeight: 36, padding: "6px 14px", fontSize: 12.5 }}
              disabled={!micConsent}
              onClick={() => {
                setShowConsentPanel(false);
                void startListening();
              }}
            >
              {locale === "vi" ? "Tiếp tục" : "Continue"}
            </button>
            <button
              type="button"
              className="sr-btn-secondary"
              style={{ minHeight: 36, padding: "6px 12px", fontSize: 12.5 }}
              onClick={() => setShowConsentPanel(false)}
            >
              {locale === "vi" ? "Dùng văn bản" : "Stay on text"}
            </button>
          </div>
        </div>
      )}

      {editableTranscript && (
        <div className="sr-record-slip verified" style={{ gap: 6 }}>
          <label className="sr-label" htmlFor="voice-transcript-edit">
            {locale === "vi" ? "Chỉnh sửa bản chép lời trước khi gửi" : "Review / edit transcript before sending"}
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              id="voice-transcript-edit"
              className="sr-input"
              style={{ minHeight: 38, fontSize: 13 }}
              value={editableTranscript}
              onChange={(e) => setEditableTranscript(e.target.value)}
            />
            <button
              type="button"
              className="sr-btn-primary"
              style={{ minHeight: 38, padding: "6px 14px", fontSize: 12.5 }}
              onClick={() => {
                onTranscript(editableTranscript);
                setEditableTranscript("");
              }}
            >
              {locale === "vi" ? "Gửi" : "Send"}
            </button>
          </div>
        </div>
      )}

      {voiceError && (
        <div
          role="status"
          className="sr-record-slip empty"
          style={{ flexDirection: "row", alignItems: "center", gap: 8, fontSize: 12.5 }}
        >
          <AlertCircle size={15} aria-hidden="true" />
          <span>{voiceError}</span>
        </div>
      )}
    </div>
  );
}
