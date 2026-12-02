import { useMemo, useState } from 'react'
import './App.css'

type WavelengthMode = 'fixed' | 'monotonic' | 'periodic'
type AmplitudeMode = 'fixed' | 'variable' | 'periodic'

const CANVAS_HEIGHT = 360
const VERTICAL_PADDING = 32

function App() {
  const [cycles, setCycles] = useState(6)
  const [phase, setPhase] = useState(0)
  const [wavelengthMode, setWavelengthMode] = useState<WavelengthMode>('fixed')
  const [wavelength, setWavelength] = useState(120)
  const [startWavelength, setStartWavelength] = useState(220)
  const [endWavelength, setEndWavelength] = useState(55)
  const [baseWavelength, setBaseWavelength] = useState(140)
  const [wavelengthVariation, setWavelengthVariation] = useState(70)
  const [wavelengthPeriods, setWavelengthPeriods] = useState(1)
  const [amplitudeMode, setAmplitudeMode] = useState<AmplitudeMode>('fixed')
  const [amplitude, setAmplitude] = useState(100)
  const [startAmplitude, setStartAmplitude] = useState(100)
  const [endAmplitude, setEndAmplitude] = useState(100)
  const [baseAmplitude, setBaseAmplitude] = useState(100)
  const [amplitudeVariation, setAmplitudeVariation] = useState(50)
  const [amplitudePeriods, setAmplitudePeriods] = useState(1)
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [strokeColor, setStrokeColor] = useState('#111827')

  const wave = useMemo(() => {
    const sampleCount = Math.max(1000, cycles * 240)
    const phaseStep = (2 * Math.PI * cycles) / (sampleCount - 1)
    const points: string[] = []
    let x = 0
    let minWavelength = Number.POSITIVE_INFINITY
    let maxWavelength = 0

    for (let index = 0; index < sampleCount; index += 1) {
      const progress = index / (sampleCount - 1)
      const phaseRadians = (phase * Math.PI) / 180 + 2 * Math.PI * cycles * progress
      let localWavelength: number

      switch (wavelengthMode) {
        case 'monotonic':
          localWavelength = startWavelength + (endWavelength - startWavelength) * progress
          break
        case 'periodic':
          localWavelength = baseWavelength + wavelengthVariation * Math.sin(2 * Math.PI * wavelengthPeriods * progress - Math.PI / 2)
          break
        default:
          localWavelength = wavelength
      }

      localWavelength = Math.max(12, localWavelength)
      minWavelength = Math.min(minWavelength, localWavelength)
      maxWavelength = Math.max(maxWavelength, localWavelength)

      if (index > 0) x += localWavelength * phaseStep / (2 * Math.PI)

      let localAmplitude: number
      switch (amplitudeMode) {
        case 'variable':
          localAmplitude = startAmplitude + (endAmplitude - startAmplitude) * progress
          break
        case 'periodic':
          localAmplitude = baseAmplitude + amplitudeVariation * Math.sin(2 * Math.PI * amplitudePeriods * progress - Math.PI / 2)
          break
        default:
          localAmplitude = amplitude
      }

      localAmplitude = Math.max(0, Math.min(CANVAS_HEIGHT / 2 - VERTICAL_PADDING, localAmplitude))
      const y = CANVAS_HEIGHT / 2 - localAmplitude * Math.sin(phaseRadians)
      points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`)
    }

    return {
      path: points.join(' '),
      width: Math.max(1, x),
      minWavelength,
      maxWavelength,
    }
  }, [
    amplitude,
    amplitudeMode,
    amplitudeVariation,
    amplitudePeriods,
    baseAmplitude,
    baseWavelength,
    cycles,
    endAmplitude,
    endWavelength,
    phase,
    startAmplitude,
    startWavelength,
    wavelength,
    wavelengthMode,
    wavelengthPeriods,
    wavelengthVariation,
  ])

  const exportSvg = () => [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wave.width.toFixed(2)}" height="${CANVAS_HEIGHT}" viewBox="0 0 ${wave.width.toFixed(3)} ${CANVAS_HEIGHT}">`,
    `  <path d="${wave.path}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `</svg>`,
  ].join('\n')

  const downloadSvg = () => {
    const blob = new Blob([exportSvg()], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'sine-wave.svg'
    link.click()
    URL.revokeObjectURL(url)
  }

  const copySvg = async () => {
    await navigator.clipboard.writeText(exportSvg())
  }

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <p className="eyebrow">Audio Asset Designer</p>
          <h1>Sine wave</h1>
        </div>
        <div className="header-actions">
          <button className="secondary-button" type="button" onClick={copySvg}>Copy SVG</button>
          <button className="download-button" type="button" onClick={downloadSvg}>Download SVG</button>
        </div>
      </header>

      <section className="workspace">
        <aside className="controls">
          <section className="control-section">
            <h2>Wave</h2>
            <NumberControl label="Number of cycles" value={cycles} min={1} max={40} onChange={setCycles} />
            <NumberControl label="Phase" value={phase} min={0} max={360} unit="deg" onChange={setPhase} />
          </section>

          <section className="control-section">
            <h2>Wavelength</h2>
            <ModeSelector
              label="Wavelength behavior"
              value={wavelengthMode}
              options={[
                { value: 'fixed', label: 'Fixed' },
                { value: 'monotonic', label: 'Variable' },
                { value: 'periodic', label: 'Periodic' },
              ]}
              onChange={setWavelengthMode}
            />
            {wavelengthMode === 'fixed' && (
              <NumberControl label="Wavelength" value={wavelength} min={12} max={800} unit="px" onChange={setWavelength} />
            )}
            {wavelengthMode === 'monotonic' && (
              <div className="control-grid">
                <NumberControl label="Start wavelength" value={startWavelength} min={12} max={800} unit="px" onChange={setStartWavelength} />
                <NumberControl label="End wavelength" value={endWavelength} min={12} max={800} unit="px" onChange={setEndWavelength} />
              </div>
            )}
            {wavelengthMode === 'periodic' && (
              <div className="control-grid">
                <NumberControl label="Base wavelength" value={baseWavelength} min={12} max={800} unit="px" onChange={setBaseWavelength} />
                <NumberControl label="Variation" value={wavelengthVariation} min={0} max={400} unit="px" onChange={setWavelengthVariation} />
                <NumberControl label="Variation cycles" value={wavelengthPeriods} min={0.25} max={12} step={0.25} onChange={setWavelengthPeriods} />
              </div>
            )}
          </section>

          <section className="control-section">
            <h2>Amplitude</h2>
            <ModeSelector
              label="Amplitude behavior"
              value={amplitudeMode}
              options={[
                { value: 'fixed', label: 'Fixed' },
                { value: 'variable', label: 'Variable' },
                { value: 'periodic', label: 'Periodic' },
              ]}
              onChange={setAmplitudeMode}
            />
            {amplitudeMode === 'fixed' && (
              <NumberControl label="Amplitude" value={amplitude} min={1} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={setAmplitude} />
            )}
            {amplitudeMode === 'variable' && (
              <div className="control-grid">
                <NumberControl label="Start amplitude" value={startAmplitude} min={0} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={setStartAmplitude} />
                <NumberControl label="End amplitude" value={endAmplitude} min={0} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={setEndAmplitude} />
              </div>
            )}
            {amplitudeMode === 'periodic' && (
              <div className="control-grid">
                <NumberControl label="Base amplitude" value={baseAmplitude} min={1} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={setBaseAmplitude} />
                <NumberControl label="Variation" value={amplitudeVariation} min={0} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={setAmplitudeVariation} />
                <NumberControl label="Variation cycles" value={amplitudePeriods} min={0.25} max={12} step={0.25} onChange={setAmplitudePeriods} />
              </div>
            )}
          </section>

          <section className="control-section appearance-section">
            <h2>Line</h2>
            <div className="control-grid">
              <NumberControl label="Stroke width" value={strokeWidth} min={0.5} max={20} step={0.5} unit="px" onChange={setStrokeWidth} />
              <label className="field">
                <span>Color</span>
                <input className="color-input" type="color" value={strokeColor} onChange={(event) => setStrokeColor(event.target.value)} />
              </label>
            </div>
          </section>
        </aside>

        <section className="preview-panel">
          <div className="preview-meta">
            <span>Preview</span>
            <span>{cycles} {cycles === 1 ? 'cycle' : 'cycles'} · {wave.width.toFixed(0)} × {CANVAS_HEIGHT}px</span>
          </div>
          <div className="preview">
            <svg
              viewBox={`0 0 ${wave.width} ${CANVAS_HEIGHT}`}
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label={`${cycles} cycle sine wave`}
            >
              <line x1="0" y1={CANVAS_HEIGHT / 2} x2={wave.width} y2={CANVAS_HEIGHT / 2} className="axis" />
              <path d={wave.path} fill="none" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="wavelength-summary">
            {wave.minWavelength.toFixed(0)}–{wave.maxWavelength.toFixed(0)} px wavelength
          </p>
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
          onChange={(event) => {
            const next = event.currentTarget.valueAsNumber
            if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next)))
          }}
        />
        {unit && <span className="unit">{unit}</span>}
      </div>
    </label>
  )
}

function ModeSelector<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="mode-selector">
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={value === option.value ? 'active' : ''}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default App
