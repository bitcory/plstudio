
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { EditorState, ParticleType, OverlayType } from '../types';

// 오버레이 효과 렌더링 함수들
const drawGrainOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number, strength: number) => {
  const intensity = strength / 100;

  ctx.save();
  // 노이즈 패턴 그리기
  const noiseCount = Math.floor(5000 * intensity);
  for (let i = 0; i < noiseCount; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const gray = Math.random() > 0.5 ? 255 : 0;
    const alpha = Math.random() * 0.25 * intensity + 0.05 * intensity;
    ctx.fillStyle = `rgba(${gray}, ${gray}, ${gray}, ${alpha})`;
    ctx.fillRect(x, y, Math.random() * 2 + 1, Math.random() * 2 + 1);
  }
  ctx.restore();
};

const drawVHSOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number, strength: number, time: number) => {
  const intensity = strength / 100;

  // 스캔라인 (고정)
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.2 * intensity})`;
  for (let y = 0; y < height; y += 2) {
    ctx.fillRect(0, y, width, 1);
  }
  ctx.restore();

  // 색수차 (좌우 흔들림만)
  ctx.save();
  const shift = Math.sin(time * 3) * 4 * intensity;
  ctx.globalAlpha = 0.35 * intensity;
  ctx.fillStyle = 'rgba(255, 0, 0, 0.15)';
  ctx.fillRect(shift + 3 * intensity, 0, width, height);
  ctx.fillStyle = 'rgba(0, 255, 255, 0.15)';
  ctx.fillRect(-shift - 3 * intensity, 0, width, height);
  ctx.restore();

  // 랜덤 글리치 블록 (고정 위치에 깜빡임)
  if (Math.random() < 0.4 * intensity) {
    ctx.save();
    const blockX = Math.random() * width * 0.8;
    const blockY = Math.random() * height;
    const blockW = 60 + Math.random() * 120;
    const blockH = 5 + Math.random() * 15;
    ctx.globalAlpha = 0.5 * intensity;
    ctx.fillStyle = `rgba(${Math.random() * 255}, ${Math.random() * 255}, ${Math.random() * 255}, 0.35)`;
    ctx.fillRect(blockX, blockY, blockW, blockH);
    ctx.restore();
  }

  // 랜덤 노이즈 라인 (고정 위치)
  ctx.save();
  ctx.globalAlpha = 0.25 * intensity;
  for (let i = 0; i < 5 * intensity; i++) {
    const lineY = (Math.sin(i * 123.456) * 0.5 + 0.5) * height; // 고정 위치
    ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.random() * 0.2})`;
    ctx.fillRect(0, lineY, width, 1);
  }
  ctx.restore();
};

const drawLightLeakOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number, strength: number, time: number) => {
  const intensity = strength / 100;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.7 * intensity;

  // 움직이는 빛 누출 효과 - 더 강하게
  const x = (Math.sin(time * 0.5) + 1) * width * 0.4;
  const y = (Math.cos(time * 0.3) + 1) * height * 0.3;

  const gradient = ctx.createRadialGradient(x, y, 0, x, y, width * 0.6);
  gradient.addColorStop(0, `rgba(255, 180, 80, ${0.9 * intensity})`);
  gradient.addColorStop(0.3, `rgba(255, 120, 50, ${0.5 * intensity})`);
  gradient.addColorStop(0.6, `rgba(255, 60, 60, ${0.2 * intensity})`);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // 두 번째 빛 소스 (반대편)
  const x2 = width - x * 0.5;
  const y2 = height - y * 0.3;
  const gradient2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, width * 0.5);
  gradient2.addColorStop(0, `rgba(80, 180, 255, ${0.8 * intensity})`);
  gradient2.addColorStop(0.3, `rgba(150, 80, 255, ${0.4 * intensity})`);
  gradient2.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = gradient2;
  ctx.fillRect(0, 0, width, height);

  // 모서리 빛 효과
  ctx.globalAlpha = 0.5 * intensity;
  const cornerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.4);
  cornerGrad.addColorStop(0, `rgba(255, 200, 150, ${0.6 * intensity})`);
  cornerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = cornerGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
};

const drawRGBShiftOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number, strength: number, time: number) => {
  const intensity = strength / 100;
  const shift = Math.sin(time * 2) * 8 * intensity + 5 * intensity;

  ctx.save();

  // RGB 분리 효과 - 더 잘 보이도록
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.35 * intensity;

  // 빨간색 레이어 (오른쪽으로)
  ctx.fillStyle = `rgba(255, 0, 50, 0.4)`;
  ctx.fillRect(shift, 0, width, height);

  // 파란색/청록 레이어 (왼쪽으로)
  ctx.fillStyle = `rgba(0, 200, 255, 0.4)`;
  ctx.fillRect(-shift, 0, width, height);

  ctx.restore();

  // 수평 색상 줄무늬 효과
  ctx.save();
  ctx.globalAlpha = 0.2 * intensity;
  const stripeCount = 8;
  for (let i = 0; i < stripeCount; i++) {
    const lineY = ((time * 80 + i * height / stripeCount) % height);
    const hue = (i * 45 + time * 50) % 360;
    ctx.fillStyle = `hsla(${hue}, 100%, 50%, 0.4)`;
    ctx.fillRect(0, lineY, width, 3);
  }
  ctx.restore();

  // 테두리 RGB 효과
  ctx.save();
  ctx.globalAlpha = 0.4 * intensity;
  ctx.strokeStyle = 'rgba(255, 0, 100, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(shift, shift, width - shift * 2, height - shift * 2);
  ctx.strokeStyle = 'rgba(0, 255, 200, 0.5)';
  ctx.strokeRect(-shift + 2, -shift + 2, width + shift * 2 - 4, height + shift * 2 - 4);
  ctx.restore();
};

const drawPulseOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number, strength: number, audioLevel: number, time: number = 0) => {
  const intensity = strength / 100;
  // 오디오가 없을 때도 기본 펄스 효과 제공
  const basePulse = Math.sin(time * 3) * 0.4 + 0.6;
  const pulse = audioLevel > 0.1 ? audioLevel * intensity * 1.5 : basePulse * intensity * 0.6;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = pulse * 0.5;

  // 중앙에서 퍼지는 펄스
  const gradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, width * 0.7);
  gradient.addColorStop(0, `rgba(255, 255, 255, ${0.6 * intensity})`);
  gradient.addColorStop(0.3, `rgba(255, 255, 255, ${0.3 * intensity})`);
  gradient.addColorStop(0.6, `rgba(255, 255, 255, ${0.1 * intensity})`);
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // 테두리 글로우
  ctx.globalAlpha = pulse * 0.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 8 + pulse * 30;
  ctx.strokeRect(0, 0, width, height);

  // 비트에 맞춘 플래시 효과
  if (audioLevel > 0.6) {
    ctx.globalAlpha = (audioLevel - 0.6) * intensity * 0.8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
};

// 색상 밝기 조절 헬퍼 함수
const adjustColorBrightness = (hex: string, factor: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  const newR = Math.min(255, Math.round(r * factor));
  const newG = Math.min(255, Math.round(g * factor));
  const newB = Math.min(255, Math.round(b * factor));

  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
};

// 스펙트럼 막대 렌더링: 베이스라인 위 라운드 막대, 무음 대역은 점으로 표시
const drawSpectrumBars = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: EditorState,
  values: number[],
  time: number
) => {
  const barsCount = values.length;
  if (barsCount === 0) return;

  const visualWidth = (width * state.spectrumWidth) / 100;
  const baseY = (height * state.spectrumPos.y) / 100;
  const startX = state.spectrumPos.centered
    ? (width - visualWidth) / 2
    : (width * state.spectrumPos.x) / 100 - visualWidth / 2;

  const slot = visualWidth / barsCount;
  const widthRatio = state.spectrumBarWidth / (state.spectrumBarWidth + state.spectrumBarGap);
  const barW = Math.max(2, slot * widthRatio);
  const maxH = height * (state.spectrumMaxHeight / 100) * 0.35;
  const sensitivity = state.spectrumSensitivity / 100;

  ctx.save();
  ctx.lineCap = 'round';

  // 부드러운 글로우 (디자인 포인트)
  ctx.shadowBlur = Math.max(4, barW * 2.5);

  for (let i = 0; i < barsCount; i++) {
    const barH = Math.max(barW, (values[i] / 255) * maxH * sensitivity);
    const x = startX + i * slot + (slot - barW) / 2;

    // 양 끝을 부드럽게 페이드아웃하는 엔벨로프 (오디오그램 느낌)
    const t = barsCount > 1 ? i / (barsCount - 1) : 0.5;
    const edge = Math.min(1, Math.min(t, 1 - t) / 0.14);
    ctx.globalAlpha = (state.spectrumOpacity / 100) * (0.35 + 0.65 * edge);

    if (state.colorMode === 'rainbow') {
      const hue = (i / barsCount) * 360 - time * 50;
      ctx.fillStyle = `hsl(${((hue % 360) + 360) % 360}, 85%, 55%)`;
    } else if (state.colorMode === 'gradient') {
      const r1 = parseInt(state.effectColor.slice(1, 3), 16);
      const g1 = parseInt(state.effectColor.slice(3, 5), 16);
      const b1 = parseInt(state.effectColor.slice(5, 7), 16);
      const r2 = parseInt(state.secondaryColor.slice(1, 3), 16);
      const g2 = parseInt(state.secondaryColor.slice(3, 5), 16);
      const b2 = parseInt(state.secondaryColor.slice(5, 7), 16);
      ctx.fillStyle = `rgb(${Math.round(r1 + (r2 - r1) * t)}, ${Math.round(g1 + (g2 - g1) * t)}, ${Math.round(b1 + (b2 - b1) * t)})`;
    } else {
      ctx.fillStyle = state.effectColor;
    }
    ctx.shadowColor = ctx.fillStyle as string;

    ctx.beginPath();
    ctx.roundRect(x, baseY - barH / 2, barW, barH, barW / 2);
    ctx.fill();
  }

  ctx.restore();
};

// 하단 자막(캡션) 렌더링 — 여러 줄(\n) 지원, 가독성용 그림자
const drawSubtitle = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: EditorState
) => {
  const text = (state.subtitleText || '').trim();
  if (!text) return;

  const x = state.subtitlePos.centered ? width / 2 : (width * state.subtitlePos.x) / 100;
  const y = (height * state.subtitlePos.y) / 100;

  ctx.save();
  ctx.font = `600 ${state.subtitleSize}px Inter, "GowunDodum", sans-serif`;
  ctx.textAlign = state.subtitlePos.centered ? 'center' : 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = Math.max(4, state.subtitleSize * 0.18);
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = state.subtitleColor;

  const lines = text.split('\n');
  const lineHeight = state.subtitleSize * 1.28;
  const totalH = (lines.length - 1) * lineHeight;
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y - totalH / 2 + i * lineHeight);
  });

  ctx.restore();
};

// 파티클 인터페이스
interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
  rotation: number;
  rotationSpeed: number;
  life: number;
  maxLife: number;
  type: ParticleType;
  color: string;
  // 특수 효과용 추가 속성
  twinkle?: number;
  shape?: 'circle' | 'triangle' | 'square' | 'diamond';
}

