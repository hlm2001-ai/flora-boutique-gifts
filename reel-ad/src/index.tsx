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
    <div style={{ fontFamily: 'Dima', fontSize: size, lineHeight: 1.55, color, whiteSpace: 'nowrap', padding: '0 50px 40px', WebkitMaskImage: m, maskImage: m, textShadow: shadow ? '0 2px 18px rgba(45,4,38,.55)' : 'none' }}>{children}</div>
  </div>;
};

const PLUM = '#5B134F', IVORY = '#FBF5EC';
const End: React.FC = () => {
  const f = useCurrentFrame() - 684; if (f < 0) return null;
  const s = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...c, easing: out }); const L = s(4, 34), B = s(34, 60), sh = interpolate(f, [66, 100], [-40, 140], c), H = s(46, 72);
  return <AbsoluteFill>
    <Img src={staticFile('img/logo-ar-ivory.png')} style={{ position: 'absolute', top: 160, left: 540 - 195, width: 390, opacity: L, filter: `blur(${(1 - L) * 8}px)`, transform: `scale(${.94 + .06 * L})` }} />
    <Line a={700} b={TOTAL} y={546} size={84} hold>اختاري هديتك المميزة</Line>
    <div dir="rtl" style={{ position: 'absolute', top: 728, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: B, transform: `translateY(${(1 - B) * 14}px)` }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 60, background: IVORY, padding: '4px 78px 12px', fontFamily: 'Dima', fontSize: 60, lineHeight: 1.5, color: PLUM, boxShadow: '0 16px 40px rgba(30,2,26,.4)' }}>اطلبي الآن
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${sh - 16}%, rgba(255,255,255,.8) ${sh}%, transparent ${sh + 16}%)` }} /></div>
    </div>
    <div style={{ position: 'absolute', top: 862, left: 0, right: 0, textAlign: 'center', fontFamily: 'Georgia, "Liberation Serif", serif', fontSize: 32, letterSpacing: 3, color: IVORY, opacity: H * .9 }}>@floora.boutiqu</div>
  </AbsoluteFill>;
};

export const Reel: React.FC<{ audio?: boolean }> = ({ audio }) => <AbsoluteFill style={{ background: PLUM }}>
  <Stage />
  <Line a={8} b={90} y={250} size={92}>مو كل هدية تنسى…</Line>
  <Line a={98} b={196} y={262} size={74}>بعض الهدايا تحمل اسمها وقيمتها</Line>
  <Line a={210} b={398} y={240} size={112}>تفاصيل تشبهها</Line>
  <Line a={410} b={546} y={215} size={104}>ولمعة تليق فيها</Line>
  <Line a={558} b={676} y={430} size={116}>لها…</Line>
  <Line a={586} b={676} y={580} size={116}>أو لنفسكِ</Line>
  <End />
  {audio ? <Audio src={staticFile('mix.wav')} /> : null}
</AbsoluteFill>;

registerRoot(() => <Composition id="FloraReel" component={Reel} durationInFrames={TOTAL} fps={30} width={1080} height={1920} defaultProps={{ audio: false }} />);
