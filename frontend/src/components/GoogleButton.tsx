import { useEffect, useRef, useState } from 'react'

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()
const GSI_SRC = 'https://accounts.google.com/gsi/client'

interface GoogleIdApi {
  initialize(options: { client_id: string; callback: (response: { credential?: string }) => void }): void
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdApi } }
  }
}

let scriptPromise: Promise<void> | null = null
let initialized = false
// Google allows one initialize() per page, so its callback forwards to whichever button is mounted.
let activeHandler: ((credential: string) => void) | null = null

function loadGoogle(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GSI_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new Error('Google sign-in could not load'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

interface Props {
  text?: 'signin_with' | 'signup_with'
  /** Receives Google's ID token; the API verifies it. */
  onCredential: (credential: string) => void
}

/** The official Google button. Renders nothing when VITE_GOOGLE_CLIENT_ID is unset. */
export function GoogleButton({ text = 'signin_with', onCredential }: Props) {
  const slot = useRef<HTMLDivElement>(null)
  const handler = useRef(onCredential)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    handler.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false
    const forward = (credential: string) => handler.current(credential)
    activeHandler = forward

    loadGoogle()
      .then(() => {
        const google = window.google?.accounts?.id
        if (cancelled || !slot.current || !google) return
        if (!initialized) {
          google.initialize({
            client_id: CLIENT_ID,
            callback: (response) => {
              if (response.credential) activeHandler?.(response.credential)
            },
          })
          initialized = true
        }
        slot.current.replaceChildren()
        google.renderButton(slot.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          width: Math.max(200, Math.min(400, Math.round(slot.current.clientWidth || 320))),
        })
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
      if (activeHandler === forward) activeHandler = null
    }
  }, [text])

  if (!CLIENT_ID || failed) return null
  return <div ref={slot} className="mt-4 flex min-h-11 justify-center" />
}
