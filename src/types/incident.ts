// Incident types and color mappings for the disturbance field

export type IncidentType = 'VIOLENT' | 'PROPERTY' | 'HARASSMENT' | 'INTIMIDATION';

export interface Incident {
    id: number;
    date: string;         // YYYY-MM-DD
    lat: number;
    lng: number;
    type: IncidentType;
    severity: number;     // 0.0 – 1.0
    neighborhood: string;
    silenced: boolean;
}

export interface ActiveWave {
    incident: Incident;
    firedAt: number;      // animation time in seconds when it fired
}

// Maps incident type to GLSL-compatible RGB values (0..1)
export const TYPE_COLORS: Record<IncidentType, [number, number, number]> = {
    VIOLENT: [0.545, 0.0, 0.0],  // deep crimson  #8b0000
    PROPERTY: [0.294, 0.0, 0.510],  // bruised violet #4B0082
    HARASSMENT: [0.0, 0.420, 0.420],  // sickly teal    #006B6B
    INTIMIDATION: [0.722, 0.525, 0.043],  // amber-bone     #B8860B
};

// CSS hex versions for UI legend
export const TYPE_HEX: Record<IncidentType, string> = {
    VIOLENT: '#8b0000',
    PROPERTY: '#4b0082',
    HARASSMENT: '#006b6b',
    INTIMIDATION: '#b8860b',
};

export const TYPE_AMPLITUDE: Record<IncidentType, number> = {
    VIOLENT: 1.0,
    PROPERTY: 0.55,
    HARASSMENT: 0.40,
    INTIMIDATION: 0.28,
};

export const SF_BOUNDS = {
    minLat: 37.708,
    maxLat: 37.812,
    minLng: -122.515,
    maxLng: -122.370,
};

export const COS_LAT = Math.cos(37.76 * Math.PI / 180);
export const LNG_SPAN = SF_BOUNDS.maxLng - SF_BOUNDS.minLng;
export const LAT_SPAN = SF_BOUNDS.maxLat - SF_BOUNDS.minLat;
export const GEO_ASPECT = (LNG_SPAN * COS_LAT) / LAT_SPAN;

export function latLngToUV(lat: number, lng: number): [number, number] {
    const u = (lng - SF_BOUNDS.minLng) / (SF_BOUNDS.maxLng - SF_BOUNDS.minLng);
    const v = (lat - SF_BOUNDS.minLat) / (SF_BOUNDS.maxLat - SF_BOUNDS.minLat);
    return [u, v];
}
