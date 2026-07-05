
import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Play,
  Pause,
  Music,
  Settings2,
  Palette,
  X,
  SkipBack,
  SkipForward
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import MediaCenter from './components/MediaCenter';
import EditorLeftPanel from './components/EditorLeftPanel';
import EditorRightPanel from './components/EditorRightPanel';
import VisualizerPreview from './components/VisualizerPreview';
import HelpModal from './components/HelpModal';
import ExportModal from './components/ExportModal';
import { EditorState, ProjectAsset, AudioTrack } from './types';

// 비주얼 스타일별 프리셋 설정
// 범위: 폭(10-100), 속도(1-100), 민감도(20-200), 대역(16-256), 높이(10-200), 두께(1-10), 투명도(10-100)
const VISUAL_STYLE_PRESETS: Record<string, Partial<EditorState>> = {
  none: {
    spectrumPos: { x: 50, y: 50, centered: true },
    spectrumWidth: 55,
    spectrumSpeed: 50,
    spectrumSensitivity: 110,
    spectrumBands: 64,
    spectrumMaxHeight: 100,
    spectrumBarWidth: 3,
    spectrumBarGap: 3,
    spectrumThickness: 5,
    spectrumOpacity: 100
  },
  bars: {
    // 베이직 - 중앙선 기준 상하 대칭 파형, 유튜브 데드존을 피한 중앙하단
    spectrumPos: { x: 50, y: 72, centered: true },
    spectrumWidth: 70,
    spectrumSpeed: 50,
    spectrumSensitivity: 110,
    spectrumBands: 96,
    spectrumMaxHeight: 75,
    spectrumBarWidth: 2,
    spectrumBarGap: 4,
    spectrumThickness: 5,
    spectrumOpacity: 100
  }
};

