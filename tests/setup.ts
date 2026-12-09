import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

import { Blob } from 'node:buffer';
Object.defineProperty(globalThis, 'Blob', { value: Blob, configurable: true });
