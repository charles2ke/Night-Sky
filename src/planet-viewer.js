import { el } from './commons.js';

const SIZE = 320;
const TAU = 2 * Math.PI;

// Map each visible point on a unit sphere to its longitude, latitude and
// brightness under a fixed light. Only the texture moves during rotation.
function projectSphere() {
  const longitude = new Uint16Array(SIZE * SIZE);
  const row = new Uint32Array(SIZE * SIZE);
  const light = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < light.length; i++) {
    const x = ((i % SIZE) + 0.5) * 2 / SIZE - 1;
    const y = (Math.floor(i / SIZE) + 0.5) * 2 / SIZE - 1;
    const z = Math.sqrt(1 - x * x - y * y);
    if (Number.isNaN(z)) continue;
    longitude[i] = 360 + Math.atan2(x, z) * 720 / TAU;
    row[i] = Math.floor(180 + Math.asin(y) * 720 / TAU) * 720;
    light[i] = 0.15 + Math.max(0, 0.7 * z - 0.6 * x - 0.38 * y);
  }
  return { longitude, row, light };
}

// Stylised terrain and cloud belts, seamless across the longitude boundary.
function surface(planet) {
  const pixels = new Uint8ClampedArray(720 * 360 * 3);
  const base = planet.color.match(/\w\w/g).map((hex) => parseInt(hex, 16));
  const bands = ['jupiter', 'saturn', 'uranus', 'neptune', 'venus'].includes(planet.id);
  for (let y = 0; y < 360; y++) {
    const lat = (y - 180) * TAU / 720;
    for (let x = 0; x < 720; x++) {
      const lon = x * TAU / 720;
      const swirl = Math.sin(5 * lon + 3 * Math.sin(6 * lat)) + 0.5 * Math.sin(13 * lon - 19 * lat)
        + 0.2 * Math.sin(37 * lon + 47 * lat);
      const belt = lat + 0.022 * swirl;
      let color = base;
      const shade = bands
        ? 1 + 0.14 * Math.sin(23 * belt) + 0.08 * Math.cos(65 * belt) + 0.06 * swirl
        : 1 + 0.15 * swirl + 0.08 * Math.cos(12 * lat + swirl);
      if (planet.id === 'earth' && swirl + Math.cos(3 * lon - lat) > 0.8) color = [94, 154, 102];
      if (['earth', 'mars'].includes(planet.id) && Math.abs(lat) > 1.22 + swirl * 0.08) color = [225, 235, 245];
      for (let c = 0; c < 3; c++) pixels[(y * 720 + x) * 3 + c] = color[c] * shade;
    }
  }
  return pixels;
}

export function buildPlanetViewer(planets) {
  const viewer = el('figure', 'diagram planet-viewer');
  const canvas = el('canvas');
  canvas.width = 720;
  canvas.height = 360;
  canvas.setAttribute('role', 'img');
  const ctx = canvas.getContext('2d');
  const globe = el('canvas');
  globe.width = globe.height = SIZE;
  const buffer = globe.getContext('2d');
  const frame = buffer.createImageData(SIZE, SIZE);
  const { longitude, row, light } = projectSphere();

  const controls = el('div', 'planet-controls');
  const select = el('select');
  select.setAttribute('aria-label', 'Planet');
  for (const planet of planets) select.add(new Option(planet.name, planet.id));
  select.value = 'saturn';
  const angle = el('input');
  angle.type = 'range';
  angle.max = '360';
  angle.value = '0';
  angle.setAttribute('aria-label', 'Rotation in degrees');
  const play = el('button');
  controls.append(select, angle, play);
  viewer.append(el('figcaption', 'diagram-title', '3D planet explorer · Illustrative surfaces and spin speeds'),
    canvas, controls);

  let texture;
  function draw() {
    const offset = 720 - Math.round(angle.valueAsNumber * 2);
    for (let i = 0; i < light.length; i++) {
      if (!light[i]) continue;
      const index = (row[i] + (longitude[i] + offset) % 720) * 3;
      for (let c = 0; c < 3; c++) frame.data[i * 4 + c] = texture[index + c] * light[i];
      frame.data[i * 4 + 3] = 255;
    }
    buffer.putImageData(frame, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    function rings(start) {
      if (select.value !== 'saturn') return;
      for (let r = 206; r < 336; r += 2) {
        if (r > 286 && r < 298) continue;
        ctx.beginPath();
        ctx.ellipse(360, 180, r, r * 0.24, -0.22, start, start + Math.PI);
        ctx.strokeStyle = `rgba(239, 212, 165, ${0.55 + 0.25 * Math.sin(r)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    rings(Math.PI);
    ctx.save();
    ctx.translate(360, 180);
    if (select.value === 'saturn') ctx.rotate(-0.22);
    ctx.drawImage(globe, -SIZE / 2, -SIZE / 2);
    ctx.restore();
    rings(0);
  }

  function changePlanet() {
    const planet = planets[select.selectedIndex];
    canvas.setAttribute('aria-label', `3D model of ${planet.name}`);
    texture = surface(planet);
    draw();
  }

  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false;
  let timer;
  function playback(active) {
    playing = active;
    play.textContent = playing ? 'Pause rotation' : 'Play rotation';
    clearInterval(timer);
    if (visible && playing) {
      timer = setInterval(() => {
        angle.value = (angle.valueAsNumber + 1) % 360;
        draw();
      }, 50);
    }
  }
  select.onchange = changePlanet;
  play.onclick = () => playback(!playing);
  angle.oninput = () => {
    playback(false);
    draw();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback(playing);
  }).observe(canvas);
  changePlanet();
  playback(playing);
  return viewer;
}
