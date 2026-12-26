import { $ } from 'bun'

export const git = async (folder: string, ...args: readonly string[]) => (await $`git -C ${folder} -c core.quotePath=false ${args}`.quiet().nothrow()).stdout.toString()

/** Every file git tracks in a checkout, and each new one it does not ignore. */
export async function filesOf(root: string): Promise<string[]> {
  const listed = await git(root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard')
  return [...new Set(listed.split('\0'))].filter((file) => file !== '')
}
