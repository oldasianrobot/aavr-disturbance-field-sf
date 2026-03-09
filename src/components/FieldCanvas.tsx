'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import DisturbanceField from './DisturbanceField';
import { ActiveWave, GEO_ASPECT } from '@/types/incident';

interface SceneProps {
    activeWaves: ActiveWave[];
    currentTime: number;
}

function FieldScene({ activeWaves, currentTime }: SceneProps) {
    return (
        <DisturbanceField activeWaves={activeWaves} currentTime={currentTime} />
    );
}

export default function FieldCanvas({ activeWaves, currentTime }: SceneProps) {
    return (
        <Canvas
            orthographic
            camera={{
                position: [0, 0, 10],
                left: -(GEO_ASPECT * 2.5) / 2,
                right: (GEO_ASPECT * 2.5) / 2,
                top: 2.5 / 2,
                bottom: -2.5 / 2,
                zoom: 1
            }}
            style={{ width: '100%', height: '100%', background: '#03030a' }}
            gl={{ antialias: false, preserveDrawingBuffer: false }}
            dpr={Math.min(window.devicePixelRatio, 1.5)}
        >
            <Suspense fallback={null}>
                <FieldScene activeWaves={activeWaves} currentTime={currentTime} />
            </Suspense>
        </Canvas>
    );
}
