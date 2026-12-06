import type { Engine } from './engine'

/** the one hero engine, shared with the scroll choreography */
export const stage: { engine: Engine | null } = { engine: null }
