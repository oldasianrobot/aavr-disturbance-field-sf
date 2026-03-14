const fs = require('fs');
const path = require('path');
const Papa = require('papaparse');

/**
 * Script to process CAHC Hate Crime data (2019-2022) for San Francisco.
 * Maps SF incidents to neighborhoods based on Asian population density for realistic distribution.
 */

const CSV_PATH = path.join(__dirname, '../cahc_data/hate-2001-2024.csv');
const NEIGHBORHOODS_PATH = path.join(__dirname, '../public/sf_neighborhoods.json');
const OUTPUT_PATH = path.join(__dirname, '../public/sf_incidents.json');

// SF County Code
const SF_COUNTY = '38';

// Timeframe
const YEARS = ['2019', '2020', '2021', '2022'];

// Bias
const ASIAN_BIAS = 'Anti-Asian';

// Map MostSeriousUcrType to app's IncidentType
const TYPE_MAP = {
    'Violent Crimes': 'VIOLENT',
    'Property Crimes': 'PROPERTY',
};

// Map MostSeriousUcr to fallback IncidentType
const UCR_MAP = {
    'Intimidation': 'INTIMIDATION',
    'Simple Assault': 'VIOLENT',
    'Aggravated Assault': 'VIOLENT',
    'Destruction/Damage/Vandalism': 'PROPERTY',
    'Robbery': 'PROPERTY',
    'Burglary': 'PROPERTY',
    'Larceny-Theft': 'PROPERTY',
    'Homicide': 'VIOLENT',
};

function main() {
    console.log('Loading datasets...');
    
    const csvContent = fs.readFileSync(CSV_PATH, 'utf8');
    const neighborhoodsData = JSON.parse(fs.readFileSync(NEIGHBORHOODS_PATH, 'utf8'));

    console.log('Parsing CSV...');
    const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
    
    console.log(`Total records in CSV: ${parsed.data.length}`);

    // Filter for SF Anti-Asian incidents in 2019-2022
    const sfIncidents = parsed.data.filter(row => {
        const isSF = row.County === SF_COUNTY;
        const isYear = YEARS.includes(row.ClosedYear);
        const isAsian = row.MostSeriousBias === ASIAN_BIAS;
        return isSF && isYear && isAsian;
    });

    console.log(`Found ${sfIncidents.length} matching SF Anti-Asian incidents.`);

    // Prepare neighborhood weights based on Asian population %
    const validNeighborhoods = neighborhoodsData.features.filter(f => !f.properties.silenced);
    const totalAsianWeight = validNeighborhoods.reduce((sum, f) => sum + f.properties.asianPct, 0);

    const weightedNeighborhoods = validNeighborhoods.map(f => ({
        name: f.properties.name,
        weight: f.properties.asianPct / totalAsianWeight,
        centroid: f.properties.voronoiCentroid
    }));

    // Random distribution helper
    function getRandomNeighborhood() {
        const r = Math.random();
        let cumulative = 0;
        for (const n of weightedNeighborhoods) {
            cumulative += n.weight;
            if (r <= cumulative) return n;
        }
        return weightedNeighborhoods[weightedNeighborhoods.length - 1];
    }

    // Process incidents into app format
    const processed = sfIncidents.map((row, idx) => {
        const neighborhood = getRandomNeighborhood();
        
        let type = TYPE_MAP[row.MostSeriousUcrType];
        if (!type) {
            type = UCR_MAP[row.MostSeriousUcr] || 'INTIMIDATION';
        }

        // Randomize day within month for better distribution (CSV only has month)
        const year = parseInt(row.ClosedYear);
        const month = parseInt(row.MonthOccurrence);
        const day = Math.floor(Math.random() * 28) + 1; // Safe for all months
        const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

        return {
            id: idx + 1000,
            date: dateStr,
            lat: neighborhood.centroid[1],
            lng: neighborhood.centroid[0],
            type: type,
            severity: row.MostSeriousUcrType === 'Violent Crimes' ? 0.8 + Math.random() * 0.2 : 0.4 + Math.random() * 0.4,
            neighborhood: neighborhood.name,
            silenced: false
        };
    });

    // Sort by date
    processed.sort((a, b) => a.date.localeCompare(b.date));

    console.log(`Writing ${processed.length} incidents to ${OUTPUT_PATH}...`);
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(processed, null, 2));
    console.log('Success!');
}

main();
