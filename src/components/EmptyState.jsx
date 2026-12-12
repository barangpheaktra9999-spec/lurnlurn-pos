import Icon from './Icon'

// Friendly empty screen: soft illustration + message + optional button.
export default function EmptyState({ icon = 'box', title, hint, action, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-art">
        <span className="ring r1" /><span className="ring r2" />
        <div className="empty-icon"><Icon name={icon} size={34} strokeWidth={1.6} /></div>
      </div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {action && <button className="btn primary inline" onClick={onAction}><Icon name="plus" size={18} /> {action}</button>}
    </div>
  )
}
