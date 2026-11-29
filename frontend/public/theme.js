// Sets the theme before first paint, so there is no flash. Same key and default as hooks/useTheme.jsx.
// A file rather than an inline script, so the Content-Security-Policy needs no inline-script exception.
(function () {
  try {
    var saved = localStorage.getItem('lm-theme')
    var theme = (saved === 'light' || saved === 'dark')
      ? saved
      : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    document.documentElement.setAttribute('data-theme', theme)
  } catch (e) {
    /* Private mode can block localStorage; dark is the default. */
    document.documentElement.setAttribute('data-theme', 'dark')
  }
})()
