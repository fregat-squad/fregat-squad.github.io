(() => {
  const settings = { color: "#ffffff", variant: "snowflake", density: .5, speed: 1, wind: .25,
    flakeSize: 1, pixelSize: 3, glow: .8, mouseInteraction: true };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, active: false };

  function flakeSprite() {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 15;
    const brush = sprite.getContext("2d");
    brush.fillStyle = settings.color;
    brush.shadowColor = settings.color;
    brush.shadowBlur = settings.glow;
    const rows = ["000010000","000111000","100010001","110010011","011111110",
      "110010011","100010001","000111000","000010000"];
    rows.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === "1") brush.fillRect(x + 3, y + 3, 1, 1);
    }));
    return brush.getImageData(0, 0, 15, 15).data;
  }
  const sprite = flakeSprite();
  // Cache only visible pixels. Both snow layers reuse the original glowing sprite.
  const mask = [];
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 15; x++) {
      const alpha = sprite[(y * 15 + x) * 4 + 3];
      if (alpha) mask.push({ dx: x - 7, dy: y - 7, alpha });
    }
  }

  class PixelSnow {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.flakes = [];
      this.bounds = canvas.getBoundingClientRect();
      this.resize();
    }
    resize() {
      const box = this.canvas.getBoundingClientRect();
      this.bounds = box;
      if (!box.width || !box.height) return;
      this.canvas.width = Math.ceil(box.width / settings.pixelSize);
      this.canvas.height = Math.ceil(box.height / settings.pixelSize);
      this.ctx.imageSmoothingEnabled = false;
      this.image = this.ctx.createImageData(this.canvas.width, this.canvas.height);
      this.pixels = new Uint32Array(this.image.data.buffer);
      const count = Math.min(290, Math.ceil(box.width * box.height * settings.density / 2600));
      this.flakes = Array.from({length:count}, () => ({
        x:Math.random() * box.width, y:Math.random() * box.height,
        depth:Math.random() ** 2, phase:Math.random() * Math.PI * 2
      }));
      this.paint(0, 0);
    }
    paint(dt, time) {
      const { width, height, left, top } = this.bounds;
      if (!width || !height) return;
      const ctx = this.ctx;
      const stride = this.image.width;
      this.pixels.fill(0);
      for (const flake of this.flakes) {
        const speed = (18 + 52 * flake.depth) * settings.speed;
        flake.x += dt * (speed * settings.wind + Math.sin(time * .65 + flake.phase) * 7);
        flake.y += dt * speed;
        if (settings.mouseInteraction && pointer.active) {
          const dx = flake.x - (pointer.x - left), dy = flake.y - (pointer.y - top);
          const squared = dx * dx + dy * dy;
          if (squared > 0 && squared < 110 * 110) {
            const distance = Math.sqrt(squared);
            const push = dt * (110 - distance) * 1.65 / distance;
            flake.x += dx * push;
            flake.y += dy * push;
          }
        }
        flake.x = (flake.x + width + 60) % (width + 40) - 20;
        if (flake.y > height + 12) flake.y = -12;
        const x = Math.round(flake.x / settings.pixelSize), y = Math.round(flake.y / settings.pixelSize);
        const opacity = .35 + flake.depth * .6;
        if (flake.depth < .68) {
          if (x >= 0 && x < stride && y >= 0 && y < this.image.height)
            this.pixels[y * stride + x] = (Math.round(255 * opacity) << 24) | 0xffffff;
        } else {
          for (const { dx, dy, alpha } of mask) {
            const px = x + dx, py = y + dy;
            if (px >= 0 && px < stride && py >= 0 && py < this.image.height)
              this.pixels[py * stride + px] = (Math.round(alpha * opacity) << 24) | 0xffffff;
          }
        }
      }
      ctx.putImageData(this.image, 0, 0);
    }
  }

  const layers = [...document.querySelectorAll(".pixel-snow")].map(canvas => new PixelSnow(canvas));
  let frame = 0, last = 0;
  function snowFrame(time) {
    const interval = document.body.classList.contains("arcade") ? 32 : 16;
    if (!last || time - last >= interval) {
      const dt = last ? Math.min((time - last) / 1000, .08) : 0;
      for (const layer of layers) layer.paint(dt, time / 1000);
      last = time;
    }
    frame = requestAnimationFrame(snowFrame);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    last = 0;
    pointer.active = false;
    if (!document.hidden && !motion.matches && !document.body.classList.contains("in-maze")) {
      frame = requestAnimationFrame(snowFrame);
    }
  }

  // Draw the fir once per layout change. The lights have a separate, lightweight animation.
  const garland = document.querySelector(".winter-garland");
  const lights = document.createElement("div");
  lights.className = "garland-lights";
  lights.setAttribute("aria-hidden", "true");
  garland.after(lights);
  function paintGarland() {
    const { width: w, height: h } = garland.getBoundingClientRect();
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    garland.width = w * ratio;
    garland.height = h * ratio;
    const c = garland.getContext("2d");
    c.scale(ratio, ratio);
    const yAt = x => Math.sin(Math.PI * x / w) * h * .50 - 4;
    function line(x, y, endX, endY, color, size) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(endX, endY); c.strokeStyle = color; c.lineWidth = size; c.stroke();
    }
    const greens = ["#375b4c", "#688072", "#23463a", "#90a18a"];
    for (let x = -6; x <= w + 10; x += 2) {
      const y = yAt(x);
      line(x, y, x + 3, yAt(x + 3), "#553f2e", 3);
      const n = Math.round((x + 6) / 2);
      const length = h * (.09 + .24 * (.5 + .5 * Math.sin(n * 8.7)));
      const lean = x < w * .5 ? 1 : -1;
      line(x, y, x + lean * length * .82, y + length * Math.sin(n * 2.45), greens[n % 4], 1.5);
    }
    lights.replaceChildren();
    const count = Math.max(5, Math.round(w / 40));
    for (let i = 0; i < count; i++) {
      const x = (i + .5) * w / count;
      const y = yAt(x);
      line(x, y, x, y + 8, "#453b29", 1.5);
      const lamp = document.createElement("i");
      lamp.style.left = 100 * x / w + "%";
      lamp.style.top = (y + 6) / h * 100 + "%";
      lamp.style.animationDelay = -(i * .71) + "s";
      lights.append(lamp);
    }
  }
  const resize = new ResizeObserver(entries => {
    for (const entry of entries) {
      if (entry.target === garland) paintGarland();
      else layers.find(layer => layer.canvas === entry.target)?.resize();
    }
  });
  layers.forEach(layer => resize.observe(layer.canvas));
  resize.observe(garland);
  document.addEventListener("pointermove", e => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = e.pointerType === "mouse";
  }, {passive:true});
  document.documentElement.addEventListener("pointerleave", () => { pointer.active = false; });
  document.addEventListener("visibilitychange", syncMotion);
  window.addEventListener("fregat:view", syncMotion);
  motion.addEventListener("change", syncMotion);
  syncMotion();

  const gift = document.querySelector(".winter-gift");
  let timer;
  function closeGift() {
    clearTimeout(timer);
    gift.classList.remove("open");
    gift.querySelectorAll(".gift-spark").forEach(spark => spark.remove());
  }
  gift.addEventListener("click", () => {
    closeGift();
    gift.classList.add("open");
    if (!motion.matches) {
      for (let i = 0; i < 13; i++) {
        const spark = document.createElement("span");
        spark.className = "gift-spark"; spark.setAttribute("aria-hidden", "true");
        spark.textContent = i % 2 ? "✦" : "❄";
        gift.append(spark);
        const angle = Math.PI * (.9 + i / 13 * 1.05);
        const radius = 30 + Math.random() * 48;
        const end = "translate(" + Math.cos(angle) * radius + "px," + Math.sin(angle) * radius + "px) scale(.5)";
        spark.animate([{opacity:0,transform:"scale(.3)"},{opacity:1,offset:.2},{opacity:0,transform:end}],
          {duration:850 + Math.random()*300,easing:"ease-out"}).onfinish = () => spark.remove();
      }
    }
    timer = setTimeout(closeGift, 1550);
  });
  window.addEventListener("fregat:view", closeGift);
})();
