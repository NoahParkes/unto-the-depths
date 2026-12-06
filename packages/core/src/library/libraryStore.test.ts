import { runLibraryStoreContract } from '../testing/contract'
import { createLibraryStore } from './libraryStore'
import { createMemoryBackend } from './memoryBackend'

runLibraryStoreContract('in-memory', (clock) => createLibraryStore(createMemoryBackend(), clock))
