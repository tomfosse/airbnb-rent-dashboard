import type { Facade } from '../../domain/types'

const GROUND = 100
const GLASS = '#56687a'
const ROOF = '#b65a3b'
const IRON = '#3b3f44'
const SKY = '#dde6ee'
const SEA = '#88aec5'

interface WindowProps {
  x: number
  y: number
  width: number
  height: number
  shutters: string
}

function ShutteredWindow({ x, y, width, height, shutters }: WindowProps) {
  const leaf = width * 0.35
  return (
    <g>
      <rect x={x - leaf} y={y} width={leaf} height={height} fill={shutters} />
      <rect x={x} y={y} width={width} height={height} fill={GLASS} />
      <rect x={x + width} y={y} width={leaf} height={height} fill={shutters} />
    </g>
  )
}

function Neighbours() {
  return (
    <g>
      <rect x={0} y={34} width={30} height={GROUND - 34} fill="#d5cab9" />
      <rect x={130} y={46} width={30} height={GROUND - 46} fill="#cbbda9" />
      {[44, 60, 76].map((y) => (
        <g key={y} fill="rgb(255 255 255 / 35%)">
          <rect x={8} y={y} width={6} height={8} />
          <rect x={18} y={y} width={6} height={8} />
          {y > 50 && <rect x={138} y={y} width={6} height={8} />}
          {y > 50 && <rect x={148} y={y} width={6} height={8} />}
        </g>
      ))}
    </g>
  )
}

function Apartment({ floors, wall, shutters }: Facade) {
  const x = 34
  const width = 92
  const floorHeight = Math.min(14, 84 / floors)
  const top = GROUND - floors * floorHeight - 4
  return (
    <g>
      <Neighbours />
      <rect x={x} y={top} width={width} height={GROUND - top} fill={wall} />
      <rect x={x - 2} y={top} width={width + 4} height={4} fill="rgb(29 31 34 / 18%)" />
      {Array.from({ length: floors }, (_, floor) => {
        const y = GROUND - (floor + 1) * floorHeight
        if (floor === 0) {
          return (
            <g key={floor}>
              <rect
                x={x + width / 2 - 5}
                y={y + 2}
                width={10}
                height={floorHeight - 2}
                fill={shutters}
              />
              <rect x={x + 8} y={y + 3} width={18} height={floorHeight - 6} fill={GLASS} />
              <rect x={x + width - 26} y={y + 3} width={18} height={floorHeight - 6} fill={GLASS} />
            </g>
          )
        }
        return (
          <g key={floor}>
            {[0, 1, 2].map((column) => (
              <ShutteredWindow
                key={column}
                x={x + (width * (column + 0.5)) / 3 - 4}
                y={y + 2}
                width={8}
                height={floorHeight - 5}
                shutters={shutters}
              />
            ))}
            {floor === 1 && (
              <rect x={x + 6} y={y + floorHeight - 3} width={width - 12} height={1.5} fill={IRON} />
            )}
          </g>
        )
      })}
    </g>
  )
}

function House({ floors, wall, shutters }: Facade) {
  const x = 38
  const width = 84
  const floorHeight = 20
  const top = GROUND - floors * floorHeight
  return (
    <g>
      <circle cx={24} cy={88} r={14} fill="#7a9566" />
      <circle cx={138} cy={90} r={11} fill="#6c8a5a" />
      <polygon
        points={`${x - 5},${top} ${x + width / 2},${top - 14} ${x + width + 5},${top}`}
        fill={ROOF}
      />
      <rect x={x} y={top} width={width} height={GROUND - top} fill={wall} />
      {Array.from({ length: floors }, (_, floor) => {
        const y = GROUND - (floor + 1) * floorHeight
        return (
          <g key={floor}>
            {floor === 0 && (
              <rect
                x={x + width / 2 - 6}
                y={y + 4}
                width={12}
                height={floorHeight - 4}
                fill={shutters}
              />
            )}
            {(floor === 0 ? [0.2, 0.8] : [0.2, 0.5, 0.8]).map((position) => (
              <ShutteredWindow
                key={position}
                x={x + width * position - 5}
                y={y + 5}
                width={10}
                height={11}
                shutters={shutters}
              />
            ))}
          </g>
        )
      })}
    </g>
  )
}

