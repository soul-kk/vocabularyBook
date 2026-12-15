import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, Ellipsis, Plus, Search, Trash2, X } from 'lucide-react'
import { searchWords, type Word } from './model'

function SearchBox({
  words,
  select,
  input,
}: {
  words: Word[]
  select: (id: string) => void
  input: RefObject<HTMLInputElement | null>
}) {
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(-1)
  const matches = useMemo(() => searchWords(words, query), [words, query])
  const options = useRef<HTMLDivElement>(null)
  const index = Math.min(current, matches.length - 1)
  useEffect(() => {
    input.current?.focus()
  }, [input])
  useEffect(() => {
    if (index >= 0) options.current?.children[index]?.scrollIntoView({ block: 'nearest' })
  }, [index])

  return (
    <search className="search-panel" id="word-search">
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault()
          const match = matches[Math.max(0, index)]
          if (match) select(match.id)
        }}
      >
        <Search size={17} aria-hidden="true" />
        <input
          ref={input}
          role="combobox"
          type="text"
          aria-label="搜索单词或中文释义"
          autoComplete="off"
          aria-controls="word-options"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-activedescendant={index >= 0 ? `word-option-${index}` : undefined}
          placeholder="搜索单词或中文释义…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setCurrent(-1)
          }}
          onKeyDown={(e) => {
            if (!matches.length || e.nativeEvent.isComposing) return
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setCurrent((index + 1) % matches.length)
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setCurrent(index <= 0 ? matches.length - 1 : index - 1)
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="icon-button clear-search"
            aria-label="清空搜索"
            onClick={() => {
              setQuery('')
              setCurrent(-1)
              input.current?.focus()
            }}
          >
            <X size={16} />
          </button>
        )}
      </form>
      <div className="search-options" id="word-options" ref={options} role="listbox" aria-label="搜索结果">
        {matches.map((word, i) => (
          <button
            type="button"
            key={word.id}
            id={`word-option-${i}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === i}
            className={`search-result ${index === i ? 'current' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => select(word.id)}
          >
            <strong lang="en">{word.text}</strong>
            <span>{word.senses[0].meaning}</span>
          </button>
        ))}
      </div>
      {!matches.length && <p className="empty-inline">{query ? '没有找到匹配的单词。' : '词库为空。'}</p>}
    </search>
  )
}

export function Toolbar({
  words,
  ready,
  hasExamples,
  select,
  add,
  importBook,
  exportBook,
  removeExamples,
}: {
  words: Word[]
  ready: boolean
  hasExamples: boolean
  select: (id: string) => void
  add: () => void
  importBook: () => void
  exportBook: () => void
  removeExamples: () => void
}) {
  const [panel, setPanel] = useState<'search' | 'more'>()
  const toolbar = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLButtonElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const run = (action: () => void) => {
    setPanel(undefined)
    action()
  }

  useEffect(() => {
    const dismiss = (e: PointerEvent) => {
      if (e.target instanceof Node && !toolbar.current?.contains(e.target)) setPanel(undefined)
    }
    const keyboard = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (ready && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (panel === 'search') input.current?.focus()
        else setPanel('search')
      }
      if (e.key === 'Escape' && panel) {
        e.preventDefault()
        setPanel(undefined)
        const trigger = panel === 'search' ? search : more
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', keyboard)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', keyboard)
    }
  }, [panel, ready])

  return (
    <div className="toolbar" ref={toolbar}>
      <fieldset className="toolbar-buttons" aria-label="词库操作">
        <button
          type="button"
          className="toolbar-button"
          ref={search}
          aria-label="搜索"
          disabled={!ready}
          aria-expanded={panel === 'search'}
          aria-controls={panel === 'search' ? 'word-search' : undefined}
          onClick={() => setPanel(panel === 'search' ? undefined : 'search')}
        >
          <Search size={19} strokeWidth={1.65} />
        </button>
        <button
          type="button"
          className="toolbar-button"
          aria-label="添加单词"
          disabled={!ready}
          onClick={() => run(add)}
        >
          <Plus size={19} strokeWidth={1.65} />
        </button>
        <button
          type="button"
          className="toolbar-button"
          ref={more}
          aria-label="更多"
          disabled={!ready}
          aria-expanded={panel === 'more'}
          aria-controls={panel === 'more' ? 'word-actions' : undefined}
          onClick={() => setPanel(panel === 'more' ? undefined : 'more')}
        >
          <Ellipsis size={20} strokeWidth={1.9} />
        </button>
      </fieldset>
      {panel === 'search' && <SearchBox words={words} input={input} select={(id) => run(() => select(id))} />}
      {panel === 'more' && (
        <fieldset className="more-panel" id="word-actions" aria-label="更多操作">
          <button type="button" onClick={() => run(importBook)}>
            <ArrowUpFromLine size={15} /> 导入 JSON
          </button>
          <button type="button" onClick={() => run(exportBook)}>
            <ArrowDownToLine size={15} /> 导出 JSON
          </button>
          <hr />
          <button type="button" disabled={!hasExamples} onClick={() => run(removeExamples)}>
            <Trash2 size={15} /> 删除示例词
          </button>
        </fieldset>
      )}
    </div>
  )
}
