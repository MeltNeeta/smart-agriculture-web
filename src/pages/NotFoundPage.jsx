import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { Button } from '../components/common/Button'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <EmptyState
        icon={Compass}
        title="Halaman tidak ditemukan"
        description="Halaman yang kamu buka tidak tersedia pada dashboard Smart Agriculture."
      />
      <div className="mt-4 flex justify-center">
        <Link to="/">
          <Button variant="primary">Kembali ke Dashboard</Button>
        </Link>
      </div>
    </div>
  )
}
