import { Routes, Route } from 'react-router-dom'
import { Suspense, useEffect } from 'react'
import { NavigationBar, Footer, ToastContainer, Cursor, Loader, TransitionRoutes, Ambient, TiltLayer } from './components'
import { ToastProvider } from './context/ToastContext'
import { ContentProvider, useContent } from './context/ContentContext'
import { useMomentumScroll, usePageMeta, useAuth } from './hooks'
import { Home, Work, Interests, About, Contact, NotFound, Admin, Privacy, Terms, preloadPages } from './pages'
import { whenSettled } from './lib/motion'

function PageFallback() {
  return <div style={{ minHeight: '100svh' }} aria-hidden="true" />
}

// The public site: loader, cursor, nav, instant page changes and footer.
// The admin is standalone and keeps native scrolling and the system cursor.
function PublicLayout() {
  useMomentumScroll()
  // Pages wait for the live site copy, so headlines never animate a default and then swap.
  const { loaded } = useContent()
  useEffect(() => {
    // Other pages are fetched once the opening has played, so preparing them never stutters it.
    return whenSettled(preloadPages, 2600)
  }, [])
  return (
    <>
      <Loader />
      <Ambient />
      <TiltLayer />
      <Cursor />
      <NavigationBar />
      {/* tabIndex -1 so the skip link can move focus here. */}
      <main id="main" tabIndex={-1}>
        {loaded ? <TransitionRoutes>
          <Route path="/"          element={<Home />} />
          <Route path="/work"      element={<Work />} />
          <Route path="/interests" element={<Interests />} />
          <Route path="/about"     element={<About />} />
          <Route path="/contact"   element={<Contact />} />
          <Route path="/privacy"   element={<Privacy />} />
          <Route path="/terms"     element={<Terms />} />
          <Route path="*"          element={<NotFound />} />
        </TransitionRoutes> : <PageFallback />}
      </main>
      <Footer />
      <div className="grain" aria-hidden="true" />
    </>
  )
}

export default function App() {
  const { isAdmin, loading, adminHint } = useAuth()
  usePageMeta(isAdmin)
  // /admin is only routed for a signed-in admin. Everyone else falls through to the public
  // 404, exactly like any made-up address. A browser that last had an admin signed in gets a
  // blank placeholder while sign-in is restored, so the admin never sees a 404 flash.
  // (The real lock is firestore.rules; this only keeps the door out of sight.)
  const adminRoute = isAdmin
    ? <Suspense fallback={<PageFallback />}><Admin /></Suspense>
    : loading && adminHint ? <PageFallback /> : null
  return (
    <ToastProvider>
      <ContentProvider>
        <ToastContainer />
        <Routes>
          {adminRoute && <Route path="/admin" element={adminRoute} />}
          <Route path="*" element={<PublicLayout />} />
        </Routes>
      </ContentProvider>
    </ToastProvider>
  )
}
