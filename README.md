# DISTURBANCE FIELDS // SF 2019–2022

An interactive, fluid-dynamics visualization of anti-Asian violence in San Francisco. This project maps real incident data onto the city quadrants, visualizing the systemic impact of violence as overlapping disturbance ripples in a social fabric.

## Methodology

### The Field of Disturbance
Incidents of violence are visualized as waves in a continuous field. 
- **Constructive Interference**: When multiple incidents occur in proximity or sequence, their waves overlap, creating areas of high-amplitude disturbance. This represents the compounding stress and systemic impact of recurring violence on a community.
- **Negative Space Zones**: Distinct areas (like the Marina or Pacific Heights) marked by historically low reported incidents. These "Silent Zones" create constructive interference in reporting patterns, identifying wealth-sheltered or over-policed areas where incidents may go unfiled despite population density.

### Data Sources
Documentation of data origins can be found in the header's **SOURCES** panel or in the `_sources/` directory.
- **Demographics**: U.S. Census Bureau (AAPI Population Metrics, 2020).
- **Geometry**: SF OpenData (Neighborhood Boundaries & Quadrant Geometry).
- **Incidents**: California Department of Justice (Hate Crime Statistics 2019-2022) & AAPI Equity Alliance (Community Reports).

---

## Technical Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Visualization**: WebGL / React Three Fiber (Fluid Shaders) & SVG (District Overlay)
- **Styling**: Vanilla CSS / React Inline Styles
- **Typography**: Departure Mono

## Getting Started

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Development Server**:
   ```bash
   npm run dev
   ```

3. **Open Application**:
   Navigate to [http://localhost:3000](http://localhost:3000).

## Navigation

- **Click to Select**: Click a district quadrant to lock its information and analytics in the side panel.
- **Deselect**: Click the map background or the same district again to clear the selection.
- **Timeline**: Use the scrubber to simulate time from Jan 2019 to Dec 2022.
