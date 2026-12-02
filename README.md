# Audio Asset Designer

A static React/Vite app for designing and exporting variable-wavelength sine wave SVG assets.

## Wavelength modes

- **Monotonic** interpolates between start and end wavelengths.
- **Periodic** varies wavelength using a sine function with a base, variation, cycle count and phase.
- **Custom** lets you add and drag keyframes on a wavelength envelope, with linear or smooth interpolation.

## Design and export

Set the start/end horizontal coordinates, starting phase, center axis and independent endpoint amplitudes. The sine wave stays centered on the axis: phase changes which part of the cycle starts at the left endpoint, without adding a vertical offset or skewing the waveform. Drag endpoint handles horizontally on the preview, optionally snapping to the visible grid. Style the line with color, width, cap, join, dash pattern and an optional fill to the center axis. SVG export supports transparent or colored backgrounds, decimal precision, download and copy.

## Develop

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```
