import { useEffect } from 'react'

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title.includes('Joineazy') ? title : `${title} · Joineazy`
  }, [title])
}
