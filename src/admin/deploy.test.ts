import { expect, test } from 'vitest'
import type { Client } from '../github'
import { watchDeploy } from './deploy'

const run = (url: string) => ({ status: 'completed', conclusion: 'success', url })
async function watch(latestRun: Client['latestRun']) {
  const lines: string[] = []
  await watchDeploy({ latestRun }, 'old', (l) => lines.push(l), async () => {})
  return lines
}

test('waits for the new run, not the previous one', async () => {
  const runs = [run('old'), run('new')]
  expect(await watch(async () => runs.shift()!)).toEqual(['pipeline: completed', '✔ live'])
})

test('a failed status check does not claim the deploy failed', async () => {
  const lines = await watch(async () => { throw new Error('offline') })
  expect(lines).toEqual(['deploy started, status unavailable: offline'])
})
