import { app } from 'electron'

export function isPersonalMacBuild(): boolean {
  return process.platform === 'darwin' && app.isPackaged && app.getVersion().endsWith('.personal')
}
