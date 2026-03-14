'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Incident, ActiveWave, GEO_ASPECT } from '@/types/incident';
import TimelineController from '@/components/TimelineController';
import IncidentFeed from '@/components/IncidentFeed';
import Legend from '@/components/Legend';
import SFDistrictOverlay, { Neighborhood } from '@/components/SFDistrictOverlay';
import DistrictDetailPanel from '@/components/DistrictDetailPanel';

// Dynamic imports — WebGL and SVG overlay both need the browser
const FieldCanvas = dynamic(() => import('@/components/FieldCanvas'), { ssr: false });

export default function Home() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeWaves, setActiveWaves] = useState<ActiveWave[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [firedIncidents, setFiredIncidents] = useState<Incident[]>([]);
  const [showDistricts, setShowDistricts] = useState(true);
  const [showSources, setShowSources] = useState(false);
  const [statsCount, setStatsCount] = useState({ VIOLENT: 0, PROPERTY: 0, HARASSMENT: 0, INTIMIDATION: 0 });
  const [hoveredDistrict, setHoveredDistrict] = useState<Neighborhood | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<Neighborhood | null>(null);
  const speedRef = useRef(100);

  useEffect(() => {
    fetch('/sf_incidents.json')
      .then(r => r.json())
      .then((data: Incident[]) => setIncidents(data))
      .catch(console.error);
  }, []);

  const handleWavesChange = useCallback((waves: ActiveWave[], ct: number) => {
    setActiveWaves(waves);
    setCurrentTime(ct);
  }, []);

  const handleIncidentFire = useCallback((inc: Incident) => {
    setFiredIncidents(prev => [...prev, inc]);
    setStatsCount(prev => ({
      ...prev,
      [inc.type]: prev[inc.type as keyof typeof prev] + 1,
    }));
  }, []);

  const handleTimelineReset = useCallback(() => {
    setFiredIncidents([]);
    setStatsCount({ VIOLENT: 0, PROPERTY: 0, HARASSMENT: 0, INTIMIDATION: 0 });
  }, []);

  const totalFired = Object.values(statsCount).reduce((a, b) => a + b, 0);

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#03030a',
      overflow: 'hidden',
    }}>

      {/* ── HEADER BAR ─────────────────────────────── */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 28px',
        borderBottom: '1px solid rgba(100,80,140,0.3)',
        flexShrink: 0,
        background: 'rgba(7,7,20,0.98)',
        gap: '28px',
      }}>
        {/* Title */}
        <div style={{ flexShrink: 0 }}>
          <div style={{ fontSize: '28px', letterSpacing: '0.12em', color: '#d8d0f0', fontWeight: '800', lineHeight: 1.1 }}>
            DISTURBANCE FIELDS
          </div>
          <div style={{ fontSize: '13px', letterSpacing: '0.1em', color: 'rgba(192,184,168,0.5)', marginTop: '4px' }}>
            ANTI-ASIAN VIOLENCE // SAN FRANCISCO 2019–2022
          </div>
        </div>

        {/* District toggle & Sources */}
        <div style={{ display: 'flex', gap: '15px', flexShrink: 0 }}>
          <button
            onClick={() => setShowDistricts(d => !d)}
            style={{
              background: showDistricts ? 'rgba(96,32,160,0.3)' : 'none',
              border: `1px solid ${showDistricts ? 'rgba(150,100,200,0.6)' : 'rgba(100,80,140,0.3)'}`,
              color: showDistricts ? '#e8e0d0' : 'rgba(192,184,168,0.4)',
              fontFamily: 'inherit',
              fontSize: '14px',
              padding: '7px 16px',
              cursor: 'pointer',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              fontWeight: '700',
              transition: 'all 0.2s',
            }}
          >
            {showDistricts ? '▣ DISTRICTS ON' : '□ DISTRICTS OFF'}
          </button>

          <button
            onClick={() => setShowSources(true)}
            style={{
              background: 'none',
              border: '1px solid rgba(130,100,190,0.4)',
              color: '#ffffff',
              fontFamily: 'inherit',
              fontSize: '14px',
              padding: '7px 16px',
              cursor: 'pointer',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              fontWeight: '700',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(130,100,190,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            SOURCES
          </button>
        </div>

        {/* Live counts */}
        <div style={{ display: 'flex', gap: '24px', alignItems: 'center', marginLeft: 'auto' }}>
          {[
            { label: 'TOTAL', value: totalFired, color: '#c0b8a8' },
            { label: 'VIOLENT', value: statsCount.VIOLENT, color: '#8b0000' },
            { label: 'PROPERTY', value: statsCount.PROPERTY, color: '#4b0082' },
            { label: 'HRSMNT', value: statsCount.HARASSMENT, color: '#006b6b' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '22px', color: s.color, letterSpacing: '0.04em', lineHeight: 1 }}>
                {s.value.toString().padStart(3, '0')}
              </div>
              <div style={{ fontSize: '11px', color: 'rgba(192,184,168,0.4)', letterSpacing: '0.08em', marginTop: '3px' }}>
                {s.label}
              </div>
            </div>
          ))}

          {/* Active waves */}
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontSize: '22px',
              color: activeWaves.length > 30 ? '#8b0000' : activeWaves.length > 10 ? '#4b0082' : '#006b6b',
              letterSpacing: '0.04em',
              lineHeight: 1,
            }}>
              {activeWaves.length.toString().padStart(3, '0')}
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(192,184,168,0.4)', letterSpacing: '0.08em', marginTop: '3px' }}>
              ACTIVE WAVES
            </div>
          </div>
        </div>
      </header>

      {/* ── MAIN BODY ──────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

        <div 
          onClick={() => setSelectedDistrict(null)}
          style={{ 
            flex: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            overflow: 'hidden',
            position: 'relative',
            cursor: 'default'
          }}
        >
          {incidents.length > 0 ? (
            <div style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              maxHeight: '100%',
              maxWidth: `calc(100vh * ${GEO_ASPECT})`, // Enforce the exact SVG ratio
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={(e) => e.stopPropagation()} // Prevent deselection when clicking inside the map bounds (handled by districts)
            >
              <div style={{
                position: 'relative',
                height: '100%',
                aspectRatio: `${GEO_ASPECT} / 1`,
                maxHeight: '100%',
                maxWidth: '100%',
                overflow: 'hidden',
                clipPath: 'inset(0)',
              }}>
                <div style={{ position: 'absolute', inset: 0 }}>
                  <FieldCanvas activeWaves={activeWaves} currentTime={currentTime} />
                </div>
                {showDistricts && (
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
                    <SFDistrictOverlay 
                      showDistricts={showDistricts} 
                      onHover={setHoveredDistrict}
                      onClick={setSelectedDistrict}
                      selectedDistrictName={selectedDistrict?.name}
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{
              width: '100%', height: '100%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'rgba(192,184,168,0.2)',
              fontSize: '14px', letterSpacing: '0.12em',
            }}>
              LOADING_DATA_STREAM_
            </div>
          )}

          {/* Corner label removed by user request */}

          {/* Data source note removed by user request */}
        </div>

        {/* District detail panel holds selected district */}
        <DistrictDetailPanel district={selectedDistrict} incidents={incidents} />

        {/* Right sidebar */}
        <aside style={{
          width: '310px',
          borderLeft: '1px solid rgba(130,100,190,0.3)',
          display: 'flex',
          flexDirection: 'column',
          background: 'rgba(7,7,20,0.96)',
          flexShrink: 0,
          overflow: 'hidden',
        }}>
          <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <IncidentFeed firedIncidents={firedIncidents} />
          </div>
          <Legend />
        </aside>
      </div>

      {/* ── TIMELINE ──────────────────────────────── */}
      {incidents.length > 0 && (
        <TimelineController
          incidents={incidents}
          onWavesChange={handleWavesChange}
          onIncidentFire={handleIncidentFire}
          onTimelineReset={handleTimelineReset}
          speedRef={speedRef}
        />
      )}
      {/* Sources Overlay */}
      {showSources && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(2,2,10,0.98)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(10px)',
          }}
          onClick={() => setShowSources(false)}
        >
          <div 
            style={{
              width: '600px',
              maxHeight: '80vh',
              backgroundColor: 'rgba(6,6,22,0.98)',
              border: '1px solid rgba(130,100,190,0.4)',
              padding: '60px',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 0 50px rgba(0,0,0,0.8)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowSources(false)}
              style={{
                position: 'absolute',
                top: '30px',
                right: '30px',
                background: 'none',
                border: 'none',
                color: 'rgba(255,255,255,0.4)',
                fontSize: '24px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>

            <h2 style={{ 
              margin: '0 0 10px 0', 
              fontSize: '28px', 
              fontWeight: '900', 
              letterSpacing: '0.1em',
              color: '#fff',
              textTransform: 'uppercase'
            }}>
              Data Origins & Sources
            </h2>
            <div style={{
              height: '2px',
              width: '60px',
              background: 'rgba(180,150,230,1.0)',
              marginBottom: '40px'
            }} />

            <div style={{ 
              overflowY: 'auto', 
              paddingRight: '20px',
            }}>
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', marginBottom: '12px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Demographics & Geometry</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, color: '#e0d8c0', fontSize: '16px', lineHeight: 2 }}>
                  <li>• U.S. Census Bureau (AAPI Population Metrics)</li>
                  <li>• SF OpenData (Neighborhood Boundaries)</li>
                  <li>• American Community Survey (ACS) 5-Year Estimates</li>
                </ul>
              </div>

              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', marginBottom: '12px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Incident Reports</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, color: '#e0d8c0', fontSize: '16px', lineHeight: 2 }}>
                  <li>• California Department of Justice (Hate Crime Statistics)</li>
                  <li>• AAPI Equity Alliance / Stop AAPI Hate (Community Reports)</li>
                  <li>• SFPD Public Information Data (Aggregated)</li>
                </ul>
              </div>

              <div style={{ marginTop: '40px', padding: '20px', backgroundColor: 'rgba(130,100,190,0.1)', border: '1px solid rgba(130,100,190,0.2)' }}>
                <p style={{ margin: 0, fontSize: '13px', fontStyle: 'italic', color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
                  Note: This visualization interprets "Negative Space" through constructive interference patterns, 
                  cross-referencing reporting density against demographic saturation to identify under-reported zones.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
