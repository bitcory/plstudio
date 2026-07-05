
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { EditorState, ColorMode } from '../types';
import { DEFAULT_COLORS } from '../constants';

const COLOR_MODES: { id: ColorMode; label: string }[] = [
  { id: 'solid', label: '단색' },
  { id: 'gradient', label: '그라디언트' },
  { id: 'rainbow', label: '레인보우' },
];

interface EditorRightPanelProps {
  state: EditorState;
  updateState: (key: keyof EditorState, value: any) => void;
  isDarkMode?: boolean;
}

// 접을 수 있는 섹션 컴포넌트 - 모던 다크 글래스모피즘 스타일
const CollapsibleSection: React.FC<{
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  isDarkMode?: boolean;
}> = ({ title, isOpen, onToggle, children, isDarkMode = true }) => (
  <section className="rounded-lg overflow-hidden bg-zinc-900/80 border border-zinc-800">
    <button
      onClick={onToggle}
      className={`w-full flex items-center justify-between px-4 py-3 transition-colors ${
        isOpen
          ? 'bg-cyan-600/20'
          : 'bg-zinc-800/50 hover:bg-zinc-800'
      }`}
    >
      <h3 className={`text-base font-semibold tracking-wide ${
        isOpen ? 'text-cyan-300' : 'text-zinc-300'
      }`}>{title}</h3>
      <ChevronDown
        className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} text-zinc-500`}
      />
    </button>
    <div className={`overflow-hidden transition-all duration-200 ${isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
      <div className="p-4 space-y-4">
        {children}
      </div>
    </div>
  </section>
);

// 픽셀 좌표 입력 필드: 숫자 입력 후 Enter로 반영 (스피너 없음)
const PixelInput: React.FC<{
  value: number;
  max: number;
  onCommit: (px: number) => void;
}> = ({ value, max, onCommit }) => {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (el?: HTMLInputElement) => {
    if (draft !== null && draft !== '') {
      const n = Number(draft);
      if (!Number.isNaN(n)) onCommit(Math.max(0, Math.min(max, Math.round(n))));
    }
    setDraft(null);
    el?.blur();
  };

  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        value={draft ?? String(value)}
        onFocus={() => setDraft(String(value))}
        onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ''))}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(e.currentTarget); }}
        onBlur={() => commit()}
        className="w-14 text-right text-sm font-medium text-indigo-400 bg-zinc-800/60 border border-zinc-700 rounded px-1.5 py-0.5 focus:outline-none focus:border-indigo-500"
      />
      <span className="text-xs font-medium text-zinc-500">px</span>
    </div>
  );
};

