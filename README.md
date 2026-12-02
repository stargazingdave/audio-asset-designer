# Audio Asset Designer

A static React/Vite app for generating sine wave SVG assets with a small set of controls.

## Controls

- Set the number of cycles and starting phase.
- Choose fixed, monotonic-variable, or periodic wavelength.
- Choose fixed, monotonic-variable, or periodic amplitude.
- Set independent variation-cycle counts for periodic wavelength and amplitude (for example, 3 makes the selected property vary three times across the wave).
- Set line color and stroke width.

The generated SVG width follows the cycle count and wavelength profile. The wave remains centered on its horizontal axis; phase changes only its position within the cycle.

## Develop

## Develop

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```
