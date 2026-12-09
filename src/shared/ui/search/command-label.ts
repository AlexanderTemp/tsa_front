function isApplePlatform() {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform)
}

export function getCommandLabel() {
  return isApplePlatform() ? '⌘K' : 'Ctrl K'
}
