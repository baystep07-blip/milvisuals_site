"use strict";

(() => {
  const turn = Math.PI * 2;
  const green = [108, 242, 63];
  const pale = [183, 255, 135];
  const coal = [35, 50, 45];
  const orbit = (radius, angle, y) => [radius * Math.cos(angle), y, radius * Math.sin(angle)];
  const move = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz];

  function rotate([x, y, z], pitch, yaw, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const a = x * cy + z * sy;
    const b = z * cy - x * sy;
    const c = y * cp - b * sp;
    return [a * cr - c * sr, a * sr + c * cr, y * sp + b * cp];
  }

  function cuboid(faces, [x, y, z], [width, height, depth], color) {
    const points = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
      [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
      .map(([a, b, c]) => [x + a * width / 2, y + b * height / 2, z + c * depth / 2]);
    for (const ids of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]]) {
      faces.push({points: ids.map(index => points[index]), color});
    }
  }

  function sphere(faces, radius, [x, y, z], colors, longitudes = 16, latitudes = 10) {
    const point = (row, col) => {
      const latitude = Math.PI * row / latitudes;
      return move(orbit(radius * Math.sin(latitude), turn * col / longitudes, radius * Math.cos(latitude)), x, y, z);
    };
    for (let row = 0; row < latitudes; row++) {
      for (let col = 0; col < longitudes; col++) {
        const pattern = Math.sin(col * 1.7 + row * .9) + Math.cos(row * 2.3 - col * .65);
        faces.push({
          points: [point(row,col), point(row + 1,col), point(row + 1,col + 1), point(row,col + 1)],
          color: colors[Math.floor((pattern + 2) * colors.length / 4) % colors.length],
        });
      }
    }
  }

  function ring(faces, radius, tube, pitch, roll, y, color) {
    const segments = 36, sides = 6;
    const point = (i, j) => {
      const angle = turn * j / sides;
      return move(rotate(orbit(radius + tube * Math.cos(angle), turn * i / segments, tube * Math.sin(angle)), pitch, 0, roll), 0, y, 0);
    };
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < sides; j++) {
        faces.push({points: [point(i,j), point(i+1,j), point(i+1,j+1), point(i,j+1)], color});
      }
    }
  }

  const models = {
    crown(faces) {
      const count = 12;
      const base = (index, inset = 0) => orbit(1.02 - inset, index * turn / count, -.55);
      const tip = (index, inset = 0) => orbit(1.15 - inset, index * turn / count, index % 2 ? .04 : .77);
      for (let i = 0; i < count; i++) {
        faces.push({points: [base(i), base(i+1), tip(i+1), tip(i)], color: i % 2 ? green : pale});
        faces.push({points: [base(i,.18), tip(i,.18), tip(i+1,.18), base(i+1,.18)], color: [60,140,47]});
        faces.push({points: [tip(i), tip(i+1), tip(i+1,.18), tip(i,.18)], color: pale});
        faces.push({points: [base(i), base(i,.18), base(i+1,.18), base(i+1)], color: green});
      }
      ring(faces, 1, .055, 0, 0, -.5, green);
      sphere(faces, .16, [0,-.2,1.09], [[224,255,166]], 8, 6);
    },
    planet(faces) {
      sphere(faces, .86, [0,0,0], [[47,104,114], [73,151,150], [108,190,171], [65,116,130]]);
      ring(faces, 1.22, .055, .33, -.27, 0, [109,219,176]);
      ring(faces, 1.4, .023, .33, -.27, 0, [174,247,207]);
      sphere(faces, .2, [1.24,.4,.15], [[181,222,202]], 10, 7);
    },
    target(faces) {
      cuboid(faces, [0,-.19,0], [.57,.77,.38], [60,88,66]);
      cuboid(faces, [0,.42,0], [.51,.49,.48], [101,141,104]);
      cuboid(faces, [-.39,-.13,0], [.19,.7,.29], coal);
      cuboid(faces, [.39,-.13,0], [.19,.7,.29], coal);
      cuboid(faces, [-.145,-.78,0], [.24,.43,.3], [53,73,58]);
      cuboid(faces, [.145,-.78,0], [.24,.43,.3], [53,73,58]);
      ring(faces, 1.13, .036, .59, .51, -.16, pale);
      ring(faces, 1.13, .043, -.61, -.44, -.16, green);
    },
    launcher(faces) {
      cuboid(faces, [0,0,0], [2.13,1.48,.23], [52,71,58]);
      cuboid(faces, [0,0,.127], [2,1.36,.027], [24,39,28]);
      cuboid(faces, [0,.52,.151], [1.85,.19,.028], [77,111,73]);
      for (let x = -.83; x < -.55; x += .12) cuboid(faces, [x,.52,.175], [.047,.047,.035], pale);
      cuboid(faces, [-.56,-.08,.154], [.59,.77,.056], [52,94,49]);
      cuboid(faces, [.35,.16,.159], [.79,.095,.045], [101,154,95]);
      cuboid(faces, [.22,-.04,.159], [.53,.073,.045], [79,111,75]);
      cuboid(faces, [.33,-.33,.178], [.77,.19,.085], green);
    },
  };

  function drawModel(card, resizeObserver) {
    const canvas = card.querySelector("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    const faces = [];
    models[card.dataset.model](faces);
    let pitch = .29;
    let yaw = -.5;
    let drag;
    let frame = 0;
    let autoTimer = 0;
    let lastAuto = 0;
    let manualUntil = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function render() {
      frame = 0;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const size = Math.min(width, height) * .35;
      const facesInView = faces.map(({points, color}) => {
        const view = points.map(point => rotate(point, pitch, yaw));
        return {view, color, depth: view.reduce((sum, point) => sum + point[2], 0) / view.length};
      }).sort((first, second) => first.depth - second.depth);

      context.clearRect(0, 0, width, height);
      context.fillStyle = "#07120982";
      context.beginPath();
      context.ellipse(width * .5, height * .83, size * .95, size * .17, 0, 0, turn);
      context.fill();
      for (const {view, color} of facesInView) {
        const [a, b, c, d] = view;
        const [ux, uy, uz] = b.map((value, axis) => value - a[axis]);
        const [vx, vy, vz] = (d ?? c).map((value, axis) => value - a[axis]);
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const length = Math.hypot(nx, ny, nz);
        const light = .64 + .36 * (length ? Math.abs((nx * -.31 + ny * .63 + nz * .71) / length) : .5);
        context.fillStyle = `rgb(${color.map(channel => Math.round(channel * light)).join(",")})`;
        context.beginPath();
        view.forEach(([x, y, z], i) => {
          const perspective = size * 5.5 / (5.5 - z);
          const px = width / 2 + x * perspective;
          const py = height * .47 - y * perspective;
          if (i === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        });
        context.closePath();
        context.fill();
      }
    }

    function update(dx, dy) {
      yaw = (yaw + dx) % turn;
      pitch = Math.max(-1.2, Math.min(1.2, pitch + dy));
      if (!frame) frame = requestAnimationFrame(render);
    }

    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      manualUntil = performance.now() + 3500;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", event => {
      if (event.pointerId !== drag?.id) return;
      manualUntil = performance.now() + 3500;
      update((event.clientX - drag.x) * .018, (event.clientY - drag.y) * .016);
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    });
    canvas.addEventListener("lostpointercapture", event => {
      if (event.pointerId === drag?.id) drag = undefined;
    });
    canvas.addEventListener("keydown", event => {
      const delta = {ArrowLeft: [-.22,0], ArrowRight: [.22,0], ArrowUp: [0,-.16], ArrowDown: [0,.16]};
      if (!Object.hasOwn(delta, event.key)) return;
      event.preventDefault();
      manualUntil = performance.now() + 3500;
      update(...delta[event.key]);
    });
    resizeObserver.set(canvas, render);
    return {
      canvas,
      setVisible(visible) {
        if (visible && !autoTimer) {
          lastAuto = performance.now();
          autoTimer = window.setInterval(() => {
            const now = performance.now();
            const elapsed = Math.min((now - lastAuto) / 1000, .2);
            lastAuto = now;
            if (document.hidden || reducedMotion.matches || drag || now < manualUntil) return;
            update(elapsed * .32, 0);
          }, 80);
        } else if (!visible && autoTimer) {
          clearInterval(autoTimer);
          autoTimer = 0;
        }
      },
    };
  }

  const redraw = new Map();
  const observer = new ResizeObserver(entries => {
    for (const {target} of entries) redraw.get(target)();
  });
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target._milModel?.setVisible(entry.isIntersecting);
  });
  for (const card of document.querySelectorAll("[data-model]")) {
    const model = drawModel(card, redraw);
    if (!model) continue;
    model.canvas._milModel = model;
    visibility.observe(model.canvas);
  }
  for (const canvas of redraw.keys()) observer.observe(canvas);
})();
