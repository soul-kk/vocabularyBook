import { Pencil, Plus, X } from 'lucide-react'
import type { Word } from '../../model'
import { Dialog } from '../../ui/Dialog'
import type { Neighbor } from './types'

export function RelationsManager({
  word,
  neighbors,
  add,
  edit,
  remove,
  close,
  fromEditor,
}: {
  word: Word
  neighbors: Neighbor[]
  add: () => void
  edit: (neighbor: Neighbor) => void
  remove: (neighbor: Neighbor) => void
  close: () => void
  fromEditor: boolean
}) {
  return (
    <Dialog title="管理联系" subtitle={word.text} close={close}>
      <div className="manage-list">
        {neighbors.map((neighbor) => (
          <div className="manage-row" key={neighbor.word.id}>
            <div>
              <strong lang="en">{neighbor.word.text}</strong>
              {neighbor.relation.name && <small>{neighbor.relation.name}</small>}
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label={`编辑与 ${neighbor.word.text} 的关系`}
              onClick={() => edit(neighbor)}
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="icon-button remove"
              aria-label={`移除与 ${neighbor.word.text} 的联系`}
              onClick={() => remove(neighbor)}
            >
              <X size={15} />
            </button>
          </div>
        ))}
        {neighbors.length === 0 && <p className="empty-inline">还没有关联词。</p>}
      </div>
      <div className="dialog-actions">
        <button type="button" className="button secondary" onClick={close}>
          {fromEditor ? '返回编辑' : '完成'}
        </button>
        <button type="button" className="button primary" onClick={add}>
          <Plus size={16} /> 添加联系
        </button>
      </div>
    </Dialog>
  )
}