// 파티클 생성 함수
const createParticle = (
  type: ParticleType,
  width: number,
  height: number,
  color: string,
  sizeMultiplier: number = 1
): Particle => {
  const baseSize = (Math.random() * 8 + 4) * sizeMultiplier;

  const base: Particle = {
    x: Math.random() * width,
    y: Math.random() * height,
    size: baseSize,
    speedX: 0,
    speedY: 0,
    opacity: Math.random() * 0.5 + 0.3,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.02,
    life: 0,
    maxLife: Math.random() * 200 + 100,
    type,
    color,
  };

  switch (type) {
    case 'bubbles':
      return {
        ...base,
        y: height + baseSize,
        speedY: -(Math.random() * 1.5 + 0.5),
        speedX: (Math.random() - 0.5) * 0.5,
        size: baseSize * 1.5,
        opacity: Math.random() * 0.3 + 0.1,
      };
    case 'sparkles':
      return {
        ...base,
        twinkle: Math.random() * Math.PI * 2,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
      };
    case 'neon':
      return {
        ...base,
        shape: ['circle', 'triangle', 'square', 'diamond'][Math.floor(Math.random() * 4)] as any,
        speedX: (Math.random() - 0.5) * 1,
        speedY: (Math.random() - 0.5) * 1,
        size: baseSize * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.05,
      };
    case 'hearts':
      return {
        ...base,
        y: height + baseSize,
        speedY: -(Math.random() * 1 + 0.3),
        speedX: (Math.random() - 0.5) * 0.8,
        rotationSpeed: (Math.random() - 0.5) * 0.03,
      };
    case 'embers':
      return {
        ...base,
        y: height + baseSize,
        speedY: -(Math.random() * 2 + 1),
        speedX: (Math.random() - 0.5) * 1.5,
        size: baseSize * 0.7,
        // effectColor 사용 (밝기 변형)
        color: Math.random() > 0.5 ? color : adjustColorBrightness(color, 1.3),
      };
    case 'snow':
      return {
        ...base,
        y: -baseSize,
        speedY: Math.random() * 1 + 0.5,
        speedX: (Math.random() - 0.5) * 0.5,
        // effectColor 사용
        color: color,
        opacity: Math.random() * 0.6 + 0.4,
      };
    default:
      return base;
  }
};

// 파티클 그리기 함수
const drawParticle = (ctx: CanvasRenderingContext2D, p: Particle) => {
  ctx.save();
  ctx.globalAlpha = p.opacity;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  switch (p.type) {
    case 'bubbles':
      // 물방울 - 원형 + 하이라이트
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 하이라이트
      ctx.beginPath();
      ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fill();
      break;

    case 'sparkles':
      // 반짝임 - 4방향 별
      const twinkleScale = 0.5 + Math.sin(p.twinkle || 0) * 0.5;
      ctx.fillStyle = p.color;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * twinkleScale, p.size * 0.15 * twinkleScale, (Math.PI / 2) * i, 0, Math.PI * 2);
        ctx.fill();
      }
      // 중앙 원
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.3 * twinkleScale, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      break;

    case 'neon':
      // 네온 도형
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;

      if (p.shape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.866, p.size * 0.5);
        ctx.lineTo(-p.size * 0.866, p.size * 0.5);
        ctx.closePath();
        ctx.stroke();
      } else if (p.shape === 'square') {
        ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size, 0);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;

    case 'hearts':
      // 하트 모양
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const s = p.size * 0.5;
      ctx.moveTo(0, s * 0.3);
      ctx.bezierCurveTo(-s, -s * 0.5, -s * 2, s * 0.5, 0, s * 1.5);
      ctx.bezierCurveTo(s * 2, s * 0.5, s, -s * 0.5, 0, s * 0.3);
      ctx.fill();
      break;

    case 'embers':
      // 불티 - 작은 원 + 글로우
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      // 꼬리 효과
      ctx.globalAlpha = p.opacity * 0.3;
      ctx.beginPath();
      ctx.arc(0, p.size * 2, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'snow':
      // 눈 - 6방향 결정
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -p.size);
        ctx.stroke();
        // 작은 가지
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.5);
        ctx.lineTo(p.size * 0.3, -p.size * 0.7);
        ctx.moveTo(0, -p.size * 0.5);
        ctx.lineTo(-p.size * 0.3, -p.size * 0.7);
        ctx.stroke();
        ctx.restore();
      }
      // 중앙 점
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
};

// 파티클 업데이트 함수
const updateParticle = (p: Particle, width: number, height: number, speedMultiplier: number): boolean => {
  p.x += p.speedX * speedMultiplier;
  p.y += p.speedY * speedMultiplier;
  p.rotation += p.rotationSpeed * speedMultiplier;
  p.life++;

  // 반짝임 업데이트
  if (p.twinkle !== undefined) {
    p.twinkle += 0.15 * speedMultiplier;
  }

  // 범위 체크
  if (p.type === 'bubbles' || p.type === 'hearts' || p.type === 'embers') {
    if (p.y < -p.size * 2) return false;
  } else if (p.type === 'snow') {
    if (p.y > height + p.size * 2) return false;
  } else {
    // sparkles, neon - 화면 경계 반사
    if (p.x < 0 || p.x > width) p.speedX *= -1;
    if (p.y < 0 || p.y > height) p.speedY *= -1;
    p.x = Math.max(0, Math.min(width, p.x));
    p.y = Math.max(0, Math.min(height, p.y));
  }

  // 수명 체크
  if (p.life > p.maxLife) {
    p.opacity -= 0.02;
    if (p.opacity <= 0) return false;
  }

  return true;
};