const INITIAL_EDITOR_STATE: EditorState = {
  visualStyle: 'bars',
  filterType: 'original',
  filterStrength: 100,
  vignetteStrength: 70,
  overlayTypes: [],
  overlayStrength: 50,
  grainStrength: 18,
  vhsStrength: 20,
  lightStrength: 50,
  rgbStrength: 20,
  pulseStrength: 30,
  shakeStrength: 20,
  particleTypes: [],
  particleColor: '#ffffff',
  particleDensity: 20,
  particleOpacity: 50,
  particleSpeed: 205,
  particleSize: 118,
  effectColor: '#ffffff',
  secondaryColor: '#06b6d4',
  colorMode: 'solid',
  logoPos: { x: 5, y: 5 },
  logoSize: 150,
  removeLogoBg: false,
  logoBgThreshold: 90,
  customPalette: [],
  // bars 스타일 기본값 (유튜브 데드존을 피한 중앙하단)
  spectrumPos: { x: 50, y: 72, centered: true },
  spectrumWidth: 70,
  spectrumBarWidth: 2,
  spectrumBarGap: 4,
  spectrumSpeed: 50,        // 중간 (1-100)
  spectrumSensitivity: 110, // 중간 (20-200)
  spectrumBands: 96,
  spectrumMaxHeight: 75,    // 중간 (10-200)
  spectrumThickness: 5,
  spectrumOpacity: 100,
  // 하단 자막 기본값 (스펙트럼 아래, 데드존 위)
  subtitleText: '',
  subtitlePos: { x: 50, y: 86, centered: true },
  subtitleSize: 42,
  subtitleColor: '#ffffff'
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'project' | 'editor'>('project');
  const [projectAssets, setProjectAssets] = useState<ProjectAsset>({
    audioTracks: [],
    logo: null,
    background: null,
    backgroundType: 'image',
    repeatCount: 1,
    bitrate: '192kbps'
  });
  const [editorState, setEditorState] = useState<EditorState>(INITIAL_EDITOR_STATE);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [trackDurations, setTrackDurations] = useState<number[]>([]);

  // 모바일 패널 상태
  const [mobilePanel, setMobilePanel] = useState<'none' | 'left' | 'right'>('none');

  // 다크모드 및 도움말 모달 상태 (디폴트: 다크 테마)
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const audioSrc = useMemo(() => {
    const file = projectAssets.audioTracks[currentTrackIndex]?.file;
    if (file) {
      return URL.createObjectURL(file);
    }
    return undefined;
  }, [projectAssets.audioTracks, currentTrackIndex]);

  // 시간 포맷팅 함수
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // 각 트랙의 duration 계산
  useEffect(() => {
    const calculateDurations = async () => {
      const durations: number[] = [];
      for (const track of projectAssets.audioTracks) {
        const dur = await getAudioDuration(track.file);
        durations.push(dur);
      }
      setTrackDurations(durations);
    };

    if (projectAssets.audioTracks.length > 0) {
      calculateDurations();
    } else {
      setTrackDurations([]);
    }
  }, [projectAssets.audioTracks]);

  // 오디오 파일 길이 가져오기
  const getAudioDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.src = URL.createObjectURL(file);
      audio.onloadedmetadata = () => {
        resolve(audio.duration);
        URL.revokeObjectURL(audio.src);
      };
      audio.onerror = () => resolve(0);
    });
  };

  // 전체 플레이리스트 총 시간
  const totalPlaylistDuration = useMemo(() => {
    return trackDurations.reduce((sum, dur) => sum + dur, 0);
  }, [trackDurations]);

  // 현재 트랙 이전까지의 누적 시간
  const getPreviousTracksDuration = (trackIndex: number): number => {
    return trackDurations.slice(0, trackIndex).reduce((sum, dur) => sum + dur, 0);
  };

  // 전체 플레이리스트 기준 현재 시간
  const totalCurrentTime = useMemo(() => {
    return getPreviousTracksDuration(currentTrackIndex) + currentTime;
  }, [currentTrackIndex, currentTime, trackDurations]);

  // 트랙 인덱스가 범위를 벗어나면 조정
  useEffect(() => {
    if (currentTrackIndex >= projectAssets.audioTracks.length && projectAssets.audioTracks.length > 0) {
      setCurrentTrackIndex(projectAssets.audioTracks.length - 1);
    } else if (projectAssets.audioTracks.length === 0) {
      setCurrentTrackIndex(0);
    }
  }, [projectAssets.audioTracks.length]);

  // 이전/다음 트랙 이동
  const handlePrevTrack = () => {
    if (currentTrackIndex > 0) {
      setCurrentTrackIndex(prev => prev - 1);
    }
  };

  const handleNextTrack = () => {
    if (currentTrackIndex < projectAssets.audioTracks.length - 1) {
      setCurrentTrackIndex(prev => prev + 1);
    }
  };

  // 트랙 종료 시 자동으로 다음 트랙 재생
  const handleTrackEnded = () => {
    if (currentTrackIndex < projectAssets.audioTracks.length - 1) {
      setCurrentTrackIndex(prev => prev + 1);
      // 다음 트랙 자동 재생
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play().catch(() => {});
        }
      }, 100);
    } else {
      // 마지막 트랙이면 재생 중지
      setIsPlaying(false);
    }
  };

  // 프로그레스 바 클릭으로 시간 이동 (전체 플레이리스트 기준)
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (totalPlaylistDuration === 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const targetTime = percentage * totalPlaylistDuration;

    // 어느 트랙에 해당하는지 찾기
    let accumulatedTime = 0;
    for (let i = 0; i < trackDurations.length; i++) {
      if (targetTime < accumulatedTime + trackDurations[i]) {
        // 이 트랙으로 이동
        const timeInTrack = targetTime - accumulatedTime;
        if (i !== currentTrackIndex) {
          setCurrentTrackIndex(i);
          // 트랙 변경 후 시간 설정
          setTimeout(() => {
            if (audioRef.current) {
              audioRef.current.currentTime = timeInTrack;
              if (isPlaying) {
                audioRef.current.play().catch(() => {});
              }
            }
          }, 100);
        } else {
          if (audioRef.current) {
            audioRef.current.currentTime = timeInTrack;
          }
        }
        setCurrentTime(timeInTrack);
        return;
      }
      accumulatedTime += trackDurations[i];
    }
  };

  useEffect(() => {
    return () => {
      if (audioSrc) URL.revokeObjectURL(audioSrc);
    };
  }, [audioSrc]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
  }, [audioSrc]);

  const handleTogglePlay = () => {
    if (!audioRef.current || !audioSrc) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(err => {
          console.error("Playback failed:", err);
          setIsPlaying(false);
        });
    }
  };

  const updateEditor = (key: keyof EditorState, value: any) => {
    // 비주얼 스타일 변경 시 해당 스타일의 프리셋 적용
    if (key === 'visualStyle' && VISUAL_STYLE_PRESETS[value]) {
      setEditorState(prev => ({
        ...prev,
        visualStyle: value,
        ...VISUAL_STYLE_PRESETS[value]
      }));
    } else {
      setEditorState(prev => ({ ...prev, [key]: value }));
    }
  };

  const updateProject = (key: keyof ProjectAsset, value: any) => {
    setProjectAssets(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className={`flex h-screen h-[100dvh] overflow-hidden transition-colors duration-300 ${
      isDarkMode
        ? 'bg-zinc-950 text-zinc-100'
        : 'bg-white text-zinc-900'
    }`}>
      {/* 데스크톱 사이드바 */}
      <div className="hidden md:block h-full">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isDarkMode={isDarkMode}
          setIsDarkMode={setIsDarkMode}
          onHelpClick={() => setShowHelp(true)}
          onExportClick={() => setShowExport(true)}
        />
      </div>

      {activeTab === 'project' ? (
        <div className={`flex-1 overflow-y-auto transition-colors duration-300 ${
          isDarkMode ? 'bg-zinc-950' : 'bg-gray-50'
        }`}>
          <MediaCenter
            assets={projectAssets}
            updateAsset={updateProject}
            onEnterStudio={() => setActiveTab('editor')}
            isDarkMode={isDarkMode}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* 헤더 - 모던 다크 스타일 */}
          <header
            className={`h-12 md:h-14 flex items-center justify-between px-3 md:px-4 border-b z-20 transition-colors duration-300 ${
              isDarkMode
                ? 'border-zinc-800 bg-zinc-950/80 backdrop-blur-xl'
                : 'border-zinc-200 bg-white/80 backdrop-blur-xl'
            }`}
          >
            {/* 좌측: 모바일 효과 버튼 + 타이틀 */}
            <div className="flex items-center gap-2 md:gap-3">
              {/* 모바일: 효과 아이콘 버튼 */}
              <button
                onClick={() => setMobilePanel(mobilePanel === 'left' ? 'none' : 'left')}
                className={`md:hidden p-2 rounded-lg transition-all duration-200 ${
                  mobilePanel === 'left'
                    ? 'bg-indigo-600 text-white'
                    : isDarkMode
                      ? 'bg-zinc-800 text-zinc-300 hover:bg-indigo-600 hover:text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                <Settings2 className="w-5 h-5" />
              </button>
              {/* 로고 태그 */}
              <span className={`hidden sm:inline text-[10px] md:text-[11px] font-semibold tracking-widest px-2.5 py-1 rounded-md ${
                isDarkMode ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
              }`}
              >STUDIO</span>
              <div className={`hidden sm:block h-2 w-2 rounded-full animate-pulse ${isDarkMode ? 'bg-emerald-400' : 'bg-emerald-500'}`} />
              <span className={`text-xs md:text-sm font-semibold tracking-wide ${isDarkMode ? 'text-zinc-300' : 'text-zinc-600'}`}>Preview</span>
            </div>

            {/* 우측: 모바일 컬러 버튼 */}
            <button
              onClick={() => setMobilePanel(mobilePanel === 'right' ? 'none' : 'right')}
              className={`md:hidden p-2 rounded-lg transition-all duration-200 ${
                mobilePanel === 'right'
                  ? 'bg-cyan-500 text-white'
                  : isDarkMode
                    ? 'bg-zinc-800 text-zinc-300 hover:bg-cyan-500/20 hover:text-cyan-400'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-cyan-50 hover:text-cyan-600'
              }`}
            >
              <Palette className="w-5 h-5" />
            </button>
          </header>

          {/* 콘텐츠 영역 */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            {/* 데스크톱: 좌측 패널 */}
            <div className={`hidden md:block w-[320px] border-r overflow-y-auto custom-scrollbar transition-colors duration-300 ${
              isDarkMode
                ? 'bg-zinc-900/50 border-zinc-800'
                : 'bg-white border-zinc-200'
            }`}>
              <EditorLeftPanel state={editorState} updateState={updateEditor} isDarkMode={isDarkMode} />
            </div>

            {/* Hero Preview Section */}
            <main className={`flex-1 flex flex-col relative transition-colors duration-300 ${
              isDarkMode ? 'bg-zinc-950' : 'bg-zinc-100'
            }`}>
              {/* 프리뷰 영역 */}
              <div className="flex-1 p-2 md:p-3 flex flex-col gap-2 md:gap-3 overflow-hidden min-h-0">
                <div className={`w-full aspect-video max-h-full relative overflow-hidden rounded-xl group ${
                  isDarkMode
                    ? 'bg-black border border-zinc-800 shadow-2xl shadow-black/50'
                    : 'bg-zinc-100 border border-zinc-300 shadow-lg'
                }`}>
                <VisualizerPreview
                  state={editorState}
                  assets={{
                    audio: projectAssets.audioTracks[currentTrackIndex]?.file || null,
                    logo: projectAssets.logo,
                    background: projectAssets.background,
                    backgroundType: projectAssets.backgroundType
                  }}
                  audioRef={audioRef}
                  isPlaying={isPlaying}
                  updateState={updateEditor}
                  canvasRef={canvasRef}
                />
              </div>

              {/* Audio Deck - 모던 글래스모피즘 스타일 */}
              <div
                className={`h-16 md:h-20 rounded-xl flex items-center px-3 md:px-5 gap-2 md:gap-4 transition-colors duration-300 ${
                  isDarkMode
                    ? 'bg-zinc-900/80 backdrop-blur-xl border border-zinc-800 shadow-lg shadow-black/20'
                    : 'bg-white/80 backdrop-blur-xl border border-zinc-200 shadow-md'
                }`}
              >
                {/* 이전 트랙 버튼 */}
                <button
                  onClick={handlePrevTrack}
                  disabled={currentTrackIndex === 0 || projectAssets.audioTracks.length === 0}
                  className={`w-9 h-9 md:w-11 md:h-11 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200 disabled:opacity-30 ${
                    isDarkMode
                      ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
                  }`}
                >
                  <SkipBack className="w-4 h-4 md:w-5 md:h-5" />
                </button>

                {/* 재생/일시정지 버튼 */}
                <button
                  onClick={handleTogglePlay}
                  disabled={!audioSrc}
                  className={`w-12 h-12 md:w-14 md:h-14 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 disabled:opacity-30 ${
                    isPlaying
                      ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30'
                      : isDarkMode
                        ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30'
                        : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30'
                  }`}
                >
                  {isPlaying ? <Pause className="w-5 h-5 md:w-6 md:h-6 fill-current" /> : <Play className="w-5 h-5 md:w-6 md:h-6 fill-current ml-0.5" />}
                </button>

                {/* 다음 트랙 버튼 */}
                <button
                  onClick={handleNextTrack}
                  disabled={currentTrackIndex >= projectAssets.audioTracks.length - 1 || projectAssets.audioTracks.length === 0}
                  className={`w-9 h-9 md:w-11 md:h-11 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200 disabled:opacity-30 ${
                    isDarkMode
                      ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
                  }`}
                >
                  <SkipForward className="w-4 h-4 md:w-5 md:h-5" />
                </button>

                <div className="flex-1 flex flex-col gap-2 md:gap-3 min-w-0">
                  {/* 트랙 정보 */}
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Music className={`w-3 h-3 flex-shrink-0 ${isDarkMode ? 'text-cyan-400' : 'text-indigo-500'}`} />
                      <span className={`text-[10px] md:text-xs font-medium tracking-tight truncate ${isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}`}>
                        {projectAssets.audioTracks[currentTrackIndex]?.file?.name || 'No file selected'}
                      </span>
                    </div>
                    <span className={`text-[9px] md:text-[10px] font-medium tabular-nums tracking-tight flex-shrink-0 px-2 py-0.5 rounded-md ${
                      isDarkMode ? 'bg-indigo-600/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
                    }`}
                    >
                      {String(currentTrackIndex + 1).padStart(2, '0')}/{String(projectAssets.audioTracks.length || 0).padStart(2, '0')}
                    </span>
                  </div>

                  {/* 프로그레스 바 */}
                  <div
                    className={`relative h-2 md:h-2.5 rounded-full overflow-hidden cursor-pointer transition-colors ${
                      isDarkMode ? 'bg-zinc-800' : 'bg-zinc-200'
                    }`}
                    onClick={handleSeek}
                  >
                    {/* 트랙 구분선 */}
                    {trackDurations.map((_, idx) => {
                      if (idx === 0) return null;
                      const position = (getPreviousTracksDuration(idx) / totalPlaylistDuration) * 100;
                      return (
                        <div
                          key={idx}
                          className={`absolute top-0 bottom-0 w-px z-10 ${isDarkMode ? 'bg-zinc-600' : 'bg-zinc-400'}`}
                          style={{ left: `${position}%` }}
                        />
                      );
                    })}
                    {/* 진행 바 */}
                    <div
                      className="h-full rounded-full transition-all duration-150 bg-gradient-to-r from-indigo-600 to-cyan-500"
                      style={{ width: `${(totalCurrentTime / totalPlaylistDuration) * 100 || 0}%` }}
                    />
                  </div>

                  {/* 시간 표시 */}
                  <div className="flex justify-between items-center">
                    <span className={`text-[9px] md:text-[10px] font-medium tabular-nums ${
                      isDarkMode ? 'text-zinc-500' : 'text-zinc-500'
                    }`}>
                      {formatTime(totalCurrentTime)}
                    </span>
                    <span className={`text-[9px] md:text-[10px] font-medium tabular-nums ${
                      isDarkMode ? 'text-zinc-500' : 'text-zinc-500'
                    }`}>
                      {formatTime(totalPlaylistDuration)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

          </main>

            {/* 데스크톱: 우측 패널 */}
            <div className={`hidden md:block w-[320px] border-l overflow-y-auto custom-scrollbar transition-colors duration-300 ${
              isDarkMode
                ? 'bg-zinc-900/50 border-zinc-800'
                : 'bg-white border-zinc-200'
            }`}>
              <EditorRightPanel state={editorState} updateState={updateEditor} isDarkMode={isDarkMode} />
            </div>
          </div>

          {/* 모바일: 슬라이드 패널 */}
          {mobilePanel !== 'none' && (
            <div className="md:hidden fixed inset-0 z-50 flex">
              {/* 배경 오버레이 */}
              <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={() => setMobilePanel('none')}
              />

              {/* 패널 */}
              <div className={`relative w-[85%] max-w-[320px] h-full overflow-y-auto transition-colors duration-300 ${
                mobilePanel === 'right' ? 'ml-auto border-l' : 'border-r'
              } ${isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                {/* 패널 헤더 */}
                <div className={`sticky top-0 z-10 flex items-center justify-between p-4 border-b transition-colors duration-300 ${
                  isDarkMode ? 'bg-zinc-900/90 backdrop-blur-xl border-zinc-800' : 'bg-white/90 backdrop-blur-xl border-zinc-200'
                }`}>
                  <h2 className={`text-sm font-semibold tracking-wide ${
                    isDarkMode ? 'text-zinc-200' : 'text-zinc-800'
                  }`}>
                    {mobilePanel === 'left' ? 'Effects' : 'Colors'}
                  </h2>
                  <button
                    onClick={() => setMobilePanel('none')}
                    className={`p-2 rounded-lg transition-all duration-200 ${
                      isDarkMode ? 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-800'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* 패널 내용 */}
                {mobilePanel === 'left' ? (
                  <EditorLeftPanel state={editorState} updateState={updateEditor} isDarkMode={isDarkMode} />
                ) : (
                  <EditorRightPanel state={editorState} updateState={updateEditor} isDarkMode={isDarkMode} />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 모바일 하단 네비게이션 */}
      <div className={`md:hidden fixed bottom-0 left-0 right-0 h-16 border-t flex items-center justify-around z-40 transition-colors duration-300 ${
        isDarkMode
          ? 'bg-zinc-950/90 backdrop-blur-xl border-zinc-800'
          : 'bg-white/90 backdrop-blur-xl border-zinc-200'
      }`}>
        <button
          onClick={() => setActiveTab('project')}
          className={`flex flex-col items-center gap-1 px-5 py-2 rounded-lg transition-all duration-200 ${
            activeTab === 'project'
              ? isDarkMode
                ? 'bg-indigo-600/20 text-indigo-400'
                : 'bg-indigo-50 text-indigo-600'
              : isDarkMode
                ? 'text-zinc-500 hover:text-zinc-300'
                : 'text-zinc-400 hover:text-zinc-600'
          }`}
        >
          <Music className="w-5 h-5" />
          <span className="text-[10px] font-medium">Project</span>
        </button>
        <button
          onClick={() => setActiveTab('editor')}
          className={`flex flex-col items-center gap-1 px-5 py-2 rounded-lg transition-all duration-200 ${
            activeTab === 'editor'
              ? isDarkMode
                ? 'bg-cyan-500/20 text-cyan-400'
                : 'bg-cyan-50 text-cyan-600'
              : isDarkMode
                ? 'text-zinc-500 hover:text-zinc-300'
                : 'text-zinc-400 hover:text-zinc-600'
          }`}
        >
          <Settings2 className="w-5 h-5" />
          <span className="text-[10px] font-medium">Studio</span>
        </button>
      </div>

      <audio
        ref={audioRef}
        onTimeUpdate={() => audioRef.current && setCurrentTime(audioRef.current.currentTime)}
        onLoadedMetadata={() => audioRef.current && setDuration(audioRef.current.duration)}
        onEnded={handleTrackEnded}
        src={audioSrc}
      />

      {/* 도움말 모달 */}
      <HelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        isDarkMode={isDarkMode}
      />

      {/* 내보내기 모달 */}
      <ExportModal
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        isDarkMode={isDarkMode}
        canvasRef={canvasRef}
        audioRef={audioRef}
        audioFile={projectAssets.audioTracks[currentTrackIndex]?.file || null}
        duration={duration}
        repeatCount={projectAssets.repeatCount}
        audioBitrate={projectAssets.bitrate}
      />
    </div>
  );
};

export default App;
