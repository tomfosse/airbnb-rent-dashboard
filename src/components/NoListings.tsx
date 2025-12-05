import { House } from 'lucide-react'
import { EmptyState } from './EmptyState'

export function NoListings() {
  return (
    <EmptyState icon={<House size={22} />} title="Aucun logement pour l’instant">
      Les annonces que vous gérez apparaîtront ici avec leurs séjours, leurs équipes et leurs
      versements.
    </EmptyState>
  )
}
