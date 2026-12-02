import { useMemo, useState } from 'react'
import './App.css'

type WavelengthMode = 'monotonic' | 'periodic'

function App() {
  const [mode, setMode] = useState<WavelengthMode>('monotonic')
  const [canvasWidth, setCanvasWidth] = useState(960)
  const [canvasHeight, setCanvasHeight] = useState(360)
  const [waveAmplitude, setWaveAmplitude] = useState(110)
  const [startWavelength, setStartWavelength] = useState(220)
  const [endWavelength, setEndWavelength] = useState(55)
  const [baseWavelength, setBaseWavelength] = useState(140)
  const [wavelengthVariation, setWavelengthVariation] = useState(85)
  const [cycles, setCycles] = useState(2)
  const [phase, setPhase] = useState(270)
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [strokeColor, setStrokeColor] = useState('#111827')

  const wave = useMemo(() => {
    const sampleCount = 1200
    const step = canvasWidth / (sampleCount - 1)
    let accumulatedPhase = 0
    const points: string[] = []
    const wavelengthValues: number[] = []

    for (let index = 0; index < sampleCount; index += 1) {
      const x = index * step
      const progress = index / (sampleCount - 1)
      let wavelength: number

      if (mode === 'monotonic') {
        wavelength = startWavelength + (endWavelength - startWavelength) * progress
      } else {
        const phaseRadians = (phase * Math.PI) / 180
        wavelength =
          baseWavelength +
          wavelengthVariation * Math.sin(2 * Math.PI * cycles * progress + phaseRadians)
      }

      wavelength = Math.max(12, wavelength)
      wavelengthValues.push(wavelength)
      accumulatedPhase += (2 * Math.PI * step) / wavelength

      const y = canvasHeight / 2 - waveAmplitude * Math.sin(accumulatedPhase)
      points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
    }

    return {
      path: points.join(' '),
      wavelengthValues,
    }
  }, [
    baseWavelength,
    canvasHeight,
    canvasWidth,
    cycles,
    endWavelength,
    mode,
    phase,
    startWavelength,
    waveAmplitude,
    wavelengthVariation,
  ])

  const downloadSvg = () => {
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}" height="${canvasHeight}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">`,
      `  <rect width="100%" height="100%" fill="none"/>`,
      `  <path d="${wave.path}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
      `</svg>`,
    ].join('\n')

    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `variable-wavelength-sine-${mode}.svg`
    link.click()
    URL.revokeObjectURL(url)
  }

  const minWavelength = Math.min(...wave.wavelengthValues).toFixed(0)
  const maxWavelength = Math.max(...wave.wavelengthValues).toFixed(0)

  return (
    <main className="app">
      <header>
        <div>
          <p className="eyebrow">Audio Asset Designer</p>
          <h1>Variable wavelength sine</h1>
        </div>
        <button className="download-button" type="button" onClick={downloadSvg}>
          Download SVG
        </button>
      </header>

      <section className="workspace">
        <aside className="controls">
          <fieldset>
            <legend>Wavelength behavior</legend>
            <div className="segmented">
              <button
                type="button"
                className={mode === 'monotonic' ? 'active' : ''}
                onClick={() => setMode('monotonic')}
              >
                Monotonic
              </button>
              <button
                type="button"
                className={mode === 'periodic' ? 'active' : ''}
                onClick={() => setMode('periodic')}
              >
                Periodic
              </button>
            </div>
          </fieldset>

          {mode === 'monotonic' ? (
            <div className="control-grid">
              <NumberControl label="Start wavelength" value={startWavelength} min={12} max={800} unit="px" onChange={setStartWavelength} />
              <NumberControl label="End wavelength" value={endWavelength} min={12} max={800} unit="px" onChange={setEndWavelength} />
            </div>
          ) : (
            <div className="control-grid">
              <NumberControl label="Base wavelength" value={baseWavelength} min={12} max={800} unit="px" onChange={setBaseWavelength} />
              <NumberControl label="Variation" value={wavelengthVariation} min={0} max={400} unit="px" onChange={setWavelengthVariation} />
              <NumberControl label="Cycles" value={cycles} min={0.25} max={12} step={0.25} onChange={setCycles} />
              <NumberControl label="Phase" value={phase} min={0} max={360} unit="deg" onChange={setPhase} />
            </div>
          )}

          <fieldset>
            <legend>Wave</legend>
            <div className="control-grid">
              <NumberControl label="Amplitude" value={waveAmplitude} min={1} max={canvasHeight / 2 - 1} unit="px" onChange={setWaveAmplitude} />
              <NumberControl label="Stroke" value={strokeWidth} min={0.5} max={20} step={0.5} unit="px" onChange={setStrokeWidth} />
              <label className="field">
                <span>Color</span>
                <input type="color" value={strokeColor} onChange={(event) => setStrokeColor(event.target.value)} />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Canvas</legend>
            <div className="control-grid">
              <NumberControl label="Width" value={canvasWidth} min={240} max={1920} step={10} unit="px" onChange={setCanvasWidth} />
              <NumberControl label="Height" value={canvasHeight} min={120} max={1080} step={10} unit="px" onChange={setCanvasHeight} />
            </div>
          </fieldset>
        </aside>

        <section className="preview-panel">
          <div className="preview-meta">
            <span>Preview</span>
            <span>{minWavelength}–{maxWavelength}px wavelength</span>
          </div>
          <div className="preview">
            <svg
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              role="img"
              aria-label="Variable wavelength sine wave preview"
            >
              <line x1="0" y1={canvasHeight / 2} x2={canvasWidth} y2={canvasHeight / 2} className="axis" />
              <path d={wave.path} fill="none" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </section>
      </section>
    </main>
  )
}

type NumberControlProps = {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}

function NumberControl({ label, value, min, max, step = 1, unit, onChange }: NumberControlProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="number-input">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {unit && <span className="unit">{unit}</span>}
      </div>
    </label>
  )
}

export default App
