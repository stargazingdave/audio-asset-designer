import { useMemo, useState, type PointerEvent } from 'react'
import './App.css'

type WavelengthMode = 'monotonic' | 'periodic' | 'custom'
type CurvePoint = { id: number; position: number; wavelength: number }
type Endpoint = 'start' | 'end'

const initialCurve: CurvePoint[] = [
  { id: 0, position: 0, wavelength: 220 },
  { id: 1, position: 0.5, wavelength: 55 },
  { id: 2, position: 1, wavelength: 220 },
]

function App() {
  const [mode, setMode] = useState<WavelengthMode>('monotonic')
  const [canvasWidth, setCanvasWidth] = useState(960)
  const [canvasHeight, setCanvasHeight] = useState(360)
  const [startX, setStartX] = useState(0)
  const [endX, setEndX] = useState(960)
  const [startY, setStartY] = useState(180)
  const [endY, setEndY] = useState(180)
  const [baseline, setBaseline] = useState(180)
  const [startAmplitude, setStartAmplitude] = useState(110)
  const [endAmplitude, setEndAmplitude] = useState(110)
  const [startPhase, setStartPhase] = useState(270)
  const [endPhase, setEndPhase] = useState(270)
  const [startWavelength, setStartWavelength] = useState(220)
  const [endWavelength, setEndWavelength] = useState(55)
  const [baseWavelength, setBaseWavelength] = useState(140)
  const [wavelengthVariation, setWavelengthVariation] = useState(85)
  const [cycles, setCycles] = useState(2)
  const [periodicPhase, setPeriodicPhase] = useState(270)
  const [curvePoints, setCurvePoints] = useState(initialCurve)
  const [nextCurvePointId, setNextCurvePointId] = useState(3)
  const [selectedCurvePoint, setSelectedCurvePoint] = useState<number | null>(1)
  const [smoothCurve, setSmoothCurve] = useState(true)
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [strokeColor, setStrokeColor] = useState('#111827')
  const [strokeCap, setStrokeCap] = useState<'round' | 'butt' | 'square'>('round')
  const [strokeJoin, setStrokeJoin] = useState<'round' | 'bevel' | 'miter'>('round')
  const [dashPattern, setDashPattern] = useState('')
  const [fillEnabled, setFillEnabled] = useState(false)
  const [fillColor, setFillColor] = useState('#86a9dc')
  const [backgroundEnabled, setBackgroundEnabled] = useState(false)
  const [backgroundColor, setBackgroundColor] = useState('#ffffff')
  const [gridEnabled, setGridEnabled] = useState(true)
  const [snapToGrid, setSnapToGrid] = useState(false)
  const [gridSize, setGridSize] = useState(24)
  const [exportPrecision, setExportPrecision] = useState(2)
  const [draggingEndpoint, setDraggingEndpoint] = useState<Endpoint | null>(null)
  const [copyStatus, setCopyStatus] = useState('')

  const wave = useMemo(() => {
    const sampleCount = 1400
    const span = endX - startX
    const step = span / (sampleCount - 1)
    const rawPhases: number[] = []
    const wavelengthValues: number[] = []
    let accumulatedPhase = 0

    const wavelengthAt = (progress: number) => {
      if (mode === 'monotonic') {
        return startWavelength + (endWavelength - startWavelength) * progress
      }

      if (mode === 'periodic') {
        const radians = (periodicPhase * Math.PI) / 180
        return baseWavelength + wavelengthVariation * Math.sin(2 * Math.PI * cycles * progress + radians)
      }

      const points = [...curvePoints].sort((a, b) => a.position - b.position)
      const upperIndex = points.findIndex((point) => point.position >= progress)
      if (upperIndex <= 0) return points[0].wavelength
      const left = points[upperIndex - 1]
      const right = points[upperIndex]
      const segmentProgress = (progress - left.position) / (right.position - left.position)
      const easedProgress = smoothCurve
        ? segmentProgress * segmentProgress * (3 - 2 * segmentProgress)
        : segmentProgress
      return left.wavelength + (right.wavelength - left.wavelength) * easedProgress
    }

    for (let index = 0; index < sampleCount; index += 1) {
      const progress = index / (sampleCount - 1)
      const wavelength = Math.max(12, wavelengthAt(progress))
      wavelengthValues.push(wavelength)
      if (index > 0) accumulatedPhase += (2 * Math.PI * step) / wavelength
      rawPhases.push(accumulatedPhase)
    }

    const phaseAdjustment = ((endPhase - startPhase) * Math.PI) / 180
    const points: string[] = []
    const minPhase = (startPhase * Math.PI) / 180
    const actualEndPhase = minPhase + accumulatedPhase + phaseAdjustment

    for (let index = 0; index < sampleCount; index += 1) {
      const progress = index / (sampleCount - 1)
      const x = startX + span * progress
      const phase = minPhase + rawPhases[index] + phaseAdjustment * progress
      const amplitude = startAmplitude + (endAmplitude - startAmplitude) * progress
      const naturalY = baseline - amplitude * Math.sin(phase)
      const endpointOffset = startY - (baseline - startAmplitude * Math.sin(minPhase))
      const endOffset = endY - (baseline - endAmplitude * Math.sin(actualEndPhase))
      const offset = endpointOffset + (endOffset - endpointOffset) * progress
      const y = index === 0 ? startY : index === sampleCount - 1 ? endY : naturalY + offset
      points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`)
    }

    return {
      path: points.join(' '),
      wavelengths: wavelengthValues,
    }
  }, [
    baseline,
    baseWavelength,
    curvePoints,
    cycles,
    endAmplitude,
    endPhase,
    endWavelength,
    endX,
    endY,
    mode,
    periodicPhase,
    smoothCurve,
    startAmplitude,
    startPhase,
    startWavelength,
    startX,
    startY,
    wavelengthVariation,
  ])

  const minWavelength = Math.min(...wave.wavelengths).toFixed(0)
  const maxWavelength = Math.max(...wave.wavelengths).toFixed(0)

  const exportSvg = async () => {
    const precision = Math.max(0, Math.min(5, exportPrecision))
    const path = wave.path.replace(/-?\d+(?:\.\d+)?/g, (value) => Number(value).toFixed(precision))
    const fillPath = `${path} L ${endX.toFixed(precision)} ${baseline.toFixed(precision)} L ${startX.toFixed(precision)} ${baseline.toFixed(precision)} Z`
    const dashAttribute = dashPattern.trim() ? ` stroke-dasharray="${escapeAttribute(dashPattern.trim())}"` : ''
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}" height="${canvasHeight}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">`,
      backgroundEnabled ? `  <rect width="100%" height="100%" fill="${backgroundColor}"/>` : '',
      fillEnabled ? `  <path d="${fillPath}" fill="${fillColor}" fill-opacity="0.35" stroke="none"/>` : '',
      `  <path d="${path}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="${strokeCap}" stroke-linejoin="${strokeJoin}"${dashAttribute}/>`,
      `</svg>`,
    ].filter(Boolean).join('\n')

    return svg
  }

  const downloadSvg = async () => {
    const blob = new Blob([await exportSvg()], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `variable-wavelength-sine-${mode}.svg`
    link.click()
    URL.revokeObjectURL(url)
  }

  const copySvg = async () => {
    try {
      await navigator.clipboard.writeText(await exportSvg())
      setCopyStatus('SVG copied')
    } catch (error) {
      setCopyStatus(error instanceof Error ? `Copy failed: ${error.message}` : 'Copy failed')
    }
  }

  const setEndpointFromPointer = (event: PointerEvent<SVGSVGElement>, endpoint: Endpoint) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = Math.round(((event.clientX - bounds.left) / bounds.width) * canvasWidth)
    const y = Math.round(((event.clientY - bounds.top) / bounds.height) * canvasHeight)
    const snap = (value: number) => snapToGrid ? Math.round(value / gridSize) * gridSize : value

    if (endpoint === 'start') {
      const newX = Math.max(0, Math.min(endX - 1, snap(x)))
      setStartX(newX)
      setStartY(Math.max(0, Math.min(canvasHeight, snap(y))))
    } else {
      const newX = Math.max(startX + 1, Math.min(canvasWidth, snap(x)))
      setEndX(newX)
      setEndY(Math.max(0, Math.min(canvasHeight, snap(y))))
    }
  }

  const updateCurvePoint = (event: PointerEvent<SVGSVGElement>, id: number) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const position = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width))
    const wavelength = Math.max(12, Math.round((1 - (event.clientY - bounds.top) / bounds.height) * 400))
    setCurvePoints((current) => {
      const ordered = [...current].sort((a, b) => a.position - b.position)
      const index = ordered.findIndex((point) => point.id === id)
      if (index <= 0 || index === ordered.length - 1) return current
      const boundedPosition = Math.max(
        ordered[index - 1].position + 0.025,
        Math.min(ordered[index + 1].position - 0.025, position),
      )
      return current.map((point) => point.id === id
        ? { ...point, position: boundedPosition, wavelength }
        : point)
    })
  }

  const addCurvePoint = () => {
    const ordered = [...curvePoints].sort((a, b) => a.position - b.position)
    let bestIndex = 0
    for (let index = 1; index < ordered.length - 1; index += 1) {
      if (ordered[index + 1].position - ordered[index].position > ordered[bestIndex + 1].position - ordered[bestIndex].position) {
        bestIndex = index
      }
    }
    const left = ordered[bestIndex]
    const right = ordered[bestIndex + 1]
    const point = {
      id: nextCurvePointId,
      position: (left.position + right.position) / 2,
      wavelength: (left.wavelength + right.wavelength) / 2,
    }
    setCurvePoints((current) => [...current, point])
    setSelectedCurvePoint(point.id)
    setNextCurvePointId((id) => id + 1)
  }

  const changeCurveWavelength = (value: number) => {
    if (selectedCurvePoint === null) return
    setCurvePoints((current) => current.map((point) => point.id === selectedCurvePoint
      ? { ...point, wavelength: value }
      : point))
  }

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <p className="eyebrow">Audio Asset Designer</p>
          <h1>Variable wavelength sine</h1>
        </div>
        <div className="header-actions">
          {copyStatus && <span className="copy-status" role="status">{copyStatus}</span>}
          <button className="secondary-button" type="button" onClick={copySvg}>Copy SVG</button>
          <button className="download-button" type="button" onClick={downloadSvg}>Download SVG</button>
        </div>
      </header>

      <section className="workspace">
        <aside className="controls">
          <fieldset>
            <legend>Wavelength behavior</legend>
            <div className="segmented">
              <ModeButton selected={mode === 'monotonic'} onClick={() => setMode('monotonic')}>Monotonic</ModeButton>
              <ModeButton selected={mode === 'periodic'} onClick={() => setMode('periodic')}>Periodic</ModeButton>
              <ModeButton selected={mode === 'custom'} onClick={() => setMode('custom')}>Custom</ModeButton>
            </div>
          </fieldset>

          {mode === 'monotonic' && (
            <div className="control-grid mode-controls">
              <NumberControl label="Start wavelength" value={startWavelength} min={12} max={800} unit="px" onChange={setStartWavelength} />
              <NumberControl label="End wavelength" value={endWavelength} min={12} max={800} unit="px" onChange={setEndWavelength} />
            </div>
          )}
          {mode === 'periodic' && (
            <div className="control-grid mode-controls">
              <NumberControl label="Base wavelength" value={baseWavelength} min={12} max={800} unit="px" onChange={setBaseWavelength} />
              <NumberControl label="Variation" value={wavelengthVariation} min={0} max={400} unit="px" onChange={setWavelengthVariation} />
              <NumberControl label="Cycles" value={cycles} min={0.25} max={12} step={0.25} onChange={setCycles} />
              <NumberControl label="Curve phase" value={periodicPhase} min={0} max={360} unit="deg" onChange={setPeriodicPhase} />
            </div>
          )}
          {mode === 'custom' && (
            <fieldset className="curve-fieldset">
              <legend>Wavelength envelope</legend>
              <WavelengthEditor
                points={curvePoints}
                selectedPoint={selectedCurvePoint}
                smooth={smoothCurve}
                onSelect={setSelectedCurvePoint}
                onPointerDown={(event, id) => {
                  setSelectedCurvePoint(id)
                  event.currentTarget.setPointerCapture(event.pointerId)
                }}
                onPointerMove={updateCurvePoint}
              />
              <div className="curve-actions">
                <button className="small-button" type="button" onClick={addCurvePoint}>Add keyframe</button>
                <button
                  className="small-button"
                  type="button"
                  disabled={
                    selectedCurvePoint === null ||
                    [...curvePoints].sort((a, b) => a.position - b.position)[0]?.id === selectedCurvePoint ||
                    [...curvePoints].sort((a, b) => a.position - b.position).at(-1)?.id === selectedCurvePoint
                  }
                  onClick={() => {
                    if (selectedCurvePoint === null) return
                    setCurvePoints((current) => current.filter((point) => point.id !== selectedCurvePoint))
                    setSelectedCurvePoint(null)
                  }}
                >
                  Remove selected
                </button>
              </div>
              <div className="control-grid">
                <NumberControl
                  label="Selected wavelength"
                  value={curvePoints.find((point) => point.id === selectedCurvePoint)?.wavelength ?? 55}
                  min={12}
                  max={400}
                  unit="px"
                  onChange={changeCurveWavelength}
                />
                <label className="check-field">
                  <input type="checkbox" checked={smoothCurve} onChange={(event) => setSmoothCurve(event.target.checked)} />
                  <span>Smooth interpolation</span>
                </label>
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend>Endpoints &amp; phase</legend>
            <div className="control-grid">
              <NumberControl label="Start X" value={startX} min={0} max={Math.max(0, endX - 1)} unit="px" onChange={setStartX} />
              <NumberControl label="Start Y" value={startY} min={0} max={canvasHeight} unit="px" onChange={setStartY} />
              <NumberControl label="End X" value={endX} min={Math.min(canvasWidth, startX + 1)} max={canvasWidth} unit="px" onChange={setEndX} />
              <NumberControl label="End Y" value={endY} min={0} max={canvasHeight} unit="px" onChange={setEndY} />
              <NumberControl label="Start phase" value={startPhase} min={0} max={360} unit="deg" onChange={setStartPhase} />
              <NumberControl label="End phase offset" value={endPhase} min={0} max={360} unit="deg" onChange={setEndPhase} />
            </div>
          </fieldset>

          <fieldset>
            <legend>Wave shape</legend>
            <div className="control-grid">
              <NumberControl label="Baseline Y" value={baseline} min={0} max={canvasHeight} unit="px" onChange={setBaseline} />
              <NumberControl label="Start amplitude" value={startAmplitude} min={0} max={canvasHeight} unit="px" onChange={setStartAmplitude} />
              <NumberControl label="End amplitude" value={endAmplitude} min={0} max={canvasHeight} unit="px" onChange={setEndAmplitude} />
            </div>
          </fieldset>

          <fieldset>
            <legend>Appearance</legend>
            <div className="control-grid">
              <NumberControl label="Stroke width" value={strokeWidth} min={0.5} max={32} step={0.5} unit="px" onChange={setStrokeWidth} />
              <ColorControl label="Stroke color" value={strokeColor} onChange={setStrokeColor} />
              <SelectControl label="Line cap" value={strokeCap} options={['round', 'butt', 'square']} onChange={setStrokeCap} />
              <SelectControl label="Line join" value={strokeJoin} options={['round', 'bevel', 'miter']} onChange={setStrokeJoin} />
              <TextControl label="Dash pattern" value={dashPattern} placeholder="e.g. 8 4" onChange={setDashPattern} />
              <label className="check-field">
                <input type="checkbox" checked={fillEnabled} onChange={(event) => setFillEnabled(event.target.checked)} />
                <span>Fill to baseline</span>
              </label>
              {fillEnabled && <ColorControl label="Fill color" value={fillColor} onChange={setFillColor} />}
              <label className="check-field">
                <input type="checkbox" checked={backgroundEnabled} onChange={(event) => setBackgroundEnabled(event.target.checked)} />
                <span>Export background</span>
              </label>
              {backgroundEnabled && <ColorControl label="Background" value={backgroundColor} onChange={setBackgroundColor} />}
            </div>
          </fieldset>

          <fieldset>
            <legend>Canvas &amp; export</legend>
            <div className="control-grid">
              <NumberControl label="Width" value={canvasWidth} min={240} max={1920} step={10} unit="px" onChange={(value) => {
                setCanvasWidth(value)
                setEndX((current) => Math.min(current, value))
              }} />
              <NumberControl label="Height" value={canvasHeight} min={120} max={1080} step={10} unit="px" onChange={(value) => {
                setCanvasHeight(value)
                setBaseline((current) => Math.min(current, value))
                setStartY((current) => Math.min(current, value))
                setEndY((current) => Math.min(current, value))
              }} />
              <NumberControl label="SVG decimals" value={exportPrecision} min={0} max={5} onChange={setExportPrecision} />
              <NumberControl label="Grid size" value={gridSize} min={2} max={200} unit="px" onChange={setGridSize} />
              <label className="check-field">
                <input type="checkbox" checked={gridEnabled} onChange={(event) => setGridEnabled(event.target.checked)} />
                <span>Show grid</span>
              </label>
              <label className="check-field">
                <input type="checkbox" checked={snapToGrid} onChange={(event) => setSnapToGrid(event.target.checked)} />
                <span>Snap handles to grid</span>
              </label>
            </div>
          </fieldset>
        </aside>

        <section className="preview-panel">
          <div className="preview-meta">
            <span>Preview <span className="drag-hint">Drag the endpoint handles to position the wave</span></span>
            <span>{minWavelength}–{maxWavelength}px wavelength</span>
          </div>
          <div
            className={`preview ${gridEnabled ? 'with-grid' : ''}`}
            style={gridEnabled ? { backgroundSize: `${gridSize}px ${gridSize}px` } : undefined}
          >
            <svg
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              preserveAspectRatio="none"
              onPointerMove={(event) => {
                if (draggingEndpoint) setEndpointFromPointer(event, draggingEndpoint)
              }}
              onPointerUp={() => setDraggingEndpoint(null)}
              onPointerCancel={() => setDraggingEndpoint(null)}
              role="img"
              aria-label="Variable wavelength sine wave preview"
            >
              <line x1="0" y1={baseline} x2={canvasWidth} y2={baseline} className="axis" />
              {fillEnabled && (
                <path
                  d={`${wave.path} L ${endX} ${baseline} L ${startX} ${baseline} Z`}
                  fill={fillColor}
                  fillOpacity="0.25"
                  stroke="none"
                />
              )}
              <path
                d={wave.path}
                fill="none"
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeLinecap={strokeCap}
                strokeLinejoin={strokeJoin}
                strokeDasharray={dashPattern || undefined}
              />
              <EndpointHandle
                label="Start"
                x={startX}
                y={startY}
                active={draggingEndpoint === 'start'}
                onPointerDown={(event) => {
                  event.stopPropagation()
                  event.currentTarget.setPointerCapture(event.pointerId)
                  setDraggingEndpoint('start')
                }}
                onPointerUp={() => setDraggingEndpoint(null)}
              />
              <EndpointHandle
                label="End"
                x={endX}
                y={endY}
                active={draggingEndpoint === 'end'}
                onPointerDown={(event) => {
                  event.stopPropagation()
                  event.currentTarget.setPointerCapture(event.pointerId)
                  setDraggingEndpoint('end')
                }}
                onPointerUp={() => setDraggingEndpoint(null)}
              />
            </svg>
          </div>
        </section>
      </section>
    </main>
  )
}

function escapeAttribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
}

function ModeButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return <button type="button" className={selected ? 'active' : ''} onClick={onClick}>{children}</button>
}

function EndpointHandle({
  label, x, y, active,   onPointerDown, onPointerUp,
}: {
  label: string
  x: number
  y: number
  active: boolean
  onPointerDown: (event: React.PointerEvent<SVGCircleElement>) => void
  onPointerUp: () => void
}) {
  return (
    <g className={`endpoint-handle ${active ? 'active' : ''}`}>
      <circle
        cx={x}
        cy={y}
        r="10"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        tabIndex={0}
        role="slider"
        aria-label={`${label} endpoint`}
        aria-valuetext={`x ${x}, y ${y}`}
      />
      <text x={x} y={Math.max(16, y - 16)} textAnchor="middle">{label}</text>
    </g>
  )
}

function WavelengthEditor({
  points, selectedPoint, smooth, onSelect, onPointerDown, onPointerMove,
}: {
  points: CurvePoint[]
  selectedPoint: number | null
  smooth: boolean
  onSelect: (id: number) => void
  onPointerDown: (event: PointerEvent<SVGCircleElement>, id: number) => void
  onPointerMove: (event: PointerEvent<SVGSVGElement>, id: number) => void
}) {
  const ordered = [...points].sort((a, b) => a.position - b.position)
  const path = ordered.reduce((value, point, index) => {
    const x = point.position * 240
    const y = 110 - (point.wavelength / 400) * 100
    if (index === 0) return `M ${x} ${y}`
    const previous = ordered[index - 1]
    const previousX = previous.position * 240
    const previousY = 110 - (previous.wavelength / 400) * 100
    if (!smooth) return `${value} L ${x} ${y}`
    const distance = x - previousX
    return `${value} C ${previousX + distance / 3} ${previousY} ${x - distance / 3} ${y} ${x} ${y}`
  }, '')

  return (
    <svg
      className="wavelength-editor"
      viewBox="0 0 240 120"
      onPointerMove={(event) => {
        const id = selectedPoint
        if (id !== null && event.buttons === 1) onPointerMove(event, id)
      }}
      aria-label="Wavelength curve keyframe editor"
    >
      {[0, 0.25, 0.5, 0.75, 1].map((position) => (
        <line key={position} x1={position * 240} x2={position * 240} y1="8" y2="112" className="curve-grid" />
      ))}
      <path d={path} className="curve-line" />
      {ordered.map((point, index) => {
        const x = point.position * 240
        const y = 110 - (point.wavelength / 400) * 100
        const endpoint = index === 0 || index === ordered.length - 1
        return (
          <g key={point.id} className={`curve-point ${selectedPoint === point.id ? 'selected' : ''}`}>
            <circle
              cx={x}
              cy={y}
              r={selectedPoint === point.id ? 6 : 5}
              onPointerDown={(event) => {
                onSelect(point.id)
                onPointerDown(event, point.id)
              }}
              onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}
              tabIndex={endpoint ? -1 : 0}
              aria-label={`${point.wavelength} pixel wavelength at ${Math.round(point.position * 100)} percent`}
            />
          </g>
        )
      })}
    </svg>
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

function ColorControl({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="field"><span>{label}</span><input className="color-input" type="color" value={value} onChange={(event) => onChange(event.target.value)} /></label>
}

function SelectControl<T extends string>({
  label, value, options, onChange,
}: { label: string; value: T; options: T[]; onChange: (value: T) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select className="select-input" value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  )
}

function TextControl({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className="text-input" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

export default App
