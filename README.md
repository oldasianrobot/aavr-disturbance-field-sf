# DISTURBANCE FIELDS // SF 2019–2022

An interactive, fluid-dynamics visualization of anti-Asian violence in San Francisco. This project maps real incident data onto the city quadrants, visualizing the systemic impact of violence as overlapping disturbance ripples in a social fabric.

## Project Description
Disturbance Fields: San Francisco 2019–2022 is an interactive data visualization that recontextualizes anti-Asian violence and racism as a fluid disturbance in the social fabric. Using real incident data from the California Department of Justice, the project maps hate crimes onto a geometric grid of San Francisco. Each incident triggers a ripple of disturbance that propagates across the city, visualizing the immediate and lingering stress of violence. When waves from multiple incidents overlap, they create areas of "Compounding Interference," illustrating how systemic violence isn't isolated but builds collective trauma. The dashboard integrates neighborhood demographics and incident analytics to provide a "mission-control" view of the city's status. It specifically highlights "Negative Space Zones"—wealthy or over-policed areas with low incident reports—to question the correlation between visibility and safety. This work serves as both a data audit and a visual metaphor for the systemic impact of hate on community wellbeing.

## Why use a Voronoi Diagram?
The Voronoi diagram was chosen for its ability to partition space based on proximity, mirroring how neighborhood influence and "spheres of concern" actually function. Unlike rigid, rectangular grids, Voronoi cells adapt to the density of points within the city, creating an organic, cellular structure that feels biological and interconnected. This "social cell" approach facilitates:

Proximity-Based Influence: It automatically generates boundaries that represent the natural area of influence for specific neighborhood centers, acknowledging that social impact doesn't stop at arbitrary street lines.
Compounding Interference: It provides a structured yet fluid canvas where disturbance waves can "collide" and intersect naturally across neighbor boundaries.
Visualization of Systemic Stress: The irregular, interlocking borders suggest a fragile, interconnected web. This visual metaphor reinforces the project's core theme: a disturbance in one cell inevitably vibrates into its neighbors, impacting the entire social fabric.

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
