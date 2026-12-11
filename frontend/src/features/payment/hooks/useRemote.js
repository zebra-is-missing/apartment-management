import { useCallback, useEffect, useState } from 'react'

export default function useRemote(loader, params = {}) {
    const key = JSON.stringify(params)
    const [revision, setRevision] = useState(0)
    const [result, setResult] = useState(null)
    useEffect(() => {
        const controller = new AbortController()
        let active = true
        loader(JSON.parse(key), { signal: controller.signal }).then(
            data => { if (active) setResult({ key, revision, data }) },
            error => { if (active && !error.isCanceled) setResult(previous => ({ key, revision, data: previous?.key === key ? previous.data : undefined, error: error.message })) },
        )
        return () => { active = false; controller.abort() }
    }, [loader, key, revision])
    const current = result?.key === key ? result : null
    const refreshing = !!current && current.revision !== revision
    const reload = useCallback(() => setRevision(v => v + 1), [])
    return { data: current?.data, error: current?.error, loading: !current, refreshing, reload }
}
