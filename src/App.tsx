import { useMemo, useState } from 'react'
import './App.css'

type WavelengthMode = 'fixed' | 'monotonic' | 'periodic'
type AlignedWavelengthMode = 'fixed' | 'periodic'
type AmplitudeMode = 'fixed' | 'variable' | 'periodic'
type WaveMode = 'main' | 'independent' | 'aligned'
type PhaseMode = 'match' | 'independent'

type WaveConfig = {
  id: number
  mode: WaveMode
  cycleMultiplier: number
  phaseMode: PhaseMode
  cycles: number
  phase: number
  wavelengthMode: WavelengthMode
  wavelength: number
  startWavelength: number
  endWavelength: number
  baseWavelength: number
  wavelengthVariation: number
  wavelengthPeriods: number
  amplitudeMode: AmplitudeMode
  amplitude: number
  startAmplitude: number
  endAmplitude: number
  baseAmplitude: number
  amplitudeVariation: number
  amplitudePeriods: number
  strokeWidth: number
  strokeColor: string
}

type GeneratedWave = {
  id: number
  path: string
  width: number
  cycles: number
  minWavelength: number
  maxWavelength: number
  derivedBaseWavelength?: number
  strokeWidth: number
  strokeColor: string
}

const CANVAS_HEIGHT = 360
const VERTICAL_PADDING = 32

const createMainWave = (): WaveConfig => ({
  id: 1,
  mode: 'main',
  cycleMultiplier: 1,
  phaseMode: 'match',
  cycles: 6,
  phase: 0,
  wavelengthMode: 'fixed',
  wavelength: 120,
  startWavelength: 220,
  endWavelength: 55,
  baseWavelength: 140,
  wavelengthVariation: 70,
  wavelengthPeriods: 1,
  amplitudeMode: 'fixed',
  amplitude: 100,
  startAmplitude: 100,
  endAmplitude: 100,
  baseAmplitude: 100,
  amplitudeVariation: 50,
  amplitudePeriods: 1,
  strokeWidth: 3,
  strokeColor: '#111827',
})

function amplitudeAt(wave: WaveConfig, progress: number) {
  let amplitude: number
  switch (wave.amplitudeMode) {
    case 'variable':
      amplitude = wave.startAmplitude + (wave.endAmplitude - wave.startAmplitude) * progress
      break
    case 'periodic':
      amplitude = wave.baseAmplitude + wave.amplitudeVariation * Math.sin(2 * Math.PI * wave.amplitudePeriods * progress - Math.PI / 2)
      break
    default:
      amplitude = wave.amplitude
  }
  return Math.max(0, Math.min(CANVAS_HEIGHT / 2 - VERTICAL_PADDING, amplitude))
}

