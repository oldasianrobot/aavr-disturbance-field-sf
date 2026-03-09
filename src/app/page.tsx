'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Incident, ActiveWave, GEO_ASPECT } from '@/types/incident';
import TimelineController from '@/components/TimelineController';
import IncidentFeed from '@/components/IncidentFeed';
import Legend from '@/components/Legend';
import SFDistrictOverlay from '@/components/SFDistrictOverlay';

// Dynamic imports — WebGL and SVG overlay both need the browser
const FieldCanvas = dynamic(() => import('@/components/FieldCanvas'), { ssr: false });

export default function Home() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeWaves, setActiveWaves] = useState<ActiveWave[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [firedIncidents, setFiredIncidents] = useState<Incident[]>([]);
  const [showDistricts, setShowDistricts] = useState(true);
  const [statsCount, setStatsCount] = useState({ VIOLENT: 0, PROPERTY: 0, HARASSMENT: 0, INTIMIDATION: 0 });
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

        {/* District toggle */}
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
            flexShrink: 0,
          }}
        >
          {showDistricts ? '▣ DISTRICTS ON' : '□ DISTRICTS OFF'}
        </button>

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

        {/* WebGL canvas + SVG district overlay */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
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
            }}>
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
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                    <SFDistrictOverlay showDistricts={showDistricts} />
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

          {/* Corner label */}
          <div style={{
            position: 'absolute', bottom: '14px', left: '16px',
            fontSize: '11px', color: 'rgba(192,184,168,0.25)',
            letterSpacing: '0.08em', pointerEvents: 'none', zIndex: 5,
          }}>
            SAN FRANCISCO // GLSL WAVE FIELD
          </div>

          {/* Data source note */}
          <div style={{
            position: 'absolute', bottom: '14px', right: '16px',
            fontSize: '11px', color: 'rgba(192,184,168,0.2)',
            letterSpacing: '0.06em', pointerEvents: 'none', zIndex: 5,
            textAlign: 'right',
          }}>
            DATA: SYNTHETIC PROTOTYPE<br />
            <span style={{ color: 'rgba(184,134,11,0.5)' }}>UPLOAD CA AG CSV FOR REAL DATA</span>
          </div>
        </div>

        {/* Right sidebar */}
        <aside style={{
          width: '310px',
          borderLeft: '1px solid rgba(100,80,140,0.25)',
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
          speedRef={speedRef}
        />
      )}
    </div>
  );
}
