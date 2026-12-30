import { useQuery } from '@tanstack/react-query'
import type { ArtifactAnswer } from '../../shared/artifacts.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

export { keepPageHeight, pageHeight } from '../lib/query.js'

export const useArtifact = (id: string, enabled: boolean) => useQuery({ ...queries.artifact(id), enabled })

export const useArtifactVersion = (id: string, version: number, enabled: boolean) => useQuery({ ...queries.artifactVersion(id, version), enabled })

const none: readonly ArtifactAnswer[] = []

/** The answers a person sent from an artifact, the oldest first. */
export const useAnswers = (id: string, enabled = true): readonly ArtifactAnswer[] => useShown({ ...queries.artifactAnswers(id), enabled }).data ?? none
