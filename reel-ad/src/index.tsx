import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, Composition, Easing, Img, continueRender, delayRender, interpolate, registerRoot, staticFile, useCurrentFrame } from 'remotion';
import { Engine, TOTAL } from './engine';

const font = new FontFace('Dima', `url(${staticFile('dima-naskh-arabic.woff')})`);
const fh = delayRender('font'); font.load().then(() => { document.fonts.add(font); continueRender(fh); });

const Stage: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null); const eng = useRef<Engine | null>(null); const f = useCurrentFrame();
  useLayoutEffect(() => {
    const h = delayRender(`frame ${f}`, { timeoutInMilliseconds: 120000 }); eng.current ??= new Engine(ref.current!, staticFile);
    eng.current.render(f).then(() => continueRender(h)).catch((e) => { console.error(e); throw e; });
  }, [f]);
  return <canvas ref={ref} width={1080} height={1920} style={{ width: 1080, height: 1920 }} />;
};

const c = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const out = Easing.bezier(.16, .8, .24, 1);
/** RTL light-reveal: words stay whole, so Arabic joins are never broken */
const Line: React.FC<{ a: number; b: number; y: number; size: number; color?: string; children: string; shadow?: boolean; hold?: boolean }> = ({ a, b, y, size, color = '#F6F1E7', children, shadow = true, hold }) => {
  const f = useCurrentFrame(); if (f < a || f > b) return null;
  const p = interpolate(f, [a, a + 34], [0, 1], { ...c, easing: out }), q = hold ? 0 : interpolate(f, [b - 14, b], [0, 1], { ...c, easing: Easing.in(Easing.quad) });
  const e = -25 + p * 150; const m = `linear-gradient(to left, #000 ${e - 25}%, transparent ${e}%)`;
  return <div dir="rtl" style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', opacity: 1 - q, filter: `blur(${(1 - p) * 5 + q * 7}px)`, transform: `translateY(${(1 - p) * 16 - q * 8}px) scale(${1 + .018 * interpolate(f, [a, b], [0, 1], c)})` }}>
    <div style={{ fontFamily: 'Dima', fontSize: size, lineHeight: 1.55, color, whiteSpace: 'nowrap', padding: '0 50px 40px', WebkitMaskImage: m, maskImage: m, textShadow: shadow ? '0 0 34px rgba(0,0,0,.75), 0 2px 14px rgba(0,0,0,.55)' : 'none' }}>{children}</div>
  </div>;
};

const PLUM = '#3E0B3F';
const End: React.FC = () => {
  const f = useCurrentFrame() - 700; if (f < 0) return null;
  const s = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...c, easing: out }); const L = s(4, 40), B = s(46, 74), sh = interpolate(f, [78, 112], [-40, 140], c), H = s(60, 88);
  return <AbsoluteFill>
    <Img src={staticFile('img/logo-ar-plum.png')} style={{ position: 'absolute', top: 236, left: 540 - 225, width: 450, opacity: L, filter: `blur(${(1 - L) * 8}px)`, transform: `scale(${.94 + .06 * L})` }} />
    <Line a={722} b={840} y={692} size={86} color={PLUM} shadow={false} hold>اختاري هديتك المميزة</Line>
    <div dir="rtl" style={{ position: 'absolute', top: 866, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: B, transform: `translateY(${(1 - B) * 14}px)` }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 60, background: PLUM, padding: '4px 74px 12px', fontFamily: 'Dima', fontSize: 58, lineHeight: 1.5, color: '#FBF7EE', boxShadow: '0 16px 36px rgba(62,11,63,.24)' }}>اطلبي الآن
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${sh - 16}%, rgba(255,255,255,.30) ${sh}%, transparent ${sh + 16}%)` }} /></div>
    </div>
    <div style={{ position: 'absolute', top: 994, left: 0, right: 0, textAlign: 'center', fontFamily: 'Georgia, "Liberation Serif", serif', fontSize: 30, letterSpacing: 3, color: PLUM, opacity: H * .8 }}>@floora.boutiqu</div>
  </AbsoluteFill>;
};

export const Reel: React.FC<{ audio?: boolean }> = ({ audio }) => <AbsoluteFill style={{ background: '#000' }}>
  <Stage />
  <Line a={12} b={98} y={1360} size={100}>مو كل هدية تنسى…</Line>
  <Line a={126} b={212} y={1330} size={76}>بعض الهدايا تحمل اسمها وقيمتها</Line>
  <Line a={236} b={384} y={1400} size={100}>تفاصيل تشبهها</Line>
  <Line a={444} b={560} y={232} size={100}>ولمعة تليق فيها</Line>
  <Line a={586} b={684} y={1330} size={104}>لها…</Line>
  <Line a={616} b={684} y={1452} size={104}>أو لنفسكِ</Line>
  <End />
  {audio ? <Audio src={staticFile('mix.wav')} /> : null}
</AbsoluteFill>;

registerRoot(() => <Composition id="FloraReel" component={Reel} durationInFrames={TOTAL} fps={30} width={1080} height={1920} defaultProps={{ audio: false }} />);
