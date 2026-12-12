import { useEffect } from 'react'
import Icon from './Icon'

// Big on-screen number pad. onKey receives '0'-'9', '.', or 'back'.
// A real keyboard works too (digits, backspace, Enter).
export default function Numpad({ onKey, onEnter, decimal = false }) {
  useEffect(() => {
    function onDown(e) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (/^\d$/.test(e.key)) onKey(e.key)
      else if ((e.key === '.' || e.key === ',') && decimal) onKey('.')
      else if (e.key === 'Backspace') onKey('back')
      else if (e.key === 'Enter') onEnter?.()
    }
    window.addEventListener('keydown', onDown)
    return () => window.removeEventListener('keydown', onDown)
  }, [onKey, onEnter, decimal])

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', decimal ? '.' : '', '0', 'back']
  return (
    <div className="numpad">
      {keys.map((k, i) =>
        k === '' ? <span key={i} /> : (
          <button key={k} type="button" className={k === 'back' ? 'alt' : ''} aria-label={k === 'back' ? 'backspace' : k} onClick={() => onKey(k)}>
            {k === 'back' ? <Icon name="backspace" size={24} /> : k}
          </button>
        ),
      )}
    </div>
  )
}
