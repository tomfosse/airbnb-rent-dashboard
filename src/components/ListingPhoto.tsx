import { House } from 'lucide-react'
import type { Property } from '../domain/types'
import './ListingPhoto.css'

interface ListingPhotoProps {
  property: Property
  className?: string
  loading?: 'eager' | 'lazy'
}

export function ListingPhoto({ property, className = '', loading = 'eager' }: ListingPhotoProps) {
  if (!property.photoUrl) {
    return (
      <div className={`listing-photo listing-photo--missing ${className}`} aria-hidden="true">
        <House size={28} />
      </div>
    )
  }
  return (
    <img
      className={`listing-photo ${className}`}
      src={property.photoUrl}
      alt=""
      width={800}
      height={800}
      loading={loading}
      decoding="async"
    />
  )
}
