import handler from '../../../api/cyborg/import-census.js'
import { adapt } from '../../../functions/_lib/vercel-adapter.js'

export const onRequest = adapt(handler)
