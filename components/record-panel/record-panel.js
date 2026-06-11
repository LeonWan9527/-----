const FLOW_OPTIONS = [
  { label: '点滴', value: 0 },
  { label: '少量', value: 1 },
  { label: '中量', value: 2 },
  { label: '大量', value: 3 }
]

const PAIN_OPTIONS = [
  { label: '无', value: 0 },
  { label: '轻微', value: 1 },
  { label: '明显', value: 2 },
  { label: '强烈', value: 3 }
]

const MOOD_OPTIONS = [
  { label: '开心', value: 0 },
  { label: '平静', value: 1 },
  { label: '低落', value: 2 },
  { label: '烦躁', value: 3 }
]

const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8]

Component({
  properties: {
    visible: Boolean,
    date: String,
    record: {
      type: Object,
      value: null
    },
    session: {
      type: Object,
      value: null
    }
  },

  data: {
    form: null,
    isEdit: false,
    durationOptions: DURATION_OPTIONS,
    flowOptions: FLOW_OPTIONS,
    painOptions: PAIN_OPTIONS,
    moodOptions: MOOD_OPTIONS
  },

  observers: {
    'record, date, visible': function(record, date, visible) {
      if (!visible || !date) return

      const isEdit = !!(record && record.id)
      const form = isEdit ? {
        id: record.id,
        date: record.date,
        flow: typeof record.flow === 'number' ? record.flow : 2,
        pain: typeof record.pain === 'number' ? record.pain : 0,
        mood: typeof record.mood === 'number' ? record.mood : 1,
        note: record.note || '',
        createdAt: record.createdAt || '',
        duration: 1
      } : {
        date,
        flow: 2,
        pain: 0,
        mood: 1,
        note: '',
        duration: 1
      }

      this.setData({ form, isEdit })
    }
  },

  methods: {
    stopPropagation() {},

    setField(field, value) {
      this.setData({
        [`form.${field}`]: value
      })
    },

    onSelectDuration(e) {
      if (this.data.isEdit || !this.data.form) return
      const nextDuration = Number(e.currentTarget.dataset.days)
      if (!nextDuration) return
      this.setData({
        'form.duration': nextDuration
      })
    },

    onSelectFlow(e) {
      this.setField('flow', Number(e.currentTarget.dataset.value))
    },

    onSelectPain(e) {
      this.setField('pain', Number(e.currentTarget.dataset.value))
    },

    onSelectMood(e) {
      this.setField('mood', Number(e.currentTarget.dataset.value))
    },

    onNoteInput(e) {
      this.setField('note', e.detail.value)
    },

    onSave() {
      if (!this.data.form) return

      const payload = {
        ...this.data.form,
        updatedAt: new Date().toISOString()
      }

      if (this.data.isEdit) {
        delete payload.duration
      }

      this.triggerEvent('save', { record: payload })
    },

    onDelete() {
      if (!this.data.form || !this.data.form.id) return
      this.triggerEvent('delete', { id: this.data.form.id })
    },

    onClose() {
      this.triggerEvent('close')
    }
  }
})
