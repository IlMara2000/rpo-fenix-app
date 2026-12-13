import handler from '../../api/planimetrie-3d.js'
import { adapt } from '../../functions/_lib/vercel-adapter.js'

export const onRequest = adapt(handler)
