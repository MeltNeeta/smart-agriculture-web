import { Download } from 'lucide-react'
import { Button } from './Button'
import { useSystem } from '../../hooks/systemContext'
import { useToast } from '../../hooks/useToast'
import { exportWorkbook } from '../../utils/exportExcel'

export function ExportButton() {
  const { state, history } = useSystem()
  const toast = useToast()

  const handleClick = () => {
    try {
      exportWorkbook(state, history)
      toast.success('File Excel berhasil dibuat (simulasi)')
    } catch (err) {
      console.error(err)
      toast.error('Gagal membuat file Excel')
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      icon={Download}
      onClick={handleClick}
      title="Ekspor semua data (ringkasan, sensor, riwayat, zona, alerts, aktivitas) ke Excel"
    >
      <span className="hidden sm:inline">Export Excel</span>
      <span className="sm:hidden">Export</span>
    </Button>
  )
}
