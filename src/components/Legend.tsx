'use client';

import { TYPE_HEX } from '@/types/incident';

export default function Legend() {
    const entries = [
        { type: 'VIOLENT', label: 'VIOLENT ASSAULT', note: 'High amplitude · Wide radius' },
        { type: 'PROPERTY', label: 'PROPERTY CRIME', note: 'Medium amplitude · Sharp rings' },
        { type: 'HARASSMENT', label: 'HARASSMENT', note: 'Low amplitude · Teal bleed' },
        { type: 'INTIMIDATION', label: 'INTIMIDATION', note: 'Lowest amplitude · Amber-bone' },
    ];

    return (
        <div style={{
            padding: '14px 16px',
            borderTop: '1px solid rgba(100,80,140,0.25)',
            flexShrink: 0,
        }}>
            <div style={{
                fontSize: '14px',
                letterSpacing: '0.08em',
                color: 'rgba(192,184,168,0.55)',
                marginBottom: '10px',
                fontWeight: '600',
            }}>
                Incident Legend
            </div>
            {entries.map(e => (
                <div key={e.type} style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginBottom: '8px',
                }}>
                    <div style={{
                        width: '10px',
                        height: '10px',
                        background: TYPE_HEX[e.type as keyof typeof TYPE_HEX],
                        flexShrink: 0,
                        marginTop: '2px',
                        boxShadow: `0 0 6px ${TYPE_HEX[e.type as keyof typeof TYPE_HEX]}`,
                    }} />
                    <div>
                        <div style={{ fontSize: '13px', color: '#c0b8a8', letterSpacing: '0.05em' }}>{e.label}</div>
                        <div style={{ fontSize: '12px', color: 'rgba(192,184,168,0.4)', letterSpacing: '0.03em' }}>{e.note}</div>
                    </div>
                </div>
            ))}

            {/* Negative Space note */}
            <div style={{
                marginTop: '12px',
                paddingTop: '10px',
                borderTop: '1px solid rgba(100,80,140,0.15)',
            }}>
                <div style={{ fontSize: '13px', color: 'rgba(80,80,80,1)', letterSpacing: '0.06em', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ display: 'inline-block', width: '10px', height: '10px', background: '#000', border: '1px solid rgba(80,80,80,0.6)', flexShrink: 0 }} />
                    NEGATIVE SPACE ZONES
                </div>
                <div style={{ fontSize: '12px', color: 'rgba(192,184,168,0.35)', letterSpacing: '0.03em', lineHeight: 1.7 }}>
                    Marina · Pacific Heights<br />
                    Presidio Heights · Cow Hollow<br />
                    <span style={{ color: 'rgba(192,184,168,0.22)' }}>
                        Wealthy / over-policed areas where<br />
                        incidents go unreported or unfiled.
                    </span>
                </div>
            </div>

            {/* Interference note */}
            <div style={{
                marginTop: '10px',
                paddingTop: '10px',
                borderTop: '1px solid rgba(100,80,140,0.15)',
                fontSize: '12px',
                color: 'rgba(192,184,168,0.3)',
                lineHeight: 1.7,
                letterSpacing: '0.04em',
            }}>
                OVERLAPPING WAVES CREATE<br />
                CONSTRUCTIVE INTERFERENCE.<br />
                COLORS BLEED AT COLLISION ZONES.
            </div>
        </div>
    );
}