interface VisualizerPreviewProps {
  state: EditorState;
  assets: {
    audio: File | null;
    logo: string | null;
    background: string | null;
    backgroundType: 'image' | 'video';
  };
  audioRef: React.RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  updateState: (key: keyof EditorState, value: any) => void;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

const VisualizerPreview: React.FC<VisualizerPreviewProps> = ({ state, assets, audioRef, isPlaying, updateState, canvasRef: externalCanvasRef }) => {
  const internalCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = externalCanvasRef || internalCanvasRef;
  const containerRef = useRef<HTMLDivElement>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [dataArray, setDataArray] = useState<Uint8Array | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  
  const bgImageRef = useRef<HTMLImageElement | null>(null);
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const [bgVideoLoaded, setBgVideoLoaded] = useState(false); // 배경 영상 로드 상태
  const logoImageRef = useRef<HTMLImageElement | null>(null);
  const processedLogoRef = useRef<HTMLCanvasElement | null>(null); // 배경 제거된 로고
  const [logoAspectRatio, setLogoAspectRatio] = useState(1); // 로고 종횡비 상태 추가
  const [bgImageLoaded, setBgImageLoaded] = useState(false); // 배경 이미지 로드 상태
  const [logoImageLoaded, setLogoImageLoaded] = useState(false); // 로고 이미지 로드 상태

  // 파티클 시스템
  const particlesRef = useRef<Particle[]>([]);
  const lastParticleTimeRef = useRef<number>(0);

  // 파형 히스토리 버퍼: 음량이 오른쪽에서 들어와 왼쪽으로 흐름
  const audioHistoryRef = useRef<number[]>([]);
  const waveLevelRef = useRef(0);
  const lastWavePushRef = useRef(0);

  const [isInteractionActive, setIsInteractionActive] = useState(false);
  const [canvasRect, setCanvasRect] = useState({ width: 0, height: 0, left: 0, top: 0 });

  const updateCanvasRect = () => {
    if (canvasRef.current) {
      setCanvasRect(canvasRef.current.getBoundingClientRect());
    }
  };

  useEffect(() => {
    updateCanvasRect();
    const handleResize = () => updateCanvasRect();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // 배경 영상 (mp4 등): 음소거 루프 재생하며 캔버스에 합성
    if (assets.background && assets.backgroundType === 'video') {
      bgImageRef.current = null;
      setBgImageLoaded(false);
      setBgVideoLoaded(false);
      const video = document.createElement('video');
      video.src = assets.background;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.onloadeddata = () => {
        bgVideoRef.current = video;
        setBgVideoLoaded(true);
        video.play().catch(() => {});
      };
      return () => {
        video.pause();
        video.removeAttribute('src');
        bgVideoRef.current = null;
        setBgVideoLoaded(false);
      };
    }

    // 배경 이미지
    bgVideoRef.current = null;
    setBgVideoLoaded(false);
    if (assets.background) {
      setBgImageLoaded(false);
      const img = new Image();
      img.src = assets.background;
      img.onload = () => {
        bgImageRef.current = img;
        setBgImageLoaded(true); // 로드 완료 시 상태 업데이트
      };
    } else {
      bgImageRef.current = null;
      setBgImageLoaded(false);
    }
  }, [assets.background, assets.backgroundType]);

  useEffect(() => {
    if (assets.logo) {
      setLogoImageLoaded(false);
      const img = new Image();
      img.src = assets.logo;
      img.onload = () => {
        logoImageRef.current = img;
        setLogoAspectRatio(img.naturalWidth / img.naturalHeight); // 종횡비 저장
        setLogoImageLoaded(true); // 로드 완료 시 상태 업데이트
      };
    } else {
      logoImageRef.current = null;
      processedLogoRef.current = null;
      setLogoAspectRatio(1);
      setLogoImageLoaded(false);
    }
  }, [assets.logo]);

  // 로고 배경 제거 처리
  useEffect(() => {
    if (!logoImageRef.current || !logoImageLoaded) {
      processedLogoRef.current = null;
      return;
    }

    if (!state.removeLogoBg) {
      processedLogoRef.current = null;
      return;
    }

    const img = logoImageRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 이미지 그리기
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // 코너 픽셀에서 배경색 추출 (좌상단, 우상단, 좌하단, 우하단)
    const corners = [
      { x: 0, y: 0 },
      { x: canvas.width - 1, y: 0 },
      { x: 0, y: canvas.height - 1 },
      { x: canvas.width - 1, y: canvas.height - 1 }
    ];

    let bgR = 0, bgG = 0, bgB = 0;
    for (const corner of corners) {
      const idx = (corner.y * canvas.width + corner.x) * 4;
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
    }
    bgR = Math.round(bgR / 4);
    bgG = Math.round(bgG / 4);
    bgB = Math.round(bgB / 4);

    // 임계값 계산 (50-100% -> 색상 차이 허용 범위)
    const threshold = ((100 - state.logoBgThreshold) / 100) * 150 + 20; // 20-170 범위

    // 배경 제거
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // 배경색과의 차이 계산
      const diff = Math.sqrt(
        Math.pow(r - bgR, 2) +
        Math.pow(g - bgG, 2) +
        Math.pow(b - bgB, 2)
      );

      // 차이가 임계값보다 작으면 투명하게
      if (diff < threshold) {
        // 부드러운 엣지를 위해 투명도 그라디언트 적용
        const alpha = Math.min(255, Math.max(0, (diff / threshold) * 255));
        data[i + 3] = Math.round(alpha);
      }
    }

    ctx.putImageData(imageData, 0, 0);
    processedLogoRef.current = canvas;
  }, [logoImageLoaded, state.removeLogoBg, state.logoBgThreshold]);

  const dragRef = useRef<{
    type: 'move' | 'resize' | null,
    startX: number,
    startY: number,
    initialX: number,
    initialY: number,
    initialSize: number
  }>({
    type: null, startX: 0, startY: 0, initialX: state.logoPos.x, initialY: state.logoPos.y, initialSize: state.logoSize
  });

  // 핸들러 함수를 ref로 저장하여 안정적인 참조 유지
  const handlersRef = useRef<{
    move: (e: MouseEvent) => void;
    up: () => void;
  } | null>(null);

