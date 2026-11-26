import { MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { Farewell } from './components/Farewell'
import { Lock } from './components/Lock'
import { backend } from './lib/backend'
import type { Who } from './lib/config'
import { useCalmMotion } from './lib/motion'
import { StoreProvider } from './lib/store'

/** Lo único que queda: la entrada de cada uno y la carta. */
export default function App() {
  const [me, setMe] = useState<Who | null | undefined>(undefined)
  const calm = useCalmMotion()
  useEffect(() => {
    document.documentElement.dataset.part = 'night'
    backend.session().then(setMe)
  }, [])
  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <div className="night-sky" aria-hidden />
      {me === undefined ? null : !me ? (
        <Lock onOpen={setMe} />
      ) : (
        <StoreProvider me={me}>
          <Farewell />
        </StoreProvider>
      )}
    </MotionConfig>
  )
}
