import type { Client } from '../github'

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

export async function watchDeploy(
  client: Pick<Client, 'latestRun'>,
  previousUrl: string | undefined,
  say: (line: string) => void,
  wait: (ms: number) => Promise<void> = sleep,
) {
  try {
    let last = ''
    for (let i = 0; i < 60; i++) {
      await wait(5000)
      const run = await client.latestRun()
      if (!run || run.url === previousUrl) continue
      if (run.status !== last) say(`pipeline: ${(last = run.status)}`)
      if (run.status === 'completed') {
        say(run.conclusion === 'success' ? '✔ live' : `✘ ${run.conclusion}: ${run.url} (previous site is still live)`)
        return
      }
    }
    say('still running: check the Actions tab on GitHub')
  } catch (e) {
    say(`deploy started, status unavailable: ${e instanceof Error ? e.message : String(e)}`)
  }
}
