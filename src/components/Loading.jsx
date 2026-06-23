import './Loading.css'

// A calm placeholder while a section loads: a few faint pulsing bars
// in the section's own accent colour.
export default function Loading({ color, lines = 2 }) {
  const widths = ['85%', '60%', '72%']
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="loading-bar"
          style={{ backgroundColor: color, width: widths[i % widths.length] }}
        />
      ))}
    </div>
  )
}
