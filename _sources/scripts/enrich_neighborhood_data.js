const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../public/sf_neighborhoods.json');
const rawData = fs.readFileSync(filePath, 'utf8');
const data = JSON.parse(rawData);

// Total SF AAPI population reference
const SF_TOTAL_AAPI = 303000;

// Estimates for neighborhood total populations (based on typical SF density/district size)
// We'll scale these roughly by the size of the polygons in a real app, but here we can 
// assign reasonable ranges.
const popEstimates = {
    'Chinatown': 15000,
    'North Beach': 12000,
    'Russian Hill': 18000,
    'Nob Hill': 25000,
    'Financial District': 5000,
    'Tenderloin': 30000,
    'South of Market': 28000,
    'Mission Bay': 12000,
    'Hayes Valley': 15000,
    'Western Addition': 22000,
    'Marina': 25000,
    'Cow Hollow': 14000,
    'Presidio Heights': 10000,
    'Inner Richmond': 22000,
    'Central Richmond': 25000,
    'Outer Richmond': 45000,
    'Inner Sunset': 28000,
    'Outer Sunset': 55000,
    'Parkside': 22000,
    'Outer Parkside': 24000,
    'Golden Gate Park': 100, // mostly empty
    'Haight-Ashbury': 18000,
    'Castro': 12000,
    'Noe Valley': 24000,
    'Bernal Heights': 26000,
    'Mission': 60000,
    'Potrero Hill': 15000,
    'Dogpatch': 6000,
    'Bayview': 35000,
    'Silver Terrace': 12000,
    'Portola': 16000,
    'Visitacion Valley': 22000,
    'Excelsior': 42000,
    'Outer Mission': 25000,
    'West Portal': 8000,
    'Glen Park': 9000
};

// Map ethnicity names to more formal labels if needed
const groupMap = {
    'Chinese': 'Chinese',
    'Vietnamese': 'Vietnamese',
    'Filipino': 'Filipino',
    'Japanese': 'Japanese',
    'South Asian': 'South Asian',
    'Korean': 'Korean',
    'Cambodian': 'Cambodian',
    'Laotian': 'Laotian'
};

data.features.forEach(f => {
    const name = f.properties.name;
    const totalPop = popEstimates[name] || 20000;
    const asianPct = f.properties.asianPct;
    const asianPop = Math.round(totalPop * (asianPct / 100));
    
    // Add new properties
    f.properties.totalPop = totalPop;
    f.properties.asianPop = asianPop;
    
    // Convert ethnicities list to a more detailed breakdown (mock percentages)
    const ethnicities = f.properties.ethnicities || [];
    if (ethnicities.length > 0) {
        // Allocate 70% of AAPI to the first group, then split the rest
        f.properties.ethnicBreakdown = ethnicities.map((e, i) => {
            let pct = i === 0 ? 70 : (30 / (ethnicities.length - 1));
            return {
                group: groupMap[e] || e,
                percentage: Math.round(pct)
            };
        });
    } else {
        f.properties.ethnicBreakdown = [];
    }
});

fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
console.log('Enriched sf_neighborhoods.json with population data.');