  const handleMouseDown = (e: React.MouseEvent, type: 'move' | 'resize') => {
    e.stopPropagation();
    e.preventDefault();
    setIsInteractionActive(true);
    updateCanvasRect();
    dragRef.current = {
      type,
      startX: e.clientX,
      startY: e.clientY,
      initialX: state.logoPos.x,
      initialY: state.logoPos.y,
      initialSize: state.logoSize
    };

    // 핸들러 함수를 생성하고 ref에 저장
    const handleMove = (e: MouseEvent) => {
      if (!dragRef.current.type || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();

      if (dragRef.current.type === 'move') {
        const deltaX = (e.clientX - dragRef.current.startX) / rect.width * 100;
        const deltaY = (e.clientY - dragRef.current.startY) / rect.height * 100;
        updateState('logoPos', {
          x: Math.max(-50, Math.min(100, dragRef.current.initialX + deltaX)),
          y: Math.max(-50, Math.min(100, dragRef.current.initialY + deltaY))
        });
      } else if (dragRef.current.type === 'resize') {
        const pixelDelta = e.clientX - dragRef.current.startX;
        const scale = rect.width / 1920;
        updateState('logoSize', Math.max(20, Math.min(1000, dragRef.current.initialSize + (pixelDelta / scale))));
      }
    };

    const handleUp = () => {
      setIsInteractionActive(false);
      dragRef.current.type = null;
      if (handlersRef.current) {
        window.removeEventListener('mousemove', handlersRef.current.move);
        window.removeEventListener('mouseup', handlersRef.current.up);
        handlersRef.current = null;
      }
    };

    handlersRef.current = { move: handleMove, up: handleUp };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  // 컴포넌트 언마운트 시 이벤트 리스너 정리
  useEffect(() => {
    return () => {
      if (handlersRef.current) {
        window.removeEventListener('mousemove', handlersRef.current.move);
        window.removeEventListener('mouseup', handlersRef.current.up);
      }
    };
  }, []);

  // 스펙트럼 드래그 (이동/리사이즈)
  const [isSpectrumActive, setIsSpectrumActive] = useState(false);
  const spectrumDragRef = useRef<{
    type: 'move' | 'resize' | null,
    startX: number,
    startY: number,
    initialX: number,
    initialY: number,
    initialCentered: boolean,
    initialWidth: number,
    initialMaxHeight: number
  }>({ type: null, startX: 0, startY: 0, initialX: 50, initialY: 88, initialCentered: true, initialWidth: 70, initialMaxHeight: 100 });
  const spectrumHandlersRef = useRef<{ move: (e: MouseEvent) => void; up: () => void } | null>(null);

  const handleSpectrumMouseDown = (e: React.MouseEvent, type: 'move' | 'resize') => {
    e.stopPropagation();
    e.preventDefault();
    setIsSpectrumActive(true);
    updateCanvasRect();
    spectrumDragRef.current = {
      type,
      startX: e.clientX,
      startY: e.clientY,
      initialX: state.spectrumPos.x,
      initialY: state.spectrumPos.y,
      initialCentered: state.spectrumPos.centered,
      initialWidth: state.spectrumWidth,
      initialMaxHeight: state.spectrumMaxHeight
    };

    const handleMove = (ev: MouseEvent) => {
      const drag = spectrumDragRef.current;
      if (!drag.type || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const deltaX = ((ev.clientX - drag.startX) / rect.width) * 100;
      const deltaY = ((ev.clientY - drag.startY) / rect.height) * 100;

      if (drag.type === 'move') {
        // 정중앙 정렬 상태에서 가로로 끌면 정렬 해제 후 자유 이동
        const movedX = Math.abs(deltaX) > 0.3 || !drag.initialCentered;
        updateState('spectrumPos', {
          x: movedX ? Math.max(0, Math.min(100, drag.initialX + deltaX)) : drag.initialX,
          y: Math.max(0, Math.min(100, drag.initialY + deltaY)),
          centered: drag.initialCentered && !movedX
        });
      } else {
        // 우상단 핸들: 가로 = 전체 폭, 세로 = 최대 높이 (중앙선 기준 상하 대칭)
        updateState('spectrumWidth', Math.round(Math.max(10, Math.min(100, drag.initialWidth + deltaX * 2))));
        updateState('spectrumMaxHeight', Math.round(Math.max(10, Math.min(200, drag.initialMaxHeight - deltaY / 0.175))));
      }
    };

    const handleUp = () => {
      setIsSpectrumActive(false);
      spectrumDragRef.current.type = null;
      if (spectrumHandlersRef.current) {
        window.removeEventListener('mousemove', spectrumHandlersRef.current.move);
        window.removeEventListener('mouseup', spectrumHandlersRef.current.up);
        spectrumHandlersRef.current = null;
      }
    };

    spectrumHandlersRef.current = { move: handleMove, up: handleUp };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  useEffect(() => {
    return () => {
      if (spectrumHandlersRef.current) {
        window.removeEventListener('mousemove', spectrumHandlersRef.current.move);
        window.removeEventListener('mouseup', spectrumHandlersRef.current.up);
      }
    };
  }, []);

  // 자막 드래그 (이동)
  const [isSubtitleActive, setIsSubtitleActive] = useState(false);
  const subtitleDragRef = useRef<{
    startX: number, startY: number, initialX: number, initialY: number, initialCentered: boolean, active: boolean
  }>({ startX: 0, startY: 0, initialX: 50, initialY: 86, initialCentered: true, active: false });
  const subtitleHandlersRef = useRef<{ move: (e: MouseEvent) => void; up: () => void } | null>(null);

  const handleSubtitleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsSubtitleActive(true);
    updateCanvasRect();
    subtitleDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: state.subtitlePos.x,
      initialY: state.subtitlePos.y,
      initialCentered: state.subtitlePos.centered,
      active: true
    };

    const handleMove = (ev: MouseEvent) => {
      const drag = subtitleDragRef.current;
      if (!drag.active || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const deltaX = ((ev.clientX - drag.startX) / rect.width) * 100;
      const deltaY = ((ev.clientY - drag.startY) / rect.height) * 100;
      const movedX = Math.abs(deltaX) > 0.3 || !drag.initialCentered;
      updateState('subtitlePos', {
        x: movedX ? Math.max(0, Math.min(100, drag.initialX + deltaX)) : drag.initialX,
        y: Math.max(0, Math.min(100, drag.initialY + deltaY)),
        centered: drag.initialCentered && !movedX
      });
    };

    const handleUp = () => {
      setIsSubtitleActive(false);
      subtitleDragRef.current.active = false;
      if (subtitleHandlersRef.current) {
        window.removeEventListener('mousemove', subtitleHandlersRef.current.move);
        window.removeEventListener('mouseup', subtitleHandlersRef.current.up);
        subtitleHandlersRef.current = null;
      }
    };

    subtitleHandlersRef.current = { move: handleMove, up: handleUp };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  useEffect(() => {
    return () => {
      if (subtitleHandlersRef.current) {
        window.removeEventListener('mousemove', subtitleHandlersRef.current.move);
        window.removeEventListener('mouseup', subtitleHandlersRef.current.up);
      }
    };
  }, []);

  // 파티클 타입 변경 시 파티클 초기화
  useEffect(() => {
    particlesRef.current = [];
    lastParticleTimeRef.current = 0;
  }, [JSON.stringify(state.particleTypes)]);

  useEffect(() => {
    if (isPlaying && audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!audioRef.current || audioContextRef.current) return;

    const initAudio = () => {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyzerNode = audioCtx.createAnalyser();
      analyzerNode.fftSize = 2048;
      analyzerNode.smoothingTimeConstant = 0.8;
      
      const source = audioCtx.createMediaElementSource(audioRef.current!);
      source.connect(analyzerNode);
      analyzerNode.connect(audioCtx.destination);
      
      audioContextRef.current = audioCtx;
      setAnalyser(analyzerNode);
      setDataArray(new Uint8Array(analyzerNode.frequencyBinCount));
    };

    if (isPlaying) {
      initAudio();
    } else {
      const startInit = () => {
        initAudio();
        window.removeEventListener('mousedown', startInit);
      };
      window.addEventListener('mousedown', startInit);
      return () => window.removeEventListener('mousedown', startInit);
    }
  }, [audioRef, isPlaying]);

  // 정적 프레임 그리기 (오디오 없이도 이미지 표시)
  const drawStaticFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    // 배경 그리기 (영상 프레임 또는 이미지)
    const bgSource = bgVideoRef.current || bgImageRef.current;
    if (bgSource) {
      ctx.save();
      let filterStr = '';
      switch(state.filterType) {
        case 'cinematic': filterStr = `contrast(1.2) saturate(0.8) sepia(0.1)`; break;
        case 'vintage': filterStr = `sepia(0.5) contrast(0.9) brightness(1.1)`; break;
        case 'noir': filterStr = `grayscale(1) contrast(1.3)`; break;
        case 'dreamy': filterStr = `blur(1px) saturate(1.5) contrast(1.1)`; break;
        case 'vivid': filterStr = `saturate(2) contrast(1.1)`; break;
      }
      ctx.filter = `${filterStr} brightness(${state.filterStrength / 100})`;
      ctx.drawImage(bgSource, 0, 0, width, height);
      ctx.restore();
    }

    // 비네트 효과
    const grad = ctx.createRadialGradient(width/2, height/2, width/4, width/2, height/2, width/0.8);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${state.vignetteStrength/100})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 재생 전에도 스펙트럼 베이스라인(점)을 표시
    if (state.visualStyle !== 'none') {
      const barsCount = Math.max(8, Math.min(state.spectrumBands, 200));
      drawSpectrumBars(ctx, width, height, state, new Array(barsCount).fill(0), 0);
    }

    // 하단 자막
    drawSubtitle(ctx, width, height, state);

    // 로고 그리기
    if (logoImageRef.current) {
      ctx.save();
      const logoX = (width * state.logoPos.x) / 100;
      const logoY = (height * state.logoPos.y) / 100;
      const logoW = state.logoSize;
      const logoH = logoW / logoAspectRatio;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      // 배경 제거된 로고가 있으면 사용, 아니면 원본 사용
      const logoSource = processedLogoRef.current || logoImageRef.current;
      ctx.drawImage(logoSource, logoX, logoY, logoW, logoH);
      ctx.restore();
    }
  };

  // 이미지 로드 시 정적 프레임 그리기
  useEffect(() => {
    if (!analyser) {
      drawStaticFrame();
    }
  }, [bgImageLoaded, bgVideoLoaded, logoImageLoaded, state, logoAspectRatio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // analyser가 없으면 파티클/오버레이 애니메이션 (또는 정적 프레임)
    const particleTypes = state.particleTypes || [];
    const overlayTypes = state.overlayTypes || [];
    if (!analyser || !dataArray) {
      // 파티클/오버레이/배경 영상이 없으면 정적 프레임만 그리고 종료
      if (particleTypes.length === 0 && overlayTypes.length === 0 && !bgVideoRef.current) {
        drawStaticFrame();
        return;
      }

      // 파티클/오버레이 있으면 애니메이션 루프
      let particleAnimationId: number;
      const drawWithEffects = () => {
        const { width, height } = canvas;
        const time = Date.now() / 1000;

        // Shake 효과
        ctx.save();
        if (overlayTypes.includes('shake')) {
          const shakeIntensity = state.shakeStrength / 100 * 5;
          const shakeX = (Math.random() - 0.5) * shakeIntensity;
          const shakeY = (Math.random() - 0.5) * shakeIntensity;
          ctx.translate(shakeX, shakeY);
        }

        drawStaticFrame();

        const now = Date.now();
        const spawnInterval = Math.max(50, 500 - state.particleDensity * 4);
        const sizeMultiplier = state.particleSize / 100;
        const speedMultiplier = state.particleSpeed / 100;
        const opacityMultiplier = state.particleOpacity / 100;

        if (particleTypes.length > 0 && now - lastParticleTimeRef.current > spawnInterval) {
          const particlesToAdd = Math.ceil(state.particleDensity / 20 / particleTypes.length);
          for (const pType of particleTypes) {
            for (let i = 0; i < particlesToAdd; i++) {
              particlesRef.current.push(
                createParticle(pType, width, height, state.particleColor || state.effectColor, sizeMultiplier)
              );
            }
          }
          lastParticleTimeRef.current = now;
        }

        particlesRef.current = particlesRef.current.filter(p => {
          const alive = updateParticle(p, width, height, speedMultiplier);
          if (alive) {
            ctx.save();
            ctx.globalAlpha = p.opacity * opacityMultiplier;
            drawParticle(ctx, p);
            ctx.restore();
          }
          return alive;
        });

        if (particlesRef.current.length > 300) {
          particlesRef.current = particlesRef.current.slice(-300);
        }

        // 오버레이 효과 렌더링
        if (overlayTypes.includes('light')) {
          drawLightLeakOverlay(ctx, width, height, state.lightStrength, time);
        }
        if (overlayTypes.includes('rgb')) {
          drawRGBShiftOverlay(ctx, width, height, state.rgbStrength, time);
        }
        if (overlayTypes.includes('pulse')) {
          drawPulseOverlay(ctx, width, height, state.pulseStrength, 0, time);
        }
        if (overlayTypes.includes('vhs')) {
          drawVHSOverlay(ctx, width, height, state.vhsStrength, time);
        }
        if (overlayTypes.includes('grain')) {
          drawGrainOverlay(ctx, width, height, state.grainStrength);
        }

        ctx.restore();
        particleAnimationId = requestAnimationFrame(drawWithEffects);
      };

      drawWithEffects();
      return () => cancelAnimationFrame(particleAnimationId);
    }

    let animationFrameId: number;

    const draw = () => {
      const { width, height } = canvas;
      const time = Date.now() / 1000;
      const overlayTypes = state.overlayTypes || [];

      // Shake 효과 적용 (캔버스 변환)
      ctx.save();
      if (overlayTypes.includes('shake')) {
        const shakeIntensity = state.shakeStrength / 100 * 5;
        const shakeX = (Math.random() - 0.5) * shakeIntensity;
        const shakeY = (Math.random() - 0.5) * shakeIntensity;
        ctx.translate(shakeX, shakeY);
      }

      ctx.clearRect(-10, -10, width + 20, height + 20);
      analyser.getByteFrequencyData(dataArray);

      // 오디오 레벨 계산 (pulse 효과용)
      const audioLevel = dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length / 255;

      const bgSource = bgVideoRef.current || bgImageRef.current;
      if (bgSource) {
        ctx.save();
        let filterStr = '';
        switch(state.filterType) {
          case 'cinematic': filterStr = `contrast(1.2) saturate(0.8) sepia(0.1)`; break;
          case 'vintage': filterStr = `sepia(0.5) contrast(0.9) brightness(1.1)`; break;
          case 'noir': filterStr = `grayscale(1) contrast(1.3)`; break;
          case 'dreamy': filterStr = `blur(1px) saturate(1.5) contrast(1.1)`; break;
          case 'vivid': filterStr = `saturate(2) contrast(1.1)`; break;
        }
        ctx.filter = `${filterStr} brightness(${state.filterStrength / 100})`;
        ctx.drawImage(bgSource, 0, 0, width, height);
        ctx.restore();
      }

      const grad = ctx.createRadialGradient(width/2, height/2, width/4, width/2, height/2, width/0.8);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${state.vignetteStrength/100})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      if (state.visualStyle !== 'none') {
        const barsCount = Math.max(8, Math.min(state.spectrumBands, 200));

        if (audioHistoryRef.current.length !== barsCount) {
          audioHistoryRef.current = new Array(barsCount).fill(0);
        }

        // 현재 프레임의 음량 (저음~중음 대역 평균)
        const usedBins = Math.max(1, Math.floor(dataArray.length * 0.5));
        let sum = 0;
        for (let b = 0; b < usedBins; b++) sum += dataArray[b];
        const rawLevel = sum / usedBins;
        waveLevelRef.current += (rawLevel - waveLevelRef.current) * 0.5;

        // 반응 속도 슬라이더 = 파형이 흐르는 속도 (샘플 푸시 간격)
        const pushInterval = 130 - state.spectrumSpeed; // 30~129ms
        const now = Date.now();
        if (now - lastWavePushRef.current >= pushInterval) {
          // 푸시 시점에 약간의 변화를 섞어 자연스러운 들쭉날쭉함 부여 (푸시 후엔 고정)
          const jitter = 0.7 + Math.random() * 0.6;
          audioHistoryRef.current.shift();
          audioHistoryRef.current.push(Math.min(255, waveLevelRef.current * jitter));
          lastWavePushRef.current = now;
        } else {
          // 가장 오른쪽 바는 실시간 음량 반영
          audioHistoryRef.current[barsCount - 1] = waveLevelRef.current;
        }

        drawSpectrumBars(ctx, width, height, state, audioHistoryRef.current, time);
      }

      // 하단 자막
      drawSubtitle(ctx, width, height, state);

      if (logoImageRef.current) {
        ctx.save();
        const logoX = (width * state.logoPos.x) / 100;
        const logoY = (height * state.logoPos.y) / 100;
        const logoW = state.logoSize;
        const logoH = logoW / logoAspectRatio; // 종횡비 반영

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        // 배경 제거된 로고가 있으면 사용, 아니면 원본 사용
        const logoSource = processedLogoRef.current || logoImageRef.current;
        ctx.drawImage(logoSource, logoX, logoY, logoW, logoH);
        ctx.restore();
      }

      // 파티클 시스템 렌더링
      const activeParticleTypes = state.particleTypes || [];
      if (activeParticleTypes.length > 0) {
        const now = Date.now();
        const spawnInterval = Math.max(50, 500 - state.particleDensity * 4); // 밀도에 따른 생성 간격
        const sizeMultiplier = state.particleSize / 100;
        const speedMultiplier = state.particleSpeed / 100;
        const opacityMultiplier = state.particleOpacity / 100;

        // 새 파티클 생성
        if (now - lastParticleTimeRef.current > spawnInterval) {
          const particlesToAdd = Math.ceil(state.particleDensity / 20 / activeParticleTypes.length);
          for (const pType of activeParticleTypes) {
            for (let i = 0; i < particlesToAdd; i++) {
              particlesRef.current.push(
                createParticle(pType, width, height, state.particleColor || state.effectColor, sizeMultiplier)
              );
            }
          }
          lastParticleTimeRef.current = now;
        }

        // 파티클 업데이트 및 그리기
        particlesRef.current = particlesRef.current.filter(p => {
          const alive = updateParticle(p, width, height, speedMultiplier);
          if (alive) {
            ctx.save();
            ctx.globalAlpha = p.opacity * opacityMultiplier;
            drawParticle(ctx, p);
            ctx.restore();
          }
          return alive;
        });

        // 파티클 수 제한 (성능)
        if (particlesRef.current.length > 300) {
          particlesRef.current = particlesRef.current.slice(-300);
        }
      }

      // 오버레이 효과 렌더링
      if (overlayTypes.includes('light')) {
        drawLightLeakOverlay(ctx, width, height, state.lightStrength, time);
      }
      if (overlayTypes.includes('rgb')) {
        drawRGBShiftOverlay(ctx, width, height, state.rgbStrength, time);
      }
      if (overlayTypes.includes('pulse')) {
        drawPulseOverlay(ctx, width, height, state.pulseStrength, audioLevel, time);
      }
      if (overlayTypes.includes('vhs')) {
        drawVHSOverlay(ctx, width, height, state.vhsStrength, time);
      }
      if (overlayTypes.includes('grain')) {
        drawGrainOverlay(ctx, width, height, state.grainStrength);
      }

      // Shake 효과 복원
      ctx.restore();

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationFrameId);
  }, [state, analyser, dataArray, logoAspectRatio, bgImageLoaded, bgVideoLoaded, logoImageLoaded]);

  const currentScale = canvasRect.width / 1920;

  return (
    <div ref={containerRef} className="w-full h-full relative select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        width={1920}
        height={1080}
        className="w-full h-full object-contain z-0"
      />
      
      {/* 스펙트럼 드래그 UI: 박스 드래그 = 이동, 우상단 핸들 = 폭/높이 조절 */}
      {state.visualStyle !== 'none' && canvasRect.width > 0 && (
        <div
          className="absolute z-10 pointer-events-none"
          style={{
            width: canvasRect.width,
            height: canvasRect.height,
            left: canvasRect.left - (containerRef.current?.getBoundingClientRect().left || 0),
            top: canvasRect.top - (containerRef.current?.getBoundingClientRect().top || 0),
          }}
        >
          <div
            className={`group/spectrum absolute pointer-events-auto border-2 transition-colors ${
              isSpectrumActive ? 'border-indigo-500' : 'border-transparent hover:border-white/40'
            }`}
            style={{
              left: `${state.spectrumPos.centered ? (100 - state.spectrumWidth) / 2 : state.spectrumPos.x - state.spectrumWidth / 2}%`,
              top: `${Math.max(0, state.spectrumPos.y - state.spectrumMaxHeight * 0.175 - 2)}%`,
              width: `${state.spectrumWidth}%`,
              height: `${Math.min(100, state.spectrumMaxHeight * 0.35 + 4)}%`,
              cursor: isSpectrumActive ? 'grabbing' : 'grab'
            }}
            onMouseDown={(e) => handleSpectrumMouseDown(e, 'move')}
          >
            <div
              className="absolute -right-2 -top-2 w-5 h-5 bg-white rounded-full shadow-2xl cursor-nesw-resize border-2 border-indigo-500 opacity-0 group-hover/spectrum:opacity-100 transition-opacity flex items-center justify-center"
              onMouseDown={(e) => handleSpectrumMouseDown(e, 'resize')}
            >
              <div className="w-1 h-1 bg-indigo-500 rounded-full" />
            </div>
          </div>
        </div>
      )}

      {/* 자막 드래그 UI: 박스 드래그 = 이동 */}
      {state.subtitleText.trim() !== '' && canvasRect.width > 0 && (() => {
        const lines = state.subtitleText.split('\n');
        const maxLen = Math.max(1, ...lines.map(l => l.length));
        const estW = maxLen * state.subtitleSize * 0.62 * currentScale + 16;
        const estH = lines.length * state.subtitleSize * 1.28 * currentScale + 12;
        return (
          <div
            className="absolute z-10 pointer-events-none"
            style={{
              width: canvasRect.width,
              height: canvasRect.height,
              left: canvasRect.left - (containerRef.current?.getBoundingClientRect().left || 0),
              top: canvasRect.top - (containerRef.current?.getBoundingClientRect().top || 0),
            }}
          >
            <div
              className={`absolute pointer-events-auto border-2 rounded transition-colors ${
                isSubtitleActive ? 'border-indigo-500' : 'border-transparent hover:border-white/40'
              }`}
              style={{
                left: `${state.subtitlePos.x}%`,
                top: `${state.subtitlePos.y}%`,
                width: `${estW}px`,
                height: `${estH}px`,
                transform: `translate(${state.subtitlePos.centered ? '-50%' : '0'}, -50%)`,
                cursor: isSubtitleActive ? 'grabbing' : 'grab'
              }}
              onMouseDown={handleSubtitleMouseDown}
            />
          </div>
        );
      })()}

      {/* 로고가 있을 때만 드래그 UI 표시 */}
      {assets.logo && logoImageLoaded && (
        <div
          className="absolute z-10 pointer-events-none"
          style={{
            width: canvasRect.width,
            height: canvasRect.height,
            left: canvasRect.left - (containerRef.current?.getBoundingClientRect().left || 0),
            top: canvasRect.top - (containerRef.current?.getBoundingClientRect().top || 0),
          }}
        >
          <div
            className={`group/logo absolute pointer-events-auto border-2 transition-colors ${isInteractionActive ? 'border-indigo-500' : 'border-transparent hover:border-white/40'}`}
            style={{
              left: `${state.logoPos.x}%`,
              top: `${state.logoPos.y}%`,
              width: `${state.logoSize * currentScale}px`,
              height: `${(state.logoSize / logoAspectRatio) * currentScale}px`,
              cursor: isInteractionActive ? 'grabbing' : 'grab'
            }}
            onMouseDown={(e) => handleMouseDown(e, 'move')}
          >
            {/* 우하단 핸들: 드래그로 로고 크기 조절 */}
            <div
              className="absolute -right-2 -bottom-2 w-5 h-5 bg-white rounded-full shadow-2xl cursor-nwse-resize border-2 border-indigo-500 opacity-0 group-hover/logo:opacity-100 hover:scale-125 transition-all flex items-center justify-center"
              onMouseDown={(e) => handleMouseDown(e, 'resize')}
            >
               <div className="w-1 h-1 bg-indigo-500 rounded-full" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisualizerPreview;
