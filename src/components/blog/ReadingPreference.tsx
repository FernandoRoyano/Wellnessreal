'use client'

import { useEffect, useRef } from 'react'

const KEY = 'wr_light_reading'

export default function ReadingPreference() {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      if (input.current) input.current.checked = localStorage.getItem(KEY) === '1'
    } catch { /* La lectura sigue disponible aunque el navegador bloquee el almacenamiento. */ }
  }, [])

  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
      <input ref={input} type="checkbox" className="size-5 accent-brand-violet" name="light-reading"
        onChange={event => {
          try {
            if (event.currentTarget.checked) localStorage.setItem(KEY, '1')
            else localStorage.removeItem(KEY)
          } catch { /* Se mantiene la elección en el artículo abierto. */ }
        }}
      />
      Leer con fondo claro
    </label>
  )
}
