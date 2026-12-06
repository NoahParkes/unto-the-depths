import { runBackendContract } from '../testing/contract'
import { createMemoryBackend } from './memoryBackend'

runBackendContract('in-memory', createMemoryBackend)
