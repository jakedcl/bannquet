# Road stations (state road weather stations)

About 110 road weather stations (RWIS) in Vermont, New Hampshire and Maine are stations in the list like any other, with type **Road**. They are the sensors the state transportation departments (VTrans, NHDOT, MaineDOT) put beside highways, including some in notches and gaps (Franconia Notch on I-93, Appalachian Gap on VT-17, Route 242 at Westfield near Jay Peak, Mendon Mountain on US-4, Hogback Mountain on VT-9).

## Where the data comes from

**New England Compass** (`https://nec-por.ne-compass.com/NEC.XmlDataPortal/api/c2c?networks=<Vermont|NewHampshire|Maine>&dataTypes=essData`) is the New England states' 511 traveler-information system. It publishes each state's environmental sensor stations ("ESS"). It is the closest feed to the operators.

NWS and IEM carry some of the same sensors, as relays. We compared them on 2026-12-01: IEM has 38 VT, 24 NH and 1 ME road stations; Compass has about 110 with pavement readings (VT 58, NH 38, ME 14). Every IEM station in VT and NH is also in Compass, so Compass is the one feed.

**New York is not covered.** Neither feed has useful NY road stations (see the plan board for candidates).

## What a road station sends

| Measurement | Notes |
|---|---|
| Air temperature, dew point | Tenths of °C in the feed; shown in °F. |
| Wind speed | **Tenths of a metre per second** in the feed (NTCIP 1204), shown in mph. Checked against the same 18 NH stations on IEM, which states its units. Wind direction is a compass point ("East"), not degrees. |
| Pavement temperature, temperature under the pavement | Tenths of °C, shown in °F. The new columns in the Stations table. |
| Road surface | The state's own word: Dry, Wet, Snow... "Unknown" is shown as blank. |
| Precipitation type, visibility | Visibility is in metres, shown in miles. |

Left out on purpose, with the reason shown on each station page: barometric pressure (the feed does not say whether it is adjusted to sea level), precipitation rate and water depth (no stated unit), surface friction (meaning and unit not stated).

What road stations do **not** send: gust, humidity, wind direction in degrees. For the 11 stations we used to read through NWS, **NWS fills exactly those three** and nothing else, and only from a report taken within 30 minutes of Compass's, so a row never mixes times. A test (`src/lib/mountain-weather/station-fields/compass.test.ts`) fails if a measurement would be shown from both feeds. The NWS wind chill is not used (NWS works it out; it is not an instrument reading).

## What is a station, and what is not

Compass lists "VirtualRwis" records ("District 1", "Addison County", "Crew 214") that are not instruments. Only records of type `VaisalaNavigator` or `NtcipRwis` that are online count.

## Ids and names

- A station we already had through NWS keeps its NWS id, name and page (for example `NHFN1`, "Franconia Notch (I-93)"). Eleven were switched: VT028, VT040, VT023, VT014, VT035, VT022, VT038, VT033, VT021, NHLRV, NHFN1. Five NWS road-ish stations did not match a Compass station and are unchanged (Lincoln, Lancaster, Rangeley NEPP, Saint Zacharie, Rockwood).
- A new one is `NEC-<Compass id>`, named for the place with the road in parentheses: "Winhall (Route 11)".
- Elevation is the **USGS ground elevation at the feed's coordinates** (Compass publishes none).

## Where it shows

- **Stations table:** Type "Road"; Source is the operator ("NHDOT" and so on); new columns Pavement temp, Road surface, Under pavement.
- **Live tab:** road stations can be the nearest or the closest-in-elevation pick like any station, labeled Road, with the pavement temperature and road surface on the card.
- **Station page:** every field Compass sends, with units, plus the raw XML.

## Changing it

- Rebuild the list when Compass adds or retires a station: `npx tsx scripts/mountain-weather/build-road-stations.ts`, then `npx tsx scripts/mountain-weather/build-station-locations.ts`. Ids, names and elevations already in the file are kept.
- Parser: `src/lib/mountain-weather/station-fields/compass.ts`. Loader: the Compass block in `src/lib/mountain-weather/measured-conditions.ts`. Feed reader: `readers/compass-ne-ess.ts`. Units: `parse/compass-ess-units.ts`.

## Open (technical only)

- **New York** road stations: neither Compass nor IEM has usable RWIS in mountain areas; 511NY needs an API key, which Jake will not be getting (final, 2026-12-07), so NY is not planned.
- **Mobile units.** Compass's "Crew" records look like plow trucks; they are not included.

About 110 Compass road weather stations in VT, NH and ME are already ordinary **Road** stations (`road-stations.json`), shown on the Stations table and eligible as Live-tab picks by distance and elevation like any other station.
