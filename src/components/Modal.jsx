import { useBackLayer } from '../hooks/useBackLayer'

// Bottom sheet. Tapping the dark area (or the phone's back button) calls onClose (if given).
export default function Modal({ onClose, children }) {
  useBackLayer(true, () => (onClose ? (onClose(), true) : false))
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="sheet">{children}</div>
    </div>
  )
}
