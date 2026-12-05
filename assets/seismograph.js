/**
 * Seismograph: a desk flight-recorder bed holding twelve recorded pulse bars
 * between a rear stop-bar and a front stylus rail. At rest, the recorded trace
 * holds a sharp anomaly spike four slots back and a smaller tremor near the
 * start, with the stylus carriage parked at the peak. Moving the pointer across
 * the bed slides the stylus carriage along the rail and magnifies nearby pulse
 * bars on springs so subtle tremors can be read. The slider sets the inspection
 * reach, in slots.
 */
const {
  Cam, clamp, disposer, facing, fit, flatDot, mk, open, place, pointer,
  prism, proj, put, reflect, register, ringAt, rings, seg, solid, spring, stepS, unproj,
} = HL;

const N = 12, STEP = 12, BW = 8.8, BASE_Z = 8, DECK_Z = 10.5, HMAX = 50;
const W = N * STEP + 8, D = 84;
const PEAK = 7;
// Designed rest waveform: quiet baseline, early tremor, sharp -04m spike, tail settle.
const REST_H = [6, 7.5, 16, 9, 6.5, 8, 15, 36, 13, 7, 8.5, 10];

const falloff = (u) =>
  u <= 0 ? 1 : u <= 0.42 ? 1 - (u / 0.42) * 0.62 : u <= 1 ? 0.38 - ((u - 0.42) / 0.58) * 0.28 : 0.1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.56);
  fit(
    C,
    [
      [-6, -4, 0],
      [W + 6, D + 4, -6],
      [W + 6, -4, 0],
      [-6, D + 4, 0],
      [0, 20, DECK_Z + HMAX + 8],
      [W, 20, DECK_Z + HMAX + 8],
    ],
    200,
    168,
  );
  const P = proj(C), front = facing(C);
  let reach = value * STEP, overX = null, activeIdx = -1;

  const g = mk("g", {}, svg);

  // 1. Heavy instrument plinth + subtle ground reflection (back-to-front slab 0)
  const [baseR, baseI] = rings(-4, 0, W + 4, D, 9, 2.2);
  reflect(svg, g, P, front, baseR, 0, 12);
  put(solid(g), prism(P, front, baseR, baseI, 0, BASE_Z));

  // 2. Recessed chart platen deck
  const [deckR, deckI] = rings(1, 5, W - 1, D - 5, 6, 1.6);
  put(solid(g), prism(P, front, deckR, deckI, BASE_Z, DECK_Z));

  // 3. Rear reference curb (y = 7..14, strictly behind all pulse bars)
  const [rearR, rearI] = rings(4, 7, W - 4, 14, 2.8, 0.9);
  put(solid(g), prism(P, front, rearR, rearI, DECK_Z, DECK_Z + 5.5));

  // Dashed reference baseline guides on the deck before bars paint over them
  const guidePath = [24, 38, 52].map((gy) => seg(P(5, gy, DECK_Z + 0.2), P(W - 5, gy, DECK_Z + 0.2))).join("");
  mk("path", { d: guidePath, class: "nf dash" }, g);

  // 4. Twelve recorded time-slice pulse bars (y = 20..56, ascending x for back-to-front)
  const bars = [];
  for (let i = 0; i < N; i++) {
    const x0 = 6 + i * STEP + (STEP - BW) / 2;
    const [ring, inner] = rings(x0, 20, x0 + BW, 56, 2.6, 0.9);
    const h0 = REST_H[i];
    const el = solid(g);
    const dot = flatDot(g, C, 0.7, i === PEAK ? "dot" : "dot off");
    bars.push({ i, cx: x0 + BW / 2, h0, ring, inner, sp: spring(h0, { eps: 0.04 }), el, dot, drawn: NaN });
  }

  // 5. Front stylus guide rail (y = 63..71, strictly in front of all pulse bars)
  const [railR, railI] = rings(4, 63, W - 4, 71, 3.0, 1.0);
  put(solid(g), prism(P, front, railR, railI, DECK_Z, DECK_Z + 5));

  // Tick index dots along front deck apron (y = 76)
  for (let i = 0; i < N; i++) {
    const dEl = flatDot(g, C, 0.55, i % 3 === 1 ? "dot m" : "dot off");
    place(dEl, P(6 + i * STEP + STEP / 2, 76, DECK_Z + 0.2));
  }

  // 6. Sliding stylus carriage, upright mast & recording nib (y >= 60.5, strictly in front)
  const carX = spring(bars[PEAK].cx, { eps: 0.04 });
  const carZ = spring(DECK_Z + REST_H[PEAK] + 3, { eps: 0.04 });
  const carSolid = solid(g);
  const mastSolid = solid(g);
  const armPath = mk("path", { class: "nf sil" }, g);
  const nibDot = flatDot(g, C, 0.85, "dot m");
  let drawnCarX = NaN, drawnCarZ = NaN;

  function drawBar(b, chosen) {
    const h = clamp(b.sp.x, 2, HMAX);
    const isHi = b.i === chosen;
    if (h !== b.drawn) {
      b.drawn = h;
      put(b.el, prism(P, front, b.ring, b.inner, DECK_Z, DECK_Z + h));
      place(b.dot, P(b.cx, 38, DECK_Z + h + 0.3));
    }
    b.el.sil.classList.toggle("hi", isHi);
    b.dot.setAttribute("class", isHi ? "dot" : "dot off");
  }

  function drawCarriage() {
    const cx = clamp(carX.x, bars[0].cx, bars[N - 1].cx);
    const cz = clamp(carZ.x, DECK_Z + 12, DECK_Z + HMAX + 5);
    if (cx === drawnCarX && cz === drawnCarZ) return;
    drawnCarX = cx;
    drawnCarZ = cz;
    const [cR, cI] = rings(cx - 6.2, 61, cx + 6.2, 73, 2.8, 0.9);
    put(carSolid, prism(P, front, cR, cI, DECK_Z + 5, DECK_Z + 11.5));
    const [mR, mI] = rings(cx - 2.3, 63.5, cx + 2.3, 68.5, 1.4, 0.65);
    put(mastSolid, prism(P, front, mR, mI, DECK_Z + 11.5, cz + 1.5));
    // Horizontal recording nib reaching from mast crown onto the pulse crest
    const pCrown = P(cx, 63.5, cz + 0.8);
    const pKnee = P(cx, 54, cz + 0.8);
    const pTip = P(cx, 47, cz - 1.8);
    armPath.setAttribute("d", open([pCrown, pKnee, pTip]));
    place(nibDot, pTip);
  }

  function caption(idx) {
    if (idx < 0) return "rest";
    const minsAgo = N - 1 - idx;
    return minsAgo === 0 ? "live" : `-${String(minsAgo).padStart(2, "0")}m`;
  }

  function retarget() {
    const chosen = activeIdx >= 0 ? activeIdx : PEAK;
    for (const b of bars) {
      if (overX === null) {
        b.sp.t = b.h0;
      } else {
        const u = Math.abs(b.cx - overX) / reach;
        const boost = (HMAX - 10) * falloff(u);
        b.sp.t = clamp(b.h0 * 0.45 + boost, 4, HMAX);
      }
    }
    const targetBar = bars[chosen];
    carX.t = overX === null ? bars[PEAK].cx : clamp(overX, bars[0].cx, bars[N - 1].cx);
    carZ.t = DECK_Z + targetBar.sp.t + 3;
    read.textContent = caption(activeIdx);
    B.wake();
  }

  const B = register(stage, (dt) => {
    let moving = false;
    const chosen = activeIdx >= 0 ? activeIdx : PEAK;
    for (const b of bars) {
      if (stepS(b.sp, dt)) moving = true;
      drawBar(b, chosen);
    }
    if (stepS(carX, dt)) moving = true;
    if (stepS(carZ, dt)) moving = true;
    drawCarriage();
    return moving;
  });
  bag.add(B.unregister);

  // Hit test on the fixed platen plane (z = DECK_Z) — never moves (Rule 01)
  function onMove(p) {
    const w = unproj(C, p[0], p[1], DECK_Z);
    if (w[0] < -4 || w[0] > W + 4 || w[1] < 4 || w[1] > D - 2) {
      if (overX !== null) { overX = null; activeIdx = -1; retarget(); }
      return;
    }
    overX = clamp(w[0], bars[0].cx, bars[N - 1].cx);
    activeIdx = clamp(Math.floor((overX - 6) / STEP), 0, N - 1);
    retarget();
  }

  bag.add(pointer(stage, {
    move: onMove,
    leave: () => { overX = null; activeIdx = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = v * STEP; if (overX !== null) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "seismograph",
  means: "A flight-recorder bed of twelve pulse slices: the stylus follows the pointer to inspect past spikes.",
  rules: [1, 3, 5, 9],
  range: [1.4, 2.5, 4.2],
  tour: [[156, 175], [218, 152], [268, 136], null],
  mount,
});