const EditorRightPanel: React.FC<EditorRightPanelProps> = ({ state, updateState, isDarkMode = true }) => {
  // 각 섹션의 열림/닫힘 상태 (디폴트: 모두 닫힘)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    logo: false,
    spectrum: false,
    subtitle: false,
    colorMode: false,
    mainColor: false,
    subColor: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto">
      {/* 채널 로고 배치 섹션 */}
      <CollapsibleSection
        title="채널 로고 배치"
        isOpen={openSections.logo}
        onToggle={() => toggleSection('logo')}
        isDarkMode={isDarkMode}
      >
        <div className="space-y-4">
          {/* X/Y 위치 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-zinc-400 whitespace-nowrap">X 위치</label>
                <PixelInput
                  value={Math.round((state.logoPos.x / 100) * 1920)}
                  max={1920}
                  onCommit={(px) => updateState('logoPos', { ...state.logoPos, x: (px / 1920) * 100 })}
                />
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(state.logoPos.x)}
                onChange={(e) => updateState('logoPos', { ...state.logoPos, x: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-zinc-400 whitespace-nowrap">Y 위치</label>
                <PixelInput
                  value={Math.round((state.logoPos.y / 100) * 1080)}
                  max={1080}
                  onCommit={(px) => updateState('logoPos', { ...state.logoPos, y: (px / 1080) * 100 })}
                />
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(state.logoPos.y)}
                onChange={(e) => updateState('logoPos', { ...state.logoPos, y: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>

          {/* 로고 크기 */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm font-medium text-zinc-400">로고 크기</label>
              <span className="text-sm font-medium text-indigo-400">{Math.round(state.logoSize)}PX</span>
            </div>
            <input
              type="range"
              min="30"
              max="500"
              value={Math.round(state.logoSize)}
              onChange={(e) => updateState('logoSize', Number(e.target.value))}
              className="w-full"
            />
          </div>

          {/* 로고 배경 제거 체크박스 */}
          <div className="flex items-center justify-between py-3 border-t border-zinc-800">
            <label className="text-sm font-medium text-zinc-400">로고 배경 제거</label>
            <button
              onClick={() => updateState('removeLogoBg', !state.removeLogoBg)}
              className={`w-6 h-6 rounded border border-zinc-700 flex items-center justify-center transition-all ${
                state.removeLogoBg
                  ? 'bg-indigo-500'
                  : 'bg-zinc-800'
              }`}
            >
              {state.removeLogoBg && (
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>

          {/* 제거 오차 - 배경 제거가 활성화된 경우에만 표시 */}
          {state.removeLogoBg && (
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">제거 오차</label>
                <span className="text-sm font-medium text-indigo-400">{Math.round(state.logoBgThreshold)}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="100"
                value={Math.round(state.logoBgThreshold)}
                onChange={(e) => updateState('logoBgThreshold', Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}
        </div>
      </CollapsibleSection>

      {/* 스펙트럼 배치 및 크기 섹션 - 스타일이 none이 아닐 때만 표시 */}
      {state.visualStyle !== 'none' && (
        <CollapsibleSection
          title="스펙트럼 배치 및 크기"
          isOpen={openSections.spectrum}
          onToggle={() => toggleSection('spectrum')}
          isDarkMode={isDarkMode}
        >
          <div className="space-y-4">
            {/* 정중앙 정렬 체크박스 */}
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-zinc-400">정중앙 정렬</label>
              <button
                onClick={() => updateState('spectrumPos', {
                  ...state.spectrumPos,
                  centered: !state.spectrumPos.centered,
                  x: !state.spectrumPos.centered ? 50 : state.spectrumPos.x,
                  y: state.spectrumPos.y
                })}
                className={`w-6 h-6 rounded border border-zinc-700 flex items-center justify-center transition-all ${
                  state.spectrumPos.centered
                    ? 'bg-indigo-500'
                    : 'bg-zinc-800'
                }`}
              >
                {state.spectrumPos.centered && (
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            </div>

            {/* X/Y 위치 */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-zinc-400 whitespace-nowrap">X 위치</label>
                  <span className="text-sm font-medium text-indigo-400">{Math.round(state.spectrumPos.x)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(state.spectrumPos.x)}
                  onChange={(e) => updateState('spectrumPos', { ...state.spectrumPos, x: Number(e.target.value), centered: false })}
                  disabled={state.spectrumPos.centered}
                  className="w-full disabled:opacity-50"
                />
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-zinc-400 whitespace-nowrap">Y 위치</label>
                  <span className="text-sm font-medium text-indigo-400">{Math.round(state.spectrumPos.y)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(state.spectrumPos.y)}
                  onChange={(e) => updateState('spectrumPos', { ...state.spectrumPos, y: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>

            {/* 전체 폭 */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">전체 폭 (WIDTH)</label>
                <span className="text-sm font-medium text-indigo-400">{Math.round(state.spectrumWidth)}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={Math.round(state.spectrumWidth)}
                onChange={(e) => updateState('spectrumWidth', Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* 반응 속도 */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">반응 속도</label>
                <span className="text-sm font-medium text-indigo-400">{state.spectrumSpeed}</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                value={state.spectrumSpeed}
                onChange={(e) => updateState('spectrumSpeed', Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* 반응 민감도 */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">반응 민감도</label>
                <span className="text-sm font-medium text-indigo-400">{state.spectrumSensitivity}</span>
              </div>
              <input
                type="range"
                min="20"
                max="200"
                value={state.spectrumSensitivity}
                onChange={(e) => updateState('spectrumSensitivity', Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* 주파수 대역 */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">주파수 대역</label>
                <span className="text-sm font-medium text-indigo-400">{state.spectrumBands}</span>
              </div>
              <input
                type="range"
                min="16"
                max="256"
                value={state.spectrumBands}
                onChange={(e) => updateState('spectrumBands', Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* 최대 높이 */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">최대 높이</label>
                <span className="text-sm font-medium text-indigo-400">{state.spectrumMaxHeight}</span>
              </div>
              <input
                type="range"
                min="10"
                max="200"
                value={state.spectrumMaxHeight}
                onChange={(e) => updateState('spectrumMaxHeight', Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* 막대 너비 */}
            {state.visualStyle === 'bars' && (
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-zinc-400">막대 너비</label>
                  <span className="text-sm font-medium text-indigo-400">{state.spectrumBarWidth}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={state.spectrumBarWidth}
                  onChange={(e) => updateState('spectrumBarWidth', Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {/* 막대 간격 */}
            {state.visualStyle === 'bars' && (
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-medium text-zinc-400">막대 간격</label>
                  <span className="text-sm font-medium text-indigo-400">{state.spectrumBarGap}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={state.spectrumBarGap}
                  onChange={(e) => updateState('spectrumBarGap', Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {/* 투명도 */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium text-zinc-400">투명도</label>
                <span className="text-sm font-medium text-indigo-400">{state.spectrumOpacity}</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={state.spectrumOpacity}
                onChange={(e) => updateState('spectrumOpacity', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </CollapsibleSection>
      )}

      {/* 하단 자막 섹션 */}
      <CollapsibleSection
        title="하단 자막"
        isOpen={openSections.subtitle}
        onToggle={() => toggleSection('subtitle')}
        isDarkMode={isDarkMode}
      >
        <div className="space-y-4">
          {/* 자막 텍스트 */}
          <div>
            <label className="text-sm font-medium text-zinc-400 mb-2 block">자막 텍스트 (여러 줄 가능)</label>
            <textarea
              value={state.subtitleText}
              onChange={(e) => updateState('subtitleText', e.target.value)}
              placeholder="예: 우리의 여름 · Chill Playlist"
              rows={2}
              className="w-full text-sm text-zinc-100 bg-zinc-800/60 border border-zinc-700 rounded-lg px-3 py-2 resize-none focus:outline-none focus:border-indigo-500 placeholder:text-zinc-600"
            />
          </div>

          {/* 정중앙 정렬 */}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-400">정중앙 정렬</label>
            <button
              onClick={() => updateState('subtitlePos', {
                ...state.subtitlePos,
                centered: !state.subtitlePos.centered,
                x: !state.subtitlePos.centered ? 50 : state.subtitlePos.x,
              })}
              className={`w-6 h-6 rounded border border-zinc-700 flex items-center justify-center transition-all ${
                state.subtitlePos.centered ? 'bg-indigo-500' : 'bg-zinc-800'
              }`}
            >
              {state.subtitlePos.centered && (
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>

          {/* X/Y 위치 (px) */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-zinc-400 whitespace-nowrap">X 위치</label>
              <PixelInput
                value={Math.round((state.subtitlePos.x / 100) * 1920)}
                max={1920}
                onCommit={(px) => updateState('subtitlePos', { ...state.subtitlePos, x: (px / 1920) * 100, centered: false })}
              />
            </div>
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-zinc-400 whitespace-nowrap">Y 위치</label>
              <PixelInput
                value={Math.round((state.subtitlePos.y / 100) * 1080)}
                max={1080}
                onCommit={(px) => updateState('subtitlePos', { ...state.subtitlePos, y: (px / 1080) * 100 })}
              />
            </div>
          </div>

          {/* 글자 크기 */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm font-medium text-zinc-400">글자 크기</label>
              <span className="text-sm font-medium text-indigo-400">{state.subtitleSize}PX</span>
            </div>
            <input
              type="range"
              min="16"
              max="120"
              value={state.subtitleSize}
              onChange={(e) => updateState('subtitleSize', Number(e.target.value))}
              className="w-full"
            />
          </div>

          {/* 글자 색상 */}
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-400">글자 색상</label>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-indigo-400 tabular-nums">{state.subtitleColor.toUpperCase()}</span>
              <input
                type="color"
                value={state.subtitleColor}
                onChange={(e) => updateState('subtitleColor', e.target.value)}
                className="w-8 h-8 rounded cursor-pointer bg-transparent border border-zinc-700"
              />
            </div>
          </div>
        </div>
      </CollapsibleSection>

      {/* 컬러 모드 섹션 */}
      <CollapsibleSection
        title="컬러 모드"
        isOpen={openSections.colorMode}
        onToggle={() => toggleSection('colorMode')}
        isDarkMode={isDarkMode}
      >
        <div className="flex gap-3">
          {COLOR_MODES.map((mode) => (
            <button
              key={mode.id}
              onClick={() => updateState('colorMode', mode.id)}
              className={`flex-1 py-3 rounded-lg text-sm font-semibold transition-all ${
                state.colorMode === mode.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* 메인 컬러 섹션 */}
      <CollapsibleSection
        title={state.colorMode === 'rainbow' ? '브랜드 컬러' : '메인 컬러'}
        isOpen={openSections.mainColor}
        onToggle={() => toggleSection('mainColor')}
        isDarkMode={isDarkMode}
      >
        <div className="grid grid-cols-4 gap-3">
          {DEFAULT_COLORS.slice(0, 16).map(color => (
            <button
              key={color}
              onClick={() => updateState('effectColor', color)}
              className={`w-full aspect-square rounded-lg transition-all hover:scale-105 ${
                state.effectColor === color ? 'ring-2 ring-indigo-500' : ''
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <div className="rounded-lg p-4 flex items-center justify-between bg-zinc-800/60 border border-zinc-700">
          <span className="text-sm font-semibold uppercase tracking-wide text-zinc-400">HEX</span>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tabular-nums tracking-tight uppercase text-zinc-300">{state.effectColor}</span>
            <input
              type="color"
              value={state.effectColor}
              onChange={(e) => updateState('effectColor', e.target.value)}
              className="w-8 h-8 rounded cursor-pointer"
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* 서브 컬러 섹션 - 그라디언트 모드일 때만 표시 */}
      {state.colorMode === 'gradient' && (
        <CollapsibleSection
          title="서브 컬러"
          isOpen={openSections.subColor}
          onToggle={() => toggleSection('subColor')}
          isDarkMode={isDarkMode}
        >
          <div className="grid grid-cols-4 gap-3">
            {DEFAULT_COLORS.slice(0, 16).map(color => (
              <button
                key={`sec-${color}`}
                onClick={() => updateState('secondaryColor', color)}
                className={`w-full aspect-square rounded-lg transition-all hover:scale-105 ${
                  state.secondaryColor === color ? 'ring-2 ring-indigo-500' : ''
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <div className="rounded-lg p-4 flex items-center justify-between bg-zinc-800/60 border border-zinc-700">
            <span className="text-sm font-semibold uppercase tracking-wide text-zinc-400">HEX</span>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold tabular-nums tracking-tight uppercase text-zinc-300">{state.secondaryColor}</span>
              <input
                type="color"
                value={state.secondaryColor}
                onChange={(e) => updateState('secondaryColor', e.target.value)}
                className="w-8 h-8 rounded cursor-pointer"
              />
            </div>
          </div>
        </CollapsibleSection>
      )}
    </div>
  );
};

export default EditorRightPanel;
