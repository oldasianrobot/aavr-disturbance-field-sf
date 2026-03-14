'use client';

import { Neighborhood } from './SFDistrictOverlay';
import { Incident, TYPE_HEX } from '@/types/incident';

interface DistrictDetailPanelProps {
    district: Neighborhood | null;
    incidents: Incident[];
}

const scrollbarStyles = `
    .custom-scroll::-webkit-scrollbar {
        width: 6px;
    }
    .custom-scroll::-webkit-scrollbar-track {
        background: rgba(4,4,16,0.3);
    }
    .custom-scroll::-webkit-scrollbar-thumb {
        background: rgba(130,100,190,0.6);
        border-radius: 3px;
    }
    .custom-scroll::-webkit-scrollbar-thumb:hover {
        background: rgba(180,150,230,0.9);
    }
`;

export default function DistrictDetailPanel({ district, incidents }: DistrictDetailPanelProps) {
    if (!district) {
        return (
            <div style={{
                width: '380px',
                borderLeft: '1px solid rgba(130,100,190,0.2)',
                backgroundColor: 'rgba(4,4,16,0.4)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '40px',
                color: 'rgba(255,255,255,0.4)',
                fontStyle: 'italic',
                fontSize: '17px',
                textAlign: 'center',
                letterSpacing: '0.04em',
                lineHeight: 1.5,
            }}>
                Click to highlight a district quadrant and view analytics.
            </div>
        );
    }

    const sfTotalAapi = 303000;
    
    // Filter incidents for this district
    const districtIncidents = incidents.filter(i => i.neighborhood === district.name);

    return (
        <div 
            className="custom-scroll"
            style={{
                width: '380px',
                borderLeft: '1px solid rgba(130,100,190,0.4)',
                backgroundColor: 'rgba(6,6,22,0.96)',
                display: 'flex',
                flexDirection: 'column',
                overflowY: 'auto',
                padding: '40px 28px',
                fontFamily: "'Inter', sans-serif",
                color: '#e0d8c0',
                lineHeight: 1.6,
                height: '100%',
            }}
        >
            <style dangerouslySetInnerHTML={{ __html: scrollbarStyles }} />
            {/* Header */}
            <h2 style={{
                margin: '0 0 6px 0',
                fontSize: '24px',
                fontWeight: '900',
                letterSpacing: '0.12em',
                color: '#fff',
                textTransform: 'uppercase',
            }}>
                {district.name}
            </h2>
            <div style={{
                fontSize: '12px',
                letterSpacing: '0.15em',
                color: 'rgba(180,150,230,0.8)',
                marginBottom: '40px',
                fontWeight: '700'
            }}>
                DISTRICT ANALYTICS PANEL
            </div>

            {/* Total Residents in District */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '8px', letterSpacing: '0.04em' }}>
                    TOTAL RESIDENTS IN DISTRICT
                </div>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#ffffff' }}>
                    {district.totalPop.toLocaleString()}
                </div>
            </div>

            {/* AAPI Population Metrics */}
            <div style={{ marginBottom: '40px' }}>
                <div style={{ marginBottom: '24px' }}>
                    <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '8px', letterSpacing: '0.04em' }}>
                        % OF TOTAL AAPI POPULATION IN DISTRICT
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                        <span style={{ fontSize: '32px', fontWeight: '900', color: district.silenced ? '#666' : '#ffffff' }}>
                            {district.asianPct}%
                        </span>
                        <span style={{ fontSize: '16px', color: 'rgba(255,255,255,0.4)' }}>
                            ({district.asianPop.toLocaleString()} individuals)
                        </span>
                    </div>
                </div>

                <div>
                    <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '8px', letterSpacing: '0.04em' }}>
                        % OF TOTAL SF AAPI POPULATION
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                        <span style={{ fontSize: '24px', fontWeight: '800', color: 'rgba(200,230,255,1.0)' }}>
                            {((district.asianPop / sfTotalAapi) * 100).toFixed(2)}%
                        </span>
                        <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.35)' }}>
                            of SF base ({sfTotalAapi.toLocaleString()})
                        </span>
                    </div>
                </div>
            </div>

            {/* Ethnic Breakdown */}
            <div style={{ marginBottom: '40px' }}>
                <div style={{ 
                    fontSize: '12px', 
                    letterSpacing: '0.12em', 
                    color: 'rgba(180,150,230,0.9)', 
                    marginBottom: '16px', 
                    fontWeight: '800' 
                }}>
                    LARGEST ETHNIC CATEGORIES
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {district.ethnicBreakdown.slice(0, 3).map((eth, idx) => (
                        <div key={idx} style={{ position: 'relative' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', marginBottom: '6px', fontWeight: '600' }}>
                                <span style={{ color: 'rgba(255,255,255,0.9)' }}>{eth.group}</span>
                                <span style={{ color: '#fff' }}>{eth.percentage}%</span>
                            </div>
                            <div style={{ height: '5px', background: 'rgba(255,255,255,0.08)', position: 'relative', overflow: 'hidden' }}>
                                <div style={{ 
                                    position: 'absolute', 
                                    top: 0, left: 0, 
                                    height: '100%', 
                                    width: `${eth.percentage}%`, 
                                    background: 'linear-gradient(90deg, rgba(130,100,190,0.8), rgba(180,150,230,1.0))',
                                    boxShadow: '0 0 8px rgba(180,150,230,0.4)'
                                }} />
                            </div>
                        </div>
                    ))}
                    {district.ethnicBreakdown.length === 0 && (
                        <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>Historical data unavailable</div>
                    )}
                </div>
            </div>

            {/* Incident Log */}
            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ 
                    fontSize: '12px', 
                    letterSpacing: '0.12em', 
                    color: 'rgba(180,150,230,0.9)', 
                    marginBottom: '16px', 
                    fontWeight: '800',
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid rgba(130,100,190,0.3)',
                    paddingBottom: '8px'
                }}>
                    <span>REPORTED INCIDENTS</span>
                    <span style={{ color: '#fff', fontSize: '14px' }}>{districtIncidents.length.toString().padStart(2, '0')}</span>
                </div>
                
                <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '2px',
                    backgroundColor: 'rgba(130,100,190,0.15)',
                }}>
                    {districtIncidents.length > 0 ? (
                        districtIncidents.slice(0, 15).map(inc => (
                            <div key={inc.id} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                backgroundColor: 'rgba(8,8,28,0.7)',
                                padding: '12px 14px',
                                fontSize: '13px',
                                borderLeft: `3px solid ${TYPE_HEX[inc.type]}`
                            }}>
                                <span style={{ color: '#ffffff', fontWeight: '600', letterSpacing: '0.03em' }}>{inc.type}</span>
                                <span style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace' }}>{inc.date}</span>
                            </div>
                        ))
                    ) : (
                        <div style={{
                            padding: '30px 20px',
                            textAlign: 'center',
                            fontSize: '14px',
                            color: 'rgba(255,255,255,0.25)',
                            fontStyle: 'italic',
                            backgroundColor: 'rgba(8,8,28,0.7)',
                        }}>
                            No localized incidents filed for this quadrant.
                        </div>
                    )}
                </div>
            </div>

            {/* Silent Zone Note */}
            {district.silenced && (
                <div style={{
                    marginTop: '40px',
                    padding: '20px',
                    backgroundColor: 'rgba(230,40,40,0.08)',
                    border: '1px solid rgba(255,80,80,0.4)',
                    borderRadius: '4px',
                    fontSize: '14px',
                    color: '#ff8888',
                    lineHeight: 1.6,
                    flexShrink: 0,
                    boxShadow: '0 0 15px rgba(230,40,40,0.1)',
                }}>
                    <div style={{ fontWeight: '900', color: '#ffaaaa', letterSpacing: '0.1em', marginBottom: '8px', fontSize: '13px' }}>
                        Negative Space Zone
                    </div>
                    District with historically low incident reports. These zones create constructive interference in reporting patterns.
                </div>
            )}
        </div>
    );
}
