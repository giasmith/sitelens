# SiteLens — Site Feasibility Intelligence

SiteLens is a self-initiated interactive prototype for preliminary real estate and infrastructure site assessment. It combines property records, spatial screening, development economics and scenario uncertainty in a guided workflow.

## Explore

- **Property assessment:** look up Charlottesville public parcel records and boundaries, inspect street maps or municipal aerial imagery, and open directions. Licensed Regrid JSON/GeoJSON imports are also supported.
- **Siting:** compare supplied values against configurable hard constraints. Missing evidence remains unknown.
- **Economics:** adjust acquisition, construction, operating costs, occupancy, rent and capitalization assumptions.
- **Risk:** run 5,000 reproducible Monte Carlo scenarios, inspect P10/P50/P90 estimates, downside frequency and sensitivity.
- **Sample portfolio:** explore 12 explicitly fictional candidates and configurable weighted ranking.

## Run locally

No build step, dependencies or API keys are needed for the demo.

```bash
python -m http.server 8000
```

Open http://localhost:8000 in your browser. Network access is needed for live municipal parcel data and maps.

## Data and assumptions

Public property records come from the City of Charlottesville ArcGIS services. Street maps credit OpenStreetMap contributors; local aerial imagery comes from the city. Regrid imports require appropriately licensed data. Real parcel siting criteria require independently verified evidence; the prototype does not certify development feasibility. The sample portfolio is synthetic. Financial inputs and triangular uncertainty ranges are illustrative, not calibrated forecasts, and do not represent an appraisal, investment recommendation or actual client engagement.

## Implementation

Static HTML, CSS and JavaScript. The site uses client-side calculation and simulation, and does not store imported parcel files on a server.

This repository contains demonstration source code, not an enterprise production release. No third-party data files or credentials are included.
