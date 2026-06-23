// Tiny helper to show a global "couldn't save" message from anywhere.
// Components call notifyError() in their save-failure branches; the
// <SaveError /> banner (mounted once in App) listens and shows it.
export function notifyError(message = "Couldn't save — check your connection.") {
  window.dispatchEvent(new CustomEvent('routinely-error', { detail: message }))
}
