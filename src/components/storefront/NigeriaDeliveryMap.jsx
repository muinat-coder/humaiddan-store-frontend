"use client";

import { useState } from "react";
import {
  DESTINATION_HUBS,
  LAGOS_HUB,
  NIGERIA_OUTLINE,
  NIGERIA_STATES,
  NIGERIA_VIEWBOX,
} from "@/data/nigeriaMapData";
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

function buildCurvePath(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const lift = Math.min(34, dist * 0.12);
  const cx = mx - (dy / dist) * lift * 0.22;
  const cy = my - Math.abs(dx / dist) * lift * 0.45 - 6;
  return `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
}

export function NigeriaDeliveryMap({ className, variant = "light" }) {
  const [activeHub, setActiveHub] = useState(
    DESTINATION_HUBS.find((h) => h.id === "abuja") || DESTINATION_HUBS[0],
  );
  const activeZone = getZoneForState(activeHub?.state || "Lagos");
  const isDark = variant === "dark";

  return (
    <div className={cn("relative select-none", className)}>
      <div
        className={cn(
          "rounded-2xl border p-4 sm:p-6",
          isDark
            ? "border-white/10 bg-primary-900/50"
            : "border-gray-200/80 bg-white shadow-[0_14px_40px_-28px_rgba(18,42,107,0.16)]",
        )}
      >
        <svg
          viewBox={NIGERIA_VIEWBOX}
          role="img"
          aria-label="Map of Nigeria showing dispatch routes from Lagos warehouse to major cities"
          className="h-auto w-full"
        >
          {/* Quiet Base Fill */}
          <path
            d={NIGERIA_OUTLINE}
            fill={isDark ? "#10255e" : "#FAF9F7"}
          />

          {/* Whisper-Thin State Borders */}
          <g
            fill="none"
            stroke={
              isDark ? "rgba(255,255,255,0.08)" : "rgba(18,42,107,0.08)"
            }
            strokeWidth="0.6"
            strokeLinejoin="round"
          >
            {NIGERIA_STATES.map((state) => (
              <path key={state.name} d={state.d} />
            ))}
          </g>

          {/* Clean Slim Outer Outline */}
          <path
            d={NIGERIA_OUTLINE}
            fill="none"
            stroke={isDark ? "rgba(227,185,86,0.55)" : "#C9B382"}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />

          {/* Subtle Background Routes */}
          {DESTINATION_HUBS.filter((h) => h.id !== activeHub?.id).map((hub) => (
            <path
              key={`route-${hub.id}`}
              d={buildCurvePath(LAGOS_HUB.x, LAGOS_HUB.y, hub.x, hub.y)}
              fill="none"
              stroke={
                isDark ? "rgba(255,255,255,0.1)" : "rgba(18,42,107,0.11)"
              }
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          ))}

          {/* Single Quiet Highlighted Active Route */}
          {activeHub && (
            <path
              d={buildCurvePath(
                LAGOS_HUB.x,
                LAGOS_HUB.y,
                activeHub.x,
                activeHub.y,
              )}
              fill="none"
              stroke={isDark ? "#e3b956" : "#9c0f0f"}
              strokeWidth="1.6"
              strokeDasharray="4 6"
              strokeLinecap="round"
              className="route-dash-flow"
            />
          )}

          {/* Destination City Pins */}
          {DESTINATION_HUBS.map((hub) => {
            const isActive = activeHub?.id === hub.id;
            return (
              <g
                key={hub.id}
                role="button"
                tabIndex={0}
                aria-label={`${hub.city}: ${getZoneForState(hub.state).eta}`}
                onMouseEnter={() => setActiveHub(hub)}
                onFocus={() => setActiveHub(hub)}
                onClick={() => setActiveHub(hub)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActiveHub(hub);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <circle cx={hub.x} cy={hub.y} r="14" fill="transparent" />
                {isActive && (
                  <circle
                    cx={hub.x}
                    cy={hub.y}
                    r="7"
                    fill={
                      isDark
                        ? "rgba(227,185,86,0.18)"
                        : "rgba(156,15,15,0.12)"
                    }
                  />
                )}
                <circle
                  cx={hub.x}
                  cy={hub.y}
                  r={isActive ? "3.8" : "2.4"}
                  fill={
                    isActive
                      ? isDark
                        ? "#e3b956"
                        : "#9c0f0f"
                      : isDark
                        ? "rgba(255,255,255,0.45)"
                        : "rgba(18,42,107,0.4)"
                  }
                />
                <text
                  x={hub.x + hub.dx}
                  y={hub.y + hub.dy}
                  textAnchor={hub.align}
                  paintOrder="stroke"
                  stroke={isDark ? "#0d204f" : "#FAF9F7"}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  className={cn(
                    "font-sans transition-colors",
                    isActive
                      ? isDark
                        ? "fill-accent-200 text-[10.5px] font-semibold"
                        : "fill-primary-950 text-[10.5px] font-semibold"
                      : isDark
                        ? "fill-white/55 text-[9.5px] font-normal"
                        : "fill-gray-500 text-[9.5px] font-normal",
                  )}
                >
                  {hub.city}
                </text>
              </g>
            );
          })}

          {/* Subtle Pulsing Lagos Origin Hub */}
          <g>
            <circle
              cx={LAGOS_HUB.x}
              cy={LAGOS_HUB.y}
              r="5.5"
              fill={isDark ? "#e3b956" : "#122a6b"}
              className="hub-pulse"
            />
            <circle
              cx={LAGOS_HUB.x}
              cy={LAGOS_HUB.y}
              r="4.8"
              fill={isDark ? "#e3b956" : "#122a6b"}
              stroke={isDark ? "#0d204f" : "#FFFFFF"}
              strokeWidth="2"
            />
            <text
              x={LAGOS_HUB.x + 2}
              y={LAGOS_HUB.y + 19}
              textAnchor="middle"
              paintOrder="stroke"
              stroke={isDark ? "#0d204f" : "#FAF9F7"}
              strokeWidth="3.5"
              strokeLinejoin="round"
              className={cn(
                "font-sans text-[10px] font-bold tracking-[0.02em]",
                isDark ? "fill-accent-200" : "fill-primary-500",
              )}
            >
              Lagos
            </text>
          </g>
        </svg>

        {/* Minimal Hairline Telemetry Bar */}
        <div
          className={cn(
            "mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t pt-4 text-xs",
            isDark
              ? "border-white/10 text-white/80"
              : "border-gray-200 text-gray-600",
          )}
        >
          <p className="font-medium">
            Lagos to{" "}
            <strong
              className={cn(
                "font-semibold",
                isDark ? "text-accent-200" : "text-primary-950",
              )}
            >
              {activeHub?.city}
            </strong>
          </p>
          <p className="tabular-nums">
            <span>{activeZone.eta}</span>
            <span aria-hidden="true" className="mx-2 text-gray-300">
              ·
            </span>
            <span>From {formatNaira(activeZone.standardRate)}</span>
            <span aria-hidden="true" className="mx-2 hidden text-gray-300 sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">{activeZone.deliveryMode}</span>
          </p>
        </div>
      </div>

      <p
        className={cn(
          "mt-2.5 text-center text-[11px]",
          isDark ? "text-white/50" : "text-gray-500",
        )}
      >
        Hover or tap any city to preview estimated transit from Abulegba.
      </p>
    </div>
  );
}
