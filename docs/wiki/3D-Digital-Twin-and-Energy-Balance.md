# Interactive 3D Digital Twin & Energy Conservation

[← Back to Wiki Home](Home.md)

<p align="center">
  <img src="../images/ecosync-ai-home-twin.jpg" alt="Neem House 3D Infrastructure Twin" width="100%" />
</p>

The `/digital-twin` module (plus the interactive twin widget on `/overview`) renders real-time operational telemetry onto three distinct architectural Three.js / React Three Fiber scenes, complete with procedural PBR textures and an animated `nxflow` SVG fallback whenever WebGL is unavailable.

---

## 1. 3D Twin Modules (`frontend/src/components/twin/`)

| Module | Infrastructure & Visual Details | Interactive Telemetry Binding |
|---|---|---|
| **`SmartHouseMesh.tsx`** | Two-storey **Neem House** with reflective glass windows, interior furniture, spinning ceiling fans, teak double doors, glass balcony railings, pergola, garage/carport, and perimeter compound walls | Clickable envelope inspection, floor selector & X-Ray cutaway mode |
| **`OrchidOfficesMesh.tsx`** | Multi-storey commercial **Orchid Offices** building with facade glazing, server rack room, HVAC zones, and animated elevator cab | Floor-by-floor load inspection & X-Ray cutaway |
| **`CommunityMicrogridMesh.tsx`** | **Suryanagar Community** prosumer cluster connecting residential/commercial nodes to shared feeders and battery storage | Microgrid islanding reserve & bidirectional prosumer balance |
| **`SolarArrayMesh.tsx`** | Tilted (`22°`) monocrystalline PV panels with procedural silicon cell grid & busbar textures, aluminum framing, DC combiner, and hybrid wall inverter | Live MPPT output (`+6.42 kW` / `+6.63 kW`) -> deep-links to `/solar` |
| **`BatterySystemMesh.tsx`** | 3 NEMA steel LiFePO4 BESS cabinets with louvered cooling grilles, hot-swap rack slots, 5-segment SoC bar, and animated charge/discharge LED strips | Live charge/discharge kW & SoC % -> deep-links to `/battery` |
| **`WindTurbineMesh.tsx`** | Octagonal concrete pad, tapered mast, nacelle beacon, and 3 extruded airfoil blades with smooth wing/blade rotation | Rotor RPM driven dynamically by `wind_speed_ms` & `wind_kw` -> deep-links to `/weather` |
| **`EvStationMesh.tsx`** | Sculpted 3D EV fastback SUV, alloy rims, panoramic glass, LED lighting, Level-2 pedestal charger, and curved `TubeGeometry` charging cable | Charging pulse synced to `ev_load_kw` -> deep-links to `/ev` |
| **`GridInfrastructureMesh.tsx`** | Concrete utility poles, cross-arms, ceramic pin insulators, draped 3-phase catenary cables, finned transformer, and smart meter cabinet | Bidirectional import/export indicators -> deep-links to `/microgrid` |
| **`EnergyFlowNetwork.tsx`** | Instanced emerald/cyan particles + oriented 3D electric flow arrows along overhead/underground conduits (`Solar -> House`, `Solar -> Battery`, `Solar -> Grid`, `Battery -> House`, `Grid -> House`, `House -> EV`, `Wind -> House`) | Animates strictly when corridor power flow exceeds `0.05 kW` |
| **`EnvironmentLandscape.tsx`** | Contextual foliage, compound roads, sky dome presets (`day`, `night`, `sunrise`, `sunset`), sun/moon positioning, and weather states (`clear`, `cloudy`, `rain`) | Synced with toolbar Sky & Weather controls |
| **`twinTextures.ts`** | Procedural canvas PBR texture generator (asphalt, brick, grass, wood, brushed metal, solar cells) eliminating external texture CDN failures | Zero broken external texture loads |
| **`PostEffectsAndRig.tsx`** | Camera rig, orbit/zoom limits, **Guided Tour** waypoints, **Exploded View**, **Cable Trench** X-Ray, **Thermal Overlay**, and **PNG Snapshot** capture | Interactive camera preset buttons |

### Rendered 3D Twin Verification (Day & Night)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="../qa/after_neem_house_twin_day.png" alt="Neem House Day Mode 3D Twin" width="100%" />
      <br />
      <sub><strong>Neem House — Day Preset &amp; Clear Weather</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="../qa/after_neem_house_twin_night.png" alt="Neem House Night Mode 3D Twin" width="100%" />
      <br />
      <sub><strong>Neem House — Night Preset &amp; Electric Flows</strong></sub>
    </td>
  </tr>
</table>

---

## 2. Energy Conservation Equation (Balance Proof)

EcoSync Nexus enforces strict AC-bus energy conservation in `backend/app/simulation.py` and `frontend/src/lib/staticDemoEngine.ts` without double-counting internal conversion losses:

$$\text{Solar} + \text{Wind} + \text{Grid Import} + \text{Battery Discharge} = \text{Building Load} + \text{Battery Charge} + \text{Grid Export} + \text{Losses}$$

### Reference Snapshot — Neem House (`home`)
- **Supply Side**: `6.42 kW` Solar PV + `0.00 kW` Wind + `0.00 kW` Battery Discharge + `0.00 kW` Grid Import = **`6.42 kW`**
- **Demand / Sink Side**: `4.32 kW` Building Load + **`2.10 kW` Battery Charging (`78%` SoC)** + `0.00 kW` Grid Export = **`6.42 kW`**
- **Conservation Residual ($\Delta$)**: **`0.00 kW`**
- **Internal BESS Conversion Heat Loss**: `0.105 kW` at 95% round-trip battery efficiency (tracked separately so bus telemetry never double-counts losses).
