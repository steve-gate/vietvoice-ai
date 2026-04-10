import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  Upload, 
  Play, 
  Pause, 
  Download, 
  Settings2, 
  Volume2, 
  FileText, 
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { generateSpeech, VoiceName, ReadingStyle } from './services/geminiService';
import { extractTextFromFile } from './lib/fileUtils';
import { addWavHeader, base64ToUint8Array } from './lib/audioUtils';
import { cn } from './lib/utils';

const VOICES: { name: VoiceName; label: string; gender: string }[] = [
  { name: 'Kore', label: 'Kore (Nữ - Truyền cảm)', gender: 'Nữ' },
  { name: 'Puck', label: 'Puck (Nam - Trầm ấm)', gender: 'Nam' },
  { name: 'Charon', label: 'Charon (Nam - Mạnh mẽ)', gender: 'Nam' },
  { name: 'Fenrir', label: 'Fenrir (Nam - Bí ẩn)', gender: 'Nam' },
  { name: 'Zephyr', label: 'Zephyr (Nữ - Nhẹ nhàng)', gender: 'Nữ' },
];

const STYLES: ReadingStyle[] = ['Trang trọng', 'Tâm tình', 'Truyền cảm', 'Tin tức'];

export default function App() {
  const [text, setText] = useState('');
  const [style, setStyle] = useState<ReadingStyle>('Trang trọng');
  const [speed, setSpeed] = useState(1.0);
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>('Kore');
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.onended = () => setIsPlaying(false);
    }
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setUploadProgress(10);
    setError(null);

    try {
      setUploadProgress(30);
      const extractedText = await extractTextFromFile(file);
      setUploadProgress(80);
      setText(extractedText);
      setUploadProgress(100);
      setTimeout(() => setUploadProgress(0), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi đọc tệp');
      setUploadProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvert = async () => {
    if (!text.trim()) {
      setError('Vui lòng nhập văn bản hoặc tải lên tệp.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setAudioUrl(null);

    try {
      const base64Audio = await generateSpeech({
        text,
        voice: selectedVoice,
        speed,
        style
      });

      if (base64Audio) {
        const pcmData = base64ToUint8Array(base64Audio);
        const wavData = addWavHeader(pcmData, 24000);
        const audioBlob = new Blob([wavData], { type: 'audio/wav' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
      } else {
        setError('Không thể tạo âm thanh. Vui lòng thử lại.');
      }
    } catch (err) {
      console.error(err);
      setError('Đã xảy ra lỗi trong quá trình chuyển đổi.');
    } finally {
      setIsProcessing(false);
    }
  };

  const togglePlayback = () => {
    if (!audioRef.current || !audioUrl) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(err => {
        console.error("Playback error:", err);
        setError("Lỗi khi phát âm thanh.");
      });
    }
    setIsPlaying(!isPlaying);
  };

  const playSample = async (voice: VoiceName) => {
    const sampleText = "Chào bạn, tôi là giọng đọc của VietVoice AI";
    const base64 = await generateSpeech({
      text: sampleText,
      voice,
      speed: 1.0,
      style: 'Truyền cảm'
    });
    if (base64) {
      const pcmData = base64ToUint8Array(base64);
      const wavData = addWavHeader(pcmData, 24000);
      const audioBlob = new Blob([wavData], { type: 'audio/wav' });
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.play();
    }
  };

  const downloadAudio = (format: 'mp3' | 'wav') => {
    if (!audioUrl) return;
    const link = document.createElement('a');
    link.href = audioUrl;
    link.download = `vietvoice-ai-${Date.now()}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col bg-vietvoice-blue selection:bg-vietvoice-gold/30">
      {/* Header */}
      <header className="py-8 px-4 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl md:text-6xl font-black gold-gradient tracking-tighter"
        >
          VietVoice AI
        </motion.h1>
        <p className="text-vietvoice-gold/70 mt-2 font-medium tracking-widest uppercase text-xs">
          Công nghệ giọng nói AI đỉnh cao cho người Việt
        </p>
      </header>

      <main className="flex-1 container mx-auto px-4 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Column 1: Configuration & Input */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="bg-white/5 border-vietvoice-gold/20 backdrop-blur-sm overflow-hidden">
              <CardHeader className="border-b border-white/10 bg-white/5">
                <CardTitle className="flex items-center gap-2 text-vietvoice-gold uppercase text-sm tracking-widest">
                  <Settings2 size={18} />
                  Cấu hình văn bản
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-8">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label className="text-white/70 text-xs uppercase tracking-wider">Phong cách đọc</Label>
                    <Select value={style} onValueChange={(v) => setStyle(v as ReadingStyle)}>
                      <SelectTrigger className="bg-white/5 border-white/10 text-white h-12">
                        <SelectValue placeholder="Chọn phong cách" />
                      </SelectTrigger>
                      <SelectContent className="bg-vietvoice-blue border-white/10 text-white">
                        {STYLES.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="text-white/70 text-xs uppercase tracking-wider">Tốc độ đọc</Label>
                      <span className="text-vietvoice-gold font-mono text-sm">{speed}x</span>
                    </div>
                    <div className="pt-4">
                      <Slider 
                        value={[speed]} 
                        min={0.5} 
                        max={2.0} 
                        step={0.1} 
                        onValueChange={(vals) => setSpeed(vals[0])}
                        className="cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label className="text-white/70 text-xs uppercase tracking-wider">Nội dung văn bản</Label>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-vietvoice-gold hover:text-white hover:bg-white/10 h-8 text-xs"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} className="mr-2" />
                      Tải tệp (.pdf, .docx)
                    </Button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept=".pdf,.docx,.txt"
                      onChange={handleFileUpload}
                    />
                  </div>
                  
                  <div className="relative">
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Nhập văn bản của bạn tại đây hoặc tải lên tệp..."
                      className="w-full h-64 bg-white/5 border border-white/10 rounded-xl p-4 text-white placeholder:text-white/20 focus:outline-none focus:border-vietvoice-gold/50 transition-all resize-none"
                    />
                    {uploadProgress > 0 && (
                      <div className="absolute bottom-4 left-4 right-4">
                        <Progress value={uploadProgress} className="h-1 bg-white/10" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <Label className="text-white/70 text-xs uppercase tracking-wider">Chọn giọng đọc</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {VOICES.map((v) => (
                      <div 
                        key={v.name}
                        onClick={() => setSelectedVoice(v.name)}
                        className={cn(
                          "flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all",
                          selectedVoice === v.name 
                            ? "bg-vietvoice-gold/10 border-vietvoice-gold text-vietvoice-gold" 
                            : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center",
                            selectedVoice === v.name ? "bg-vietvoice-gold text-vietvoice-blue" : "bg-white/10"
                          )}>
                            <Volume2 size={16} />
                          </div>
                          <span className="text-sm font-medium">{v.label}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full hover:bg-vietvoice-gold/20 text-vietvoice-gold"
                          onClick={(e) => {
                            e.stopPropagation();
                            playSample(v.name);
                          }}
                        >
                          <Play size={14} fill="currentColor" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex justify-center">
                  <Button 
                    onClick={handleConvert}
                    disabled={isProcessing || !text.trim()}
                    className="gold-button h-14 px-12 rounded-full text-lg group"
                  >
                    {isProcessing ? (
                      <Loader2 className="mr-2 animate-spin" />
                    ) : (
                      <Zap className="mr-2 group-hover:scale-110 transition-transform" />
                    )}
                    CHUYỂN ĐỔI NGAY
                  </Button>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm"
                  >
                    <AlertCircle size={16} />
                    {error}
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Column 2: Result & Output */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="bg-white/5 border-vietvoice-gold/20 backdrop-blur-sm h-full flex flex-col">
              <CardHeader className="border-b border-white/10 bg-white/5">
                <CardTitle className="flex items-center gap-2 text-vietvoice-gold uppercase text-sm tracking-widest">
                  <Mic size={18} />
                  Kết quả âm thanh
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 flex-1 flex flex-col justify-center items-center text-center space-y-8">
                
                <AnimatePresence mode="wait">
                  {!audioUrl && !isProcessing ? (
                    <motion.div 
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mx-auto text-white/20">
                        <Volume2 size={48} />
                      </div>
                      <p className="text-white/40 text-sm">
                        Âm thanh sẽ xuất hiện tại đây sau khi chuyển đổi
                      </p>
                    </motion.div>
                  ) : isProcessing ? (
                    <motion.div 
                      key="processing"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-6 w-full"
                    >
                      <div className="flex justify-center">
                        <div className="relative">
                          <div className="w-32 h-32 rounded-full border-4 border-vietvoice-gold/20 border-t-vietvoice-gold animate-spin" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Mic className="text-vietvoice-gold animate-pulse" size={32} />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold text-white">Đang xử lý...</h3>
                        <p className="text-white/40 text-sm">Gemini đang tạo giọng đọc tốt nhất cho bạn</p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="result"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="w-full space-y-8"
                    >
                      <div className="relative group">
                        <div className="absolute -inset-4 bg-vietvoice-gold/20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                        <button 
                          onClick={togglePlayback}
                          className="relative w-40 h-40 rounded-full bg-vietvoice-gold flex items-center justify-center text-vietvoice-blue shadow-2xl shadow-vietvoice-gold/20 hover:scale-105 transition-transform"
                        >
                          {isPlaying ? <Pause size={64} fill="currentColor" /> : <Play size={64} fill="currentColor" className="ml-4" />}
                        </button>
                      </div>

                      <div className="space-y-4 w-full">
                        <div className="flex items-center gap-2 justify-center text-green-400 text-sm font-medium">
                          <CheckCircle2 size={16} />
                          Chuyển đổi thành công!
                        </div>
                        
                        <audio ref={audioRef} src={audioUrl || ''} className="hidden" />
                        
                        <div className="grid grid-cols-2 gap-4">
                          <Button 
                            variant="outline" 
                            className="border-white/10 bg-white/5 text-white hover:bg-white/10 h-12"
                            onClick={() => downloadAudio('mp3')}
                          >
                            <Download size={18} className="mr-2" />
                            MP3
                          </Button>
                          <Button 
                            variant="outline" 
                            className="border-white/10 bg-white/5 text-white hover:bg-white/10 h-12"
                            onClick={() => downloadAudio('wav')}
                          >
                            <Download size={18} className="mr-2" />
                            WAV
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-black/20 border-t border-white/5 py-12 px-4">
        <div className="container mx-auto max-w-4xl text-center space-y-8">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-vietvoice-gold">VietVoice AI</h2>
            <p className="text-white/60 leading-relaxed max-w-2xl mx-auto italic">
              "VietVoice AI - Phổ cập công nghệ giọng nói AI chất lượng cao cho cộng đồng người Việt, hỗ trợ công việc và học tập tối ưu."
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            <a href="#" className="text-white/40 hover:text-vietvoice-gold transition-colors flex items-center gap-2 text-sm">
              <ChevronRight size={14} /> Zalo Group
            </a>
            <a href="#" className="text-white/40 hover:text-vietvoice-gold transition-colors flex items-center gap-2 text-sm">
              <ChevronRight size={14} /> Facebook Group
            </a>
            <a href="#" className="text-white/40 hover:text-vietvoice-gold transition-colors flex items-center gap-2 text-sm">
              <ChevronRight size={14} /> Youtube Channel
            </a>
          </div>

          <Separator className="bg-white/5" />

          <div className="text-white/30 text-xs tracking-widest uppercase">
            Phát triển bởi <span className="text-vietvoice-gold font-bold">Sherlock Quân</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
