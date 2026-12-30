import { focusTerminalTabSurface } from '@/lib/pane-manager/pane-focus/focus-terminal-tab-surface'
import { requestNativeChatComposerFocus } from '@/lib/text-input/focus/native-chat-composer-focus-intent'
import { useAppStore } from '@/store/index'
import {
  findTabGroupNeighbor,
  type TabGroupFocusDirection
} from '#shared/workspace-layout/tab-group-neighbor'

export function focusChatTabGroup(direction: TabGroupFocusDirection): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return false
  }

  const layout = state.layoutByWorktree[worktreeId]
  const activeGroupId = state.activeGroupIdByWorktree[worktreeId]
  if (!layout || !activeGroupId) {
    return false
  }

  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const focusHistory = new Map<string, number>()
  for (const tab of tabs) {
    const previous = focusHistory.get(tab.groupId) ?? 0
    focusHistory.set(tab.groupId, Math.max(previous, tab.lastFocusedAt ?? 0))
  }
  const groupId = findTabGroupNeighbor(
    layout,
    activeGroupId,
    direction,
    (id) => focusHistory.get(id) ?? 0
  )
  const group = state.groupsByWorktree[worktreeId]?.find((candidate) => candidate.id === groupId)
  if (!group) {
    return false
  }

  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
  state.focusGroup(worktreeId, group.id)
  const tab = tabs.find(
    (candidate) => candidate.id === group.activeTabId && candidate.groupId === group.id
  )
  if (tab?.contentType === 'agent-session') {
    requestNativeChatComposerFocus(tab.id)
  } else if (tab?.contentType === 'terminal') {
    focusTerminalTabSurface(
      tab.entityId,
      state.terminalLayoutsByTabId[tab.entityId]?.activeLeafId ?? null
    )
  }
  return true
}
