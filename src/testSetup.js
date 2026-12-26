import { JSDOM } from 'jsdom'

const storage = new JSDOM('', { url: 'http://localhost' }).window.localStorage

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: storage
})
