const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
export const Bag = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>)
export const Heart = ({ on }: { on?: boolean }) => (<svg viewBox="0 0 24 24" {...p} aria-hidden fill={on ? 'currentColor' : 'none'}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /></svg>)
export const Close = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>)
export const Search = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><circle cx="11" cy="11" r="6" /><path d="m20 20-4.2-4.2" /></svg>)
export const Plus = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M12 5v14M5 12h14" /></svg>)
export const Minus = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M5 12h14" /></svg>)
export const Pause = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M9 6v12M15 6v12" /></svg>)
export const Play = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M8 5.5v13l11-6.5-11-6.5Z" /></svg>)
export const Reset = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v4.5h4.5" /></svg>)
export const Expand = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>)
export const Tag = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M12 3H4v8l9 9 8-8-9-9Z" /><circle cx="8" cy="7.5" r="1" /></svg>)
export const Arrow = () => <span className="ar" aria-hidden />
export const Menu = () => (<svg viewBox="0 0 24 24" {...p} aria-hidden><path d="M4 8h16M4 16h16" /></svg>)
