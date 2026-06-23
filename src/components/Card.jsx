// A white section card: subtle shadow + thin border, with an icon + label
// (in the section's accent colour) at the top. Used by every section.
export default function Card({ accent, icon, label, action, children }) {
  return (
    <section
      className="flex flex-col rounded-2xl border bg-white px-[18px] py-4"
      style={{
        borderColor: 'rgba(0,0,0,0.06)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <div className="mb-2.5 flex items-center gap-1.5">
        <span className="flex items-center" style={{ color: accent }}>
          {icon}
        </span>
        <h2
          className="text-[11px] font-bold uppercase tracking-wider"
          style={{ color: accent }}
        >
          {label}
        </h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  )
}
