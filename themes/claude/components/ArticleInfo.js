import SmartLink from '@/components/SmartLink'
import { useGlobal } from '@/lib/global'
import { siteConfig } from '@/lib/config'
import { formatDateFmt } from '@/lib/utils/formatDate'
import NotionIcon from '@/components/NotionIcon'

/**
 * 文章描述
 * @param {*} props
 * @returns
 */
export default function ArticleInfo(props) {
  const { post } = props

  const { locale } = useGlobal()

  return (
    <section className='mt-2 text-gray-600 dark:text-gray-400 leading-8'>
      <h2 className='blog-item-title mb-4 font-semibold tracking-tight text-black dark:text-white text-2xl md:text-3xl no-underline'>
        {siteConfig('POST_TITLE_ICON') && <NotionIcon icon={post?.pageIcon} />}
        {post?.title}
      </h2>

      <div className='flex flex-wrap text-[var(--primary-color)] dark:text-gray-300 gap-x-6 gap-y-1'>
        {post?.type !== 'Page' && (
          <header className='text-md text-[var(--primary-color)] dark:text-gray-300 flex-wrap flex items-center leading-6 gap-x-4 gap-y-1'>
            <span className='text-sm whitespace-nowrap'>
              {post?.author || siteConfig('AUTHOR')}
            </span>
            <span className='text-sm whitespace-nowrap'>
              {'发布于 '}
              <SmartLink
                className='hover:text-red-400 transition-all duration-200'
                href={`/archive#${formatDateFmt(post?.publishDate, 'yyyy-MM')}`}>
                {formatDateFmt(post?.publishDate, 'yyyy-MM-dd hh:mm')}
              </SmartLink>
            </span>
            {post?.lastEditedDate && new Date(post.lastEditedDate).getTime() !== post?.publishDate && (
              <span className='text-sm text-gray-400 dark:text-gray-500 whitespace-nowrap'>
                {'更新于 '}{formatDateFmt(post.lastEditedDate, 'yyyy-MM-dd hh:mm')}
              </span>
            )}
            {post?.wordCount > 0 && (
              <span className='text-sm text-gray-400 dark:text-gray-500 whitespace-nowrap'>
                约 {Number(post.wordCount).toLocaleString('en-US')} 字
                {post?.readTime ? ` · 预计阅读 ${post.readTime} 分钟` : ''}
              </span>
            )}

            <div className='text-sm flex flex-wrap gap-x-1'>
              {post?.tags &&
                post?.tags?.length > 0 &&
                post?.tags.map(t => (
                  <SmartLink
                    key={t}
                    href={`/tag/${t}`}
                    className='hover:text-red-400 transition-all duration-200'>
                    <span>#{t}</span>
                  </SmartLink>
                ))}
            </div>
          </header>
        )}
      </div>
    </section>
  )
}
