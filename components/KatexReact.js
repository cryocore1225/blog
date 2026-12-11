import KaTeX from 'katex'
import { memo, useMemo } from 'react'

const renderCache = new Map()
const MAX_CACHE_SIZE = 2000

/**
 * 数学公式（同步渲染：支持 SSG 预渲染进静态 HTML，客户端切页首帧即出）
 * @param {*} param0
 * @returns
 */
const TeX = ({
  children,
  math,
  block,
  errorColor,
  renderError,
  settings,
  as: asComponent,
  ...props
}) => {
  const Component = asComponent || (block ? 'div' : 'span')
  const content = children ?? math

  const rendered = useMemo(() => {
    if (content == null || content === '') {
      return { innerHtml: '' }
    }
    const text = String(content)
    const cacheKey =
      !renderError && !errorColor && settings
        ? `${text}\0${settings.displayMode ?? true}\0${settings.throwOnError ?? false}`
        : null

    if (cacheKey && renderCache.has(cacheKey)) {
      return { innerHtml: renderCache.get(cacheKey) }
    }

    try {
      const innerHtml = KaTeX.renderToString(text, {
        displayMode: true,
        errorColor,
        throwOnError: !!renderError,
        ...settings
      })
      if (cacheKey) {
        if (renderCache.size >= MAX_CACHE_SIZE) {
          renderCache.clear()
        }
        renderCache.set(cacheKey, innerHtml)
      }
      return { innerHtml }
    } catch (error) {
      if (error instanceof KaTeX.ParseError || error instanceof TypeError) {
        if (renderError) {
          return { errorElement: renderError(error) }
        }
        return { innerHtml: error.message }
      }
      throw error
    }
  }, [content, errorColor, renderError, settings])

  if ('errorElement' in rendered) {
    return rendered.errorElement
  }

  return (
    <Component
      {...props}
      dangerouslySetInnerHTML={{ __html: rendered.innerHtml }}
    />
  )
}

export default memo(TeX)
