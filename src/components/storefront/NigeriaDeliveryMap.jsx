"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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
    facing: dx < 0 ? -1 : 1,
  };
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

// Spread-out subset that stays legible when the map is scaled down on phones.
const COMPACT_MAP_LABEL_STATES = new Set([
  "Sokoto",
  "Kano",
  "Borno",
  "Kwara",
  "Abuja (FCT)",
  "Adamawa",
  "Edo",
  "Enugu",
  "Rivers",
]);

function getMapStateLabel(stateName) {
  return stateName === "Abuja (FCT)" ? "Abuja" : stateName;
}

export function NigeriaDeliveryMap({
  className,
  variant = "light",
  selectedState,
  onSelectState,
  initialAutoPlay = true,
  footer = null,
  cardClassName = "",
  hideQuickChips = false,
}) {
  const isDark = variant === "dark";
  const isControlled = typeof selectedState === "string" && typeof onSelectState === "function";
  const uid = useId().replace(/:/g, "");
  const headlightId = `${uid}-busHeadlight`;
  const bodyGradId = `${uid}-busBodyGrad`;
  const stripeGradId = `${uid}-busStripeGrad`;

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

  const [internalStateName, setInternalStateName] = useState("Abuja (FCT)");
  const selectedStateName = isControlled ? selectedState : internalStateName;
  const setSelectedState = useCallback(
    (updater) => {
      if (isControlled) {
        const next =
          typeof updater === "function" ? updater(selectedState) : updater;
        if (next && next !== selectedState) onSelectState(next);
      } else {
        setInternalStateName(updater);
      }
    },
    [isControlled, onSelectState, selectedState]
  );

  const [lockedStateName, setLockedStateName] = useState(null);
  const [hoveredStateName, setHoveredStateName] = useState(null);
  const [autoPlay, setAutoPlay] = useState(initialAutoPlay);
  const [tripStatus, setTripStatus] = useState("driving"); // "driving" | "arrived" | "hub"

  const svgRef = useRef(null);
  const busGroupRef = useRef(null);
  const trailPathRef = useRef(null);
  const reducedMotionRef = useRef(false);
  const canHoverRef = useRef(true);
  const busScaleRef = useRef(1.05);
  const progressRef = useRef(0);
  const activeRouteRef = useRef(null);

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
    setSelectedState((current) => {
      const candidates = tourTargets.filter(
        (item) => item.entry.state !== current
      );
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      return next ? next.entry.state : current;
    });
  }, [setSelectedState, tourTargets]);

  const applyBusAtProgress = useCallback((progress, geom, scale) => {
    const bus = busGroupRef.current;
    if (!bus) return;
    if (!geom) {
      bus.setAttribute(
        "transform",
        `translate(${LAGOS_HUB.x} ${LAGOS_HUB.y}) scale(${scale.toFixed(3)})`
      );
      return;
    }
    const trail = trailPathRef.current;
    if (!trail) return;
    const length = trail.getTotalLength();
    if (!Number.isFinite(length) || length <= 0) return;

    const clamped = Math.max(0, Math.min(1, progress));
    const distance = clamped * length;
    const point = trail.getPointAtLength(distance);
    const before = trail.getPointAtLength(Math.max(0, distance - 1));
    const after = trail.getPointAtLength(Math.min(length, distance + 1));
    const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
    const facing = geom.facing || 1;

    bus.setAttribute(
      "transform",
      `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${angle.toFixed(1)}) scale(${scale.toFixed(3)} ${(scale * facing).toFixed(3)})`
    );
    trail.setAttribute("stroke-dasharray", length.toFixed(2));
    trail.setAttribute("stroke-dashoffset", ((1 - clamped) * length).toFixed(2));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    canHoverRef.current = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;

    const computeScale = (width) => {
      if (!width || width <= 0) return 1.05;
      if (width < 340) return 1.38;
      if (width < 460) return 1.26;
      if (width < 600) return 1.14;
      return 1.05;
    };

    const syncScale = (width) => {
      const nextScale = computeScale(width);
      busScaleRef.current = nextScale;
      applyBusAtProgress(progressRef.current, activeRouteRef.current, nextScale);
    };

    const svgEl = svgRef.current;
    if (svgEl) {
      syncScale(svgEl.getBoundingClientRect().width);
    }

    if (typeof ResizeObserver !== "undefined" && svgEl) {
      const observer = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect) syncScale(rect.width);
      });
      observer.observe(svgEl);
      return () => observer.disconnect();
    }

    const onResize = () => {
      if (svgRef.current) syncScale(svgRef.current.getBoundingClientRect().width);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [applyBusAtProgress]);

  // Sample by exact pixel path length so the bus and revealed trail stay locked on all screen sizes.
  useEffect(() => {
    const bus = busGroupRef.current;
    if (!bus) return;
    activeRouteRef.current = routeGeom;

    if (!routeGeom) {
      progressRef.current = 0;
      setTripStatus("hub");
      applyBusAtProgress(0, null, busScaleRef.current);
      return;
    }

    const trail = trailPathRef.current;
    if (!trail) return;
    const length = trail.getTotalLength();

    if (reducedMotionRef.current) {
      progressRef.current = 1;
      applyBusAtProgress(1, routeGeom, busScaleRef.current);
      setTripStatus("arrived");
      return;
    }

    setTripStatus("driving");
    progressRef.current = 0;
    applyBusAtProgress(0, routeGeom, busScaleRef.current);

    const duration = Math.max(2000, Math.min(3300, length * 7));
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = (1 - Math.cos(Math.PI * elapsed)) / 2;
      progressRef.current = eased;
      applyBusAtProgress(eased, routeGeom, busScaleRef.current);

      if (elapsed < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setTripStatus("arrived");
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [routeGeom, applyBusAtProgress]);

  // Pause stops the tour from dispatching a new trip, without restarting the current one.
  useEffect(() => {
    if (tripStatus === "driving" || !autoPlay || lockedStateName || reducedMotionRef.current) return;
    const timer = setTimeout(pickRandomNext, tripStatus === "hub" ? 2200 : 2600);
    return () => clearTimeout(timer);
  }, [tripStatus, autoPlay, lockedStateName, pickRandomNext]);

  // Hover only previews the state name tooltip on devices with a real mouse/fine pointer.
  const handleHoverState = (stateName) => {
    if (!canHoverRef.current) return;
    setHoveredStateName(stateName);
  };

  // Click/tap selects the state; in auto-tour mode it also locks until unlocked.
  const handleClickState = (stateName) => {
    setHoveredStateName(null);
    if (!isControlled && lockedStateName === stateName) {
      setLockedStateName(null);
      return;
    }
    if (!isControlled) {
      setLockedStateName(stateName);
    } else {
      setAutoPlay(false);
    }
    setSelectedState(stateName);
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
    <div className={cn("relative min-w-0 w-full max-w-full select-none", className)}>
      <div
        onMouseLeave={() => setHoveredStateName(null)}
        className={cn(
          "overflow-hidden rounded-2xl border p-3.5 sm:p-6",
          isDark
            ? "border-white/10 bg-primary-900/50"
            : "border-[#D6DFDC] bg-white shadow-[0_18px_46px_-30px_rgba(13,26,61,0.18)]",
          cardClassName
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
                    ? "bg-[#C9A24B] motion-safe:animate-pulse"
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
              aria-label={
                autoPlay && !lockedStateName
                  ? "Tour On - pause map tour"
                  : lockedStateName
                    ? "Resume map tour"
                    : "Paused - resume map tour"
              }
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
            ref={svgRef}
            viewBox={NIGERIA_VIEWBOX}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={`Interactive map of Nigeria showing a delivery bus travelling from Lagos to ${activeItem.entry.state}`}
            className="block aspect-[6/5] h-auto w-full touch-manipulation overflow-visible"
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
                fill="none"
                stroke={isDark ? "#e3b956" : "#9C0F0F"}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeDasharray="1000"
                strokeDashoffset="1000"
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
                      "font-sans text-[12.5px] font-medium sm:block sm:text-[9px]",
                      COMPACT_MAP_LABEL_STATES.has(hub.state) ? "block" : "hidden",
                      isDark ? "fill-white/35" : "fill-[#0D1A3D]/35"
                    )}
                  >
                    {getMapStateLabel(hub.state)}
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
              <polygon
                points="14.5,-1.5 29,-7.5 29,4 14.5,1.8"
                fill={`url(#${headlightId})`}
                className={cn(
                  "motion-safe:transition-opacity motion-safe:duration-300",
                  tripStatus === "driving" ? "opacity-75" : "opacity-0"
                )}
              />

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
                  fill={`url(#${bodyGradId})`}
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
                  fill={`url(#${stripeGradId})`}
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
              <linearGradient id={headlightId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1B3270" />
                <stop offset="55%" stopColor="#0D1A3D" />
                <stop offset="100%" stopColor="#081129" />
              </linearGradient>
              <linearGradient id={stripeGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#C9A24B" />
                <stop offset="55%" stopColor="#EAD08B" />
                <stop offset="100%" stopColor="#C9A24B" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Mobile Quick-Select State Chips (Easy Thumb Dispatch) */}
        {!hideQuickChips && (
          <div
            className="no-scrollbar mt-2 flex w-full max-w-full gap-1.5 overflow-x-auto pb-1 sm:hidden"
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
        )}

        {/* Clean Responsive Telemetry Bar */}
        {footer ? (
          footer
        ) : (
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
        )}
      </div>

      <p
        className={cn(
          "mt-2.5 text-center text-[11px]",
          isDark ? "text-white/50" : "text-gray-500"
        )}
      >
        <span className="sm:hidden">
          Tap a state or quick chip to lock and dispatch the bus.
        </span>
        <span className="hidden sm:inline">
          Hover to preview state name · click any state to lock and dispatch the bus.
        </span>
      </p>
    </div>
  );
}
