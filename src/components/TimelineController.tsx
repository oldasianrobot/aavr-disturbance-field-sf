'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Incident, ActiveWave } from '@/types/incident';

const WAVE_LIFE = 6.0;  // seconds a wave lives at 1× speed
const DATE_START = new Date('2019-01-01').getTime();
const DATE_END = new Date('2022-12-31').getTime();
const DATE_RANGE = DATE_END - DATE_START;

interface TimelineControllerProps {
    incidents: Incident[];
    onWavesChange: (waves: ActiveWave[], currentTime: number) => void;
    onIncidentFire: (incident: Incident) => void;
    onTimelineReset?: () => void;
    speedRef: React.MutableRefObject<number>;
}

export default function TimelineController({
    incidents,
    onWavesChange,
    onIncidentFire,
    onTimelineReset,
    speedRef,
}: TimelineControllerProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0); // 0..1
    const [speed, setSpeed] = useState(100);     // ×real: 100 → 1 day/sec × 100
    const animTimeRef = useRef(0);
    const lastTimestampRef = useRef<number | null>(null);
    const wavesRef = useRef<ActiveWave[]>([]);
    const incidentCursorRef = useRef(0);
    const rafRef = useRef<number | null>(null);
    const isMountedRef = useRef(true);

    // Keep parent speed ref in sync
    useEffect(() => { speedRef.current = speed; }, [speed, speedRef]);

    const getCurrentDate = useCallback((p: number) => {
        return new Date(DATE_START + p * DATE_RANGE);
    }, []);

    const formatDate = (p: number) => {
        const d = getCurrentDate(p);
        return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase();
    };

    const tick = useCallback((timestamp: number) => {
        if (!isMountedRef.current) return;
        if (lastTimestampRef.current === null) {
            lastTimestampRef.current = timestamp;
        }
        const dt = (timestamp - lastTimestampRef.current) / 1000; // real seconds
        lastTimestampRef.current = timestamp;

        // 1 "animation second" = how much calendar time passes
        // speed=100 means 100 days per real second
        const daysPerSec = speedRef.current;
        const msPerSec = daysPerSec * 86400 * 1000;
        animTimeRef.current += dt;

        // Current calendar position
        const calendarMs = animTimeRef.current * msPerSec;
        const newProgress = Math.min(calendarMs / DATE_RANGE, 1.0);

        setProgress(newProgress);

        if (newProgress >= 1.0) {
            setIsPlaying(false);
            return;
        }

        const currentCalendarDate = new Date(DATE_START + newProgress * DATE_RANGE);

        // Fire new incidents that we've passed in time
        const newWaves: ActiveWave[] = [];
        while (
            incidentCursorRef.current < incidents.length &&
            new Date(incidents[incidentCursorRef.current].date) <= currentCalendarDate
        ) {
            const inc = incidents[incidentCursorRef.current];
            const wave: ActiveWave = { incident: inc, firedAt: animTimeRef.current };
            newWaves.push(wave);
            onIncidentFire(inc);
            incidentCursorRef.current++;
        }

        // Add new waves and prune fully decayed ones
        if (newWaves.length > 0) {
            wavesRef.current = [...wavesRef.current, ...newWaves];
        }
        wavesRef.current = wavesRef.current.filter(
            w => (animTimeRef.current - w.firedAt) / WAVE_LIFE < 1.0
        );

        onWavesChange([...wavesRef.current], animTimeRef.current);

        rafRef.current = requestAnimationFrame(tick);
    }, [incidents, onWavesChange, onIncidentFire, speedRef]);

    useEffect(() => {
        isMountedRef.current = true;
        return () => { isMountedRef.current = false; };
    }, []);

    useEffect(() => {
        if (isPlaying) {
            lastTimestampRef.current = null;
            rafRef.current = requestAnimationFrame(tick);
        } else {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        }
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [isPlaying, tick]);

    const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newProgress = parseFloat(e.target.value);
        setProgress(newProgress);
        setIsPlaying(false);

        // Reset animation time and cursor to match scrubbed position
        const calendarDate = new Date(DATE_START + newProgress * DATE_RANGE);
        animTimeRef.current = (newProgress * DATE_RANGE) / (speedRef.current * 86400 * 1000);

        // Rewind incident cursor
        incidentCursorRef.current = 0;
        while (
            incidentCursorRef.current < incidents.length &&
            new Date(incidents[incidentCursorRef.current].date) <= calendarDate
        ) {
            incidentCursorRef.current++;
        }

        // Clear waves when scrubbing
        wavesRef.current = [];
        if (onTimelineReset) onTimelineReset();
        onWavesChange([], animTimeRef.current);
    };

    const handlePlayPause = () => {
        if (progress >= 1.0) {
            // Restart
            animTimeRef.current = 0;
            incidentCursorRef.current = 0;
            wavesRef.current = [];
            if (onTimelineReset) onTimelineReset();
            setProgress(0);
        }
        setIsPlaying(p => !p);
    };

    const SPEED_OPTIONS = [50, 100, 200, 500];

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            padding: '16px 24px',
            borderTop: '1px solid rgba(100,80,140,0.3)',
            background: 'rgba(7,7,20,0.95)',
        }}>
            {/* Date + controls row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {/* Play/Pause */}
                <button
                    id="play-pause-btn"
                    onClick={handlePlayPause}
                    style={{
                        background: 'none',
                        border: '1px solid rgba(150,100,200,0.5)',
                        color: '#c0b8a8',
                        fontFamily: 'inherit',
                        fontSize: '16px',
                        padding: '8px 20px',
                        cursor: 'pointer',
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(150,100,200,0.15)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                >
                    {isPlaying ? '■ PAUSE' : progress >= 1.0 ? '↺ RESTART' : '▶ PLAY'}
                </button>

                {/* Speed selector */}
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <span style={{ color: 'rgba(192,184,168,0.55)', fontSize: '15px', fontWeight: '500' }}>SPD:</span>
                    {SPEED_OPTIONS.map(s => (
                        <button
                            key={s}
                            onClick={() => setSpeed(s)}
                            style={{
                                background: speed === s ? 'rgba(96,32,160,0.4)' : 'none',
                                border: `1px solid ${speed === s ? 'rgba(150,100,200,0.6)' : 'rgba(100,80,140,0.3)'}`,
                                color: speed === s ? '#e8e0d0' : 'rgba(192,184,168,0.5)',
                                fontFamily: 'inherit',
                                fontSize: '15px',
                                padding: '5px 12px',
                                cursor: 'pointer',
                            }}
                        >
                            {s}D/S
                        </button>
                    ))}
                </div>

                {/* Current date */}
                <span style={{ marginLeft: 'auto', color: 'rgba(192,184,168,0.8)', fontSize: '20px', letterSpacing: '0.08em', fontWeight: '500' }}>
                    {formatDate(progress)}
                </span>
            </div>

            {/* Timeline scrubber */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'rgba(192,184,168,0.55)', fontSize: '14px', whiteSpace: 'nowrap' }}>2019</span>
                <input
                    id="timeline-scrubber"
                    type="range"
                    min={0}
                    max={1}
                    step={0.0001}
                    value={progress}
                    onChange={handleScrub}
                    style={{
                        flex: 1,
                        height: '3px',
                        accentColor: '#6020a0',
                        cursor: 'pointer',
                    }}
                />
                <span style={{ color: 'rgba(192,184,168,0.55)', fontSize: '14px', whiteSpace: 'nowrap' }}>2022</span>
            </div>

            {/* Year markers */}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: '30px', paddingRight: '34px' }}>
                {['2019', '2020', '2021', '2022'].map(y => (
                    <span key={y} style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>│{y}</span>
                ))}
            </div>
        </div>
    );
}
