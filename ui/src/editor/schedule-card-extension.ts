import { ToolboxItem, VueNodeViewRenderer } from '@halo-dev/richtext-editor'
import { mergeAttributes, Node } from '@halo-dev/richtext-editor'
import type { Editor, Range } from '@halo-dev/richtext-editor'
import { IconCalendar } from '@halo-dev/components'
import { markRaw } from 'vue'
import type { ScheduleCard } from '../types/schedule'
import ScheduleCardView from './ScheduleCardView.vue'

const createEmptyCard = (): ScheduleCard => ({
  name: '',
  title: '',
  description: '',
  location: '',
  startTime: '',
  endTime: '',
  recurrenceDescription: '',
  nextOccurrenceLabel: '',
  color: '#0f766e',
  sourceLabel: '',
})

const insertCard = (editor: Editor, range?: Range) => {
  const insertRange = range ?? {
    from: editor.state.selection.from,
    to: editor.state.selection.to,
  }

  editor
    .chain()
    .focus()
    .deleteRange(insertRange)
    .insertContent({
      type: 'scheduleCard',
      attrs: createEmptyCard(),
    })
    .run()
}

export const ScheduleCardExtension = Node.create({
  name: 'scheduleCard',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addHaloEditorMetadata() {
    return {
      ai: {
        description: '文章正文中的 Halo 日程卡片，呈现已选本地事项的时间、地点与说明。',
        exposure: 'available',
        useWhen: ['作者需要在文章中展示一个已有的本地日程事项。'],
        avoidWhen: ['目标事项来自只读外部 ICS 订阅源。'],
        generation: { mode: 'read-only' },
        attributeGuidance: {
          name: {
            description: '本地 ScheduleEntry 的 Kubernetes 资源名；必须对应已存在且启用的事项。',
            format: 'resource-name',
            useWhen: ['仅当作者明确选择该本地事项后填写。'],
          },
          title: '与所选本地事项一致的标题，由编辑器预览自动同步。',
          description: '与所选本地事项一致的说明文本，由编辑器预览自动同步。',
          location: '与所选本地事项一致的地点，由编辑器预览自动同步。',
          startTime: '由被选事项自动填入的开始时间，不应单独生成。',
          endTime: '由被选事项自动填入的结束时间，不应单独生成。',
          recurrenceDescription: '由被选事项自动填入的重复说明。',
          nextOccurrenceLabel: '由被选事项自动填入的下一次出现时间。',
          color: '由被选事项自动填入的日历颜色。',
          sourceLabel: '由被选事项自动填入的日历来源名称。',
        },
        examples: ['<div data-type="schedule-card" data-name="已有日程的资源名"></div>'],

      },
      structure: {
        allowedParents: ['doc'],
        description: '以独立块级节点插入；资源名对应本地 ScheduleEntry。',
      },
    }
  },

  addAttributes() {
    return {
      name: { default: '' },
      title: { default: '' },
      description: { default: '' },
      location: { default: '' },
      startTime: { default: '' },
      endTime: { default: '' },
      recurrenceDescription: { default: '' },
      nextOccurrenceLabel: { default: '' },
      color: { default: '#0f766e' },
      sourceLabel: { default: '' },
    }
  },

  addOptions() {
    return {
      ...this.parent?.(),
      getToolboxItems({ editor }: { editor: Editor }) {
        return [
          {
            priority: 35,
            component: markRaw(ToolboxItem),
            props: {
              editor,
              icon: markRaw(IconCalendar),
              title: '日程卡片',
              action: () => {
                void insertCard(editor)
              },
            },
          },
        ]
      },
      getCommandMenuItems() {
        return {
          priority: 140,
          icon: markRaw(IconCalendar),
          title: '日程卡片',
          keywords: ['schedule', 'calendar', 'rili', '日程', '日历'],
          command: ({ editor, range }: { editor: Editor; range: Range }) => {
            void insertCard(editor, range)
          },
        }
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="schedule-card"]' }]
  },

  addNodeView() {
    return VueNodeViewRenderer(ScheduleCardView)
  },

  renderHTML({ HTMLAttributes }) {
    const hasSelectedEntry = Boolean(HTMLAttributes.name)
    const name = String(HTMLAttributes.name ?? '')
    const iframeSrc = `/schedule-calendar/cards/${encodeURIComponent(name)}`

    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'schedule-card',
        'data-name': HTMLAttributes.name,
        style: hasSelectedEntry
          ? 'display:block;margin:6px 0;border-radius:12px;overflow:hidden;line-height:0;'
          : 'display:block;margin:6px 0;padding:14px 16px;border-radius:12px;border:1px solid var(--ui-color-border, #e5e7eb);background:var(--ui-color-surface, transparent);color:var(--ui-color-foreground, inherit);color-scheme:light dark;',
      }),
      ...(hasSelectedEntry
        ? [[
            'iframe',
            {
              src: iframeSrc,
              loading: 'lazy',
              style: 'display:block;width:100%;min-height:72px;margin:0;border:0;background:transparent;vertical-align:top;',
              onload:
                "try{const d=this.contentWindow.document;const card=d.querySelector('.schedule-card');const cardHeight=card?Math.ceil(card.getBoundingClientRect().height):0;const docHeight=Math.max(d.body?.scrollHeight||0,d.documentElement?.scrollHeight||0,72);const resolvedHeight=cardHeight&&docHeight>cardHeight+24?cardHeight:Math.max(cardHeight,docHeight,72);this.style.height=resolvedHeight+'px';}catch(e){}",
            },
          ]]
        : [
            [
              'div',
              { style: 'font-size:16px;font-weight:700;color:var(--ui-color-foreground, #111827);' },
              '日程卡片',
            ],
            [
              'div',
              { style: 'margin-top:8px;font-size:13px;color:var(--ui-color-foreground-secondary, #6b7280);line-height:1.6;' },
              '选择已有事项。',
            ],
          ]),
    ]
  },
})
