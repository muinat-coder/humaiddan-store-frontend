/**
 * Fluid quadratic Bézier fly-to-cart animation using sampled Web Animations API keyframes.
 * Sampling along the curve eliminates the sharp mid-flight corner caused by 3-keyframe easing.
 * Respects prefers-reduced-motion and cleans up its temporary DOM node safely.
 */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const inv = 1 - t;
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
}

export function flyToCart({
  sourceEl,
  imageSrc,
  onArrive,
  onFinish,
  duration = 680,
  settleDelay = 240,
}) {
  if (typeof window === "undefined") {
    onArrive?.();
    onFinish?.();
    return;
  }

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const targetEl = document.querySelector("[data-cart-target]");

  if (prefersReduced || !sourceEl || !targetEl || !imageSrc) {
    onArrive?.();
    onFinish?.();
    return;
  }

  const start = sourceEl.getBoundingClientRect();
  const end = targetEl.getBoundingClientRect();

  if (
    start.width === 0 ||
    start.height === 0 ||
    end.width === 0 ||
    end.height === 0
  ) {
    onArrive?.();
    onFinish?.();
    return;
  }

  const size = Math.min(72, Math.max(52, start.width * 0.32));
  const startCenterX = start.left + start.width / 2;
  const startCenterY = start.top + Math.min(start.height * 0.42, start.height / 2);
  const endCenterX = end.left + end.width / 2;
  const endCenterY = end.top + end.height / 2;

  const startX = startCenterX - size / 2;
  const startY = startCenterY - size / 2;
  const dx = endCenterX - startCenterX;
  const dy = endCenterY - startCenterY;

  // Dynamic upward arc control point proportional to flight distance.
  const dist = Math.hypot(dx, dy);
  const lift = Math.min(165, Math.max(68, dist * 0.24));
  const ctrlX = dx * 0.38;
  const ctrlY = Math.min(dy * 0.12, -lift) - 22;
  const peakTilt = dx >= 0 ? -7 : 7;

  const flyer = document.createElement("div");
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "18px",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "9999",
    backgroundColor: "#ffffff",
    border: "2px solid rgba(255, 255, 255, 0.94)",
    boxShadow:
      "0 14px 32px -8px rgba(7, 19, 47, 0.32), 0 0 0 1px rgba(18, 42, 107, 0.08)",
    willChange: "transform, opacity, border-radius",
  });

  const img = document.createElement("img");
  img.src = imageSrc;
  img.alt = "";
  Object.assign(img.style, {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "50% 18%",
    display: "block",
  });
  flyer.appendChild(img);
  document.body.appendChild(flyer);

  // Sample 15 smooth frames along the quadratic Bézier path using linear timing
  // so our exact curve controls velocity with zero mid-flight kinks.
  const steps = 14;
  const keyframes = [];
  for (let i = 0; i <= steps; i++) {
    const linearT = i / steps;
    const e = easeInOutCubic(linearT);

    const x = quadBezier(0, ctrlX, dx, e);
    const y = quadBezier(0, ctrlY, dy, e);

    // Subtle lift pop on launch (0.94 → 1.08), then tuck cleanly into the cart icon (0.14).
    let scale;
    if (linearT < 0.2) {
      scale = 0.94 + (linearT / 0.2) * 0.14;
    } else {
      const shrinkT = (linearT - 0.2) / 0.8;
      scale = 1.08 - Math.pow(shrinkT, 1.35) * 0.94;
    }

    const rotate = Math.sin(linearT * Math.PI) * peakTilt;
    const borderRadius = `${Math.round(18 + linearT * 32)}px`;
    const opacity =
      linearT < 0.76 ? 1 : Math.max(0, 1 - (linearT - 0.76) / 0.24);

    keyframes.push({
      offset: linearT,
      transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`,
      borderRadius,
      opacity: Number(opacity.toFixed(3)),
    });
  }

  const animation = flyer.animate(keyframes, {
    duration,
    easing: "linear",
    fill: "forwards",
  });

  let arrived = false;
  let settleTimer = null;

  const triggerArrival = () => {
    if (arrived) return;
    arrived = true;
    onArrive?.();
    targetEl.classList.remove("cart-target-bump");
    // Force reflow so rapid consecutive clicks replay the bounce smoothly.
    void targetEl.offsetWidth;
    targetEl.classList.add("cart-target-bump");
  };

  const arriveTimer = window.setTimeout(
    triggerArrival,
    Math.round(duration * 0.88),
  );

  animation.onfinish = () => {
    window.clearTimeout(arriveTimer);
    triggerArrival();
    flyer.remove();
    if (onFinish) {
      settleTimer = window.setTimeout(() => {
        onFinish();
      }, settleDelay);
    }
  };

  animation.oncancel = () => {
    window.clearTimeout(arriveTimer);
    if (settleTimer) window.clearTimeout(settleTimer);
    flyer.remove();
  };
}