function generateIndependentWave(wave: WaveConfig): GeneratedWave {
  const sampleCount = Math.max(1000, wave.cycles * 240)
  const phaseStep = (2 * Math.PI * wave.cycles) / (sampleCount - 1)
  const points: string[] = []
  let x = 0
  let minWavelength = Number.POSITIVE_INFINITY
  let maxWavelength = 0

  for (let index = 0; index < sampleCount; index += 1) {
    const progress = index / (sampleCount - 1)
    const phaseRadians = (wave.phase * Math.PI) / 180 + 2 * Math.PI * wave.cycles * progress
    let localWavelength: number

    switch (wave.wavelengthMode) {
      case 'monotonic':
        localWavelength = wave.startWavelength + (wave.endWavelength - wave.startWavelength) * progress
        break
      case 'periodic':
        localWavelength = wave.baseWavelength + wave.wavelengthVariation * Math.sin(2 * Math.PI * wave.wavelengthPeriods * progress - Math.PI / 2)
        break
      default:
        localWavelength = wave.wavelength
    }

    localWavelength = Math.max(12, localWavelength)
    minWavelength = Math.min(minWavelength, localWavelength)
    maxWavelength = Math.max(maxWavelength, localWavelength)
    if (index > 0) x += localWavelength * phaseStep / (2 * Math.PI)

    const y = CANVAS_HEIGHT / 2 - amplitudeAt(wave, progress) * Math.sin(phaseRadians)
    points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`)
  }

  return {
    id: wave.id,
    path: points.join(' '),
    width: Number(Math.max(1, x).toFixed(3)),
    cycles: wave.cycles,
    minWavelength,
    maxWavelength,
    strokeWidth: wave.strokeWidth,
    strokeColor: wave.strokeColor,
  }
}

function generateAlignedWave(wave: WaveConfig, main: WaveConfig, mainWidth: number): GeneratedWave {
  const cycles = main.cycles * wave.cycleMultiplier
  const sampleCount = Math.max(1000, cycles * 240)
  const phaseStep = (2 * Math.PI * cycles) / (sampleCount - 1)
  const derivedBaseWavelength = mainWidth / cycles
  const localWavelengths: number[] = []
  const phaseProgressions: number[] = [0]
  let accumulatedPhase = 0
  let minWavelength = Number.POSITIVE_INFINITY
  let maxWavelength = 0

  for (let index = 0; index < sampleCount; index += 1) {
    const progress = index / (sampleCount - 1)
    const variation = wave.wavelengthMode === 'periodic'
      ? wave.wavelengthVariation
      : 0
    const localWavelength = Math.max(
      12,
      derivedBaseWavelength * (
        1 + (variation / 100) * Math.sin(2 * Math.PI * wave.wavelengthPeriods * progress - Math.PI / 2)
      ),
    )
    localWavelengths.push(localWavelength)
    minWavelength = Math.min(minWavelength, localWavelength)
    maxWavelength = Math.max(maxWavelength, localWavelength)
    if (index > 0) {
      accumulatedPhase += (derivedBaseWavelength / localWavelength) * phaseStep
      phaseProgressions.push(accumulatedPhase)
    }
  }

  const phaseCorrection = (2 * Math.PI * cycles) / accumulatedPhase
  const startPhase = (wave.phaseMode === 'match' ? main.phase : wave.phase) * Math.PI / 180
  const points = localWavelengths.map((_localWavelength, index) => {
    const progress = index / (sampleCount - 1)
    const phase = startPhase + phaseProgressions[index] * phaseCorrection
    const x = mainWidth * progress
    const y = CANVAS_HEIGHT / 2 - amplitudeAt(wave, progress) * Math.sin(phase)
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`
  })

  return {
    id: wave.id,
    path: points.join(' '),
    width: mainWidth,
    cycles,
    minWavelength,
    maxWavelength,
    derivedBaseWavelength,
    strokeWidth: wave.strokeWidth,
    strokeColor: wave.strokeColor,
  }
}

