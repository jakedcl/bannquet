/** A pin dot in a still preview or lightweight scene (matches GPU pin colors on /map). */
export type ScenePin = {
  id: string;
  lat: number;
  lng: number;
  color: string;
  focus?: boolean;
};

/** A route or trail line in a still preview. */
export type SceneLine = {
  id: string;
  coordinates: [number, number][];
  color: string;
};

export type SceneMarks = {
  pins: readonly ScenePin[];
  lines: readonly SceneLine[];
};