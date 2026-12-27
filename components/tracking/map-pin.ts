import L from 'leaflet'

/** The red pin on our maps. It is drawn here, so that no picture has to come from another company. */
export const mapPin = new L.DivIcon({
  className: '',
  html: '<svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 1C8.600 1 1 8.500 1 17.700 1 30 18 45 18 45s17-15 17-27.300C35 8.500 27.400 1 18 1Z" fill="rgb(var(--red))" stroke="#fff" stroke-width="2"/><circle cx="18" cy="17.500" r="6.500" fill="#fff"/></svg>',
  iconSize: [36, 46],
  iconAnchor: [18, 46],
  popupAnchor: [0, -42]
})
