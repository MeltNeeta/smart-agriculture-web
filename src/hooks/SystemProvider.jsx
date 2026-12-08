import { useCallback, useEffect, useState } from 'react'
import { SystemContext } from './systemContext'
import {
  ensureSimulationRunning,
  fetchInitialData,
  sendCommand,
  subscribeToSystem,
} from '../services/systemService'

export function SystemProvider({ children }) {
  const [state, setState] = useState(null)
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true
    ensureSimulationRunning()

    fetchInitialData()
      .then(({ snapshot, history: hist }) => {
        if (!mounted) return
        setState(snapshot)
        setHistory(hist)
        setLoading(false)
      })
      .catch(() => {
        if (!mounted) return
        setError('Gagal memuat data simulasi')
        setLoading(false)
      })

    const unsubscribe = subscribeToSystem((nextState, nextHistory) => {
      if (!mounted) return
      setState(nextState)
      setHistory(nextHistory)
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  const dispatch = useCallback(async (command) => sendCommand(command), [])

  const value = { state, history, loading, error, dispatch }

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>
}
