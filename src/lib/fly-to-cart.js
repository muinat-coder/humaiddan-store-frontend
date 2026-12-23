/**
 * GPU-composited parabolic fly-to-cart animation using the Web Animations API.
 * Respects prefers-reduced-motion and safely cleans up its temporary DOM node.
 */
export function flyToCart({
  sourceEl,
  imageSrc,
  onArrive,
  onFinish,
  duration = 620,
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

  // If either element has zero size or is offscreen, fall back gracefully.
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

  const size = Math.min(92, Math.max(64, start.width * 0.42));
  const startX = start.left + start.width / 2 - size / 2;
  const startY = start.top + Math.min(start.height * 0.38, 120) - size / 2;
  const endX = end.left + end.width / 2 - size / 2;
  const endY = end.top + end.height / 2 - size / 2;

  const dx = endX - startX;
  const dy = endY - startY;

  // Lift cleanly into an upward curve that scales with travel distance.
  const arcLift = Math.min(130, Math.max(55, Math.abs(dx) * 0.16 + 48));
  const midX = dx * 0.46;
  const midY = Math.min(dy * 0.25, -arcLift) - 24;
  const tilt = dx >= 0 ? -8 : 8;

  const flyer = document.createElement("div");
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "16px",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "9999",
    backgroundColor: "var(--color-white, #fff)",
    border: "2px solid var(--color-accent-400, #ebc15f)",
    boxShadow: "0 18px 40px -10px rgba(7, 19, 47, 0.38)",
    willChange: "transform, opacity",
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

  const animation = flyer.animate(
    [
      {
        transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)",
        opacity: 1,
      },
      {
        transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.76) rotate(${tilt}deg)`,
        opacity: 0.98,
        offset: 0.45,
      },
      {
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.18) rotate(${tilt * 0.4}deg)`,
        opacity: 0.2,
      },
    ],
    {
      duration,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    },
  );

  let arrived = false;
  const arriveTimer = window.setTimeout(() => {
    if (arrived) return;
    arrived = true;
    onArrive?.();
    targetEl.classList.remove("cart-target-bump");
    // Trigger reflow so rapid repeated clicks replay the bounce cleanly.
    void targetEl.offsetWidth;
    targetEl.classList.add("cart-target-bump");
  }, Math.round(duration * 0.8));

  animation.onfinish = () => {
    window.clearTimeout(arriveTimer);
    if (!arrived) {
      arrived = true;
      onArrive?.();
    }
    flyer.remove();
    onFinish?.();
  };

  animation.oncancel = () => {
    window.clearTimeout(arriveTimer);
    flyer.remove();
  };
}
