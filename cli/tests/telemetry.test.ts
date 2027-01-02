import { expect, test } from 'bun:test'
import { lineOf, withTelemetry } from '../src/shared/telemetry.js'

const joined = { id: 'r1', name: 'Jordans-M2-MBP', os: 'darwin', arch: 'arm64', isReached: true, seenAt: '2027-01-02T04:00:00Z', isHere: true }
const measured = { id: 'jordans-m2-mbp', status: 'online', cpuPct: 12, memTotalBytes: 100, memAvailBytes: 40, disks: [{ mount: '/', totalBytes: 10, freeBytes: 4 }] }
// Infinity's collector names a Mac by its host name, `.local` included, where anyhost leaves it off.
const other = { ...measured, id: 'nbg-1' }
const local = { ...measured, id: 'Jordans-M2-MBP.local' }
const helper = { id: 's1', name: 'explorer', parent: 'p1', adapter: 'claude', isBusy: true, machine: 'Jordans-M2-MBP' }

test('each machine shows its own readings and running Subagents, and a measured machine anyhost never joined still shows', () => {
  expect(withTelemetry([joined], [measured, other], [helper])).toEqual([
    { name: 'Jordans-M2-MBP', machine: joined, readings: measured, subagents: [helper] },
    { name: 'nbg-1', readings: other, subagents: [] },
  ])
})

test('a Mac stands on the page once, also where Infinity names it with .local', () => {
  expect(withTelemetry([joined], [local], [helper])).toEqual([{ name: 'Jordans-M2-MBP', machine: joined, readings: local, subagents: [helper] }])
})

test('a graph draws its readings across the asked span, and breaks where none were taken for a while', () => {
  const points = [{ at: 0, value: 0 }, { at: 10, value: 50 }, { at: 100, value: 100 }]
  expect(lineOf(points, { from: 0, to: 100, top: 100, width: 100, height: 50, gap: 20 })).toBe('M0 50L10 25M100 0L100 0')
})
