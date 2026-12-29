import type { Metadata } from 'next'

/** The app has no server. The title becomes Bangla on the phone, see lib/page-title.ts. */
export const pageMeta = (title: string, description?: string) => async (): Promise<Metadata> => ({ title, description })
