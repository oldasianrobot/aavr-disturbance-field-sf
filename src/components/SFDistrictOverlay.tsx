'use client';

import { useEffect, useState } from 'react';

import { SF_BOUNDS, COS_LAT, LNG_SPAN, LAT_SPAN, GEO_ASPECT } from '@/types/incident';

// SVG viewBox dimensions that honour the true geographic shape
const VB_H = 100;
const VB_W = VB_H * GEO_ASPECT;   // ≈ 110.4

// ── Coordinate helpers ────────────────────────────────────────────────────────
// Maps [lng, lat] → SVG units within the viewBox (cosine-corrected)
function lngLatToXY(lng: number, lat: number): [number, number] {
    const x = (lng - SF_BOUNDS.minLng) / LNG_SPAN * VB_W;
    const y = (1 - (lat - SF_BOUNDS.minLat) / LAT_SPAN) * VB_H;
    return [x, y];
}

function computeCentroid(coords: [number, number][]): [number, number] {
    const lng = coords.reduce((s, c) => s + c[0], 0) / coords.length;
    const lat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
    return [lng, lat];
}

// Convex hull (Graham scan) of [x,y] points in SVG space → outer city boundary
function cross2d(O: [number, number], A: [number, number], B: [number, number]) {
    return (A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]);
}
function convexHull(pts: [number, number][]): [number, number][] {
    const sorted = [...pts].sort((a, b) => a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]);
    if (sorted.length <= 1) return sorted;
    const lower: [number, number][] = [];
    for (const p of sorted) {
        while (lower.length >= 2 && cross2d(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
        lower.push(p);
    }
    const upper: [number, number][] = [];
    for (const p of [...sorted].reverse()) {
        while (upper.length >= 2 && cross2d(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
        upper.push(p);
    }
    lower.pop(); upper.pop();
    return [...lower, ...upper];
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface EthnicRatio {
    group: string;
    percentage: number;
}

export interface Neighborhood {
    name: string;
    polygon: [number, number][];
    centroid: [number, number];
    voronoiCentroid?: [number, number];
    silenced: boolean;
    asianPct: number;
    totalPop: number;
    asianPop: number;
    ethnicBreakdown: EthnicRatio[];
}

interface GeoFeature {
    properties: {
        name: string;
        asianPct?: number;
        totalPop?: number;
        asianPop?: number;
        ethnicBreakdown?: EthnicRatio[];
        silenced?: boolean;
        voronoiCentroid?: [number, number];
    };
    geometry: { coordinates: number[][][] };
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function SFDistrictOverlay({ 
    showDistricts = true,
    onHover,
    onClick,
    selectedDistrictName
}: { 
    showDistricts?: boolean,
    onHover?: (n: Neighborhood | null) => void,
    onClick?: (n: Neighborhood | null) => void,
    selectedDistrictName?: string | null
}) {
    const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
    const [hovered, setHovered] = useState<string | null>(null);

    useEffect(() => {
        fetch('/sf_neighborhoods.json')
            .then(r => r.json())
            .then((data: { features: GeoFeature[] }) => {
                const processed: Neighborhood[] = data.features.map(f => {
                    const coords = f.geometry.coordinates[0] as [number, number][];
                    return {
                        name: f.properties.name,
                        polygon: coords,
                        centroid: computeCentroid(coords),
                        silenced: f.properties.silenced ?? false,
                        asianPct: f.properties.asianPct ?? 0,
                        totalPop: f.properties.totalPop ?? 0,
                        asianPop: f.properties.asianPop ?? 0,
                        ethnicBreakdown: f.properties.ethnicBreakdown ?? [],
                        voronoiCentroid: f.properties.voronoiCentroid,
                    };
                });
                setNeighborhoods(processed);
            });
    }, []);

    // Compute the outer boundary hull of all neighborhoods in raw SVG viewBox coordinates
    const cityHullSVG = neighborhoods.length > 0 ? (() => {
        const allSvgPts: [number, number][] = [];
        for (const n of neighborhoods) {
            for (const [lng, lat] of n.polygon) {
                allSvgPts.push(lngLatToXY(lng, lat));
            }
        }
        return convexHull(allSvgPts)
            .map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`)
            .join(' ');
    })() : '';

    // Big rectangle covering the full SVG canvas (with generous overflow to fill any edge)
    const maskRectPoints =
        `-200,-200 ${VB_W + 200},-200 ${VB_W + 200},${VB_H + 200} -200,${VB_H + 200}`;

    return (
        <svg
            style={{
                position: 'absolute',
                top: 0, left: 0,
                width: '100%', height: '100%',
                pointerEvents: 'auto',
                overflow: 'visible',
                zIndex: 10,
            }}
            // Correct geographic proportions — no stretching
            viewBox={`0 0 ${VB_W.toFixed(2)} ${VB_H}`}
            preserveAspectRatio="xMidYMid meet"
        >
            <defs>
                <filter id="districtGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="0.3" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <filter id="tooltipShadow" x="-5%" y="-15%" width="115%" height="140%">
                    <feDropShadow dx="0" dy="0.2" stdDeviation="0.4" floodColor="rgba(0,0,0,0.85)" />
                </filter>
            </defs>

            {showDistricts && neighborhoods.map(n => {
                const points = n.polygon
                    .map(([lng, lat]) => lngLatToXY(lng, lat).join(','))
                    .join(' ');

                // Use the Voronoi-calculated centroid for perfectly centered text, fallback to geography
                const displayCentroid = n.voronoiCentroid || n.centroid;
                const [cx, cy] = lngLatToXY(displayCentroid[0], displayCentroid[1]);
                const isHovered = hovered === n.name;
                const isSelected = selectedDistrictName === n.name;
                const isSilenced = n.silenced;

                const strokeW = isSelected ? 0.6 : isHovered ? 0.38 : isSilenced ? 0.28 : 0.20;
                const strokeColor = isSelected
                    ? 'rgba(255,255,255,1.0)'
                    : isSilenced
                        ? 'rgba(30,30,30,0.9)'
                        : isHovered
                            ? 'rgba(220,200,255,1.0)'
                            : 'rgba(160,130,210,0.55)';

                const fillColor = isSilenced
                    ? 'rgba(0,0,0,0.92)'          // solid black — negative space
                    : 'rgba(255,255,255,0.0)';     // transparent for normal zones

                return (
                    <g key={n.name}>
                        {isHovered && !isSilenced && (
                            <polygon
                                points={points}
                                fill="none"
                                stroke="rgba(160,130,210,0.25)"
                                strokeWidth={(strokeW * 3).toString()}
                                filter="url(#districtGlow)"
                                style={{ pointerEvents: 'none' }}
                            />
                        )}

                        <polygon
                            points={points}
                            fill={fillColor}
                            stroke={strokeColor}
                            strokeWidth={strokeW.toString()}
                            style={{ 
                                pointerEvents: 'all', 
                                cursor: 'pointer',
                                transition: 'stroke-width 0.2s, stroke 0.2s'
                            }}
                            onMouseEnter={() => {
                                setHovered(n.name);
                                if (onHover) onHover(n);
                            }}
                            onMouseLeave={() => {
                                setHovered(null);
                                if (onHover) onHover(null);
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onClick) onClick(isSelected ? null : n);
                            }}
                        />

                        {/* District label — Inter, readable weight */}
                        {!isSilenced && (
                            <text
                                x={cx}
                                y={cy}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                style={{
                                    fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
                                    fontSize: '1.3px',
                                    fontWeight: '600',
                                    fill: isHovered ? 'rgba(255,255,255,1.0)' : 'rgba(255,255,255,0.82)',
                                    letterSpacing: '0.04px',
                                    pointerEvents: 'none',
                                    userSelect: 'none',
                                }}
                            >
                                {n.name.toUpperCase() === "OUTER RICHMOND" ? (
                                    <>
                                        <tspan x={cx} dy="-0.6px">OUTER</tspan>
                                        <tspan x={cx} dy="1.4px">RICHMOND</tspan>
                                    </>
                                ) : n.name.toUpperCase() === "CENTRAL RICHMOND" ? (
                                    <>
                                        <tspan x={cx} dy="-0.6px">CENTRAL</tspan>
                                        <tspan x={cx} dy="1.4px">RICHMOND</tspan>
                                    </>
                                ) : (
                                    n.name.toUpperCase()
                                )}
                            </text>
                        )}
                    </g>
                );
            })}

            {/* Inverse city mask removed: Voronoi tessellation is already perfectly rectangular! */}

            {/* Hover tooltip removed - now handled by DistrictDetailPanel */}
        </svg>
    );
}