function App() {
  const [waves, setWaves] = useState<WaveConfig[]>([createMainWave()])
  const [selectedWaveId, setSelectedWaveId] = useState(1)
  const nextWaveId = useMemo(() => Math.max(...waves.map((wave) => wave.id)) + 1, [waves])
  const selectedWave = waves.find((wave) => wave.id === selectedWaveId) ?? waves[0]
  const mainWave = waves[0]

  const updateSelectedWave = (updates: Partial<WaveConfig>) => {
    setWaves((current) => current.map((wave) => (
      wave.id === selectedWaveId ? { ...wave, ...updates } : wave
    )))
  }

  const mainGenerated = useMemo(() => generateIndependentWave(mainWave), [mainWave])
  const generatedWaves = useMemo(() => [
    mainGenerated,
    ...waves.slice(1).map((wave) => wave.mode === 'aligned'
      ? generateAlignedWave(wave, mainWave, mainGenerated.width)
      : generateIndependentWave(wave)),
  ], [mainGenerated, mainWave, waves])
  const drawingWidth = Math.max(...generatedWaves.map((wave) => wave.width))
  const activeGenerated = generatedWaves.find((wave) => wave.id === selectedWaveId) ?? mainGenerated

  const addWave = () => {
    const newWave: WaveConfig = {
      ...mainWave,
      id: nextWaveId,
      mode: 'independent',
      cycleMultiplier: 2,
      phaseMode: 'match',
    }
    setWaves((current) => [...current, newWave])
    setSelectedWaveId(newWave.id)
  }

  const removeWave = (waveId: number) => {
    setWaves((current) => current.filter((wave) => wave.id !== waveId))
    if (selectedWaveId === waveId) setSelectedWaveId(mainWave.id)
  }

  const exportSvg = () => [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${drawingWidth.toFixed(2)}" height="${CANVAS_HEIGHT}" viewBox="0 0 ${drawingWidth.toFixed(3)} ${CANVAS_HEIGHT}">`,
    ...generatedWaves.map((wave) => `  <path d="${wave.path}" fill="none" stroke="${wave.strokeColor}" stroke-width="${wave.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`),
    `</svg>`,
  ].join('\n')

  const downloadSvg = () => {
    const blob = new Blob([exportSvg()], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'sine-waves.svg'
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
          <h1>Sine waves</h1>
        </div>
        <div className="header-actions">
          <button className="secondary-button" type="button" onClick={copySvg}>Copy SVG</button>
          <button className="download-button" type="button" onClick={downloadSvg}>Download SVG</button>
        </div>
      </header>

      <section className="workspace">
        <aside className="controls">
          <section className="control-section">
            <h2>Waves</h2>
            <div className="wave-selector">
              {waves.map((wave, index) => (
                <div className="wave-tab-group" key={wave.id}>
                  <button
                    type="button"
                    className={`wave-tab ${selectedWaveId === wave.id ? 'active' : ''}`}
                    disabled={selectedWaveId === wave.id}
                    aria-pressed={selectedWaveId === wave.id}
                    onClick={() => setSelectedWaveId(wave.id)}
                  >
                    {index === 0 ? '1 (main)' : index + 1}
                  </button>
                  {index > 0 && (
                    <button
                      type="button"
                      className="wave-remove-button"
                      aria-label={`Remove wave ${index + 1}`}
                      title={`Remove wave ${index + 1}`}
                      onClick={() => removeWave(wave.id)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button className="add-wave-button" type="button" aria-label="Add wave" onClick={addWave}>+</button>
            </div>
          </section>

          <section className="control-section">
            <h2>{selectedWave.id === mainWave.id ? 'Main wave' : `Wave ${waves.findIndex((wave) => wave.id === selectedWave.id) + 1}`}</h2>
            {selectedWave.id !== mainWave.id && (
              <>
                <ModeSelector
                  label="Wave mode"
                  value={selectedWave.mode as 'independent' | 'aligned'}
                  options={[
                    { value: 'independent', label: 'Independent' },
                    { value: 'aligned', label: 'Aligned' },
                  ]}
                  onChange={(mode) => updateSelectedWave(mode === 'aligned'
                    ? { mode, wavelengthMode: 'fixed', wavelengthVariation: 25 }
                    : { mode })}
                />
                {selectedWave.mode === 'aligned' && (
                  <>
                    <NumberControl
                      label="Harmonic multiplier"
                      value={selectedWave.cycleMultiplier}
                      min={1}
                      max={12}
                      step={1}
                      onChange={(cycleMultiplier) => updateSelectedWave({ cycleMultiplier: Math.round(cycleMultiplier) })}
                    />
                    <ModeSelector
                      label="Phase"
                      value={selectedWave.phaseMode}
                      options={[
                        { value: 'match', label: 'Match main' },
                        { value: 'independent', label: 'Independent' },
                      ]}
                      onChange={(phaseMode) => updateSelectedWave({ phaseMode })}
                    />
                    {selectedWave.phaseMode === 'independent' && (
                      <NumberControl
                        label="Phase offset"
                        value={selectedWave.phase}
                        min={-360}
                        max={360}
                        unit="deg"
                        onChange={(phase) => updateSelectedWave({ phase })}
                      />
                    )}
                    <p className="field-note">
                      {activeGenerated.cycles} cycles · {activeGenerated.derivedBaseWavelength?.toFixed(1)} px base wavelength
                    </p>
                  </>
                )}
              </>
            )}

            {selectedWave.id === mainWave.id ? (
              <>
                <NumberControl label="Number of cycles" value={selectedWave.cycles} min={1} max={40} step={1} onChange={(cycles) => updateSelectedWave({ cycles: Math.round(cycles) })} />
                <NumberControl label="Phase" value={selectedWave.phase} min={-360} max={360} unit="deg" onChange={(phase) => updateSelectedWave({ phase })} />
              </>
            ) : selectedWave.mode === 'independent' ? (
              <>
                <NumberControl label="Number of cycles" value={selectedWave.cycles} min={1} max={40} step={1} onChange={(cycles) => updateSelectedWave({ cycles: Math.round(cycles) })} />
                <NumberControl label="Phase" value={selectedWave.phase} min={-360} max={360} unit="deg" onChange={(phase) => updateSelectedWave({ phase })} />
              </>
            ) : null}
          </section>

          {(selectedWave.id === mainWave.id || selectedWave.mode === 'independent') && (
            <section className="control-section">
              <h2>Wavelength</h2>
              <ModeSelector
                label="Wavelength behavior"
                value={selectedWave.wavelengthMode}
                options={[
                  { value: 'fixed', label: 'Fixed' },
                  { value: 'monotonic', label: 'Variable' },
                  { value: 'periodic', label: 'Periodic' },
                ]}
                onChange={(wavelengthMode) => updateSelectedWave({ wavelengthMode })}
              />
              {selectedWave.wavelengthMode === 'fixed' && (
                <NumberControl label="Wavelength" value={selectedWave.wavelength} min={12} max={800} unit="px" onChange={(wavelength) => updateSelectedWave({ wavelength })} />
              )}
              {selectedWave.wavelengthMode === 'monotonic' && (
                <div className="control-grid">
                  <NumberControl label="Start wavelength" value={selectedWave.startWavelength} min={12} max={800} unit="px" onChange={(startWavelength) => updateSelectedWave({ startWavelength })} />
                  <NumberControl label="End wavelength" value={selectedWave.endWavelength} min={12} max={800} unit="px" onChange={(endWavelength) => updateSelectedWave({ endWavelength })} />
                </div>
              )}
              {selectedWave.wavelengthMode === 'periodic' && (
                <div className="control-grid">
                  <NumberControl label="Base wavelength" value={selectedWave.baseWavelength} min={12} max={800} unit="px" onChange={(baseWavelength) => updateSelectedWave({ baseWavelength })} />
                  <NumberControl label="Variation" value={selectedWave.wavelengthVariation} min={0} max={400} unit="px" onChange={(wavelengthVariation) => updateSelectedWave({ wavelengthVariation })} />
                  <NumberControl label="Variation cycles" value={selectedWave.wavelengthPeriods} min={0.25} max={12} step={0.25} onChange={(wavelengthPeriods) => updateSelectedWave({ wavelengthPeriods })} />
                </div>
              )}
            </section>
          )}

          {selectedWave.id !== mainWave.id && selectedWave.mode === 'aligned' && (
            <section className="control-section">
              <h2>Wavelength</h2>
              <ModeSelector
                label="Wavelength behavior"
                value={selectedWave.wavelengthMode === 'periodic' ? 'periodic' : 'fixed'}
                options={[
                  { value: 'fixed', label: 'Uniform' },
                  { value: 'periodic', label: 'Periodic' },
                ]}
                onChange={(wavelengthMode: AlignedWavelengthMode) => updateSelectedWave({ wavelengthMode })}
              />
              {selectedWave.wavelengthMode === 'periodic' && (
                <div className="control-grid">
                  <NumberControl
                    label="Variation"
                    value={selectedWave.wavelengthVariation}
                    min={0}
                    max={90}
                    unit="%"
                    onChange={(wavelengthVariation) => updateSelectedWave({ wavelengthVariation })}
                  />
                  <NumberControl label="Variation cycles" value={selectedWave.wavelengthPeriods} min={0.25} max={12} step={0.25} onChange={(wavelengthPeriods) => updateSelectedWave({ wavelengthPeriods })} />
                </div>
              )}
              <p className="field-note">Base wavelength is derived from the main wave span and harmonic multiplier.</p>
            </section>
          )}

          <section className="control-section">
            <h2>Amplitude</h2>
            <ModeSelector
              label="Amplitude behavior"
              value={selectedWave.amplitudeMode}
              options={[
                { value: 'fixed', label: 'Fixed' },
                { value: 'variable', label: 'Variable' },
                { value: 'periodic', label: 'Periodic' },
              ]}
              onChange={(amplitudeMode) => updateSelectedWave({ amplitudeMode })}
            />
            {selectedWave.amplitudeMode === 'fixed' && (
              <NumberControl label="Amplitude" value={selectedWave.amplitude} min={1} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={(amplitude) => updateSelectedWave({ amplitude })} />
            )}
            {selectedWave.amplitudeMode === 'variable' && (
              <div className="control-grid">
                <NumberControl label="Start amplitude" value={selectedWave.startAmplitude} min={0} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={(startAmplitude) => updateSelectedWave({ startAmplitude })} />
                <NumberControl label="End amplitude" value={selectedWave.endAmplitude} min={0} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={(endAmplitude) => updateSelectedWave({ endAmplitude })} />
              </div>
            )}
            {selectedWave.amplitudeMode === 'periodic' && (
              <div className="control-grid">
                <NumberControl label="Base amplitude" value={selectedWave.baseAmplitude} min={1} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={(baseAmplitude) => updateSelectedWave({ baseAmplitude })} />
                <NumberControl label="Variation" value={selectedWave.amplitudeVariation} min={0} max={CANVAS_HEIGHT / 2 - VERTICAL_PADDING} unit="px" onChange={(amplitudeVariation) => updateSelectedWave({ amplitudeVariation })} />
                <NumberControl label="Variation cycles" value={selectedWave.amplitudePeriods} min={0.25} max={12} step={0.25} onChange={(amplitudePeriods) => updateSelectedWave({ amplitudePeriods })} />
              </div>
            )}
          </section>

          <section className="control-section appearance-section">
            <h2>Line</h2>
            <div className="control-grid">
              <NumberControl label="Stroke width" value={selectedWave.strokeWidth} min={0.5} max={20} step={0.5} unit="px" onChange={(strokeWidth) => updateSelectedWave({ strokeWidth })} />
              <label className="field">
                <span>Color</span>
                <input className="color-input" type="color" value={selectedWave.strokeColor} onChange={(event) => updateSelectedWave({ strokeColor: event.target.value })} />
              </label>
            </div>
          </section>
        </aside>

        <section className="preview-panel">
          <div className="preview-meta">
            <span>Preview</span>
            <span>{waves.length} {waves.length === 1 ? 'wave' : 'waves'} · {drawingWidth.toFixed(0)} × {CANVAS_HEIGHT}px</span>
          </div>
          <div className="preview">
            <svg viewBox={`0 0 ${drawingWidth} ${CANVAS_HEIGHT}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Sine wave composition">
              <line x1="0" y1={CANVAS_HEIGHT / 2} x2={drawingWidth} y2={CANVAS_HEIGHT / 2} className="axis" />
              {generatedWaves.map((wave) => (
                <path
                  key={wave.id}
                  d={wave.path}
                  fill="none"
                  stroke={wave.strokeColor}
                  strokeWidth={wave.strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={wave.id === selectedWaveId ? 1 : 0.8}
                />
              ))}
            </svg>
          </div>
          <p className="wavelength-summary">
            Selected wave: {activeGenerated.cycles} {activeGenerated.cycles === 1 ? 'cycle' : 'cycles'} · {activeGenerated.minWavelength.toFixed(0)}–{activeGenerated.maxWavelength.toFixed(0)} px wavelength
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
