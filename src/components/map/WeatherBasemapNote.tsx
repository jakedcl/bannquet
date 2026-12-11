import Link from 'next/link';
import { OPENFREEMAP_STYLE_URL } from '@/lib/maps/map';

const linkClass = 'font-bold underline underline-offset-2';

/** On-map Weather basemap note with outbound source links. */
export function WeatherBasemapNote() {
  return (
    <p className="text-caption leading-snug text-ink-2">
      Basemap:{' '}
      <a href={OPENFREEMAP_STYLE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        OpenFreeMap
      </a>
      , USGS / Esri imagery, AWS Terrain Tiles (3D). Observations and forecasts from{' '}
      <a href="https://www.weather.gov/" target="_blank" rel="noopener noreferrer" className={linkClass}>
        NWS
      </a>
      {' · '}
      <a href="https://mesonet.agron.iastate.edu/" target="_blank" rel="noopener noreferrer" className={linkClass}>
        Iowa Environmental Mesonet
      </a>
      . Alerts, zones, and drought from NWS /{' '}
      <a href="https://www.spc.noaa.gov/" target="_blank" rel="noopener noreferrer" className={linkClass}>
        SPC
      </a>
      {' / '}
      <a href="https://droughtmonitor.unl.edu/" target="_blank" rel="noopener noreferrer" className={linkClass}>
        US Drought Monitor
      </a>
      . Air quality from{' '}
      <a href="https://www.airnow.gov/" target="_blank" rel="noopener noreferrer" className={linkClass}>
        AirNow
      </a>
      . Avalanche zones from MWAC and NYSAC. Background pictures drawn on the map: Radar and Lightning from NOAA nowCOAST, Satellite (true colour, infrared and air masses) from NOAA GOES-East via NASA GIBS, Rain from the NWS River Forecast Centers, Snow on the ground from NOAA NOHRSC, Snow and ice cover from the U.S. National Ice Center (IMS), Forecast temperature from the NWS National Digital Forecast Database (a Forecast), Smoke and Ozone from NOAA / NWS air quality model guidance (model forecasts). Also on the Radar page: Chance of snow from the NWS Weather Prediction Center (WPC), River forecast snow maps from the NWS Northeast River Forecast Center (NERFC). Radar and satellite imagery loops live on the{' '}
      <Link href="/weather/radar" className={linkClass}>
        Radar page (mosaic, site loops, satellite, lightning)
      </Link>
      . Station age and measured vs forecast rules match place and station pages.
    </p>
  );
}