// Tiny bridge so any code can ask for a confirm / prompt dialog and await the answer.
// <DialogHost/> (mounted once in App) listens and shows the nice dialog.
let listener = null
export const onDialog = (fn) => { listener = fn; return () => { if (listener === fn) listener = null } }
const open = (spec) => new Promise((resolve) => { if (listener) listener({ ...spec, resolve }); else resolve(spec.kind === 'prompt' ? null : false) })

// askConfirm('Delete?', { danger: true, okKey: 'delete' }) -> Promise<boolean>
export const askConfirm = (message, opts = {}) => open({ kind: 'confirm', message, ...opts })
// askPrompt('Name?', '') -> Promise<string|null>  (null = cancelled)
export const askPrompt = (message, value = '') => open({ kind: 'prompt', message, value })
