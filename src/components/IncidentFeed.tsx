'use client';

import { useEffect, useRef } from 'react';
import { Incident, TYPE_HEX } from '@/types/incident';

interface IncidentFeedProps {
    firedIncidents: Incident[];
}

const TYPE_LABELS: Record<string, string> = {
    VIOLENT: 'VIOLENT ASSAULT',
    PROPERTY: 'PROPERTY CRIME',
    HARASSMENT: 'HARASSMENT',
    INTIMIDATION: 'INTIMIDATION',
};

export default function IncidentFeed({ firedIncidents }: IncidentFeedProps) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = 0;
        }
    }, [firedIncidents.length]);

    const recent = [...firedIncidents].reverse().slice(0, 80);

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflow: 'hidden',
        }}>
            {/* Header */}
            <div style={{
                padding: '8px 12px',
                borderBottom: '1px solid rgba(100,80,140,0.25)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0,
            }}>
                <span style={{ fontSize: '15px', letterSpacing: '0.08em', color: 'rgba(192,184,168,0.6)', fontWeight: '600' }}>
                    Incident Feed
                </span>
                <span style={{
                    fontSize: '14px',
                    color: firedIncidents.length > 0 ? '#6020a0' : 'rgba(192,184,168,0.3)',
                    letterSpacing: '0.05em',
                }}>
                    {firedIncidents.length.toString().padStart(4, '0')}
                </span>
            </div>

            {/* Scrolling log */}
            <div
                ref={scrollRef}
                style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '4px 0',
                }}
            >
                {recent.length === 0 ? (
                    <div style={{
                        padding: '16px 12px',
                        color: 'rgba(192,184,168,0.2)',
                        fontSize: '13px',
                        letterSpacing: '0.08em',
                    }}>
                        AWAITING_DATA_STREAM_
                    </div>
                ) : (
                    recent.map((inc, idx) => (
                        <div
                            key={`${inc.id}-${idx}`}
                            style={{
                                padding: '4px 12px',
                                borderBottom: '1px solid rgba(100,80,140,0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '1px',
                                animation: idx === 0 ? 'feedIn 0.3s ease-out' : undefined,
                            }}
                        >
                            {/* Type + date row */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{
                                    fontSize: '12px',
                                    color: TYPE_HEX[inc.type as keyof typeof TYPE_HEX],
                                    letterSpacing: '0.06em',
                                    fontWeight: 'bold',
                                }}>
                                    {TYPE_LABELS[inc.type]}
                                </span>
                                <span style={{ fontSize: '11px', color: 'rgba(192,184,168,0.3)' }}>
                                    {inc.date.slice(0, 7)}
                                </span>
                            </div>
                            {/* Neighborhood */}
                            <span style={{
                                fontSize: '11px',
                                color: 'rgba(192,184,168,0.45)',
                                letterSpacing: '0.04em',
                            }}>
                                {inc.neighborhood.toUpperCase()}
                                {inc.silenced ? <span style={{ color: '#b8860b', marginLeft: '6px' }}>⚑ SILENCED</span> : ''}
                            </span>
                            {/* Severity bar */}
                            <div style={{
                                height: '1px',
                                background: 'rgba(100,80,140,0.15)',
                                width: '100%',
                                marginTop: '2px',
                            }}>
                                <div style={{
                                    height: '100%',
                                    width: `${inc.severity * 100}%`,
                                    background: TYPE_HEX[inc.type as keyof typeof TYPE_HEX],
                                    opacity: 0.7,
                                }} />
                            </div>
                        </div>
                    ))
                )}
            </div>

            <style>{`
        @keyframes feedIn {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
        </div>
    );
}