function Villa({ floors, wall, shutters }: Facade) {
  const x = 22
  const width = 104
  const floorHeight = 20
  const top = GROUND - floors * floorHeight
  return (
    <g>
      <rect x={0} y={70} width={160} height={GROUND - 70} fill={SEA} />
      <rect x={140} y={64} width={4} height={GROUND - 64} fill="#6b5844" />
      <ellipse cx={142} cy={58} rx={16} ry={9} fill="#4f6f45" />
      <polygon
        points={`${x - 6},${top} ${x + 16},${top - 12} ${x + width - 16},${top - 12} ${x + width + 6},${top}`}
        fill={ROOF}
      />
      <rect x={x} y={top} width={width} height={GROUND - top} fill={wall} />
      {Array.from({ length: floors }, (_, floor) => {
        const y = GROUND - (floor + 1) * floorHeight
        return (
          <g key={floor}>
            {[0.14, 0.38, 0.62, 0.86].map((position) => (
              <ShutteredWindow
                key={position}
                x={x + width * position - 5}
                y={y + 4}
                width={10}
                height={floor === 0 ? 16 : 11}
                shutters={shutters}
              />
            ))}
            {floor === 1 && (
              <rect x={x + 4} y={y + floorHeight - 3} width={width - 8} height={2} fill={IRON} />
            )}
          </g>
        )
      })}
    </g>
  )
}

function Cabanon({ wall, shutters }: Facade) {
  const x = 54
  const width = 62
  const top = GROUND - 28
  return (
    <g>
      <rect x={0} y={66} width={160} height={GROUND - 66} fill={SEA} />
      <polygon points={`0,${GROUND} 0,80 18,74 34,84 46,${GROUND}`} fill="#b8ae9f" />
      <polygon points={`128,${GROUND} 140,86 160,82 160,${GROUND}`} fill="#a99f90" />
      <rect x={x - 3} y={top - 3} width={width + 6} height={4} fill="#d9d2c6" />
      <rect x={x} y={top} width={width} height={GROUND - top} fill={wall} />
      <rect x={x + 10} y={top + 8} width={12} height={GROUND - top - 8} fill={shutters} />
      <ShutteredWindow x={x + 38} y={top + 9} width={10} height={10} shutters={shutters} />
    </g>
  )
}

function Loft({ floors, wall, shutters }: Facade) {
  const x = 30
  const width = 100
  const floorHeight = 20
  const top = GROUND - floors * floorHeight - 4
  return (
    <g>
      <Neighbours />
      <rect x={x + width - 22} y={top - 8} width={10} height={8} fill="rgb(29 31 34 / 30%)" />
      <rect x={x} y={top} width={width} height={GROUND - top} fill={wall} />
      <rect x={x} y={top} width={width} height={4} fill="rgb(29 31 34 / 18%)" />
      {Array.from({ length: floors }, (_, floor) => {
        const y = GROUND - (floor + 1) * floorHeight
        if (floor === 0) {
          return (
            <g key={floor}>
              <rect
                x={x + width / 2 - 18}
                y={y + 4}
                width={36}
                height={floorHeight - 4}
                fill={shutters}
              />
              {[8, 12, 16].map((offset) => (
                <rect
                  key={offset}
                  x={x + width / 2 - 18}
                  y={y + offset}
                  width={36}
                  height={1}
                  fill="rgb(255 255 255 / 25%)"
                />
              ))}
            </g>
          )
        }
        return (
          <g key={floor}>
            {[0.27, 0.73].map((position) => (
              <g key={position}>
                <rect x={x + width * position - 17} y={y + 4} width={34} height={12} fill={GLASS} />
                <rect
                  x={x + width * position - 17}
                  y={y + 9.5}
                  width={34}
                  height={1}
                  fill={shutters}
                />
              </g>
            ))}
          </g>
        )
      })}
    </g>
  )
}

const drawings = {
  apartment: Apartment,
  house: House,
  villa: Villa,
  cabanon: Cabanon,
  loft: Loft,
}

export function BuildingFacade({ facade }: { facade: Facade }) {
  const Drawing = drawings[facade.kind]
  return (
    <svg
      className="facade"
      viewBox="0 0 160 112"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width={160} height={112} fill={SKY} />
      <Drawing {...facade} />
      <rect y={GROUND} width={160} height={112 - GROUND} fill="#cec5b7" />
      <rect y={GROUND} width={160} height={1.5} fill="rgb(29 31 34 / 12%)" />
    </svg>
  )
}
