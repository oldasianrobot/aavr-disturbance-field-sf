const fs = require('fs');

async function main() {
    const d3 = await import('d3');
    const rawData = fs.readFileSync('./public/sf_neighborhoods.json', 'utf8');
    const data = JSON.parse(rawData);

    // Bounding Box
    const SF_BOUNDS = { minLat: 37.708, maxLat: 37.812, minLng: -122.515, maxLng: -122.370 };
    const LNG_SPAN = SF_BOUNDS.maxLng - SF_BOUNDS.minLng;
    const LAT_SPAN = SF_BOUNDS.maxLat - SF_BOUNDS.minLat;
    const COS_LAT = Math.cos((SF_BOUNDS.minLat + SF_BOUNDS.maxLat) / 2 * Math.PI / 180);
    const GEO_ASPECT = (LNG_SPAN * COS_LAT) / LAT_SPAN;
    const VB_H = 100;
    const VB_W = VB_H * GEO_ASPECT;

    const cells = [];
    data.features.forEach((feature) => {
        let minx = 999, miny = 999, maxx = -999, maxy = -999;
        const polys = feature.geometry.type === 'Polygon' ? feature.geometry.coordinates : feature.geometry.coordinates.flat();
        polys.forEach(ring => {
            ring.forEach(pt => {
                if (pt[0] < minx) minx = pt[0];
                if (pt[0] > maxx) maxx = pt[0];
                if (pt[1] < miny) miny = pt[1];
                if (pt[1] > maxy) maxy = pt[1];
            });
        });

        let clng = (minx + maxx) / 2;
        let clat = (miny + maxy) / 2;
        const name = feature.properties.name;

        // Exclude extreme outliers if any; Treasure Island is not in SF_BOUNDS anyway but let's be safe
        if (clng < SF_BOUNDS.minLng || clng > SF_BOUNDS.maxLng) return;
        if (clat < SF_BOUNDS.minLat || clat > SF_BOUNDS.maxLat) return;

        cells.push({ name, lng: clng, lat: clat, feature });
    });

    // Map geo -> SVG (x, y)
    let points = cells.map(c => [
        (c.lng - SF_BOUNDS.minLng) / LNG_SPAN * VB_W,
        (1 - (c.lat - SF_BOUNDS.minLat) / LAT_SPAN) * VB_H
    ]);

    // Lloyd's Relaxation (10 iterations for a clean, even grid look)
    let voronoi;
    for (let iter = 0; iter < 10; iter++) {
        const delaunay = d3.Delaunay.from(points);
        voronoi = delaunay.voronoi([0, 0, VB_W, VB_H]);

        points = points.map((p, i) => {
            const polygon = voronoi.cellPolygon(i);
            if (!polygon) return p;
            return d3.polygonCentroid(polygon); // move point to center of its cell
        });
    }

    const newFeatures = [];

    for (let i = 0; i < cells.length; i++) {
        const polygon = voronoi.cellPolygon(i);
        if (!polygon) continue;

        // Map SVG (x,y) back to (Lng, Lat)
        const geoRing = polygon.map(p => {
            const x = Math.max(0, Math.min(VB_W, p[0]));
            const y = Math.max(0, Math.min(VB_H, p[1]));
            return [
                (x / VB_W) * LNG_SPAN + SF_BOUNDS.minLng,
                SF_BOUNDS.minLat + LAT_SPAN * (1 - y / VB_H)
            ];
        });

        // Close ring
        if (geoRing[0][0] !== geoRing[geoRing.length - 1][0] || geoRing[0][1] !== geoRing[geoRing.length - 1][1]) {
            geoRing.push([...geoRing[0]]);
        }

        // Center point for the label (in raw lng/lat)
        const centerPt = points[i];
        const centerLng = (centerPt[0] / VB_W) * LNG_SPAN + SF_BOUNDS.minLng;
        const centerLat = SF_BOUNDS.minLat + LAT_SPAN * (1 - centerPt[1] / VB_H);

        const props = { ...cells[i].feature.properties };
        props.voronoiCentroid = [centerLng, centerLat]; // Add new centroid property

        newFeatures.push({
            type: 'Feature',
            properties: props,
            geometry: { type: 'Polygon', coordinates: [geoRing] }
        });
    }

    const newGeoJSON = { type: 'FeatureCollection', features: newFeatures };
    fs.writeFileSync('./public/sf_voronoi.json', JSON.stringify(newGeoJSON, null, 2));
    console.log('Voronoi generated with Lloyd relaxation + centers!');
}

main().catch(console.error);
