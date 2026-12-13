// All curves and scenes here are synthetic illustrations for the design preview.
(() => {
  "use strict";
  const TAU = 2 * Math.PI;
  const labels = ["Formation flight", "Maneuver detection", "Atmospheric entry", "Relative motion", "Orbital drag"];
  const curves = [
    ["Separation error", t => .12 + .74 * Math.exp(-3.7*t) * Math.abs(Math.cos(12*t))],
    ["Maneuver score", t => .1 + .71 * Math.exp(-380*(t-.35)**2) + .5 * Math.exp(-220*(t-.73)**2) + .024 * Math.sin(t*54)],
    ["Altitude", t => .89 / (1 + Math.exp((t-.52)*7)) + .05],
    ["Relative distance", t => .12 + .67 * (.5 + .5*Math.cos(t*10)) * (1-.48*t)],
    ["Altitude change", t => .9 - .75*t*t],
    ["Attitude error", t => .07 + .85 * Math.exp(-2.9*t) * Math.abs(Math.cos(22*t))]
  ];
  const duration = 16;
  function surface(canvas, square) {
    const w = Math.max(240, Math.round(canvas.getBoundingClientRect().width || 420));
    const h = square ? w : Math.round(Math.max(185, w * .45));
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w*ratio);
    canvas.height = Math.round(h*ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    return { ctx, w, h };
  }

  // One line, normalized units. These values never come from a paper or from the CV database.
  function graph(canvas, index, square = false) {
    const {ctx, w, h} = surface(canvas, square);
    const [label, sample] = curves[index];
    canvas.setAttribute("aria-label", "Demo only. " + label + " in normalized units over time.");
    const x = t => 37 + (w - 56) * t;
    const y = t => h - 37 - t * (h - 90);
    ctx.fillStyle = "#fbfcf8";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#343936";
    ctx.font = "700 " + Math.max(13, Math.min(w/22, 17)) + "px YKText, sans-serif";
    ctx.fillText(label, 14, 26);
    ctx.fillStyle = "#586d34";
    ctx.font = "700 11px YKText, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("DEMO", w - 14, 25);
    ctx.font = "12px YKText, sans-serif";
    ctx.strokeStyle = "#dce3db";
    ctx.fillStyle = "#525d55";
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(x(t), y(0)); ctx.lineTo(x(t), y(1));
      ctx.moveTo(x(0), y(t)); ctx.lineTo(x(1), y(t)); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText(String(i * 25), x(t), y(0) + 15);
      ctx.textAlign = "right";
      if (i % 2 === 0) ctx.fillText(String(t), 30, y(t) + 4);
    }
    ctx.textAlign = "center";
    ctx.fillText("Time (s)", (x(0) + x(1)) / 2, h - 5);
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const t = i/240;
      ctx.lineTo(x(t), y(sample(t)));
    }
    ctx.strokeStyle = ["#527039", "#276379", "#94594d", "#555a85", "#376975", "#547840"][index];
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.lineTo(x(1), y(0)); ctx.lineTo(x(0), y(0)); ctx.closePath();
    const wash = ctx.createLinearGradient(0,y(1),0,y(0));
    wash.addColorStop(0,ctx.strokeStyle + "46"); wash.addColorStop(1,ctx.strokeStyle + "05");
    ctx.fillStyle = wash; ctx.fill();
  }

  function circle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Project a tilted elliptical orbit about its focus. Solve Kepler's equation
  // for each frame, so the marker moves faster at the near end of the ellipse.
  function scene(canvas, index, square = false) {
    const {ctx, w, h} = surface(canvas, square);
    const cx = w * .5, cy = h * (square ? .51 : .54);
    const a = Math.min(w * .372, h * .99);
    const radius = a * (index === 2 ? .53 : .36);
    const tilt = [-.31, .2, -.18, -.22, .09][index];
    const e = [.045, .17, .24, .08, .015][index];
    const tint = ["#739a88","#5684a4","#bf7156","#7785ae","#51969c"][index];
    canvas.setAttribute("aria-label", labels[index] + ". Illustrative simulation only.");
    const cache = document.createElement("canvas");
    cache.width = canvas.width; cache.height = canvas.height;
    const bg = cache.getContext("2d");
    bg.scale(cache.width/w, cache.height/h);
    const sky = bg.createRadialGradient(cx, cy, 0, cx, cy, w*.64);
    sky.addColorStop(0, "#274347"); sky.addColorStop(1, "#101920");
    bg.fillStyle = sky; bg.fillRect(0,0,w,h);
    for (let i=1; i<165; i++) {
      circle(bg, w * ((Math.sin(i * 202.23) * 893.2) % 1 + 1) % w, h * ((i*.61803) % 1),
        i % 13 ? .56 : 1, i % 4 ? "#cae7dc57" : "#fffceeae");
    }
    function position(u, lane) {
      const s = lane === 1 ? .82 : 1;
      const x = a*s*(Math.cos(u)-e);
      const z = a*s*Math.sqrt(1-e*e)*Math.sin(u);
      const y = z * (lane === 1 ? -.32 : .255);
      const angle = tilt + lane * (index === 1 ? .38 : .085);
      return [cx + x*Math.cos(angle) - y*Math.sin(angle), cy + y*Math.cos(angle) + x*Math.sin(angle), z];
    }
    function path(target, lane, front) {
      target.beginPath();
      for (let i=0; i<=128; i++) {
        const [x,y] = position((i/128 + (front ? 0 : 1))*Math.PI, lane);
        target.lineTo(x,y);
      }
      target.strokeStyle = lane ? "#a6dcf1aa" : "#dee9aecc";
      target.setLineDash(lane ? [4,4] : []);
      target.lineWidth = 1.15;
      target.stroke();
      target.setLineDash([]);
    }
    const lanes = index === 2 || index === 4 ? [0] : [0,1];
    for (const lane of lanes) path(bg, lane, false);
    const halo = bg.createRadialGradient(cx, cy, radius*.98,cx,cy,radius*1.21);
    halo.addColorStop(0, tint+"ad"); halo.addColorStop(1,tint+"00");
    circle(bg, cx,cy,radius*1.21,halo);
    const globe = bg.createRadialGradient(cx-radius*.58,cy-radius*.62,0,cx,cy,radius*1.11);
    globe.addColorStop(0, "#e5edd4"); globe.addColorStop(.32,tint);
    globe.addColorStop(.76,"#152533"); globe.addColorStop(1,"#070e14");
    circle(bg,cx,cy,radius,globe);
    bg.save();
    bg.translate(cx,cy); bg.rotate(-.28);
    bg.beginPath(); bg.arc(0,0,radius,0,TAU); bg.clip();
    bg.strokeStyle = "#ffffff30"; bg.lineWidth = .7;
    for (const factor of [.22,.46,.68,.86]) {
      bg.beginPath(); bg.ellipse(0,0,radius*factor,radius,0,0,TAU); bg.stroke();
      for (const sign of [-1,1]) {
        bg.beginPath(); bg.ellipse(0,sign*radius*factor,radius*Math.sqrt(1-factor*factor),radius*.08,0,0,TAU); bg.stroke();
      }
    }
    bg.restore();
    for (const lane of lanes) path(bg, lane, true);
    bg.fillStyle = "#eef5e8";
    bg.font = "600 14px YKText, sans-serif";
    bg.fillText(labels[index], 14, 24);
    bg.fillStyle = "#cced87";
    bg.textAlign = "right"; bg.font = "700 11px YKText, sans-serif";
    bg.fillText("DEMO", w-14, 23);
    function frame(t) {
      ctx.drawImage(cache,0,0,w,h);
      for (const lane of lanes) {
        const mean = t*TAU / duration * (lane ? 1.35 : 1) + .53 + lane*2;
        let u = mean;
        for (let k=0;k<4;k++) u -= (u-e*Math.sin(u)-mean)/(1-e*Math.cos(u));
        const [x,y,z] = position(u,lane);
        if (z < 0 && Math.hypot(x-cx,y-cy) < radius) continue;
        const color = lane ? "#a7dcfc" : "#e0fb8b";
        circle(ctx,x,y,10,color+"33"); circle(ctx,x,y,5,"#101920"); circle(ctx,x,y,3.8,color);
      }
    }
    frame(0);
    return frame;
  }
  window.PortraitMedia = { graph, scene, duration };
})();
