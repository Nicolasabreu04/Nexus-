import { RouterProvider } from 'react-router/dom'
import { Toaster } from 'sonner'
import { useTheme } from './hooks/useTheme.js'
import { router } from './routes/router.jsx'

function App() {
  const { resolvedTheme } = useTheme()

  return (
    <>
      <RouterProvider router={router} />
      <Toaster theme={resolvedTheme} position="bottom-right" closeButton />
    </>
  )
}

export default App
