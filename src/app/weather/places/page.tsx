import { permanentRedirect } from 'next/navigation';

/** Legacy path — canonical list is `/places`. */
export default function WeatherPlacesRedirect() {
  permanentRedirect('/places');
}