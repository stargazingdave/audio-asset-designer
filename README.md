# Audio Asset Designer

A static React/Vite app for generating sine wave SVG assets with a small set of controls.

## Controls

- Set the number of cycles and starting phase.
- Choose fixed, monotonic-variable, or periodic wavelength.
- Choose fixed, monotonic-variable, or periodic amplitude.
- Set independent variation-cycle counts for periodic wavelength and amplitude (for example, 3 makes the selected property vary three times across the wave).
- Add multiple waves. Added waves can be independent or aligned to the main wave; aligned waves use an integer harmonic multiplier, can match or offset the main phase, and use percentage-based periodic wavelength variation.
- Set line color and stroke width.

Aligned waves share the main wave's horizontal span. Their cycle count and base wavelength are derived from the main wave and harmonic multiplier, while an optional phase offset can make the endpoints differ vertically. Periodic wavelength variation is a percentage of the derived base wavelength.

The generated SVG width follows the main wave's cycle count and wavelength profile. Every wave remains centered on the same horizontal axis; phase changes only its position within the cycle.

## Develop

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```
