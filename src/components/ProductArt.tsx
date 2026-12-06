import { useState } from 'react'

/** product image with a tinted fallback so a missing file never shows a broken icon */
export function ProductArt({ src, bg, alt, label, className = '' }: { src: string; bg: string; alt: string; label?: string; className?: string }) {
  const [bad, setBad] = useState(false)
  return (
    <div className={`art ${className}`} style={{ background: bg }}>
      {!bad ? <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBad(true)} /> : <span className="art__fb serif">{label ?? alt}</span>}
    </div>
  )
}
