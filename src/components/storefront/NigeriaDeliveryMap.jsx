"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lock, Pause, Play, X } from "lucide-react";
import {
  DESTINATION_HUBS,
  LAGOS_HUB,
  NIGERIA_OUTLINE,
  NIGERIA_STATES,
  NIGERIA_VIEWBOX,
} from "@/data/nigeriaMapData";
import { getStatePinCoord, getStateShippingByName } from "@/data/nigeriaShipping";
import { catalogService } from "@/services";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

function getZoneForState(stateName) {
  const shippingZones = catalogService.getShippingZones();
  return (
    shippingZones.find((zone) => zone.states.includes(stateName)) ||
    shippingZones[shippingZones.length - 1]
  );
}

function getCurveGeometry(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const lift = Math.min(36, dist * 0.13);
  const cx = mx - (dy / dist) * lift * 0.22;
  const cy = my - Math.abs(dx / dist) * lift * 0.45 - 8;
  return {
    d: `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`,
    x1,
    y1,
    cx,
    cy,
    x2,
    y2,
    dist,
  };
}

function sampleQuadBezier(g, t) {
  const inv = 1 - t;
  const x = inv * inv * g.x1 + 2 * inv * t * g.cx + t * t * g.x2;
  const y = inv * inv * g.y1 + 2 * inv * t * g.cy + t * t * g.y2;
  const dx = 2 * inv * (g.cx - g.x1) + 2 * t * (g.x2 - g.cx);
  const dy = 2 * inv * (g.cy - g.y1) + 2 * t * (g.y2 - g.cy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const flipY = dx < 0 ? -1 : 1;
  return { x, y, angle, flipY };
}

const MOBILE_QUICK_STATES = [
  "Abuja (FCT)",
  "Oyo",
  "Kwara",
  "Kano",
  "Rivers",
  "Enugu",
  "Kaduna",
  "Edo",
  "Cross River",
];

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function NigeriaDeliveryMap({ className, variant = "light" }) {
  const isDark = variant === "dark";

  // Precompute geometry for all 36 states + FCT once
  const stateItems = useMemo(() => {
    const [vbW, vbH] = NIGERIA_VIEWBOX.split(" ").slice(2).map(Number);
    const hubByState = new Map(DESTINATION_HUBS.map((h) => [h.state, h]));

    return NIGERIA_STATES.map((poly) => {
      const entry = getStateShippingByName(poly.name);
      const hub = hubByState.get(entry.state) || null;
      const pin = hub
        ? { x: hub.x, y: hub.y }
        : getStatePinCoord(entry, poly.d);

      return {
        poly,
        entry,
        hub,
        pin,
        leftPct: (pin.x / (vbW || 600)) * 100,
        topPct: (pin.y / (vbH || 500)) * 100,
        label: hub ? hub.city : entry.state,
      };
    });
  }, []);

  const tourTargets = useMemo(
    () => stateItems.filter((item) => !item.entry.isLagos),
    [stateItems]
  );

  const [selectedStateName, setSelectedStateName] = useState("Abuja (FCT)");
  const [lockedStateName, setLockedStateName] = useState(null);
  const [hoveredStateName, setHoveredStateName] = useState(null);
  const [autoPlay, setAutoPlay] = useState(true);
  const [tripStatus, setTripStatus] = useState("driving"); // "driving" | "arrived" | "hub"

  const busGroupRef = useRef(null);
  const trailPathRef = useRef(null);
  const rafRef = useRef(null);
  const autoTimerRef = useRef(null);
  const reducedMotionRef = useRef(false);
  const isCompactRef = useRef(false);

  const activeItem = useMemo(
    () =>
      stateItems.find((item) => item.entry.state === selectedStateName) ||
      stateItems[0],
    [stateItems, selectedStateName]
  );

  const hoveredItem = useMemo(
    () =>
      hoveredStateName
        ? stateItems.find((item) => item.entry.state === hoveredStateName) || null
        : null,
    [stateItems, hoveredStateName]
  );

  const activeZone = useMemo(
    () => getZoneForState(activeItem?.entry.state || "Lagos"),
    [activeItem]
  );

  const routeGeom = useMemo(() => {
    if (!activeItem || activeItem.entry.isLagos) return null;
    return getCurveGeometry(
      LAGOS_HUB.x,
      LAGOS_HUB.y,
      activeItem.pin.x,
      activeItem.pin.y
    );
  }, [activeItem]);

  const pickRandomNext = useCallback(() => {
    if (tourTargets.length <= 1) return;
    setSelectedStateName((current) => {
      const candidates = tourTargets.filter(
        (item) => item.entry.state !== current
      );
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      return next ? next.entry.state : current;
    });
  }, [tourTargets]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const syncCompact = () => {
      isCompactRef.current = window.innerWidth < 640;
    };
    syncCompact();
    window.addEventListener("resize", syncCompact, { passive: true });
    return () => window.removeEventListener("resize", syncCompact);
  }, []);

  // Animate the delivery bus along the quadratic curve from Lagos to active state
  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);

    const busScale = isCompactRef.current ? 1.32 : 1.05;

    if (!routeGeom || !activeItem) {
      setTripStatus("hub");
      if (busGroupRef.current) {
        busGroupRef.current.setAttribute(
          "transform",
          `translate(${LAGOS_HUB.x.toFixed(1)} ${LAGOS_HUB.y.toFixed(1)}) scale(${busScale})`
        );
      }
      if (autoPlay && !lockedStateName) {
        autoTimerRef.current = setTimeout(pickRandomNext, 2200);
      }
      return;
    }

    const applyPosition = (progress, rawT = 1) => {
      const p = sampleQuadBezier(routeGeom, progress);
      const bob = rawT < 1 ? Math.sin(rawT * Math.PI * 10) * 0.45 : 0;
      const scaleX = isCompactRef.current ? 1.32 : 1.05;
      const scaleY = scaleX * p.flipY;
      if (busGroupRef.current) {
        busGroupRef.current.setAttribute(
          "transform",
          `translate(${p.x.toFixed(2)} ${(p.y + bob).toFixed(2)}) rotate(${p.angle.toFixed(1)}) scale(${scaleX} ${scaleY})`
        );
      }
      if (trailPathRef.current) {
        trailPathRef.current.setAttribute(
          "stroke-dashoffset",
          String((1 - progress).toFixed(4))
        );
      }
    };

    if (reducedMotionRef.current) {
      applyPosition(1, 1);
      setTripStatus("arrived");
      return;
    }

    setTripStatus("driving");
    applyPosition(0, 0);

    const duration = Math.max(1500, Math.min(2500, routeGeom.dist * 5.2));
    const startTime = performance.now();

    const tick = (now) => {
      const rawT = Math.min(1, (now - startTime) / duration);
      const eased = easeInOutCubic(rawT);
      applyPosition(eased, rawT);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setTripStatus("arrived");
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [routeGeom, activeItem, autoPlay, lockedStateName, pickRandomNext]);

  // Once arrived, wait briefly then drive to another random state (unless paused or locked)
  useEffect(() => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (
      tripStatus !== "arrived" ||
      !autoPlay ||
      lockedStateName ||
      reducedMotionRef.current
    ) {
      return;
    }
    autoTimerRef.current = setTimeout(pickRandomNext, 2600);
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [tripStatus, autoPlay, lockedStateName, pickRandomNext]);

  // Hover only previews the state name tooltip and tint without moving the bus
  const handleHoverState = (stateName) => {
    setHoveredStateName(stateName);
  };

  // Click locks the bus onto that state (clicking the already-locked state unlocks it)
  const handleClickState = (stateName) => {
    if (lockedStateName === stateName) {
      setLockedStateName(null);
      return;
    }
    setLockedStateName(stateName);
    setSelectedStateName(stateName);
  };

  const unlockAndResume = () => {
    setLockedStateName(null);
    setAutoPlay(true);
    if (tripStatus === "arrived" || tripStatus === "hub") {
      pickRandomNext();
    }
  };

  const labelAnchor =
    activeItem.pin.x > 420
      ? "end"
      : activeItem.pin.x < 110
        ? "start"
        : "middle";
  const labelDx =
    labelAnchor === "end" ? -10 : labelAnchor === "start" ? 10 : 0;
  const labelDy = activeItem.pin.y < 75 ? 18 : -12;

  return (
    <div className={cn("relative select-none", className)}>
      <div
        onMouseLeave={() => setHoveredStateName(null)}
        className={cn(
          "rounded-2xl border p-3.5 sm:p-6",
          isDark
            ? "border-white/10 bg-primary-900/50"
            : "border-[#D6DFDC] bg-white shadow-[0_18px_46px_-30px_rgba(13,26,61,0.18)]"
        )}
      >
        {/* Top Bar: Live Route Status + Lock / Play-Pause Controls */}
        <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5 sm:px-1">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium sm:text-[11.5px]">
            <span
              className={cn(
                "size-2 shrink-0 rounded-full transition-colors",
                lockedStateName
                  ? "bg-[#9A7A2E]"
                  : tripStatus === "driving"
                    ? "animate-pulse bg-[#C9A24B]"
                    : "bg-emerald-500"
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                "truncate",
                isDark ? "text-white/75" : "text-gray-600"
              )}
            >
              {tripStatus === "driving"
                ? `En route to ${activeItem.entry.state}`
                : tripStatus === "hub"
                  ? "Lagos Warehouse Hub"
                  : `Arrived · ${activeItem.entry.state}`}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {lockedStateName && (
              <button
                type="button"
                onClick={unlockAndResume}
                aria-label={`Unlock ${lockedStateName} and resume tour`}
                className={cn(
                  "inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors sm:px-2.5 sm:text-[10.5px]",
                  isDark
                    ? "border-[#e3b956]/40 bg-[#e3b956]/15 text-[#EAD08B] hover:bg-[#e3b956]/25"
                    : "border-[#C9A24B]/45 bg-[#FBF6E8] text-[#7D6122] hover:bg-[#F3E7C4]"
                )}
              >
                <Lock className="size-2.5" aria-hidden="true" />
                <span className="hidden sm:inline">Locked</span>
                <X className="size-3 opacity-75" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (!autoPlay && lockedStateName) {
                  unlockAndResume();
                } else {
                  setAutoPlay((v) => !v);
                }
              }}
              aria-label={autoPlay ? "Pause map tour" : "Resume map tour"}
              className={cn(
                "inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors sm:text-[10.5px]",
                isDark
                  ? "border-white/15 bg-white/10 text-white/80 hover:bg-white/20"
                  : "border-[#DCE2EE] bg-[#F5F6F8] text-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
              )}
            >
              {autoPlay && !lockedStateName ? (
                <>
                  <Pause className="size-2.5 sm:size-3" aria-hidden="true" />
                  <span>Tour On</span>
                </>
              ) : (
                <>
                  <Play className="size-2.5 sm:size-3" aria-hidden="true" />
                  <span>{lockedStateName ? "Resume" : "Paused"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Map Canvas */}
        <div className="relative">
          {/* Compact State-Name-Only Hover Tooltip */}
          {hoveredItem && (
            <div
              role="tooltip"
              style={{
                left: `${hoveredItem.leftPct}%`,
                top: `${hoveredItem.topPct}%`,
              }}
              className={cn(
                "pointer-events-none absolute z-20 whitespace-nowrap rounded-md bg-[#0D1A3D]/95 px-2 py-0.5 text-[10.5px] font-medium leading-snug text-white shadow-sm",
                hoveredItem.leftPct < 18
                  ? "-translate-x-[18%]"
                  : hoveredItem.leftPct > 82
                    ? "-translate-x-[82%]"
                    : "-translate-x-1/2",
                hoveredItem.topPct < 16
                  ? "translate-y-2"
                  : "-translate-y-[calc(100%+6px)]"
              )}
            >
              {hoveredItem.entry.state}
            </div>
          )}

          <svg
            viewBox={NIGERIA_VIEWBOX}
            role="img"
            aria-label={`Interactive map of Nigeria showing a delivery bus travelling from Lagos to ${activeItem.entry.state}`}
            className="h-auto w-full"
          >
            {/* Quiet Base Fill */}
            <path
              d={NIGERIA_OUTLINE}
              fill={isDark ? "#10255e" : "#F8FAF9"}
            />

            {/* Interactive 36 States + FCT Polygons */}
            <g strokeLinejoin="round">
              {stateItems.map((item) => {
                const isSelected = item.entry.state === activeItem.entry.state;
                const isHovered = item.entry.state === hoveredStateName;
                const isOrigin = item.entry.isLagos;
                return (
                  <path
                    key={item.poly.name}
                    d={item.poly.d}
                    role="button"
                    tabIndex={0}
                    aria-label={`Send bus to ${item.entry.state}`}
                    onMouseEnter={() => handleHoverState(item.entry.state)}
                    onFocus={() => handleHoverState(item.entry.state)}
                    onBlur={() =>
                      setHoveredStateName((prev) =>
                        prev === item.entry.state ? null : prev
                      )
                    }
                    onClick={() => handleClickState(item.entry.state)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleClickState(item.entry.state);
                      }
                    }}
                    fill={
                      isSelected
                        ? isOrigin
                          ? isDark
                            ? "#e3b956"
                            : "#0D1A3D"
                          : isDark
                            ? "#1e3a8a"
                            : "#EAE1C8"
                        : isHovered
                          ? isDark
                            ? "rgba(227,185,86,0.22)"
                            : "#E2EAE7"
                          : isOrigin
                            ? isDark
                              ? "rgba(227,185,86,0.28)"
                              : "#DCE3F2"
                            : isDark
                              ? "#10255e"
                              : "#FFFFFF"
                    }
                    stroke={
                      isSelected
                        ? isOrigin
                          ? "#0D1A3D"
                          : isDark
                            ? "#e3b956"
                            : "#9A7A2E"
                        : isDark
                          ? "rgba(255,255,255,0.1)"
                          : "rgba(13,26,61,0.12)"
                    }
                    strokeWidth={isSelected ? "1.25" : "0.6"}
                    className="cursor-pointer outline-none transition-colors duration-200"
                  />
                );
              })}
            </g>

            {/* Clean Slim Outer Outline */}
            <path
              d={NIGERIA_OUTLINE}
              fill="none"
              stroke={isDark ? "rgba(227,185,86,0.55)" : "#C9B382"}
              strokeWidth="1.25"
              strokeLinejoin="round"
              pointerEvents="none"
            />

            {/* Subtle Background Routes */}
            <g pointerEvents="none">
              {DESTINATION_HUBS.filter(
                (h) => h.state !== activeItem.entry.state
              ).map((hub) => (
                <path
                  key={`route-${hub.id}`}
                  d={getCurveGeometry(LAGOS_HUB.x, LAGOS_HUB.y, hub.x, hub.y).d}
                  fill="none"
                  stroke={
                    isDark ? "rgba(255,255,255,0.08)" : "rgba(13,26,61,0.08)"
                  }
                  strokeWidth="0.75"
                  strokeLinecap="round"
                />
              ))}
            </g>

            {/* Active Route Base Dashed Guide */}
            {routeGeom && (
              <path
                d={routeGeom.d}
                fill="none"
                stroke={
                  isDark ? "rgba(227,185,86,0.28)" : "rgba(156,15,15,0.22)"
                }
                strokeWidth="1.5"
                strokeDasharray="4 6"
                strokeLinecap="round"
                pointerEvents="none"
              />
            )}

            {/* Animated Progress Trail Behind the Bus */}
            {routeGeom && (
              <path
                ref={trailPathRef}
                d={routeGeom.d}
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
                fill="none"
                stroke={isDark ? "#e3b956" : "#9C0F0F"}
                strokeWidth="2.1"
                strokeLinecap="round"
                pointerEvents="none"
              />
            )}

            {/* Quiet Reference City Dots */}
            {DESTINATION_HUBS.map((hub) => {
              const isActive = activeItem.entry.state === hub.state;
              if (isActive) return null;
              return (
                <g
                  key={hub.id}
                  onMouseEnter={() => handleHoverState(hub.state)}
                  onClick={() => handleClickState(hub.state)}
                  className="cursor-pointer"
                >
                  <circle cx={hub.x} cy={hub.y} r="10" fill="transparent" />
                  <circle
                    cx={hub.x}
                    cy={hub.y}
                    r="2.2"
                    fill={
                      isDark
                        ? "rgba(255,255,255,0.42)"
                        : "rgba(13,26,61,0.34)"
                    }
                  />
                  <text
                    x={hub.x + hub.dx}
                    y={hub.y + hub.dy}
                    textAnchor={hub.align}
                    paintOrder="stroke"
                    stroke={isDark ? "#0d204f" : "#FFFFFF"}
                    strokeWidth="3"
                    strokeLinejoin="round"
                    pointerEvents="none"
                    className={cn(
                      "hidden font-sans text-[9px] font-normal sm:block",
                      isDark ? "fill-white/50" : "fill-gray-500/90"
                    )}
                  >
                    {hub.city}
                  </text>
                </g>
              );
            })}

            {/* Active Destination Pin + Label */}
            {!activeItem.entry.isLagos && (
              <g pointerEvents="none">
                <circle
                  cx={activeItem.pin.x}
                  cy={activeItem.pin.y}
                  r={tripStatus === "arrived" ? "11" : "8"}
                  fill={
                    isDark
                      ? "rgba(227,185,86,0.22)"
                      : "rgba(156,15,15,0.16)"
                  }
                  className={cn(tripStatus === "arrived" && "hub-pulse")}
                />
                <circle
                  cx={activeItem.pin.x}
                  cy={activeItem.pin.y}
                  r="4"
                  fill={isDark ? "#e3b956" : "#9C0F0F"}
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                />
                {hoveredStateName !== activeItem.entry.state && (
                  <text
                    x={activeItem.pin.x + labelDx}
                    y={activeItem.pin.y + labelDy}
                    textAnchor={labelAnchor}
                    paintOrder="stroke"
                    stroke={isDark ? "#0d204f" : "#FFFFFF"}
                    strokeWidth="4"
                    strokeLinejoin="round"
                    className={cn(
                      "font-sans text-[14.5px] font-bold sm:text-[11px]",
                      isDark ? "fill-accent-200" : "fill-[#0D1A3D]"
                    )}
                  >
                    {activeItem.label}
                  </text>
                )}
              </g>
            )}

            {/* Pulsing Lagos Origin Hub */}
            <g
              onMouseEnter={() => handleHoverState("Lagos")}
              onClick={() => handleClickState("Lagos")}
              className="cursor-pointer"
            >
              <circle
                cx={LAGOS_HUB.x}
                cy={LAGOS_HUB.y}
                r="6"
                fill={isDark ? "#e3b956" : "#0D1A3D"}
                className="hub-pulse"
              />
              <circle
                cx={LAGOS_HUB.x}
                cy={LAGOS_HUB.y}
                r="4.6"
                fill={isDark ? "#e3b956" : "#0D1A3D"}
                stroke={isDark ? "#0d204f" : "#FFFFFF"}
                strokeWidth="2"
              />
              <text
                x={LAGOS_HUB.x + 2}
                y={LAGOS_HUB.y + 22}
                textAnchor="middle"
                paintOrder="stroke"
                stroke={isDark ? "#0d204f" : "#FFFFFF"}
                strokeWidth="4"
                strokeLinejoin="round"
                pointerEvents="none"
                className={cn(
                  "font-sans text-[13.5px] font-bold tracking-[0.02em] sm:text-[10.5px]",
                  isDark ? "fill-accent-200" : "fill-[#0D1A3D]"
                )}
              >
                Lagos
              </text>
            </g>

            {/* Animated Humaiddan Express Delivery Shuttle Bus */}
            <g
              ref={busGroupRef}
              transform={`translate(${LAGOS_HUB.x} ${LAGOS_HUB.y})`}
              pointerEvents="none"
            >
              {/* Soft ground contact shadow */}
              <ellipse
                cx="0.5"
                cy="5.2"
                rx="15"
                ry="3.1"
                fill="rgba(13,26,61,0.22)"
              />

              {/* Subtle headlight cone while driving */}
              {tripStatus === "driving" && (
                <polygon
                  points="14.5,-1.5 29,-7.5 29,4 14.5,1.8"
                  fill="url(#busHeadlight)"
                  opacity="0.78"
                />
              )}

              {/* Suspension group */}
              <g>
                {/* Aerodynamic outer silhouette with crisp white sticker halo */}
                <path
                  d="M-13.8,3.6 L-13.8,-5.2 C-13.8,-7.2 -12.3,-8.6 -10.3,-8.6 L5.6,-8.6 C7.6,-8.6 9.5,-7.6 10.6,-5.8 L12.5,-2.8 L14.4,-2 C15.2,-1.6 15.6,-0.9 15.6,0 L15.6,2.8 C15.6,3.6 15,4.1 14.2,4.1 L-12.7,4.1 C-13.4,4.1 -13.8,3.9 -13.8,3.6 Z"
                  fill="#FFFFFF"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />

                {/* Main navy coach body */}
                <path
                  d="M-13.8,3.6 L-13.8,-5.2 C-13.8,-7.2 -12.3,-8.6 -10.3,-8.6 L5.6,-8.6 C7.6,-8.6 9.5,-7.6 10.6,-5.8 L12.5,-2.8 L14.4,-2 C15.2,-1.6 15.6,-0.9 15.6,0 L15.6,2.8 C15.6,3.6 15,4.1 14.2,4.1 L-12.7,4.1 C-13.4,4.1 -13.8,3.9 -13.8,3.6 Z"
                  fill="url(#busBodyGrad)"
                />

                {/* Roof AC pod / rack detail */}
                <rect
                  x="-5.8"
                  y="-9.8"
                  width="7.8"
                  height="1.6"
                  rx="0.8"
                  fill="#C9A24B"
                />

                {/* Pearl roof highlight band */}
                <path
                  d="M-10.2,-7.9 L5.2,-7.9 C6.7,-7.9 8.1,-7.2 9,-6 L-12.2,-6 C-12,-7.2 -11.2,-7.9 -10.2,-7.9 Z"
                  fill="rgba(255,255,255,0.22)"
                />

                {/* Express gold livery stripe */}
                <path
                  d="M-13.8,-0.8 L15.4,-0.8 L15.5,0.9 L-13.8,0.9 Z"
                  fill="url(#busStripeGrad)"
                />

                {/* Dark tinted side windows */}
                <rect x="-11.3" y="-5.6" width="4.4" height="3.6" rx="0.9" fill="#DBEAFE" />
                <rect x="-5.8" y="-5.6" width="4.8" height="3.6" rx="0.9" fill="#DBEAFE" />
                <rect x="0.1" y="-5.6" width="4.3" height="3.6" rx="0.9" fill="#DBEAFE" />

                {/* Subtle diagonal glass sheen */}
                <path
                  d="M-10.4,-5.6 L-9.3,-5.6 L-10.8,-2 L-11.3,-2 Z"
                  fill="rgba(255,255,255,0.65)"
                />
                <path
                  d="M-4.6,-5.6 L-3.4,-5.6 L-5.1,-2 L-5.8,-2 Z"
                  fill="rgba(255,255,255,0.65)"
                />

                {/* Sloped panoramic front cab windshield */}
                <path
                  d="M5.6,-5.6 L9.3,-5.6 C10.1,-5.6 10.6,-5.2 11.1,-4.4 L12.3,-2.4 C12.4,-2.2 12.2,-2 11.9,-2 L5.6,-2 Z"
                  fill="#EFF6FF"
                />

                {/* Headlight & taillight lenses */}
                <rect x="13.8" y="-0.3" width="1.9" height="2" rx="0.7" fill="#FDE68A" />
                <rect x="-14" y="-0.2" width="1.4" height="2.4" rx="0.5" fill="#EF4444" />

                {/* Lower bumper shadow */}
                <rect x="12.2" y="2.4" width="3.5" height="1.5" rx="0.6" fill="#09122B" />

                {/* Wheel arches */}
                <circle cx="-7.2" cy="4" r="3.4" fill="#09122B" />
                <circle cx="8" cy="4" r="3.4" fill="#09122B" />

                {/* Detailed tires + silver rims + gold hubcaps */}
                <circle cx="-7.2" cy="4" r="2.7" fill="#1F2937" stroke="#E5E7EB" strokeWidth="0.65" />
                <circle cx="-7.2" cy="4" r="1.45" fill="#D1D5DB" />
                <circle cx="-7.2" cy="4" r="0.65" fill="#C9A24B" />

                <circle cx="8" cy="4" r="2.7" fill="#1F2937" stroke="#E5E7EB" strokeWidth="0.65" />
                <circle cx="8" cy="4" r="1.45" fill="#D1D5DB" />
                <circle cx="8" cy="4" r="0.65" fill="#C9A24B" />
              </g>
            </g>

            <defs>
              <linearGradient id="busHeadlight" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="busBodyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1B3270" />
                <stop offset="55%" stopColor="#0D1A3D" />
                <stop offset="100%" stopColor="#081129" />
              </linearGradient>
              <linearGradient id="busStripeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#C9A24B" />
                <stop offset="55%" stopColor="#EAD08B" />
                <stop offset="100%" stopColor="#C9A24B" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Mobile Quick-Select State Chips (Easy Thumb Dispatch) */}
        <div
          className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:hidden"
          role="group"
          aria-label="Quick select destination state"
        >
          {MOBILE_QUICK_STATES.map((stateName) => {
            const isSelected = activeItem.entry.state === stateName;
            const label = stateName === "Abuja (FCT)" ? "Abuja" : stateName;
            return (
              <button
                key={stateName}
                type="button"
                onClick={() => handleClickState(stateName)}
                className={cn(
                  "min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition-colors",
                  isSelected
                    ? isDark
                      ? "border-[#e3b956] bg-[#e3b956] text-[#0D1A3D]"
                      : "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                    : isDark
                      ? "border-white/15 bg-white/5 text-white/75"
                      : "border-[#DCE2EE] bg-[#F5F6F8] text-[#0D1A3D]"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Clean Responsive Telemetry Bar */}
        <div
          className={cn(
            "mt-2.5 flex flex-col gap-1.5 border-t pt-3.5 text-xs sm:mt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pt-4",
            isDark
              ? "border-white/10 text-white/80"
              : "border-gray-200 text-gray-600"
          )}
        >
          <p className="flex items-center gap-1.5 font-medium">
            <span>Lagos</span>
            <span aria-hidden="true" className={isDark ? "text-white/35" : "text-gray-300"}>
              →
            </span>
            <strong
              className={cn(
                "font-semibold",
                isDark ? "text-accent-200" : "text-primary-950"
              )}
            >
              {activeItem.entry.state}
            </strong>
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] tabular-nums sm:text-xs">
            <span>{activeZone.eta}</span>
            <span aria-hidden="true" className={isDark ? "text-white/25" : "text-gray-300"}>
              ·
            </span>
            <strong className={cn("font-semibold", isDark ? "text-white" : "text-[#0D1A3D]")}>
              From {formatNaira(activeZone.standardRate)}
            </strong>
            <span
              aria-hidden="true"
              className={cn("hidden sm:inline", isDark ? "text-white/25" : "text-gray-300")}
            >
              ·
            </span>
            <span className="hidden sm:inline">{activeZone.deliveryMode}</span>
          </p>
        </div>
      </div>

      <p
        className={cn(
          "mt-2.5 text-center text-[11px]",
          isDark ? "text-white/50" : "text-gray-500"
        )}
      >
        Hover to preview state name · click any state to lock and dispatch the bus.
      </p>
    </div>
  );
}
