export interface Coords {
  latitude: number;
  longitude: number;
}

/**
 * Read the browser's current position. Rejects with a human-readable message
 * when the device has no geolocation, the user denies it, or it times out —
 * the caller can surface that directly.
 */
export function getCurrentCoords(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Location is not available on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location access was denied. Enable it to punch from the office.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Getting your location timed out. Please try again.'));
        } else {
          reject(new Error('Could not determine your location. Please try again.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  });
}
