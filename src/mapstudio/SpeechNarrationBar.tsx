import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Square, Upload, Volume2 } from 'lucide-react';

interface SpeechNarrationBarProps {
  title: string;
  text: string;
  customAudioUrl?: string;
  customAudioName?: string;
  allowUploadAudio?: boolean;
  onAudioUploaded?: (dataUrl: string, fileName: string) => void;
  compact?: boolean;
}

/**
 * SpeechNarrationBar (Section XIII)
 * - Uses browser Web Speech API prioritizing Vietnamese voices (vi-VN).
 * - NEVER auto-plays on mount.
 * - Supports Play / Pause / Resume / Stop, Rate (0.7x–1.5x), Voice selection, and Teacher custom local audio.
 * - Gracefully degrades to text-only notice if SpeechSynthesis is unavailable offline.
 */
export const SpeechNarrationBar: React.FC<SpeechNarrationBarProps> = ({
  title,
  text,
  customAudioUrl,
  customAudioName,
  allowUploadAudio = false,
  onAudioUploaded,
  compact = false,
}) => {
  const [supported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [rate, setRate] = useState<number>(1.0);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoiceUri) {
        const vi = list.find((v) => v.lang.toLowerCase().startsWith('vi'));
        setSelectedVoiceUri(vi ? vi.voiceURI : list[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [supported, selectedVoiceUri]);

  // Stop speech when target text changes
  useEffect(() => {
    if (supported) window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setStatus('idle');
  }, [title, text, supported]);

  const handlePlay = () => {
    setNotice(null);
    if (customAudioUrl && audioRef.current) {
      audioRef.current.playbackRate = rate;
      audioRef.current.play().then(() => setStatus('playing')).catch(() => {
        setNotice('Không thể phát tệp âm thanh thuyết minh trên thiết bị này.');
      });
      return;
    }

    if (!supported) {
      setNotice('Trình duyệt không hỗ trợ đọc giọng nói cục bộ. Nội dung văn bản vẫn hiển thị đầy đủ.');
      return;
    }

    if (status === 'paused' && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setStatus('playing');
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${title}. ${text}`);
    utter.lang = 'vi-VN';
    utter.rate = rate;
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceUri);
    if (chosen) utter.voice = chosen;
    utter.onend = () => setStatus('idle');
    utter.onerror = () => {
      setStatus('idle');
      setNotice('Thiết bị chưa có giọng đọc tiếng Việt offline. Bạn có thể đọc trực tiếp văn bản hoặc tải tệp âm thanh thuyết minh.');
    };
    setStatus('playing');
    window.speechSynthesis.speak(utter);
  };

  const handlePause = () => {
    if (customAudioUrl && audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
      return;
    }
    if (supported && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  };

  const handleStop = () => {
    if (customAudioUrl && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onAudioUploaded) return;
    if (!file.type.startsWith('audio/')) {
      setNotice('Vui lòng chọn tệp âm thanh hợp lệ (.mp3, .wav, .ogg, .m4a).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAudioUploaded(reader.result, file.name);
        setNotice(`Đã gắn tệp thuyết minh "${file.name}".`);
      }
    };
    reader.readAsDataURL(file);
  };

  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
  const displayVoices = viVoices.length > 0 ? viVoices : voices.slice(0, 8);

  return (
    <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFC] p-3">
      {customAudioUrl && (
        <audio
          ref={audioRef}
          src={customAudioUrl}
          onEnded={() => setStatus('idle')}
          className="hidden"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[15px] font-semibold text-[#0B3954]">
          <Volume2 className="h-4 w-4 text-[#087F73]" />
          <span>{customAudioUrl ? `Thuyết minh âm thanh${customAudioName ? ` (${customAudioName})` : ''}` : 'Thuyết minh giọng đọc'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {status !== 'playing' ? (
            <button
              type="button"
              onClick={handlePlay}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#087F73] px-3 py-1.5 text-[15px] font-semibold text-white hover:bg-[#06665C]"
            >
              <Play className="h-4 w-4" />
              <span>{status === 'paused' ? 'Tiếp tục' : 'Nghe'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-[15px] font-semibold text-white hover:bg-amber-700"
            >
              <Pause className="h-4 w-4" />
              <span>Tạm dừng</span>
            </button>
          )}

          {status !== 'idle' && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1.5 text-[15px] font-semibold text-[#172B4D] hover:bg-slate-100"
            >
              <Square className="h-4 w-4" />
              <span>Dừng</span>
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[15px] text-[#50607A]">
          <label className="flex items-center gap-2">
            <span>Tốc độ:</span>
            <select
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[15px] text-[#172B4D]"
            >
              <option value={0.8}>0.8x</option>
              <option value={1}>1.0x</option>
              <option value={1.15}>1.15x</option>
              <option value={1.3}>1.3x</option>
              <option value={1.5}>1.5x</option>
            </select>
          </label>

          {!customAudioUrl && displayVoices.length > 0 && (
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0">Giọng:</span>
              <select
                value={selectedVoiceUri}
                onChange={(e) => setSelectedVoiceUri(e.target.value)}
                className="min-w-0 flex-1 truncate rounded-lg border border-slate-300 bg-white px-2 py-1 text-[15px] text-[#172B4D]"
              >
                {displayVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>
          )}

          {allowUploadAudio && (
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA]">
              <Upload className="h-4 w-4" />
              <span>Tải âm thanh</span>
              <input type="file" accept="audio/*" onChange={handleUploadFile} className="hidden" />
            </label>
          )}
        </div>
      )}

      {notice && <p className="mt-2 text-[15px] text-amber-800">{notice}</p>}
    </div>
  );
};
