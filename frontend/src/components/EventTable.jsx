import React from 'react'
import EventItem from './EventItem'

export default function EventTable({
  events = [],
  filterText = '',
  showAll = false,
  onDeleted = () => {},
}) {
  const q = (filterText || '').toLowerCase()

  const visible = events.filter((ev) => {
    const name = (ev.event || '').toLowerCase()
    const items = (ev.requiredItems || '').toLowerCase()
    const loc = (ev.location || '').toLowerCase()

    const textMatch =
      name.includes(q) || items.includes(q) || loc.includes(q)

    if (!showAll) {
      // here you could filter out past events by date if you want
      return textMatch
    }
    return textMatch
  })

  if (!visible.length) {
    return <div className="alert alert-light">No events found</div>
  }

  // Render a responsive grid of cards
  return (
    <div className="row g-3">
      {visible.map((ev) => (
        <div
          className="col-12 col-md-6 col-xl-4"
          key={ev._id || ev.id || ev.event}
        >
          <EventItem event={ev} onDeleted={onDeleted} />
        </div>
      ))}
    </div>
  )
}
