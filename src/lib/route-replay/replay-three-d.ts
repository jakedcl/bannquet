/** Turn terrain on before replay so the flyover starts tilted and the 3D toggle matches. */
export function enableReplayThreeD(setThreeD: (on: boolean) => void, threeDRef: { current: boolean }): void {
  threeDRef.current = true;
  setThreeD(true);
}