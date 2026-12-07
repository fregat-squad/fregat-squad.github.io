(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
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
  const resize = new ResizeObserver(paintGarland);
  resize.observe(garland);
  function syncSnow() {
    document.body.classList.toggle('snow-paused', document.hidden);
  }
  document.addEventListener('visibilitychange', syncSnow);
  syncSnow();

  const sky = document.querySelector(".winter-sky");
  let drift = 0;
  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || motion.matches || document.body.classList.contains("arcade")) return;
    const offset = Math.round((event.clientX / innerWidth - .5) * 12);
    if (offset !== drift) {
      drift = offset;
      sky.style.setProperty("--snow-offset", offset + "px");
    }
  }, { passive: true });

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
